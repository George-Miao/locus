//! Electrical pin contract for the nRF52840-QIAA-F board.
//!
//! Names describe the signal at the connected device. For example,
//! [`GNSS_RX`] is the DAN-F10N RXD input and is therefore an MCU output.

/// One nRF GPIO identified by port and pin number.
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct Pin {
    pub port: u8,
    pub pin: u8,
}

impl Pin {
    pub const fn new(port: u8, pin: u8) -> Self {
        assert!(port <= 1);
        assert!(pin <= 31);
        Self { port, pin }
    }
}

pub const I2C_SDA: Pin = Pin::new(0, 26);
/// I2C clock on physical ball H2 (Nordic PS, aQFN73 ball assignments Table 1).
/// Ball N24 is NC on Fxx+ silicon and must never be used for this signal.
pub const I2C_SCL: Pin = Pin::new(0, 27);

/// DAN-F10N RXD. Configure this pin as the MCU UARTE TX output.
pub const GNSS_RX: Pin = Pin::new(0, 6);
/// DAN-F10N TXD. Configure this pin as the MCU UARTE RX input.
pub const GNSS_TX: Pin = Pin::new(0, 8);
pub const GNSS_PPS: Pin = Pin::new(0, 11);
/// DAN-F10N EXTINT input. Configure this pin as an MCU output.
pub const GNSS_EVENT: Pin = Pin::new(0, 12);
pub const GNSS_RESET: Pin = Pin::new(0, 15);

pub const SD_SCK: Pin = Pin::new(0, 19);
pub const SD_MOSI: Pin = Pin::new(0, 20);
pub const SD_MISO: Pin = Pin::new(0, 22);
pub const SD_CS: Pin = Pin::new(0, 24);
pub const SD_DETECT: Pin = Pin::new(0, 25);

pub const EPD_SCK: Pin = Pin::new(0, 17);
pub const EPD_MOSI: Pin = Pin::new(0, 21);
pub const EPD_CS: Pin = Pin::new(0, 23);
pub const EPD_DC: Pin = Pin::new(0, 16);
pub const EPD_RESET: Pin = Pin::new(0, 13);
pub const EPD_BUSY: Pin = Pin::new(0, 14);

pub const PMIC_INT: Pin = Pin::new(0, 28);
pub const USER_BUTTON: Pin = Pin::new(1, 11);

const ALL: [Pin; 20] = [
    I2C_SDA,
    I2C_SCL,
    GNSS_RX,
    GNSS_TX,
    GNSS_PPS,
    GNSS_EVENT,
    GNSS_RESET,
    SD_SCK,
    SD_MOSI,
    SD_MISO,
    SD_CS,
    SD_DETECT,
    EPD_SCK,
    EPD_MOSI,
    EPD_CS,
    EPD_DC,
    EPD_RESET,
    EPD_BUSY,
    PMIC_INT,
    USER_BUTTON,
];

// Fail at compile time if two assigned signals accidentally share a GPIO.
const _: () = {
    let mut a = 0;
    while a < ALL.len() {
        let mut b = a + 1;
        while b < ALL.len() {
            assert!(ALL[a].port != ALL[b].port || ALL[a].pin != ALL[b].pin);
            b += 1;
        }
        a += 1;
    }
};

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn uart_names_follow_module_direction() {
        assert_eq!(GNSS_RX, Pin::new(0, 6));
        assert_eq!(GNSS_TX, Pin::new(0, 8));
    }
}
