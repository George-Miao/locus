//! Production task graph for the nRF52840 logger.

mod display;
mod gnss;
mod power;
mod pulse;
mod storage;

use core::sync::atomic::{AtomicBool, AtomicU8, AtomicU32, Ordering};

use embassy_executor::Spawner;
use embassy_nrf::config::{Config, HfclkSource, LfclkSource};
use embassy_nrf::gpio::{Input, Level, Output, OutputDrive, Pull};
use embassy_nrf::spim;
use embassy_nrf::twim::{self, Twim};
use embassy_nrf::uarte;
use embassy_nrf::wdt::{Config as WatchdogConfig, HaltConfig, Watchdog};
use embassy_nrf::{bind_interrupts, peripherals};
use embassy_sync::blocking_mutex::raw::CriticalSectionRawMutex;
use embassy_sync::channel::Channel;
use embassy_sync::signal::Signal;
use static_cell::ConstStaticCell;

use crate::record::Record;

bind_interrupts!(struct Irqs {
    TWISPI0 => twim::InterruptHandler<peripherals::TWISPI0>;
    UARTE1 => uarte::InterruptHandler<peripherals::UARTE1>;
    SPI2 => spim::InterruptHandler<peripherals::SPI2>;
    SPIM3 => spim::InterruptHandler<peripherals::SPI3>;
});

pub(super) static LOGS: Channel<CriticalSectionRawMutex, Record, 8> = Channel::new();
pub(super) static BOOT: Signal<CriticalSectionRawMutex, Boot> = Signal::new();
pub(super) static POWER_COMMAND: Signal<CriticalSectionRawMutex, PowerCommand> = Signal::new();
pub(super) static GNSS_SHUTDOWN: Signal<CriticalSectionRawMutex, ()> = Signal::new();
pub(super) static GNSS_ASLEEP: Signal<CriticalSectionRawMutex, ()> = Signal::new();
pub(super) static PULSE_SHUTDOWN: Signal<CriticalSectionRawMutex, ()> = Signal::new();
pub(super) static BUTTON_SHUTDOWN: Signal<CriticalSectionRawMutex, ()> = Signal::new();
pub(super) static BUTTON_ASLEEP: Signal<CriticalSectionRawMutex, ()> = Signal::new();
pub(super) static STORAGE_SHUTDOWN: Signal<CriticalSectionRawMutex, ()> = Signal::new();
pub(super) static DISPLAY_SHUTDOWN: Signal<CriticalSectionRawMutex, ()> = Signal::new();
pub(super) static DISPLAY_ASLEEP: Signal<CriticalSectionRawMutex, ()> = Signal::new();
pub(super) static STORAGE_FLUSHED: Signal<CriticalSectionRawMutex, ()> = Signal::new();

