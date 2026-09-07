//! Stable binary records written to `GNSSLOG.BIN`.
//!
//! Every record is exactly 72 bytes and is little-endian. A reader can recover
//! after a torn write or corrupt sector by scanning for `GLR2`, checking version
//! 2, and validating the IEEE CRC-32 in bytes 68 through 71. Unknown record kinds
//! can be skipped by their fixed size.
//!
//! Layout: magic `0..4`, version `4`, kind `5`, fix/event `6`, flags `7`, sequence
//! `8..12`, monotonic microseconds `12..20`, packed UTC `20..28`, latitude E-7
//! `28..32`, longitude E-7 `32..36`, MSL height mm `36..40`, horizontal accuracy
//! mm `40..44`, vertical accuracy mm `44..48`, ground speed mm/s `48..52`, motion
//! heading E-5 degrees `52..56`, pDOP E-2 `56..58`, satellites `58`, raw NAV-PVT
//! validity flags `59`, receiver iTOW milliseconds `60..64`, signed UTC fractional
//! nanoseconds `64..68`, and CRC-32 `68..72`. Packed UTC is decimal
//! `YYYYMMDDhhmmss`; zero means unavailable. Pulse records use byte 6 for
//! [`PulseKind`] and leave navigation fields zero. Gap records put their
//! dropped-record count in bytes 28 through 31.
//!
//! Navigation monotonic time is the parser observation time. PPS monotonic time
//! is the GPIO edge observation time. iTOW and UTC nanoseconds preserve the
//! receiver epoch, but neither monotonic value is a hardware capture timestamp.

use core::fmt;

pub const RECORD_LEN: usize = 72;
pub const MAGIC: [u8; 4] = *b"GLR2";
pub const VERSION: u8 = 2;

#[repr(u8)]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Kind {
    Navigation = 1,
    Pulse = 2,
    Gap = 3,
}

