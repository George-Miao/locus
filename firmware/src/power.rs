//! nPM1300 power sequencing and state transitions.
//!
//! The board keeps V3V3 available from nPM1300 BUCK2. A TPS628502 converts VSYS
//! to nominal 3.014 V VPERIPH. Its active-high enable is connected to nPM1300
//! GPIO1 and has an external pull-down. GPIO1 is first forced low and only raised
//! when loaded VSYS is at least 3.6 V. Runtime shutdown starts at 3.4 V, above the
//! converter's 2.7 V input minimum. Firmware never enables BUCK1.

use core::fmt;

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum State {
    Starting,
    Ready,
    PowerFail,
    Draining,
    Sleeping,
    OffReady,
    Safe,
    Fault,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Event {
    RailsVerified,
    Warning,
    ProducersStopped,
    StorageStopped(Result<(), ShutdownError>),
    DisplayStopped(Result<(), ShutdownError>),
    RailDisabled,
    Error,
}

impl State {
    pub const fn next(self, event: Event) -> Result<Self, TransitionError> {
        match (self, event) {
            (Self::Starting, Event::RailsVerified) => Ok(Self::Ready),
            (Self::Starting | Self::Ready, Event::Warning) => Ok(Self::PowerFail),
            (Self::PowerFail, Event::ProducersStopped) => Ok(Self::Draining),
            (Self::Draining, Event::StorageStopped(Ok(()))) => Ok(Self::Sleeping),
            (Self::Sleeping, Event::DisplayStopped(Ok(()))) => Ok(Self::OffReady),
            (Self::OffReady, Event::RailDisabled) => Ok(Self::Safe),
            (Self::Draining, Event::StorageStopped(Err(_)))
            | (Self::Sleeping, Event::DisplayStopped(Err(_))) => Ok(Self::Fault),
            (_, Event::Error) => Ok(Self::Fault),
            _ => Err(TransitionError { state: self, event }),
        }
    }
}

/// A shutdown fault retains VPERIPH; it is not an acknowledgement of safe power-off.
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum ShutdownError {
    StorageUnavailable,
    StorageWrite,
    StorageFlush,
    StorageClose,
    Display,
    Deadline,
    RailControl,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct TransitionError {
    pub state: State,
    pub event: Event,
}

impl fmt::Display for TransitionError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(
            f,
            "invalid power transition {:?} + {:?}",
            self.state, self.event
        )
    }
}

impl core::error::Error for TransitionError {}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum UsbSource {
    Disconnected,
    DefaultUsb,
    TypeC1A5,
    TypeC3A,
    Invalid,
}

impl UsbSource {
    pub const fn from_detect_status(status: u8) -> Self {
        let cc1 = status & 0x03;
        let cc2 = (status >> 2) & 0x03;
        let active = match (cc1, cc2) {
            (0, 0) => return Self::Disconnected,
            (value, 0) | (0, value) => value,
            _ => return Self::Invalid,
        };
        match active {
            1 => Self::DefaultUsb,
            2 => Self::TypeC1A5,
            3 => Self::TypeC3A,
            _ => Self::Invalid,
        }
    }

    #[cfg(any(feature = "embedded", test))]
    const fn with_vbus_present(present: bool, detect_status: u8) -> Self {
        if present {
            Self::from_detect_status(detect_status)
        } else {
            Self::Disconnected
        }
    }

    pub const fn limit_ma(self) -> u16 {
        match self {
            Self::TypeC1A5 | Self::TypeC3A => 1_500,
            Self::Disconnected | Self::DefaultUsb | Self::Invalid => 100,
        }
    }

    #[cfg(any(feature = "embedded", test))]
    const fn limit_code(self) -> u8 {
        match self.limit_ma() {
            1_500 => 15,
            _ => 1,
        }
    }
}

#[cfg(feature = "embedded")]
pub mod npm1300 {
    use embassy_time::Timer;
    use embedded_hal_async::i2c::I2c;

