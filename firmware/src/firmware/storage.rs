use core::sync::atomic::Ordering;

use embassy_futures::select::{Either3, Either4, select3, select4};
use embassy_nrf::gpio::{Input, Output, Pull};
use embassy_nrf::spim::{self, Spim};
use embassy_nrf::wdt::WatchdogHandle;
use embassy_nrf::{Peri, peripherals};
use embassy_time::{Delay, Duration, Instant, Timer};
use embedded_hal_bus::spi::ExclusiveDevice;
use embedded_sdmmc::{Mode, SdCard, TimeSource, Timestamp, VolumeIdx, VolumeManager};

use crate::power::ShutdownError;
use crate::record::Record;
use crate::storage::FlushPolicy;

use super::{
    DROPPED, Irqs, LOGS, STORAGE_FLUSHED, STORAGE_SHUTDOWN, STORAGE_STATE, WRITTEN, next_sequence,
    take_producer_drops,
};

struct FatClock;

impl TimeSource for FatClock {
    fn get_timestamp(&self) -> Timestamp {
        // File metadata has a deterministic build-era value. Each binary record
        // carries its own receiver UTC and monotonic timestamp.
        Timestamp::from_fat(0x5c21, 0)
    }
}

#[embassy_executor::task]
pub(super) async fn task(
    peripheral: Peri<'static, peripherals::SPI3>,
    sck: Peri<'static, peripherals::P0_19>,
    mut miso: Peri<'static, peripherals::P0_22>,
    mosi: Peri<'static, peripherals::P0_20>,
    cs: Output<'static>,
    detect: Input<'static>,
    mut watchdog: WatchdogHandle,
) {
    let mut config = spim::Config::default();
    config.frequency = spim::Frequency::K250;
    config.mode = spim::MODE_0;
    // Embassy 0.11 constructor order is SCK, MISO, MOSI.
    let spi = Spim::new(peripheral, Irqs, sck, miso.reborrow(), mosi, config);
    let result = run(spi, cs, detect, &mut watchdog).await;
    // run owns and drops every filesystem/SPI handle before this reconfiguration.
    Input::new(miso, Pull::None).persist();
    STORAGE_FLUSHED.signal(result);
    STORAGE_STATE.store(if result.is_ok() { 0 } else { 2 }, Ordering::Relaxed);
    loop {
        watchdog.pet();
        Timer::after_secs(1).await;
    }
}

