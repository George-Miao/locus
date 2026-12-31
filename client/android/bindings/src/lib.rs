//! Android's Kotlin boundary for offline history.

mod history;
mod journal;

use locus_core::density::{Cell, Visit};
use locus_core::{Fix, Point, Provider};

uniffi::setup_scaffolding!();

#[derive(Debug, uniffi::Record)]
pub struct Coordinates {
    lat_e7: i32,
    lon_e7: i32,
}

uniffi::custom_type!(Point, Coordinates, {
    remote,
    lower: |point| Coordinates { lat_e7: point.lat_e7(), lon_e7: point.lon_e7() },
    try_lift: |coords| Ok(Point::new(coords.lat_e7, coords.lon_e7).map_err(history::HistoryError::from)?),
});

#[uniffi::remote(Enum)]
enum Provider {
    Unknown,
    Gps,
    Fused,
    Network,
}

#[uniffi::remote(Record)]
struct Fix {
    point: Point,
    time_ms: i64,
    provider: Provider,
    altitude_mm: Option<i32>,
    speed_mm_s: Option<u32>,
    bearing_mdeg: Option<u32>,
    horizontal_mm: Option<u32>,
    vertical_mm: Option<u32>,
    speed_accuracy_mm_s: Option<u32>,
    bearing_accuracy_mdeg: Option<u32>,
}

#[uniffi::remote(Record)]
struct Cell {
    zoom: u8,
    x: u32,
    y: u32,
}

#[uniffi::remote(Record)]
struct Visit {
    cell: Cell,
    count: u64,
}