    use super::UsbSource;

    pub const ADDRESS: u8 = 0x6b;
    // Register bases, offsets, masks, and field values below match Nordic's
    // nPM1300 Product Specification v1.3 (March 2026), named register tables.
    pub const POF_VSYS_MV: u16 = 3_400;

    const VBUS_BASE: u8 = 0x02;
    const VBUS_UPDATE_LIMIT: u8 = 0x00;
    const VBUS_LIMIT: u8 = 0x01;
    const VBUS_STARTUP_LIMIT: u8 = 0x02;
    const USB_DETECT_STATUS: u8 = 0x05;
    const VBUS_STATUS: u8 = 0x07;
    const VBUS_PRESENT: u8 = 1;
    const USB_DEFAULT_100_MA: u8 = 1;
    const CHARGER_BASE: u8 = 0x03;
    const CHARGER_ENABLE_CLEAR: u8 = 0x05;
    const CHARGER_DISABLE_SET: u8 = 0x06;
    const CHARGER_DISABLE_CLEAR: u8 = 0x07;
    const CHARGER_ERROR_REASON: u8 = 0x36;
    const BUCK_BASE: u8 = 0x04;
    const BUCK1_ENABLE_CLEAR: u8 = 0x01;
    const BUCK_STATUS: u8 = 0x34;
    const BUCK1_POWER_GOOD: u8 = 0x04;
    const BUCK2_POWER_GOOD: u8 = 0x40;
    const ADC_BASE: u8 = 0x05;
    const ADC_NTC_SELECT: u8 = 0x0a;
    const ADC_AUTO_INTERVAL: u8 = 0x0b;
    const ADC_AUTO_UPDATE: u8 = 0x0c;
    const ADC_MEASURE_VSYS: u8 = 0x03;
    const ADC_VSYS_MSB: u8 = 0x14;
    const ADC_RESULT_LSBS: u8 = 0x15;
    const POF_BASE: u8 = 0x09;
    const POF_CONFIG: u8 = 0x00;
    const POF_ENABLE: u8 = 0x01;
    const POF_ACTIVE_HIGH: u8 = 0x02;
    const POF_VSYS_3V4: u8 = 8 << 2;
    const POF_CONFIG_3V4_ACTIVE_HIGH: u8 = POF_ENABLE | POF_ACTIVE_HIGH | POF_VSYS_3V4;
    const GPIO_BASE: u8 = 0x06;
    const GPIO0_MODE: u8 = 0x00;
    const GPIO1_MODE: u8 = 0x01;
    const GPO_POWER_LOSS_WARNING: u8 = 7;
    const GPO_LOGIC_HIGH: u8 = 8;
    const GPO_LOGIC_LOW: u8 = 9;

    /// Register driver for the board's nPM1300 configuration.
    pub struct Npm1300<I> {
        bus: I,
    }