async fn run(
    spi: Spim<'_>,
    cs: Output<'_>,
    mut detect: Input<'_>,
    watchdog: &mut WatchdogHandle,
) -> Result<(), ShutdownError> {
    let device = match ExclusiveDevice::new(spi, cs, Delay) {
        Ok(device) => device,
        Err(_) => {
            defmt::error!("SD chip-select initialization failed");
            STORAGE_STATE.store(2, Ordering::Relaxed);
            fault_loop(watchdog).await;
            return Err(ShutdownError::StorageUnavailable);
        }
    };
    let card = SdCard::new(device, Delay);
    let mut volumes = VolumeManager::new(card, FatClock);
    let mut pending_drops = 0_u32;

    loop {
        if detect.is_high() {
            STORAGE_STATE.store(0, Ordering::Relaxed);
            match select4(
                STORAGE_SHUTDOWN.wait(),
                detect.wait_for_low(),
                LOGS.receive(),
                Timer::after_secs(1),
            )
            .await
            {
                Either4::First(_) => {
                    discard_queue(&mut pending_drops);
                    return Err(ShutdownError::StorageUnavailable);
                }
                Either4::Second(_) => {
                    watchdog.pet();
                    Timer::after_millis(20).await;
                    continue;
                }
                Either4::Third(_) => {
                    note_drop(&mut pending_drops);
                    watchdog.pet();
                    continue;
                }
                Either4::Fourth(_) => {
                    watchdog.pet();
                    continue;
                }
            }
        }

        let Ok(volume) = volumes.open_volume(VolumeIdx(0)) else {
            STORAGE_STATE.store(2, Ordering::Relaxed);
            defmt::warn!("SD volume mount failed");
            if wait_after_fault(&mut pending_drops, watchdog).await {
                discard_queue(&mut pending_drops);
                return Err(ShutdownError::StorageUnavailable);
            }
            continue;
        };
        let Ok(root) = volume.open_root_dir() else {
            STORAGE_STATE.store(2, Ordering::Relaxed);
            defmt::warn!("SD root directory open failed");
            if wait_after_fault(&mut pending_drops, watchdog).await {
                discard_queue(&mut pending_drops);
                return Err(ShutdownError::StorageUnavailable);
            }
            continue;
        };
        let Ok(mut file) = root.open_file_in_dir("GNSSLOG.BIN", Mode::ReadWriteCreateOrAppend)
        else {
            STORAGE_STATE.store(2, Ordering::Relaxed);
            defmt::warn!("GNSSLOG.BIN open failed");
            if wait_after_fault(&mut pending_drops, watchdog).await {
                discard_queue(&mut pending_drops);
                return Err(ShutdownError::StorageUnavailable);
            }
            continue;
        };

        STORAGE_STATE.store(1, Ordering::Relaxed);
        defmt::info!("SD log mounted");
        let mut policy = FlushPolicy::new();
        let mut flush_at = Instant::now() + Duration::from_millis(1_000);

        loop {
            pending_drops = pending_drops.saturating_add(take_producer_drops());
            if pending_drops != 0 {
                let gap = Record::gap(next_sequence(), Instant::now().as_micros(), pending_drops);
                if file.write(gap.as_bytes()).is_err() {
                    STORAGE_STATE.store(2, Ordering::Relaxed);
                    defmt::warn!("SD recovery gap write failed; remounting");
                    break;
                }
                pending_drops = 0;
                if policy.record_written() {
                    if file.flush().is_err() {
                        STORAGE_STATE.store(2, Ordering::Relaxed);
                        defmt::warn!("SD recovery gap flush failed; remounting");
                        break;
                    }
                    policy.flushed();
                    flush_at = Instant::now() + Duration::from_millis(1_000);
                }
            }
            match select3(STORAGE_SHUTDOWN.wait(), LOGS.receive(), Timer::at(flush_at)).await {
                Either3::First(_) => {
                    // The supervisor has acknowledged ALL producers stopped.
                    // Drain the stable queue before flush/close. Calls into
                    // embedded-sdmmc are synchronous: no async timeout can
                    // preempt a card call, and loss of energy can still lose data.
                    let mut result = Ok(());
                    while let Ok(record) = LOGS.try_receive() {
                        if file.write(record.as_bytes()).is_err() {
                            note_drop(&mut pending_drops);
                            result = Err(ShutdownError::StorageWrite);
                            discard_queue(&mut pending_drops);
                            break;
                        }
                        WRITTEN.fetch_add(1, Ordering::Relaxed);
                        watchdog.pet();
                        Timer::after_millis(1).await;
                    }
                    pending_drops = pending_drops.saturating_add(take_producer_drops());
                    if result.is_ok() && pending_drops != 0 {
                        let gap =
                            Record::gap(next_sequence(), Instant::now().as_micros(), pending_drops);
                        if file.write(gap.as_bytes()).is_err() {
                            result = Err(ShutdownError::StorageWrite);
                        }
                    }
                    let flush = file.flush().map_err(|_| ShutdownError::StorageFlush);
                    let close = file.close().map_err(|_| ShutdownError::StorageClose);
                    let root_close = root.close().map_err(|_| ShutdownError::StorageClose);
                    let volume_close = volume.close().map_err(|_| ShutdownError::StorageClose);
                    // Preserve the first failure even if close retries a flush.
                    return result
                        .and(flush)
                        .and(close)
                        .and(root_close)
                        .and(volume_close);
                }
                Either3::Second(record) => {
                    if detect.is_high() {
                        if policy.has_pending() && file.flush().is_err() {
                            note_drops(&mut pending_drops, u32::from(policy.pending_records()));
                        }
                        note_drop(&mut pending_drops);
                        STORAGE_STATE.store(0, Ordering::Relaxed);
                        break;
                    }
                    if file.write(record.as_bytes()).is_err() {
                        note_drops(&mut pending_drops, u32::from(policy.pending_records()) + 1);
                        STORAGE_STATE.store(2, Ordering::Relaxed);
                        defmt::warn!("SD write failed; closing and remounting");
                        break;
                    }
                    WRITTEN.fetch_add(1, Ordering::Relaxed);
                    if policy.record_written() {
                        if file.flush().is_err() {
                            note_drops(&mut pending_drops, u32::from(policy.pending_records()));
                            STORAGE_STATE.store(2, Ordering::Relaxed);
                            defmt::warn!("periodic SD flush failed; remounting");
                            break;
                        }
                        policy.flushed();
                        flush_at = Instant::now() + Duration::from_millis(1_000);
                    }
                }
                Either3::Third(_) => {
                    flush_at = Instant::now() + Duration::from_millis(1_000);
                    if detect.is_high() {
                        if policy.has_pending() && file.flush().is_err() {
                            note_drops(&mut pending_drops, u32::from(policy.pending_records()));
                        }
                        STORAGE_STATE.store(0, Ordering::Relaxed);
                        break;
                    }
                    if policy.time_elapsed(1_000) {
                        if file.flush().is_err() {
                            note_drops(&mut pending_drops, u32::from(policy.pending_records()));
                            STORAGE_STATE.store(2, Ordering::Relaxed);
                            defmt::warn!("timed SD flush failed; remounting");
                            break;
                        }
                        policy.flushed();
                    }
                }
            }
            watchdog.pet();
        }
    }
}

fn note_drop(pending: &mut u32) {
    *pending = pending.saturating_add(1);
    DROPPED.fetch_add(1, Ordering::Relaxed);
}

fn note_drops(pending: &mut u32, count: u32) {
    *pending = pending.saturating_add(count);
    DROPPED.fetch_add(count, Ordering::Relaxed);
}

async fn wait_after_fault(pending: &mut u32, watchdog: &mut WatchdogHandle) -> bool {
    let shutdown = match select3(
        STORAGE_SHUTDOWN.wait(),
        LOGS.receive(),
        Timer::after_secs(1),
    )
    .await
    {
        Either3::First(_) => true,
        Either3::Second(_) => {
            note_drop(pending);
            false
        }
        Either3::Third(_) => false,
    };
    watchdog.pet();
    shutdown
}

fn discard_queue(pending: &mut u32) {
    while LOGS.try_receive().is_ok() {
        note_drop(pending);
    }
}

async fn fault_loop(watchdog: &mut WatchdogHandle) {
    loop {
        match select3(
            STORAGE_SHUTDOWN.wait(),
            LOGS.receive(),
            Timer::after_secs(1),
        )
        .await
        {
            Either3::First(_) => {
                let mut dropped = 0;
                discard_queue(&mut dropped);
                return;
            }
            Either3::Second(_) => {
                DROPPED.fetch_add(1, Ordering::Relaxed);
            }
            Either3::Third(_) => {}
        }
        watchdog.pet();
    }
}
