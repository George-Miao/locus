use core::pin::pin;
use core::sync::atomic::Ordering;

use embassy_futures::select::{Either, select};
use embassy_nrf::gpio::{Input, Output, Pull};
use embassy_nrf::spim::Spim;
use embassy_nrf::wdt::WatchdogHandle;
use embassy_nrf::{Peri, peripherals};
use embassy_time::{Instant, Timer};

use crate::display::v4::Display;
use crate::display::{FrameBuffer, Status, StorageState};
use crate::power::ShutdownError;

use super::{
    DISPLAY_ASLEEP, DISPLAY_SHUTDOWN, DROPPED, FIX, ITOW_MS, POWER_OK, SATELLITES, STORAGE_STATE,
    WRITTEN,
};

#[embassy_executor::task]
pub(super) async fn task(
    spi: Spim<'static>,
    cs: Output<'static>,
    dc: Output<'static>,
    reset: Output<'static>,
    mut busy_pin: Peri<'static, peripherals::P0_14>,
    mut watchdog: WatchdogHandle,
) {
    let busy = Input::new(busy_pin.reborrow(), Pull::None);
    let mut display = Display::new(spi, cs, dc, reset, busy);
    // Poll one retained future: a watchdog heartbeat must not cancel SPI or a
    // waveform. This also covers the 60 s update interval with a 16 s watchdog.
    let result = {
        let mut work = pin!(run(&mut display));
        loop {
            match select(work.as_mut(), Timer::after_secs(1)).await {
                Either::First(result) => break result,
                Either::Second(_) => watchdog.pet(),
            }
        }
    };
    display.safe();
    drop(display);
    Input::new(busy_pin, Pull::None).persist();
    DISPLAY_ASLEEP.signal(result);
    loop {
        watchdog.pet();
        Timer::after_secs(1).await;
    }
}

async fn run(display: &mut Display<'_>) -> Result<(), ShutdownError> {
    let mut frame = FrameBuffer::new();
    let mut failure = display.init().await.err().map(|_| ShutdownError::Display);
    if failure.is_none() {
        failure = refresh(display, &mut frame).await.err();
    }
    loop {
        match select(DISPLAY_SHUTDOWN.wait(), Timer::after_secs(60)).await {
            Either::First(_) => {
                // Finish every active transfer/waveform before observing shutdown.
                // An earlier waveform/init failure is never converted to success.
                let sleep = display
                    .deep_sleep()
                    .await
                    .map_err(|_| ShutdownError::Display);
                return failure.map_or(sleep, Err);
            }
            Either::Second(_) if failure.is_none() => {
                failure = refresh(display, &mut frame).await.err();
                if failure.is_some() {
                    defmt::error!("e-paper refresh failed; shutdown will retain VPERIPH");
                }
            }
            Either::Second(_) => {}
        }
    }
}

async fn refresh(display: &mut Display<'_>, frame: &mut FrameBuffer) -> Result<(), ShutdownError> {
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
    display
        .start_full_refresh(frame)
        .await
        .map_err(|_| ShutdownError::Display)?;
    display
        .wait_refresh()
        .await
        .map_err(|_| ShutdownError::Display)
}