    impl<I> Npm1300<I>
    where
        I: I2c,
    {
        pub const fn new(bus: I) -> Self {
            Self { bus }
        }

        /// Holds VPERIPH off while configuring the protected Jauch pouch pack
        /// and separate external NTC assembly.
        ///
        /// Charging remains disabled pending physical battery and NTC validation.
        pub async fn prepare(&mut self) -> Result<UsbSource, Error<I::Error>> {
            self.write(GPIO_BASE, GPIO1_MODE, GPO_LOGIC_LOW).await?;
            self.verify(GPIO_BASE, GPIO1_MODE, GPO_LOGIC_LOW).await?;

            // Clear charging and full-current-in-cool-region bits before settings.
            self.write(CHARGER_BASE, CHARGER_ENABLE_CLEAR, 3).await?;
            self.verify(CHARGER_BASE, CHARGER_ENABLE_CLEAR, 0).await?;

            // Nordic PS v1.3 GPIO "Output" requires host-disabled internal pulls.
            // GPIOPUEN[0:1]=0x0a/0x0b, GPIOPDEN[0:1]=0x0f/0x10.
            // GPIO0 is open drain with R105 (10k to V3V3): low normal, high warning.
            // GPIO1 is push-pull so EN can rise against its external pull-down.
            for (offset, value) in [
                (0x0a, 0),
                (0x0b, 0),
                (0x0f, 0),
                (0x10, 0),
                (0x14, 1),
                (0x15, 0),
            ] {
                self.write(GPIO_BASE, offset, value).await?;
                self.verify(GPIO_BASE, offset, value).await?;
            }

            // BUCK1 has no output power stage on this board. BUCK2 is the strapped
            // 3.3 V source that is already powering the MCU and I2C interface.
            self.write(BUCK_BASE, BUCK1_ENABLE_CLEAR, 1).await?;
            let bucks = self.read(BUCK_BASE, BUCK_STATUS).await?;
            let expected = BUCK2_POWER_GOOD;
            let actual = bucks & (BUCK1_POWER_GOOD | BUCK2_POWER_GOOD);
            if actual != expected {
                return Err(Error::Verify { expected, actual });
            }
            let usb = self.configure_usb_limit().await?;
            self.configure_battery().await?;

            // Nordic requires VSYS to be above the selected POF threshold before
            // POFCONFIG is changed. PS v1.3 POF section requires POFENA and
            // POFWARNPOLARITY both set. GPIO0 carries the active-high warning.
            // tPOFWAIT is only 30 ms typical before hardware disconnects VSYS.
            let vsys = self.vsys_mv().await?;
            if vsys <= POF_VSYS_MV {
                return Err(Error::VsysBelowPof(vsys));
            }
            self.write(POF_BASE, POF_CONFIG, POF_CONFIG_3V4_ACTIVE_HIGH)
                .await?;
            self.verify(POF_BASE, POF_CONFIG, POF_CONFIG_3V4_ACTIVE_HIGH)
                .await?;
            self.write(GPIO_BASE, GPIO0_MODE, GPO_POWER_LOSS_WARNING)
                .await?;
            self.verify(GPIO_BASE, GPIO0_MODE, GPO_POWER_LOSS_WARNING)
                .await?;
            Ok(usb)
        }

        pub async fn vsys_mv(&mut self) -> Result<u16, Error<I::Error>> {
            self.write(ADC_BASE, ADC_MEASURE_VSYS, 1).await?;
            Timer::after_millis(1).await;
            let msb = self.read(ADC_BASE, ADC_VSYS_MSB).await?;
            let lsbs = self.read(ADC_BASE, ADC_RESULT_LSBS).await?;
            let raw = (u32::from(msb) << 2) | u32::from((lsbs >> 6) & 0x03);
            Ok(((raw * 6_375) / 1_023) as u16)
        }

        pub async fn enable_peripherals(&mut self) -> Result<(), Error<I::Error>> {
            self.write(GPIO_BASE, GPIO1_MODE, GPO_LOGIC_HIGH).await?;
            self.verify(GPIO_BASE, GPIO1_MODE, GPO_LOGIC_HIGH).await
        }

        pub async fn disable_peripherals(&mut self) -> Result<(), Error<I::Error>> {
            self.write(GPIO_BASE, GPIO1_MODE, GPO_LOGIC_LOW).await?;
            self.verify(GPIO_BASE, GPIO1_MODE, GPO_LOGIC_LOW).await
        }

        pub async fn charger_fault(&mut self) -> Result<Option<u8>, Error<I::Error>> {
            let reason = self.read(CHARGER_BASE, CHARGER_ERROR_REASON).await?;
            Ok((reason != 0).then_some(reason))
        }

        pub async fn refresh_usb_limit(&mut self) -> Result<UsbSource, Error<I::Error>> {
            let present_before = self.read(VBUS_BASE, VBUS_STATUS).await? & VBUS_PRESENT != 0;
            let detect_status = self.read(VBUS_BASE, USB_DETECT_STATUS).await?;
            let present_after = self.read(VBUS_BASE, VBUS_STATUS).await? & VBUS_PRESENT != 0;
            let source =
                UsbSource::with_vbus_present(present_before && present_after, detect_status);
            let limit = source.limit_code();
            self.write(VBUS_BASE, VBUS_LIMIT, limit).await?;
            self.verify(VBUS_BASE, VBUS_LIMIT, limit).await?;
            self.write(VBUS_BASE, VBUS_UPDATE_LIMIT, 1).await?;
            Ok(source)
        }

        async fn configure_usb_limit(&mut self) -> Result<UsbSource, Error<I::Error>> {
            // Nordic nPM1300 PS v1.3, VBUSIN register table: keep
            // VBUSINILIMSTARTUP at code 1 (100 mA) because it becomes active
            // after each USB connection. Default USB does not distinguish
            // 100 mA from an enumerated 500 mA source, and this firmware has
            // no USB enumeration service.
            self.write(VBUS_BASE, VBUS_STARTUP_LIMIT, USB_DEFAULT_100_MA)
                .await?;
            self.verify(VBUS_BASE, VBUS_STARTUP_LIMIT, USB_DEFAULT_100_MA)
                .await?;
            // USBCDETECTSTATUS is hardware-debounced with tRDDEB = 15 ms
            // typical. GPIO1 remains low during this startup margin.
            Timer::after_millis(20).await;
            self.refresh_usb_limit().await
        }

        async fn configure_battery(&mut self) -> Result<(), Error<I::Error>> {
            // Nordic nPM1300 PS, CHARGER tables 1-4 and register tables:
            // https://docs.nordicsemi.com/r/bundle/ps_npm1300/page/chapters/charger.html
            // Jauch LP735977JH part 246524: protected 4820 mAh typical,
            // 4.2 V charge limit, 0.2 C standard and 0.5 C maximum charge.
            // Charging stays disabled even when a Type-C source permits 1.5 A.
            // This is NOT permission to charge: the pack's internal B3435 NTC
            // is not exposed, so J3 uses a separate Eaton B3380 thermistor.
            // 0x0308/09: ICHG = 4*MSB + 2*LSB = 100 mA.
            // 0x030c/0d: code 8 = 4.20 V; 0x030e: 2.9 V trickle threshold;
            // 0x030f: 10% termination (10 mA).
            // Table 3 supplies 10k B25/50=3380K ADC codes 749/658/337.
            // Cold/cool/warm/hot = 0/10/45/45 C, no warm charging region.
            // Each 10-bit threshold is MSB[9:2], LSB[1:0].
            for (offset, value) in [
                (0x08, 25),
                (0x09, 0),
                (0x0c, 8),
                (0x0d, 8),
                (0x0e, 0),
                (0x0f, 0),
                (0x10, 187),
                (0x11, 1),
                (0x12, 164),
                (0x13, 2),
                (0x14, 84),
                (0x15, 1),
                (0x16, 84),
                (0x17, 1),
                (0x3c, 1), // Also inhibit charging in the warm region.
                (0x50, 0), // Never enable low/dead-cell charging or protector recovery.
            ] {
                self.write(CHARGER_BASE, offset, value).await?;
                self.verify(CHARGER_BASE, offset, value).await?;
            }
            // No automatic recharge; never bypass thermistor monitoring.
            self.write(CHARGER_BASE, CHARGER_DISABLE_SET, 1).await?;
            self.write(CHARGER_BASE, CHARGER_DISABLE_CLEAR, 2).await?;
            self.verify(CHARGER_BASE, CHARGER_DISABLE_CLEAR, 1).await?;
            // System Monitor ADCNTCRSEL=1 selects internal 10k bias;
            // ADCAUTOTIMCONF=1 gives 4 ms die/64 ms NTC sampling when charging.
            self.write(ADC_BASE, ADC_NTC_SELECT, 1).await?;
            self.verify(ADC_BASE, ADC_NTC_SELECT, 1).await?;
            self.write(ADC_BASE, ADC_AUTO_INTERVAL, 1).await?;
            self.verify(ADC_BASE, ADC_AUTO_INTERVAL, 1).await?;
            self.write(ADC_BASE, ADC_AUTO_UPDATE, 1).await?;
            self.verify(CHARGER_BASE, CHARGER_ENABLE_CLEAR, 0).await
        }

        async fn verify(
            &mut self,
            base: u8,
            offset: u8,
            expected: u8,
        ) -> Result<(), Error<I::Error>> {
            let actual = self.read(base, offset).await?;
            if actual != expected {
                return Err(Error::Verify { expected, actual });
            }
            Ok(())
        }

        async fn write(&mut self, base: u8, offset: u8, value: u8) -> Result<(), Error<I::Error>> {
            self.bus
                .write(ADDRESS, &[base, offset, value])
                .await
                .map_err(Error::Bus)
        }

        async fn read(&mut self, base: u8, offset: u8) -> Result<u8, Error<I::Error>> {
            let mut value = [0];
            self.bus
                .write_read(ADDRESS, &[base, offset], &mut value)
                .await
                .map_err(Error::Bus)?;
            Ok(value[0])
        }
    }

