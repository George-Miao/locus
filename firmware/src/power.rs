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
    Flushing,
    Safe,
    Fault,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Event {
    RailsVerified,
    Warning,
    FlushStarted,
    FlushComplete,
    Error,
}

impl State {
    pub const fn next(self, event: Event) -> Result<Self, TransitionError> {
        match (self, event) {
            (Self::Starting, Event::RailsVerified) => Ok(Self::Ready),
            (Self::Starting | Self::Ready, Event::Warning) => Ok(Self::PowerFail),
            (Self::PowerFail, Event::FlushStarted) => Ok(Self::Flushing),
            (Self::Flushing, Event::FlushComplete) => Ok(Self::Safe),
            (Self::Starting | Self::Ready | Self::PowerFail | Self::Flushing, Event::Error) => {
                Ok(Self::Fault)
            }
            _ => Err(TransitionError { state: self, event }),
        }
    }
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct TransitionError {
    pub state: State,
    pub event: Event,
}

impl fmt::Display for TransitionError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "invalid power transition {:?} + {:?}", self.state, self.event)
    }
}

impl core::error::Error for TransitionError {}

#[cfg(feature = "embedded")]
pub mod npm1300 {
    use embassy_time::Timer;
    use embedded_hal_async::i2c::I2c;

    pub const ADDRESS: u8 = 0x6b;
    // Register bases, offsets, masks, and field values below match Nordic's
    // nPM1300 Product Specification v1.1 and npmx adk/npm1300.h.
    pub const POF_VSYS_MV: u16 = 3_400;

    const VBUS_BASE: u8 = 0x02;
    const VBUS_UPDATE_LIMIT: u8 = 0x00;
    const VBUS_LIMIT: u8 = 0x01;
    const VBUS_CC_STATUS: u8 = 0x05;
    const VBUS_STATUS: u8 = 0x07;
    const VBUS_PRESENT: u8 = 1;
    const USB_DEFAULT_100_MA: u8 = 1;
    const USB_NEGOTIATED_500_MA: u8 = 5;
    const CHARGER_BASE: u8 = 0x03;
    const CHARGER_ENABLE_CLEAR: u8 = 0x05;
    const CHARGER_ERROR_REASON: u8 = 0x36;
    const BUCK_BASE: u8 = 0x04;
    const BUCK1_ENABLE_CLEAR: u8 = 0x01;
    const BUCK_STATUS: u8 = 0x34;
    const BUCK1_POWER_GOOD: u8 = 0x04;
    const BUCK2_POWER_GOOD: u8 = 0x40;
    const ADC_BASE: u8 = 0x05;
    const ADC_MEASURE_VSYS: u8 = 0x03;
    const ADC_VSYS_MSB: u8 = 0x14;
    const ADC_RESULT_LSBS: u8 = 0x15;
    const POF_BASE: u8 = 0x09;
    const POF_CONFIG: u8 = 0x00;
    const POF_ENABLE: u8 = 0x01;
    const POF_ACTIVE_LOW: u8 = 0x00;
    const POF_VSYS_3V4: u8 = 8 << 2;
    const POF_CONFIG_3V4_ACTIVE_LOW: u8 = POF_ENABLE | POF_ACTIVE_LOW | POF_VSYS_3V4;
    const GPIO_BASE: u8 = 0x06;
    const GPIO0_MODE: u8 = 0x00;
    const GPIO1_MODE: u8 = 0x01;
    const GPO_POWER_LOSS_WARNING: u8 = 7;
    const GPO_LOGIC_HIGH: u8 = 8;
    const GPO_LOGIC_LOW: u8 = 9;
    const SHIP_BASE: u8 = 0x0b;
    const ENTER_SHIP_TASK: u8 = 0x02;

    /// Minimal register driver for the board's verified nPM1300 functions.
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

        /// Disables charging, then configures power control and warning outputs.
        ///
        /// A battery capacity and validated NTC curve are required before charging
        /// can be enabled. This driver deliberately does not program a charge rate.
        pub async fn prepare(&mut self) -> Result<(), Error<I::Error>> {
            self.write(GPIO_BASE, GPIO1_MODE, GPO_LOGIC_LOW).await?;
            self.verify(GPIO_BASE, GPIO1_MODE, GPO_LOGIC_LOW).await?;

            self.write(CHARGER_BASE, CHARGER_ENABLE_CLEAR, 1).await?;
            let charger = self.read(CHARGER_BASE, CHARGER_ENABLE_CLEAR).await?;
            if charger & 1 != 0 {
                return Err(Error::Verify {
                    expected: 0,
                    actual: charger & 1,
                });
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

            // Nordic requires VSYS to be above the selected POF threshold before
            // POFCONFIG is changed. GPIO0 then carries the active-low warning.
            let vsys = self.vsys_mv().await?;
            if vsys <= POF_VSYS_MV {
                return Err(Error::VsysBelowPof(vsys));
            }
            self.write(POF_BASE, POF_CONFIG, POF_CONFIG_3V4_ACTIVE_LOW)
                .await?;
            self.verify(POF_BASE, POF_CONFIG, POF_CONFIG_3V4_ACTIVE_LOW)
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

        /// Requests nPM1300 Ship mode after all volatile work is complete.
        pub async fn enter_ship(&mut self) -> Result<(), Error<I::Error>> {
            self.write(SHIP_BASE, ENTER_SHIP_TASK, 1).await
        }

        pub async fn charger_fault(&mut self) -> Result<Option<u8>, Error<I::Error>> {
            let reason = self.read(CHARGER_BASE, CHARGER_ERROR_REASON).await?;
            Ok((reason != 0).then_some(reason))
        }

        async fn configure_usb_limit(&mut self) -> Result<(), Error<I::Error>> {
            if self.read(VBUS_BASE, VBUS_STATUS).await? & VBUS_PRESENT == 0 {
                return Ok(());
            }

            let cc = self.read(VBUS_BASE, VBUS_CC_STATUS).await?;
            let source = (cc & 0x03).max((cc >> 2) & 0x03);
            let limit = if source >= 2 {
                USB_NEGOTIATED_500_MA
            } else {
                USB_DEFAULT_100_MA
            };
            self.write(VBUS_BASE, VBUS_LIMIT, limit).await?;
            self.write(VBUS_BASE, VBUS_UPDATE_LIMIT, 1).await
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

        async fn write(
            &mut self,
            base: u8,
            offset: u8,
            value: u8,
        ) -> Result<(), Error<I::Error>> {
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
    fn clean_shutdown_has_one_order() {
        let state = State::Starting.next(Event::RailsVerified).unwrap();
        let state = state.next(Event::Warning).unwrap();
        let state = state.next(Event::FlushStarted).unwrap();
        let state = state.next(Event::FlushComplete).unwrap();
        assert_eq!(state, State::Safe);
    }

    #[test]
    fn rails_cannot_become_safe_before_flush() {
        assert!(State::PowerFail.next(Event::FlushComplete).is_err());
        assert!(State::Ready.next(Event::FlushStarted).is_err());
    }

    #[test]
    fn active_failures_latch_fault() {
        for state in [
            State::Starting,
            State::Ready,
            State::PowerFail,
            State::Flushing,
        ] {
            assert_eq!(state.next(Event::Error), Ok(State::Fault));
        }
    }
}
