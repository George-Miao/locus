use core::sync::atomic::Ordering;

use embassy_futures::select::{Either, select};
use embassy_nrf::gpio::{Input, Output};
use embassy_nrf::spim::Spim;
use embassy_nrf::wdt::WatchdogHandle;
use embassy_time::{Instant, Timer};

use crate::display::v4::Display;
use crate::display::{FrameBuffer, Status, StorageState};

use super::{
    DISPLAY_ASLEEP, DISPLAY_SHUTDOWN, DROPPED, FIX, ITOW_MS, POWER_OK, SATELLITES,
    STORAGE_STATE, WRITTEN,
};

#[embassy_executor::task]
pub(super) async fn task(
    spi: Spim<'static>,
    cs: Output<'static>,
    dc: Output<'static>,
    reset: Output<'static>,
    busy: Input<'static>,
    mut watchdog: WatchdogHandle,
) {
    let mut display = Display::new(spi, cs, dc, reset, busy);
    let mut frame = FrameBuffer::new();
    let mut ready = false;
    match select(DISPLAY_SHUTDOWN.wait(), display.init()).await {
        Either::First(_) => release(display, &mut watchdog).await,
        Either::Second(Ok(())) => match refresh(&mut display, &mut frame).await {
            Some(value) => ready = value,
            None => release(display, &mut watchdog).await,
        },
        Either::Second(Err(_)) => {
            display.safe();
            defmt::error!("e-paper V4 initialization failed; logging continues");
        }
    }
    watchdog.pet();

    loop {
        match select(DISPLAY_SHUTDOWN.wait(), Timer::after_secs(60)).await {
            Either::First(_) => {
                if ready && display.deep_sleep().await.is_err() {
                    defmt::warn!("e-paper deep-sleep command failed");
                } else if !ready {
                    display.safe();
                }
                release(display, &mut watchdog).await;
            }
            Either::Second(_) => {
                if !ready {
                    match select(DISPLAY_SHUTDOWN.wait(), display.init()).await {
                        Either::First(_) => release(display, &mut watchdog).await,
                        Either::Second(Ok(())) => ready = true,
                        Either::Second(Err(_)) => {
                            display.safe();
                            defmt::warn!("e-paper V4 retry failed; logging continues");
                        }
                    }
                }
                if ready {
                    match refresh(&mut display, &mut frame).await {
                        Some(true) => {}
                        Some(false) => {
                            display.safe();
                            ready = false;
                        }
                        None => release(display, &mut watchdog).await,
                    }
                }
                watchdog.pet();
            }
        }
    }
}

async fn refresh(display: &mut Display<'_>, frame: &mut FrameBuffer) -> Option<bool> {
    let storage = match STORAGE_STATE.load(Ordering::Relaxed) {
        1 => StorageState::Ready,
        2 => StorageState::Fault,
        _ => StorageState::Missing,
    };
    frame.draw_status(Status {
        fix: FIX.load(Ordering::Relaxed),
        satellites: SATELLITES.load(Ordering::Relaxed),
        records: WRITTEN.load(Ordering::Relaxed),
        dropped: DROPPED.load(Ordering::Relaxed),
        storage,
        itow_ms: ITOW_MS.load(Ordering::Relaxed),
        uptime_seconds: Instant::now().as_secs(),
        power_ok: POWER_OK.load(Ordering::Relaxed),
    });
    if display.start_full_refresh(frame).await.is_err() {
        return Some(false);
    }
    match select(DISPLAY_SHUTDOWN.wait(), display.wait_refresh()).await {
        Either::First(_) => {
            // A falling supply cannot wait for a long waveform. Reset immediately,
            // which stops the controller charge pumps before VPERIPH is removed.
            display.safe();
            defmt::warn!("e-paper refresh aborted safely for power shutdown");
            None
        }
        Either::Second(Ok(())) => {
            defmt::info!("e-paper status refreshed");
            Some(true)
        }
        Either::Second(Err(_)) => {
            defmt::error!("e-paper refresh timed out; logging continues");
            Some(false)
        }
    }
}

async fn release(mut display: Display<'_>, watchdog: &mut WatchdogHandle) -> ! {
    display.safe();
    drop(display);
    DISPLAY_ASLEEP.signal(());
    defmt::info!("e-paper asleep and interface pins released");
    safe_idle(watchdog).await
}

async fn safe_idle(watchdog: &mut WatchdogHandle) -> ! {
    loop {
        watchdog.pet();
        Timer::after_secs(1).await;
    }
}