pub(super) static SEQUENCE: AtomicU32 = AtomicU32::new(0);
pub(super) static FIX: AtomicBool = AtomicBool::new(false);
pub(super) static POWER_OK: AtomicBool = AtomicBool::new(true);
pub(super) static ITOW_MS: AtomicU32 = AtomicU32::new(0);
pub(super) static SATELLITES: AtomicU8 = AtomicU8::new(0);
pub(super) static WRITTEN: AtomicU32 = AtomicU32::new(0);
pub(super) static DROPPED: AtomicU32 = AtomicU32::new(0);
pub(super) static PRODUCER_DROPS: AtomicU32 = AtomicU32::new(0);
pub(super) static STORAGE_STATE: AtomicU8 = AtomicU8::new(0);

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub(super) enum Boot {
    Ready,
    Fault,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub(super) enum PowerCommand {
    Shutdown,
}

pub(super) fn next_sequence() -> u32 {
    SEQUENCE.fetch_add(1, Ordering::Relaxed)
}

pub(super) fn try_log(record: Record) {
    if LOGS.try_send(record).is_err() {
        PRODUCER_DROPS.fetch_add(1, Ordering::Relaxed);
        DROPPED.fetch_add(1, Ordering::Relaxed);
    }
}

pub(super) fn take_producer_drops() -> u32 {
    PRODUCER_DROPS.swap(0, Ordering::Relaxed)
}

/// Initializes safe pin states, then starts all bounded tasks.
pub async fn run(spawner: Spawner) -> ! {
    defmt::info!("GNSS logger boot");

    let mut config = Config::default();
    config.hfclk_source = HfclkSource::ExternalXtal;
    config.lfclk_source = LfclkSource::ExternalXtal;
    config.dcdc.reg0 = false;
    config.dcdc.reg0_voltage = None;
    config.dcdc.reg1 = true;
    let p = embassy_nrf::init(config);
    defmt::info!("external HFXO/LFXO and REG1 DC/DC enabled; REG0 DC/DC disabled");

    // External controls are inactive before their peripheral drivers start.
    let gnss_reset = Output::new(p.P0_15, Level::Low, OutputDrive::Standard);
    let gnss_event = Output::new(p.P0_12, Level::Low, OutputDrive::Standard);
    let sd_cs = Output::new(p.P0_24, Level::High, OutputDrive::Standard);
    let epd_cs = Output::new(p.P0_23, Level::High, OutputDrive::Standard);
    let epd_dc = Output::new(p.P0_16, Level::Low, OutputDrive::Standard);
    let epd_reset = Output::new(p.P0_13, Level::Low, OutputDrive::Standard);

    static I2C_RAM: ConstStaticCell<[u8; 16]> = ConstStaticCell::new([0; 16]);
    let i2c = Twim::new(
        p.TWISPI0,
        Irqs,
        p.P0_26,
        p.P0_27,
        twim::Config::default(),
        I2C_RAM.take(),
    );
    let pmic_warning = Input::new(p.P0_28, Pull::None);

    let mut watchdog_config = WatchdogConfig::default();
    watchdog_config.timeout_ticks = 32768 * 16;
    watchdog_config.action_during_debug_halt = HaltConfig::Pause;
    let (
        watchdog,
        [
            power_wdt,
            gnss_wdt,
            pps_wdt,
            button_wdt,
            storage_wdt,
            display_wdt,
        ],
    ) = match Watchdog::try_new::<_, 6>(p.WDT, watchdog_config) {
        Ok(parts) => parts,
        Err(_) => {
            defmt::error!("watchdog already active with incompatible configuration");
            loop {
                cortex_m::asm::wfi();
            }
        }
    };

    if power::task(i2c, pmic_warning, power_wdt)
        .map(|task| spawner.spawn(task))
        .is_err()
    {
        defmt::error!("power task spawn failed");
        loop {
            cortex_m::asm::wfi();
        }
    }
    match BOOT.wait().await {
        Boot::Ready => defmt::info!("VPERIPH enabled and verified"),
        Boot::Fault => {
            defmt::error!("PMIC startup failed; VPERIPH remains disabled");
            loop {
                cortex_m::asm::wfi();
            }
        }
    }

    let mut uart_config = uarte::Config::default();
    uart_config.baudrate = uarte::Baudrate::Baud38400;
    uart_config.parity = uarte::Parity::Excluded;
    // UARTE constructor order is RXD, TXD. DAN TXD is P0.08 and DAN RXD is P0.06.
    let uart = uarte::Uarte::new(p.UARTE1, p.P0_08, p.P0_06, Irqs, uart_config);

    let pps = Input::new(p.P0_11, Pull::None);
    let button = Input::new(p.P1_11, Pull::Up);

    let mut sd_config = spim::Config::default();
    // Keep the bus inside the SD power-up limit. The logger rate does not need a faster clock.
    sd_config.frequency = spim::Frequency::K250;
    sd_config.mode = spim::MODE_0;
    let sd_spi = spim::Spim::new(p.SPI3, Irqs, p.P0_19, p.P0_22, p.P0_20, sd_config);
    let sd_detect = Input::new(p.P0_25, Pull::None);

    let mut epd_config = spim::Config::default();
    epd_config.frequency = spim::Frequency::M2;
    epd_config.mode = spim::MODE_0;
    let epd_spi = spim::Spim::new_txonly(p.SPI2, Irqs, p.P0_17, p.P0_21, epd_config);
    let epd_busy = Input::new(p.P0_14, Pull::None);

    if gnss::task(uart, gnss_reset, gnss_wdt)
        .map(|task| spawner.spawn(task))
        .is_err()
        || pulse::pps_task(pps, pps_wdt)
            .map(|task| spawner.spawn(task))
            .is_err()
        || pulse::button_task(button, gnss_event, button_wdt)
            .map(|task| spawner.spawn(task))
            .is_err()
        || storage::task(sd_spi, sd_cs, sd_detect, storage_wdt)
            .map(|task| spawner.spawn(task))
            .is_err()
        || display::task(epd_spi, epd_cs, epd_dc, epd_reset, epd_busy, display_wdt)
            .map(|task| spawner.spawn(task))
            .is_err()
    {
        defmt::error!("peripheral task spawn failed; watchdog will restart");
        loop {
            cortex_m::asm::wfi();
        }
    }

    // Keep the watchdog peripheral and executor main future alive.
    let _watchdog = watchdog;
    loop {
        embassy_time::Timer::after_secs(60).await;
        defmt::trace!("supervisor alive");
    }
}
