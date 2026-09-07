use core::sync::atomic::Ordering;

use embassy_futures::select::{Either3, select3};
use embassy_nrf::gpio::Input;
use embassy_nrf::twim::Twim;
use embassy_nrf::wdt::WatchdogHandle;
use embassy_time::{Duration, Timer, with_timeout};

use crate::power::npm1300::{Npm1300, POF_VSYS_MV};

use crate::power::{Event, State};

use super::{
    BOOT, BUTTON_ASLEEP, BUTTON_SHUTDOWN, Boot, DISPLAY_ASLEEP, DISPLAY_SHUTDOWN,
    GNSS_ASLEEP, GNSS_SHUTDOWN, POWER_COMMAND, POWER_OK, PULSE_SHUTDOWN,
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

    if pmic.prepare().await.is_err() {
        let _ = state.next(Event::Error);
        BOOT.signal(Boot::Fault);
        defmt::error!("nPM1300 register preparation failed");
        safe_idle(&mut watchdog).await;
    }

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

    // POF is active-low and PMIC_INT has an external pull-up. The 1 s ADC check
    // remains an independent fallback.
    loop {
        match select3(
            warning.wait_for_falling_edge(),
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
            Either3::Third(_) => match pmic.vsys_mv().await {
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
            },
        }
    }

    state = state.next(Event::Warning).unwrap_or(State::Fault);
    POWER_OK.store(false, Ordering::Relaxed);
    GNSS_SHUTDOWN.signal(());
    PULSE_SHUTDOWN.signal(());
    BUTTON_SHUTDOWN.signal(());
    DISPLAY_SHUTDOWN.signal(());
    STORAGE_SHUTDOWN.signal(());
    state = state.next(Event::FlushStarted).unwrap_or(State::Fault);

    if with_timeout(Duration::from_millis(3_000), async {
        GNSS_ASLEEP.wait().await;
        BUTTON_ASLEEP.wait().await;
        STORAGE_FLUSHED.wait().await;
        DISPLAY_ASLEEP.wait().await;
    })
    .await
    .is_err()
    {
        defmt::error!("shutdown flush or display sleep deadline expired");
    }

    if pmic.disable_peripherals().await.is_err() {
        state = state.next(Event::Error).unwrap_or(State::Fault);
        defmt::error!("failed to disable VPERIPH");
    } else {
        state = state.next(Event::FlushComplete).unwrap_or(State::Fault);
        defmt::info!("VPERIPH disabled after SD flush and display sleep; state={:?}", state as u8);
    }
    if state == State::Safe {
        match pmic.enter_ship().await {
            Ok(()) => defmt::info!("nPM1300 Ship mode requested"),
            Err(_) => defmt::error!("nPM1300 Ship mode request failed"),
        }
    }

    safe_idle(&mut watchdog).await;
}

async fn safe_idle(watchdog: &mut WatchdogHandle) -> ! {
    loop {
        watchdog.pet();
        Timer::after_secs(1).await;
    }
}
