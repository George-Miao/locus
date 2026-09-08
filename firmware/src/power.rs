//! nPM1300 power sequencing and state transitions.
//!
//! The board keeps V3V3 available from nPM1300 BUCK2. A TPS62840 converts VSYS
//! to 3.0 V VPERIPH. Its active-high enable is connected to nPM1300 GPIO1 and has
//! an external pull-down. GPIO1 is first forced low and only raised when loaded
//! VSYS is at least 3.6 V. Runtime shutdown starts at 3.4 V, leaving dropout
//! margin above the 2.7 V peripheral minimum. Firmware never enables BUCK1.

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

#[cfg(feature = "embedded")]
pub mod npm1300 {
    use embassy_time::Timer;
    use embedded_hal_async::i2c::I2c;

    pub const ADDRESS: u8 = 0x6b;
    // Register bases, offsets, masks, and field values below match Nordic's
    // nPM1300 Product Specification v1.3 (March 2026), named register tables.
    pub const POF_VSYS_MV: u16 = 3_400;

    const VBUS_BASE: u8 = 0x02;
    const VBUS_UPDATE_LIMIT: u8 = 0x00;
    const VBUS_LIMIT: u8 = 0x01;
    const VBUS_STARTUP_LIMIT: u8 = 0x02;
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

        /// Holds VPERIPH off while configuring the bare P45B/NTC assembly.
        ///
        /// Charging remains disabled pending physical battery and NTC validation.
        pub async fn prepare(&mut self) -> Result<(), Error<I::Error>> {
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
            self.configure_usb_limit().await?;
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
                .await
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

        async fn configure_usb_limit(&mut self) -> Result<(), Error<I::Error>> {
            // Nordic SYSREG register tables: 0x0201 and 0x0202 code 1 = 100 mA.
            // Program both, even on battery, so USB reattachment remains limited.
            // No USB enumeration or automatic CC-based current escalation.
            for offset in [VBUS_LIMIT, VBUS_STARTUP_LIMIT] {
                self.write(VBUS_BASE, offset, USB_DEFAULT_100_MA).await?;
                self.verify(VBUS_BASE, offset, USB_DEFAULT_100_MA).await?;
            }
            self.write(VBUS_BASE, VBUS_UPDATE_LIMIT, 1).await
        }

        async fn configure_battery(&mut self) -> Result<(), Error<I::Error>> {
            // Nordic nPM1300 PS, CHARGER tables 1-4 and register tables:
            // https://docs.nordicsemi.com/r/bundle/ps_npm1300/page/chapters/charger.html
            // Bare Molicel P45B: 4500 mAh, 4.2 V Li-ion. Capacity is a design
            // parameter, not a PMIC register. 100 mA is about 0.022 C and also
            // bounded by the 100 mA USB limit. This is NOT permission to charge.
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
}
