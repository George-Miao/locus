/// WGS84 coordinates in ten-millionths of a degree.
#[derive(Clone, Copy, Debug, Eq, Hash, PartialEq, serde::Serialize)]
pub struct Point {
    pub(crate) lat_e7: i32,
    pub(crate) lon_e7: i32,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq, snafu::Snafu)]
#[snafu(display("coordinates outside WGS84 latitude or longitude limits"))]
pub struct InvalidPoint;

impl Point {
    pub const fn new(lat_e7: i32, lon_e7: i32) -> Result<Self, InvalidPoint> {
        if lat_e7.unsigned_abs() > 900_000_000 || lon_e7.unsigned_abs() > 1_800_000_000 {
            return Err(InvalidPoint);
        }
        Ok(Self { lat_e7, lon_e7 })
    }

    pub const fn lat_e7(self) -> i32 {
        self.lat_e7
    }

    pub const fn lon_e7(self) -> i32 {
        self.lon_e7
    }
}

/// Reporting provider, not an inference about sensors used by a fused fix.
#[derive(Clone, Copy, Debug, Eq, Hash, PartialEq, serde::Serialize)]
#[repr(u8)]
pub enum Provider {
    Unknown = 0,
    Gps     = 1,
    Fused   = 2,
    Network = 3,
}

impl TryFrom<u8> for Provider {
    type Error = u8;

    fn try_from(value: u8) -> Result<Self, Self::Error> {
        match value {
            0 => Ok(Self::Unknown),
            1 => Ok(Self::Gps),
            2 => Ok(Self::Fused),
            3 => Ok(Self::Network),
            other => Err(other),
        }
    }
}

/// A computed position. Times are Unix milliseconds, not identifiers or
/// ordering keys.
#[derive(Clone, Copy, Debug, Eq, PartialEq, serde::Serialize)]
pub struct Fix {
    pub point: Point,
    pub time_ms: i64,
    pub provider: Provider,
    pub altitude_mm: Option<i32>,
    pub speed_mm_s: Option<u32>,
    pub bearing_mdeg: Option<u32>,
    pub horizontal_mm: Option<u32>,
    pub vertical_mm: Option<u32>,
    pub speed_accuracy_mm_s: Option<u32>,
    pub bearing_accuracy_mdeg: Option<u32>,
}

impl Fix {
    pub const fn new(time_ms: i64, point: Point, provider: Provider) -> Self {
        Self {
            point,
            time_ms,
            provider,
            altitude_mm: None,
            speed_mm_s: None,
            bearing_mdeg: None,
            horizontal_mm: None,
            vertical_mm: None,
            speed_accuracy_mm_s: None,
            bearing_accuracy_mdeg: None,
        }
    }
}
