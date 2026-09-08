use core::sync::atomic::Ordering;

use embassy_futures::select::{Either3, select3};
use embassy_nrf::gpio::{Input, Output, Pull};
use embassy_nrf::uarte::{self, Uarte};
use embassy_nrf::wdt::WatchdogHandle;
use embassy_nrf::{Peri, peripherals};
use embassy_time::{Duration, Instant, Timer};

use crate::record::{Navigation, Record, packed_utc};
use crate::ubx::{self, NavPvtFlags, NavPvtRef, NavPvtValidFlags, PacketRef, UbxPacket};

use super::{FIX, GNSS_ASLEEP, GNSS_SHUTDOWN, ITOW_MS, Irqs, SATELLITES, next_sequence, try_log};

const ACK_RETRY_SECONDS: u64 = 2;
const RESET_SETTLE_MS: u64 = 900;

#[embassy_executor::task]
pub(super) async fn task(
    peripheral: Peri<'static, peripherals::UARTE1>,
    mut rx: Peri<'static, peripherals::P0_08>,
    tx: Peri<'static, peripherals::P0_06>,
    mut reset: Output<'static>,
    mut watchdog: WatchdogHandle,
) {
    let mut config = uarte::Config::default();
    config.baudrate = uarte::Baudrate::Baud38400;
    config.parity = uarte::Parity::Excluded;
    // Embassy RXD, TXD order: receiver TXD is P0.08; receiver RXD is P0.06.
    let mut uart = Uarte::new(peripheral, rx.reborrow(), tx, Irqs, config);
    reset.set_low();
    Timer::after_millis(50).await;
    reset.set_high();
    Timer::after_millis(RESET_SETTLE_MS).await;

    let configuration = ubx::ram_nav_pvt_5hz();
    if uart.write(configuration.as_slice()).await.is_err() {
        defmt::warn!("initial GNSS configuration write failed");
    }

    let mut configured = false;
    let mut attempts = 1_u8;
    let mut parser = ubx::parser::<{ ubx::PARSER_CAPACITY }>();
    let mut buf = [0_u8; 128];
    watchdog.pet();
    let mut retry_at = Instant::now() + Duration::from_secs(ACK_RETRY_SECONDS);

    loop {
        match select3(
            GNSS_SHUTDOWN.wait(),
            uart.read(&mut buf),
            Timer::at(retry_at),
        )
        .await
        {
            Either3::First(_) => {
                reset.set_low();
                drop(uart);
                // Embassy 0.11 Drop deconfigures GPIOs, not an input guarantee.
                // The driver borrow has ended; explicitly retain RXD input/no pull.
                Input::new(rx, Pull::None).persist();
                GNSS_ASLEEP.signal(());
                defmt::info!("GNSS held in reset and UART released for shutdown");
                safe_idle(&mut watchdog).await;
            }
            Either3::Second(Ok(())) => {
                watchdog.pet();
                let mut packets = parser.consume_ubx(&buf);
                while let Some(packet) = packets.next() {
                    match packet {
                        Ok(packet) if ubx::accepts_ram_config(&packet) => {
                            if !configured {
                                configured = true;
                                defmt::info!("DAN-F10N accepted RAM-only UBX configuration");
                            }
                            attempts = 0;
                        }
                        Ok(packet) if ubx::rejects_ram_config(&packet) => {
                            configured = false;
                            defmt::error!("DAN-F10N rejected UBX configuration");
                            retry_at = Instant::now();
                        }
                        Ok(UbxPacket::Proto33(PacketRef::NavPvt(pvt))) => {
                            // Preserve UART parsing under storage backpressure.
                            // A full queue becomes a counted gap record.
                            try_log(navigation_record(&pvt));
                        }
                        Ok(_) => {}
                        Err(_) => {
                            defmt::warn!("discarded corrupt UBX input; parser resynchronized");
                        }
                    }
                }
            }
            Either3::Second(Err(_)) => {
                defmt::warn!("GNSS UART receive error");
                Timer::after_millis(10).await;
            }
            Either3::Third(_) => {
                watchdog.pet();
                if configured {
                    retry_at = Instant::now() + Duration::from_secs(1);
                } else if attempts < 3 {
                    attempts += 1;
                    if uart.write(configuration.as_slice()).await.is_err() {
                        defmt::warn!("GNSS configuration retry write failed");
                    }
                    retry_at = Instant::now() + Duration::from_secs(ACK_RETRY_SECONDS);
                } else {
                    defmt::warn!("GNSS configuration timeout; resetting receiver");
                    reset.set_low();
                    Timer::after_millis(100).await;
                    reset.set_high();
                    Timer::after_millis(RESET_SETTLE_MS).await;
                    attempts = 1;
                    if uart.write(configuration.as_slice()).await.is_err() {
                        defmt::warn!("GNSS configuration after reset failed");
                    }
                    retry_at = Instant::now() + Duration::from_secs(ACK_RETRY_SECONDS);
                }
            }
        }
    }
}

fn navigation_record(pvt: &NavPvtRef<'_>) -> Record {
    let fix = pvt.flags().contains(NavPvtFlags::GPS_FIX_OK);
    let valid_utc = pvt
        .valid()
        .contains(NavPvtValidFlags::VALID_DATE | NavPvtValidFlags::VALID_TIME);
    let utc = if valid_utc {
        packed_utc(
            pvt.year(),
            pvt.month(),
            pvt.day(),
            pvt.hour(),
            pvt.min(),
            pvt.sec(),
        )
    } else {
        0
    };

    ITOW_MS.store(pvt.itow(), Ordering::Relaxed);
    FIX.store(fix, Ordering::Relaxed);
    SATELLITES.store(pvt.num_satellites(), Ordering::Relaxed);

    Record::navigation(Navigation {
        sequence: next_sequence(),
        monotonic_us: embassy_time::Instant::now().as_micros(),
        utc,
        latitude_e7: pvt.latitude_raw(),
        longitude_e7: pvt.longitude_raw(),
        height_msl_mm: pvt.height_msl_raw(),
        horizontal_accuracy_mm: pvt.horizontal_accuracy_raw(),
        vertical_accuracy_mm: pvt.vertical_accuracy_raw(),
        ground_speed_mm_s: pvt.ground_speed_2d_raw(),
        heading_e5: pvt.heading_motion_raw(),
        pdop_e2: pvt.pdop_raw(),
        satellites: pvt.num_satellites(),
        fix_type: pvt.fix_type_raw(),
        flags: u8::from(fix) | (u8::from(valid_utc) << 1),
        valid_flags: pvt.valid_raw(),
        itow_ms: pvt.itow(),
        utc_nanoseconds: pvt.nanosec(),
    })
}

async fn safe_idle(watchdog: &mut WatchdogHandle) -> ! {
    loop {
        watchdog.pet();
        Timer::after_secs(1).await;
    }
}