#[repr(u8)]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum PulseKind {
    Pps = 1,
    UserEvent = 2,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct Navigation {
    pub sequence: u32,
    pub monotonic_us: u64,
    pub utc: u64,
    pub latitude_e7: i32,
    pub longitude_e7: i32,
    pub height_msl_mm: i32,
    pub horizontal_accuracy_mm: u32,
    pub vertical_accuracy_mm: u32,
    pub ground_speed_mm_s: i32,
    pub heading_e5: i32,
    pub pdop_e2: u16,
    pub satellites: u8,
    pub fix_type: u8,
    pub flags: u8,
    pub valid_flags: u8,
    pub itow_ms: u32,
    pub utc_nanoseconds: i32,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct Record([u8; RECORD_LEN]);

impl Record {
    pub fn navigation(value: Navigation) -> Self {
        let mut bytes = Self::header(Kind::Navigation, value.sequence, value.monotonic_us);
        bytes[6] = value.fix_type;
        bytes[7] = value.flags;
        put_u64(&mut bytes, 20, value.utc);
        put_i32(&mut bytes, 28, value.latitude_e7);
        put_i32(&mut bytes, 32, value.longitude_e7);
        put_i32(&mut bytes, 36, value.height_msl_mm);
        put_u32(&mut bytes, 40, value.horizontal_accuracy_mm);
        put_u32(&mut bytes, 44, value.vertical_accuracy_mm);
        put_i32(&mut bytes, 48, value.ground_speed_mm_s);
        put_i32(&mut bytes, 52, value.heading_e5);
        put_u16(&mut bytes, 56, value.pdop_e2);
        bytes[58] = value.satellites;
        bytes[59] = value.valid_flags;
        put_u32(&mut bytes, 60, value.itow_ms);
        put_i32(&mut bytes, 64, value.utc_nanoseconds);
        Self::seal(bytes)
    }

    pub fn pulse(sequence: u32, monotonic_us: u64, kind: PulseKind) -> Self {
        let mut bytes = Self::header(Kind::Pulse, sequence, monotonic_us);
        bytes[6] = kind as u8;
        Self::seal(bytes)
    }

    /// Marks records that could not be persisted while storage was unavailable.
    pub fn gap(sequence: u32, monotonic_us: u64, dropped: u32) -> Self {
        let mut bytes = Self::header(Kind::Gap, sequence, monotonic_us);
        put_u32(&mut bytes, 28, dropped);
        Self::seal(bytes)
    }

    pub const fn as_bytes(&self) -> &[u8; RECORD_LEN] {
        &self.0
    }

    pub fn decode(bytes: [u8; RECORD_LEN]) -> Result<Self, Error> {
        if bytes[..4] != MAGIC {
            return Err(Error::Magic);
        }
        if bytes[4] != VERSION {
            return Err(Error::Version(bytes[4]));
        }
        let expected = u32::from_le_bytes(bytes[68..72].try_into().unwrap_or([0; 4]));
        let actual = crc32(&bytes[..68]);
        if expected != actual {
            return Err(Error::Checksum { expected, actual });
        }
        Ok(Self(bytes))
    }

    pub const fn kind(&self) -> Option<Kind> {
        match self.0[5] {
            1 => Some(Kind::Navigation),
            2 => Some(Kind::Pulse),
            3 => Some(Kind::Gap),
            _ => None,
        }
    }

    pub fn sequence(&self) -> u32 {
        u32::from_le_bytes(self.0[8..12].try_into().unwrap_or([0; 4]))
    }

    pub fn monotonic_us(&self) -> u64 {
        u64::from_le_bytes(self.0[12..20].try_into().unwrap_or([0; 8]))
    }

    pub fn navigation_data(&self) -> Option<Navigation> {
        (self.kind() == Some(Kind::Navigation)).then(|| Navigation {
            sequence: self.sequence(),
            monotonic_us: self.monotonic_us(),
            utc: u64::from_le_bytes(self.0[20..28].try_into().unwrap_or([0; 8])),
            latitude_e7: i32::from_le_bytes(self.0[28..32].try_into().unwrap_or([0; 4])),
            longitude_e7: i32::from_le_bytes(self.0[32..36].try_into().unwrap_or([0; 4])),
            height_msl_mm: i32::from_le_bytes(self.0[36..40].try_into().unwrap_or([0; 4])),
            horizontal_accuracy_mm: u32::from_le_bytes(
                self.0[40..44].try_into().unwrap_or([0; 4]),
            ),
            vertical_accuracy_mm: u32::from_le_bytes(
                self.0[44..48].try_into().unwrap_or([0; 4]),
            ),
            ground_speed_mm_s: i32::from_le_bytes(
                self.0[48..52].try_into().unwrap_or([0; 4]),
            ),
            heading_e5: i32::from_le_bytes(self.0[52..56].try_into().unwrap_or([0; 4])),
            pdop_e2: u16::from_le_bytes(self.0[56..58].try_into().unwrap_or([0; 2])),
            satellites: self.0[58],
            fix_type: self.0[6],
            flags: self.0[7],
            valid_flags: self.0[59],
            itow_ms: u32::from_le_bytes(self.0[60..64].try_into().unwrap_or([0; 4])),
            utc_nanoseconds: i32::from_le_bytes(
                self.0[64..68].try_into().unwrap_or([0; 4]),
            ),
        })
    }

    pub const fn pulse_kind(&self) -> Option<PulseKind> {
        if !matches!(self.kind(), Some(Kind::Pulse)) {
            return None;
        }
        match self.0[6] {
            1 => Some(PulseKind::Pps),
            2 => Some(PulseKind::UserEvent),
            _ => None,
        }
    }

    pub fn dropped_count(&self) -> Option<u32> {
        (self.kind() == Some(Kind::Gap))
            .then(|| u32::from_le_bytes(self.0[28..32].try_into().unwrap_or([0; 4])))
    }

    fn header(kind: Kind, sequence: u32, monotonic_us: u64) -> [u8; RECORD_LEN] {
        let mut bytes = [0; RECORD_LEN];
        bytes[..4].copy_from_slice(&MAGIC);
        bytes[4] = VERSION;
        bytes[5] = kind as u8;
        put_u32(&mut bytes, 8, sequence);
        put_u64(&mut bytes, 12, monotonic_us);
        bytes
    }

    fn seal(mut bytes: [u8; RECORD_LEN]) -> Self {
        let crc = crc32(&bytes[..68]);
        put_u32(&mut bytes, 68, crc);
        Self(bytes)
    }
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Error {
    Magic,
    Version(u8),
    Checksum { expected: u32, actual: u32 },
}

impl fmt::Display for Error {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Magic => f.write_str("invalid record magic"),
            Self::Version(version) => write!(f, "unsupported record version {version}"),
            Self::Checksum { expected, actual } => {
                write!(f, "record CRC mismatch: expected {expected:08x}, got {actual:08x}")
            }
        }
    }
}

