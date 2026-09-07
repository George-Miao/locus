use core::sync::atomic::Ordering;

use embassy_futures::select::{Either3, Either4, select3, select4};
use embassy_nrf::gpio::{Input, Output};
use embassy_nrf::spim::Spim;
use embassy_nrf::wdt::WatchdogHandle;
use embassy_time::{Delay, Duration, Instant, Timer};
use embedded_hal_bus::spi::ExclusiveDevice;
use embedded_sdmmc::{Mode, SdCard, TimeSource, Timestamp, VolumeIdx, VolumeManager};

use crate::record::Record;
use crate::storage::FlushPolicy;

use super::{
    DROPPED, LOGS, STORAGE_FLUSHED, STORAGE_SHUTDOWN, STORAGE_STATE, WRITTEN, next_sequence,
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
    spi: Spim<'static>,
    cs: Output<'static>,
    mut detect: Input<'static>,
    mut watchdog: WatchdogHandle,
) {
    let device = match ExclusiveDevice::new(spi, cs, Delay) {
        Ok(device) => device,
        Err(_) => {
            defmt::error!("SD chip-select initialization failed");
            STORAGE_STATE.store(2, Ordering::Relaxed);
            fault_loop(&mut watchdog).await;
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
                    drop(volumes);
                    shutdown_idle(&mut watchdog).await;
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
            if wait_after_fault(&mut pending_drops, &mut watchdog).await {
                drop(volumes);
                shutdown_idle(&mut watchdog).await;
            }
            continue;
        };
        let Ok(root) = volume.open_root_dir() else {
            STORAGE_STATE.store(2, Ordering::Relaxed);
            defmt::warn!("SD root directory open failed");
            if wait_after_fault(&mut pending_drops, &mut watchdog).await {
                drop(volume);
                drop(volumes);
                shutdown_idle(&mut watchdog).await;
            }
            continue;
        };
        let Ok(mut file) = root.open_file_in_dir("GNSSLOG.BIN", Mode::ReadWriteCreateOrAppend)
        else {
            STORAGE_STATE.store(2, Ordering::Relaxed);
            defmt::warn!("GNSSLOG.BIN open failed");
            if wait_after_fault(&mut pending_drops, &mut watchdog).await {
                drop(root);
                drop(volume);
                drop(volumes);
                shutdown_idle(&mut watchdog).await;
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
                let gap = Record::gap(
                    next_sequence(),
                    Instant::now().as_micros(),
                    pending_drops,
                );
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
            match select3(
                STORAGE_SHUTDOWN.wait(),
                LOGS.receive(),
                Timer::at(flush_at),
            )
            .await
            {
                Either3::First(_) => {
                    if policy.has_pending() && file.flush().is_err() {
                        note_drops(&mut pending_drops, u32::from(policy.pending_records()));
                        defmt::error!("final SD flush failed");
                    }
                    drop(file);
                    drop(root);
                    drop(volume);
                    drop(volumes);
                    shutdown_idle(&mut watchdog).await;
                }
                Either3::Second(record) => {
                    if detect.is_high() {
                        if policy.has_pending() && file.flush().is_err() {
                            note_drops(
                                &mut pending_drops,
                                u32::from(policy.pending_records()),
                            );
                        }
                        note_drop(&mut pending_drops);
                        STORAGE_STATE.store(0, Ordering::Relaxed);
                        break;
                    }
                    if file.write(record.as_bytes()).is_err() {
                        note_drops(
                            &mut pending_drops,
                            u32::from(policy.pending_records()) + 1,
                        );
                        STORAGE_STATE.store(2, Ordering::Relaxed);
                        defmt::warn!("SD write failed; closing and remounting");
                        break;
                    }
                    WRITTEN.fetch_add(1, Ordering::Relaxed);
                    if policy.record_written() {
                        if file.flush().is_err() {
                            note_drops(
                                &mut pending_drops,
                                u32::from(policy.pending_records()),
                            );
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
                            note_drops(
                                &mut pending_drops,
                                u32::from(policy.pending_records()),
                            );
                        }
                        STORAGE_STATE.store(0, Ordering::Relaxed);
                        break;
                    }
                    if policy.time_elapsed(1_000) {
                        if file.flush().is_err() {
                            note_drops(
                                &mut pending_drops,
                                u32::from(policy.pending_records()),
                            );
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

async fn shutdown_idle(watchdog: &mut WatchdogHandle) -> ! {
    STORAGE_FLUSHED.signal(());
    STORAGE_STATE.store(0, Ordering::Relaxed);
    loop {
        watchdog.pet();
        Timer::after_secs(1).await;
    }
}

async fn fault_loop(watchdog: &mut WatchdogHandle) -> ! {
    loop {
        match select3(
            STORAGE_SHUTDOWN.wait(),
            LOGS.receive(),
            Timer::after_secs(1),
        )
        .await
        {
            Either3::First(_) => shutdown_idle(watchdog).await,
            Either3::Second(_) => {
                DROPPED.fetch_add(1, Ordering::Relaxed);
            }
            Either3::Third(_) => {}
        }
        watchdog.pet();
    }
}
