use embassy_futures::select::{Either, Either3, select, select3};
use embassy_nrf::gpio::{Input, Output, Pull};
use embassy_nrf::wdt::WatchdogHandle;
use embassy_nrf::{Peri, peripherals};
use embassy_time::{Duration, Instant, Timer, with_timeout};

use crate::record::{PulseKind, Record};

use super::{
    BUTTON_ASLEEP, BUTTON_SHUTDOWN, POWER_COMMAND, PULSE_ASLEEP, PULSE_SHUTDOWN, PowerCommand,
    next_sequence, try_log,
};

#[embassy_executor::task]
pub(super) async fn pps_task(
    mut pin: Peri<'static, peripherals::P0_11>,
    mut watchdog: WatchdogHandle,
) {
    let mut pps = Input::new(pin.reborrow(), Pull::None);
    loop {
        match select3(
            PULSE_SHUTDOWN.wait(),
            pps.wait_for_rising_edge(),
            Timer::after_secs(1),
        )
        .await
        {
            Either3::First(_) => {
                drop(pps);
                Input::new(pin, Pull::None).persist();
                PULSE_ASLEEP.signal(());
                safe_idle(&mut watchdog).await;
            }
            Either3::Second(_) => {
                let edge_us = Instant::now().as_micros();
                try_log(Record::pulse(next_sequence(), edge_us, PulseKind::Pps));
            }
            Either3::Third(_) => {}
        }
        watchdog.pet();
    }
}

#[embassy_executor::task]
pub(super) async fn button_task(
    mut button: Input<'static>,
    mut event: Output<'static>,
    mut watchdog: WatchdogHandle,
) {
    event.set_low();
    loop {
        match select3(
            BUTTON_SHUTDOWN.wait(),
            button.wait_for_low(),
            Timer::after_secs(1),
        )
        .await
        {
            Either3::First(_) => {
                button_idle(&mut event, &mut watchdog).await;
            }
            Either3::Second(_) => {}
            Either3::Third(_) => {
                watchdog.pet();
                continue;
            }
        }

        if matches!(
            select(BUTTON_SHUTDOWN.wait(), Timer::after_millis(30)).await,
            Either::First(_)
        ) {
            button_idle(&mut event, &mut watchdog).await;
        }
        if button.is_high() {
            continue;
        }

        // This is the debounced press edge. Preserve its time before classifying
        // the press and before any channel operation or EXTINT pulse delay.
        let pressed_us = Instant::now().as_micros();
        match select(
            BUTTON_SHUTDOWN.wait(),
            with_timeout(Duration::from_secs(2), button.wait_for_high()),
        )
        .await
        {
            Either::First(_) => {
                button_idle(&mut event, &mut watchdog).await;
            }
            Either::Second(Err(_)) => {
                POWER_COMMAND.signal(PowerCommand::Shutdown);
                defmt::info!("long button press requested shutdown");
                button_idle(&mut event, &mut watchdog).await;
            }
            Either::Second(Ok(_)) => {
                event.set_high();
                if matches!(
                    select(BUTTON_SHUTDOWN.wait(), Timer::after_millis(10)).await,
                    Either::First(_)
                ) {
                    button_idle(&mut event, &mut watchdog).await;
                }
                event.set_low();
                try_log(Record::pulse(
                    next_sequence(),
                    pressed_us,
                    PulseKind::UserEvent,
                ));
            }
        }
        watchdog.pet();
    }
}

async fn button_idle(event: &mut Output<'_>, watchdog: &mut WatchdogHandle) -> ! {
    event.set_low();
    BUTTON_ASLEEP.signal(());
    safe_idle(watchdog).await
}

async fn safe_idle(watchdog: &mut WatchdogHandle) -> ! {
    loop {
        watchdog.pet();
        Timer::after_secs(1).await;
    }
}