impl core::error::Error for Error {}

pub fn packed_utc(year: u16, month: u8, day: u8, hour: u8, minute: u8, second: u8) -> u64 {
    let parts = [
        u64::from(year),
        u64::from(month),
        u64::from(day),
        u64::from(hour),
        u64::from(minute),
        u64::from(second),
    ];
    let mut value = parts[0];
    let mut index = 1;
    while index < parts.len() {
        value = value * 100 + parts[index];
        index += 1;
    }
    value
}

pub fn crc32(bytes: &[u8]) -> u32 {
    let mut crc = !0_u32;
    for &byte in bytes {
        crc ^= u32::from(byte);
        let mut bit = 0;
        while bit < 8 {
            let mask = 0_u32.wrapping_sub(crc & 1);
            crc = (crc >> 1) ^ (0xedb8_8320 & mask);
            bit += 1;
        }
    }
    !crc
}

fn put_u16(bytes: &mut [u8; RECORD_LEN], offset: usize, value: u16) {
    bytes[offset..offset + 2].copy_from_slice(&value.to_le_bytes());
}

fn put_u32(bytes: &mut [u8; RECORD_LEN], offset: usize, value: u32) {
    bytes[offset..offset + 4].copy_from_slice(&value.to_le_bytes());
}

fn put_i32(bytes: &mut [u8; RECORD_LEN], offset: usize, value: i32) {
    bytes[offset..offset + 4].copy_from_slice(&value.to_le_bytes());
}

fn put_u64(bytes: &mut [u8; RECORD_LEN], offset: usize, value: u64) {
    bytes[offset..offset + 8].copy_from_slice(&value.to_le_bytes());
}

const _: [(); RECORD_LEN] = [(); core::mem::size_of::<Record>()];

#[cfg(test)]
mod tests {
    use super::*;

    fn navigation() -> Navigation {
        Navigation {
            sequence: 42,
            monotonic_us: 123_456,
            utc: packed_utc(2026, 9, 7, 12, 34, 56),
            latitude_e7: 515_012_345,
            longitude_e7: -1_234_567,
            height_msl_mm: 12_345,
            horizontal_accuracy_mm: 80,
            vertical_accuracy_mm: 120,
            ground_speed_mm_s: 1_500,
            heading_e5: 9_000_000,
            pdop_e2: 83,
            satellites: 19,
            fix_type: 3,
            flags: 1,
            valid_flags: 7,
            itow_ms: 345_678,
            utc_nanoseconds: -123_456_789,
        }
    }

    #[test]
    fn navigation_layout_is_stable_and_checked() {
        let record = Record::navigation(navigation());
        assert_eq!(&record.as_bytes()[..4], b"GLR2");
        assert_eq!(record.as_bytes()[4], 2);
        assert_eq!(record.as_bytes()[5], Kind::Navigation as u8);
        assert_eq!(record.sequence(), 42);
        assert_eq!(Record::decode(*record.as_bytes()), Ok(record));
        assert_eq!(record.navigation_data(), Some(navigation()));
    }

    #[test]
    fn checksum_rejects_torn_or_corrupt_record() {
        let record = Record::navigation(navigation());
        let mut bytes = *record.as_bytes();
        bytes[32] ^= 0x80;
        assert!(matches!(Record::decode(bytes), Err(Error::Checksum { .. })));
    }

    #[test]
    fn pulse_and_gap_are_self_describing() {
        let pulse = Record::pulse(1, 50, PulseKind::Pps);
        let gap = Record::gap(2, 60, 17);
        assert_eq!(pulse.kind(), Some(Kind::Pulse));
        assert_eq!(gap.kind(), Some(Kind::Gap));
    }

    #[test]
    fn utc_has_fixed_decimal_encoding() {
        assert_eq!(packed_utc(2026, 9, 7, 1, 2, 3), 20_260_907_010_203);
    }

    #[test]
    fn crc_matches_standard_check_value() {
        assert_eq!(crc32(b"123456789"), 0xcbf4_3926);
    }
}