    #[derive(Debug)]
    pub enum Error<E> {
        Bus(E),
        Verify { expected: u8, actual: u8 },
        VsysBelowPof(u16),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn shutdown_requires_producers_drain_sleep_and_rail_acknowledgements() {
        let mut state = State::Ready.next(Event::Warning).unwrap();
        assert!(state.next(Event::StorageStopped(Ok(()))).is_err());
        state = state.next(Event::ProducersStopped).unwrap();
        assert!(state.next(Event::DisplayStopped(Ok(()))).is_err());
        state = state.next(Event::StorageStopped(Ok(()))).unwrap();
        assert!(state.next(Event::RailDisabled).is_err());
        state = state.next(Event::DisplayStopped(Ok(()))).unwrap();
        assert_eq!(state, State::OffReady);
        assert_eq!(state.next(Event::RailDisabled), Ok(State::Safe));
    }

    #[test]
    fn failed_flush_or_sleep_cannot_authorize_rail_off() {
        for (state, event) in [
            (
                State::Draining,
                Event::StorageStopped(Err(ShutdownError::StorageFlush)),
            ),
            (
                State::Sleeping,
                Event::DisplayStopped(Err(ShutdownError::Display)),
            ),
            (State::Draining, Event::Error),
        ] {
            let fault = state.next(event).unwrap();
            assert_eq!(fault, State::Fault);
            assert!(fault.next(Event::RailDisabled).is_err());
            assert!(fault.next(Event::StorageStopped(Ok(()))).is_err());
        }
    }

    #[test]
    fn usb_source_policy_uses_only_advertised_current() {
        for (status, source, limit_ma, limit_code) in [
            (0b0000, UsbSource::Disconnected, 100, 1),
            (0b0001, UsbSource::DefaultUsb, 100, 1),
            (0b0100, UsbSource::DefaultUsb, 100, 1),
            (0b0010, UsbSource::TypeC1A5, 1_500, 15),
            (0b1000, UsbSource::TypeC1A5, 1_500, 15),
            (0b0011, UsbSource::TypeC3A, 1_500, 15),
            (0b1100, UsbSource::TypeC3A, 1_500, 15),
            (0b0101, UsbSource::Invalid, 100, 1),
            (0b1011, UsbSource::Invalid, 100, 1),
        ] {
            let detected = UsbSource::from_detect_status(status);
            assert_eq!(detected, source);
            assert_eq!(detected.limit_ma(), limit_ma);
            assert_eq!(detected.limit_code(), limit_code);
        }
    }

    #[test]
    fn stale_cc_status_cannot_raise_limit_without_vbus() {
        let source = UsbSource::with_vbus_present(false, 0b0011);
        assert_eq!(source, UsbSource::Disconnected);
        assert_eq!(source.limit_code(), 1);
    }
}
