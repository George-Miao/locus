use core::pin::pin;
use core::sync::atomic::Ordering;

use embassy_futures::select::{Either, Either3, select, select3};
use embassy_nrf::gpio::Input;
use embassy_nrf::twim::Twim;
use embassy_nrf::wdt::WatchdogHandle;
use embassy_time::{Duration, Timer, with_timeout};

use crate::power::npm1300::{Npm1300, POF_VSYS_MV};

use crate::power::{Event, ShutdownError, State};

use super::{
    BOOT, BUTTON_ASLEEP, BUTTON_SHUTDOWN, Boot, DISPLAY_ASLEEP, DISPLAY_SHUTDOWN, GNSS_ASLEEP,
    GNSS_SHUTDOWN, POWER_COMMAND, POWER_OK, PULSE_ASLEEP, PULSE_SHUTDOWN, SHUTDOWN_FAULT,
    STORAGE_FLUSHED, STORAGE_SHUTDOWN,
};

const STARTUP_VSYS_MV: u16 = 3_600;
const SHUTDOWN_VSYS_MV: u16 = POF_VSYS_MV;

#[embassy_executor::task]
pub(super) async fn task(
    i2c: Twim<'static>,
    mut warning: Input<'static>,
    mut watchdog: WatchdogHandle,
) {
    let mut pmic = Npm1300::new(i2c);
    let mut state = State::Starting;

    let mut usb_source = match pmic.prepare().await {
        Ok(source) => {
            defmt::info!("USB input limit {=u16} mA", source.limit_ma());
            source
        }
        Err(_) => {
            let _ = state.next(Event::Error);
            BOOT.signal(Boot::Fault);
            defmt::error!("nPM1300 register preparation failed");
            safe_idle(&mut watchdog).await;
        }
    };

    match pmic.vsys_mv().await {
        Ok(mv) if mv >= STARTUP_VSYS_MV => {
            defmt::info!("VSYS startup voltage {=u16} mV", mv);
        }
        Ok(mv) => {
            BOOT.signal(Boot::Fault);
            defmt::error!("VSYS too low to enable VPERIPH: {=u16} mV", mv);
            safe_idle(&mut watchdog).await;
        }
        Err(_) => {
            BOOT.signal(Boot::Fault);
            defmt::error!("VSYS startup measurement failed");
            safe_idle(&mut watchdog).await;
        }
    }

    Timer::after_millis(2).await;
    if pmic.enable_peripherals().await.is_err() {
        let _ = state.next(Event::Error);
        BOOT.signal(Boot::Fault);
        defmt::error!("VPERIPH enable readback failed");
        safe_idle(&mut watchdog).await;
    }
    Timer::after_millis(10).await;
    match pmic.vsys_mv().await {
        Ok(mv) if mv > SHUTDOWN_VSYS_MV => {}
        Ok(mv) => {
            let _ = pmic.disable_peripherals().await;
            BOOT.signal(Boot::Fault);
            defmt::error!("VSYS collapsed under VPERIPH load: {=u16} mV", mv);
            safe_idle(&mut watchdog).await;
        }
        Err(_) => {
            let _ = pmic.disable_peripherals().await;
            BOOT.signal(Boot::Fault);
            defmt::error!("loaded VSYS measurement failed");
            safe_idle(&mut watchdog).await;
        }
    }

    state = state.next(Event::RailsVerified).unwrap_or(State::Fault);
    BOOT.signal(Boot::Ready);
    watchdog.pet();

    // POF is active-high (PS v1.3). A level wait also catches a warning already
    // asserted before this task waits; the 1 s ADC check is independent fallback.
    loop {
        match select3(
            warning.wait_for_high(),
            POWER_COMMAND.wait(),
            Timer::after_secs(1),
        )
        .await
        {
            Either3::First(_) => {
                defmt::warn!("nPM1300 power-loss warning changed");
                break;
            }
            Either3::Second(_) => {
                defmt::info!("clean shutdown requested");
                break;
            }
            Either3::Third(_) => {
                let source = match pmic.refresh_usb_limit().await {
                    Ok(source) => source,
                    Err(_) => {
                        defmt::error!("nPM1300 USB source refresh failed");
                        break;
                    }
                };
                if source != usb_source {
                    usb_source = source;
                    defmt::info!("USB input limit changed to {=u16} mA", source.limit_ma());
                }
                match pmic.vsys_mv().await {
                    Ok(mv) if mv <= SHUTDOWN_VSYS_MV => {
                        defmt::warn!("loaded VSYS low: {=u16} mV", mv);
                        break;
                    }
                    Ok(_) => match pmic.charger_fault().await {
                        Ok(None) => watchdog.pet(),
                        Ok(Some(reason)) => {
                            defmt::error!("nPM1300 charger fault reason={=u8:02x}", reason);
                            break;
                        }
                        Err(_) => {
                            defmt::error!("nPM1300 status read failed");
                            break;
                        }
                    },
                    Err(_) => {
                        defmt::error!("nPM1300 VSYS measurement failed");
                        break;
                    }
                }
            }
        }
    }

    state = state.next(Event::Warning).unwrap_or(State::Fault);
    POWER_OK.store(false, Ordering::Relaxed);
    GNSS_SHUTDOWN.signal(());
    PULSE_SHUTDOWN.signal(());
    BUTTON_SHUTDOWN.signal(());

    // 30 s is an observation deadline, NOT a forced power cut or an energy
    // guarantee. Synchronous SD calls can block this executor and its timers.
    let result = {
        let mut shutdown = pin!(with_timeout(Duration::from_secs(30), quiesce(&mut state)));
        loop {
            match select(shutdown.as_mut(), Timer::after_secs(1)).await {
                Either::First(result) => break result.unwrap_or(Err(ShutdownError::Deadline)),
                Either::Second(_) => watchdog.pet(),
            }
        }
    };
    if let Err(error) = result {
        SHUTDOWN_FAULT.signal(error);
        defmt::error!("shutdown not acknowledged; retaining VPERIPH, no Ship request");
        safe_idle(&mut watchdog).await;
    }
    if state != State::OffReady {
        SHUTDOWN_FAULT.signal(ShutdownError::Deadline);
        safe_idle(&mut watchdog).await;
    }
    if pmic.disable_peripherals().await.is_err() {
        SHUTDOWN_FAULT.signal(ShutdownError::RailControl);
        defmt::error!("VPERIPH disable failed; rail state unknown, no Ship request");
        safe_idle(&mut watchdog).await;
    }
    state = state.next(Event::RailDisabled).unwrap_or(State::Fault);
    if state == State::Safe {
        defmt::info!(
            "VPERIPH disabled after producer, SD, display and input-state acknowledgements"
        );
    }
    // Keep BUCK2/V3V3 and the retained no-pull input states powered while
    // VPERIPH and display bias rails decay. No measured upper decay bound exists,
    // so do not request Ship mode or substitute an arbitrary discharge timer.
    // This is peripheral-off standby, not the PMIC's lowest-power Ship state.
    safe_idle(&mut watchdog).await;
}

async fn quiesce(state: &mut State) -> Result<(), ShutdownError> {
    GNSS_ASLEEP.wait().await;
    PULSE_ASLEEP.wait().await;
    BUTTON_ASLEEP.wait().await;
    *state = state.next(Event::ProducersStopped).unwrap_or(State::Fault);
    STORAGE_SHUTDOWN.signal(());
    let storage = STORAGE_FLUSHED.wait().await;
    *state = state
        .next(Event::StorageStopped(storage))
        .unwrap_or(State::Fault);
    // Sleep the display even if storage failed; failure still forbids rail-off.
    DISPLAY_SHUTDOWN.signal(());
    let display = DISPLAY_ASLEEP.wait().await;
    *state = state
        .next(Event::DisplayStopped(display))
        .unwrap_or(State::Fault);
    storage.and(display)
}

async fn safe_idle(watchdog: &mut WatchdogHandle) -> ! {
    loop {
        watchdog.pet();
        Timer::after_secs(1).await;
    }
}
