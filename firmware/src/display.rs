//! Waveshare 2.13-inch e-Paper V4 status display.
//!
//! The logical canvas is 250 by 122 pixels in landscape orientation. Controller
//! RAM is 122 by 250 pixels. Logical images rotate 90 degrees counter-clockwise,
//! as in Waveshare's V4 reference driver. Set bits are white; clear bits are black.

use core::fmt::{self, Write};

use heapless::String;

pub const LOGICAL_WIDTH: usize = 250;
pub const LOGICAL_HEIGHT: usize = 122;
pub const RAW_WIDTH: usize = 122;
pub const RAW_HEIGHT: usize = 250;
pub const RAW_STRIDE: usize = RAW_WIDTH.div_ceil(8);
pub const BUFFER_LEN: usize = RAW_STRIDE * RAW_HEIGHT;
pub const LINE_LEN: usize = 24;
pub const LINE_COUNT: usize = 4;

const DRIVER_OUTPUT_CONTROL: u8 = 0x01;
const DEEP_SLEEP: u8 = 0x10;
const DATA_ENTRY_MODE: u8 = 0x11;
const SOFTWARE_RESET: u8 = 0x12;
const TEMPERATURE_SENSOR_CONTROL: u8 = 0x18;
const MASTER_ACTIVATION: u8 = 0x20;
const DISPLAY_UPDATE_CONTROL_1: u8 = 0x21;
const DISPLAY_UPDATE_CONTROL_2: u8 = 0x22;
const WRITE_RAM: u8 = 0x24;
const BORDER_WAVEFORM_CONTROL: u8 = 0x3c;
const SET_RAM_X_WINDOW: u8 = 0x44;
const SET_RAM_Y_WINDOW: u8 = 0x45;
const SET_RAM_X_COUNTER: u8 = 0x4e;
const SET_RAM_Y_COUNTER: u8 = 0x4f;
const FULL_UPDATE: u8 = 0xf7;

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum StorageState {
    Missing,
    Ready,
    Fault,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct Status {
    pub fix: bool,
    pub satellites: u8,
    pub records: u32,
    pub dropped: u32,
    pub storage: StorageState,
    pub uptime_seconds: u64,
    pub itow_ms: u32,
    pub power_ok: bool,
}

pub struct StatusText {
    lines: [String<LINE_LEN>; LINE_COUNT],
}

impl StatusText {
    pub fn render(status: Status) -> Self {
        let mut lines = core::array::from_fn(|_| String::new());
        let _ = write!(
            lines[0],
            "GNSS {} SV:{}",
            if status.fix { "FIX" } else { "SEARCH" },
            status.satellites,
        );
        let _ = write!(
            lines[1],
            "LOG:{} DROP:{}",
            status.records % 1_000_000,
            status.dropped % 10_000,
        );
        let _ = write!(
            lines[2],
            "SD:{} P:{}",
            Storage(status.storage),
            if status.power_ok { "OK" } else { "FAIL" },
        );
        let _ = write!(
            lines[3],
            "T:{} U:{}",
            (status.itow_ms / 1_000) % 100_000,
            status.uptime_seconds % 100_000,
        );
        Self { lines }
    }

    pub fn lines(&self) -> &[String<LINE_LEN>; LINE_COUNT] {
        &self.lines
    }
}

struct Storage(StorageState);

impl fmt::Display for Storage {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(match self.0 {
            StorageState::Missing => "MISSING",
            StorageState::Ready => "READY",
            StorageState::Fault => "FAULT",
        })
    }
}

pub struct FrameBuffer {
    bytes: [u8; BUFFER_LEN],
}

impl FrameBuffer {
    pub const fn new() -> Self {
        Self {
            bytes: [0xff; BUFFER_LEN],
        }
    }

    pub fn clear(&mut self) {
        self.bytes.fill(0xff);
    }

    pub fn set_pixel(&mut self, x: usize, y: usize, black: bool) -> bool {
        if x >= LOGICAL_WIDTH || y >= LOGICAL_HEIGHT {
            return false;
        }
        let raw_x = y;
        let raw_y = LOGICAL_WIDTH - 1 - x;
        let index = raw_y * RAW_STRIDE + raw_x / 8;
        let mask = 0x80 >> (raw_x % 8);
        if black {
            self.bytes[index] &= !mask;
        } else {
            self.bytes[index] |= mask;
        }
        true
    }

    pub fn draw_status(&mut self, status: Status) {
        self.clear();
        let text = StatusText::render(status);
        for (line, y) in text.lines().iter().zip([4, 33, 62, 91]) {
            self.draw_text(4, y, line.as_str(), 2);
        }
    }

    pub fn draw_text(&mut self, x: usize, y: usize, text: &str, scale: usize) {
        if scale == 0 {
            return;
        }
        let mut cursor = x;
        for byte in text.bytes() {
            let glyph = glyph(byte);
            for (column, bits) in glyph.iter().copied().enumerate() {
                for row in 0..7 {
                    if bits & (1 << row) == 0 {
                        continue;
                    }
                    for dx in 0..scale {
                        for dy in 0..scale {
                            let _ = self.set_pixel(
                                cursor + column * scale + dx,
                                y + row * scale + dy,
                                true,
                            );
                        }
                    }
                }
            }
            cursor = cursor.saturating_add(6 * scale);
            if cursor >= LOGICAL_WIDTH {
                break;
            }
        }
    }

    pub const fn as_bytes(&self) -> &[u8; BUFFER_LEN] {
        &self.bytes
    }
}

impl Default for FrameBuffer {
    fn default() -> Self {
        Self::new()
    }
}

fn glyph(byte: u8) -> [u8; 5] {
    match byte {
        b'0' => [0x3e, 0x51, 0x49, 0x45, 0x3e],
        b'1' => [0, 0x42, 0x7f, 0x40, 0],
        b'2' => [0x42, 0x61, 0x51, 0x49, 0x46],
        b'3' => [0x21, 0x41, 0x45, 0x4b, 0x31],
        b'4' => [0x18, 0x14, 0x12, 0x7f, 0x10],
        b'5' => [0x27, 0x45, 0x45, 0x45, 0x39],
        b'6' => [0x3c, 0x4a, 0x49, 0x49, 0x30],
        b'7' => [1, 0x71, 9, 5, 3],
        b'8' => [0x36, 0x49, 0x49, 0x49, 0x36],
        b'9' => [6, 0x49, 0x49, 0x29, 0x1e],
        b'A' => [0x7e, 0x11, 0x11, 0x11, 0x7e],
        b'C' => [0x3e, 0x41, 0x41, 0x41, 0x22],
        b'E' => [0x7f, 0x49, 0x49, 0x49, 0x41],
        b'F' => [0x7f, 9, 9, 9, 1],
        b'G' => [0x3e, 0x41, 0x49, 0x49, 0x7a],
        b'H' => [0x7f, 8, 8, 8, 0x7f],
        b'I' => [0, 0x41, 0x7f, 0x41, 0],
        b'K' => [0x7f, 8, 0x14, 0x22, 0x41],
        b'M' => [0x7f, 2, 0x0c, 2, 0x7f],
        b'N' => [0x7f, 4, 8, 0x10, 0x7f],
        b'O' => [0x3e, 0x41, 0x41, 0x41, 0x3e],
        b'P' => [0x7f, 9, 9, 9, 6],
        b'R' => [0x7f, 9, 0x19, 0x29, 0x46],
        b'S' => [0x46, 0x49, 0x49, 0x49, 0x31],
        b'T' => [1, 1, 0x7f, 1, 1],
        b'U' => [0x3f, 0x40, 0x40, 0x40, 0x3f],
        b'V' => [0x1f, 0x20, 0x40, 0x20, 0x1f],
        b'W' => [0x3f, 0x40, 0x38, 0x40, 0x3f],
        b'X' => [0x63, 0x14, 8, 0x14, 0x63],
        b'Y' => [7, 8, 0x70, 8, 7],
        b':' => [0, 0x36, 0x36, 0, 0],
        b'-' => [8, 8, 8, 8, 8],
        _ => [0; 5],
    }
}

#[cfg(feature = "embedded")]
pub mod v4 {
    use embassy_nrf::gpio::{Input, Output};
    use embassy_nrf::spim::{self, Spim};
    use embassy_time::{Duration, Timer, with_timeout};

    use super::*;

    pub struct Display<'d> {
        spi: Spim<'d>,
        cs: Output<'d>,
        dc: Output<'d>,
        reset: Output<'d>,
        busy: Input<'d>,
    }

    impl<'d> Display<'d> {
        pub fn new(
            spi: Spim<'d>,
            mut cs: Output<'d>,
            mut dc: Output<'d>,
            mut reset: Output<'d>,
            busy: Input<'d>,
        ) -> Self {
            cs.set_high();
            dc.set_low();
            reset.set_low();
            Self {
                spi,
                cs,
                dc,
                reset,
                busy,
            }
        }

        pub async fn init(&mut self) -> Result<(), Error> {
            self.reset.set_high();
            Timer::after_millis(20).await;
            self.reset.set_low();
            Timer::after_millis(2).await;
            self.reset.set_high();
            Timer::after_millis(20).await;
            self.wait_idle(Duration::from_secs(3)).await?;
            self.command(SOFTWARE_RESET).await?;
            // GDEY0213B74 Rev1 p31 requires 10 ms after SWRESET before BUSY check.
            Timer::after_millis(10).await;
            self.wait_idle(Duration::from_secs(3)).await?;
            self.command_data(DRIVER_OUTPUT_CONTROL, &[0xf9, 0, 0])
                .await?;
            self.command_data(DATA_ENTRY_MODE, &[0x03]).await?;
            self.command_data(SET_RAM_X_WINDOW, &[0, 0x0f]).await?;
            self.command_data(SET_RAM_Y_WINDOW, &[0, 0, 0xf9, 0])
                .await?;
            self.command_data(SET_RAM_X_COUNTER, &[0]).await?;
            self.command_data(SET_RAM_Y_COUNTER, &[0, 0]).await?;
            self.command_data(BORDER_WAVEFORM_CONTROL, &[0x05]).await?;
            self.command_data(DISPLAY_UPDATE_CONTROL_1, &[0, 0x80])
                .await?;
            self.command_data(TEMPERATURE_SENSOR_CONTROL, &[0x80])
                .await?;
            self.wait_idle(Duration::from_secs(3)).await
        }

        pub async fn start_full_refresh(&mut self, frame: &FrameBuffer) -> Result<(), Error> {
            self.command(WRITE_RAM).await?;
            self.data(frame.as_bytes()).await?;
            self.command_data(DISPLAY_UPDATE_CONTROL_2, &[FULL_UPDATE])
                .await?;
            self.command(MASTER_ACTIVATION).await
        }

        pub async fn wait_refresh(&mut self) -> Result<(), Error> {
            // Do not accept the pre-assertion low level after command 0x20 as
            // completion. Observe BUSY high, then low. Eight seconds bounds the
            // entire observation, not a claimed manufacturer assertion latency.
            // Missing even a short pulse fails closed rather than authorizing off.
            with_timeout(Duration::from_secs(8), async {
                self.busy.wait_for_high().await;
                self.busy.wait_for_low().await;
            })
            .await
            .map_err(|_| Error::BusyTimeout)
        }

        pub async fn deep_sleep(&mut self) -> Result<(), Error> {
            self.wait_idle(Duration::from_secs(8)).await?;
            let result = self.command_data(DEEP_SLEEP, &[0x01]).await;
            // Rev1 p16: BUSY remains high in Deep Sleep Mode 1; do not wait
            // for a low level after 0x10/0x01. Keep the existing settling delay.
            Timer::after_secs(2).await;
            self.safe();
            result
        }

        pub fn safe(&mut self) {
            self.cs.set_low();
            self.dc.set_low();
            self.reset.set_low();
        }

        async fn command_data(&mut self, command: u8, data: &[u8]) -> Result<(), Error> {
            self.command(command).await?;
            self.data(data).await
        }
        async fn command(&mut self, command: u8) -> Result<(), Error> {
            self.dc.set_low();
            self.cs.set_low();
            let result = self.spi.write(&[command]).await.map_err(Error::Spi);
            self.cs.set_high();
            result
        }
        async fn data(&mut self, data: &[u8]) -> Result<(), Error> {
            self.dc.set_high();
            self.cs.set_low();
            let result = self.spi.write(data).await.map_err(Error::Spi);
            self.cs.set_high();
            result
        }
        async fn wait_idle(&mut self, timeout: Duration) -> Result<(), Error> {
            if self.busy.is_low() {
                return Ok(());
            }
            with_timeout(timeout, self.busy.wait_for_low())
                .await
                .map_err(|_| Error::BusyTimeout)
        }
    }

    #[derive(Debug)]
    pub enum Error {
        Spi(spim::Error),
        BusyTimeout,
    }
}

const _: [(); 4_000] = [(); BUFFER_LEN];

#[cfg(test)]
mod tests {
    use super::*;

    fn status() -> Status {
        Status {
            fix: true,
            satellites: 17,
            records: 1_234,
            dropped: 2,
            storage: StorageState::Ready,
            itow_ms: 345_000,
            uptime_seconds: 90,
            power_ok: true,
        }
    }

    #[test]
    fn status_is_useful_and_bounded() {
        let text = StatusText::render(status());
        assert_eq!(text.lines()[0].as_str(), "GNSS FIX SV:17");
        assert_eq!(text.lines()[1].as_str(), "LOG:1234 DROP:2");
        assert_eq!(text.lines()[2].as_str(), "SD:READY P:OK");
        assert_eq!(text.lines()[3].as_str(), "T:345 U:90");
        assert!(text.lines().iter().all(|line| line.len() <= LINE_LEN));
    }

    #[test]
    fn landscape_corners_rotate_into_controller_ram() {
        let mut frame = FrameBuffer::new();
        assert!(frame.set_pixel(0, 0, true));
        assert_eq!(frame.as_bytes()[249 * RAW_STRIDE] & 0x80, 0);
        assert!(frame.set_pixel(249, 0, true));
        assert_eq!(frame.as_bytes()[0] & 0x80, 0);
        assert!(frame.set_pixel(0, 121, true));
        assert_eq!(frame.as_bytes()[249 * RAW_STRIDE + 15] & 0x40, 0);
        assert!(!frame.set_pixel(250, 0, true));
        assert!(!frame.set_pixel(0, 122, true));
    }

    #[test]
    fn status_raster_is_nonempty_and_fixed_size() {
        let mut frame = FrameBuffer::new();
        frame.draw_status(status());
        assert_eq!(frame.as_bytes().len(), 4_000);
        assert!(frame.as_bytes().iter().any(|byte| *byte != 0xff));
    }

    #[test]
    fn v4_full_update_framing_is_exact() {
        assert_eq!(
            (
                WRITE_RAM,
                DISPLAY_UPDATE_CONTROL_2,
                FULL_UPDATE,
                MASTER_ACTIVATION,
                DEEP_SLEEP
            ),
            (0x24, 0x22, 0xf7, 0x20, 0x10)
        );
    }
}
