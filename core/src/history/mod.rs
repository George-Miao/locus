//! Account history is a set of immutable edits plus sequenced uploads. Neither
//! their arrival order nor the wall clocks of two editors resolve conflicts.

mod coverage;
mod layers;
mod map;
mod shape;
mod tracks;

#[cfg(test)]
mod tests;

use serde::{Deserialize, Serialize};
use snafu::{Snafu, ensure};

pub use self::coverage::Coverage;
pub use self::layers::visible_coverage;
pub use self::map::render;
pub use self::tracks::{redact, visible_runs};
use crate::density::{self, MAX_ZOOM};
use crate::sync::{self, Origin, Stream};
use crate::{Fix, InvalidPoint, InvalidPolygon, Point, Polygon};

#[derive(Debug, Snafu)]
pub enum Error {
    #[snafu(display("invalid edit kind, identifier or fields"))]
    Edit,

    #[snafu(display("expected a valid stroke or a nonempty lasso spanning less than 180 degrees"))]
    Shape,

    #[snafu(display("edit exceeds the point, cell or scan limit"))]
    Limit,

    #[snafu(display("invalid map zoom, time range, stream or cursor"))]
    Query,

    #[snafu(display("conflicting sequence ranges within a stream"))]
    Overlap,

    #[snafu(transparent)]
    Point { source: InvalidPoint },

    #[snafu(transparent)]
    Polygon { source: InvalidPolygon },

    #[snafu(transparent)]
    Upload { source: sync::Error },

    #[snafu(transparent)]
    Density { source: density::Error },
}

#[derive(Clone, Copy, Debug, Deserialize, Eq, Hash, PartialEq, Serialize)]
pub struct Coord {
    pub lat_e7: i32,
    pub lon_e7: i32,
}

impl From<Point> for Coord {
    fn from(point: Point) -> Self {
        Self {
            lat_e7: point.lat_e7(),
            lon_e7: point.lon_e7(),
        }
    }
}

impl TryFrom<Coord> for Point {
    type Error = InvalidPoint;

    fn try_from(coord: Coord) -> Result<Self, Self::Error> {
        Point::new(coord.lat_e7, coord.lon_e7)
    }
}

/// Width is the full diameter of a round brush. Zero traces a one-cell line.
/// A filled lasso closes automatically and ignores the brush width.
#[derive(Clone, Debug, Deserialize, PartialEq, Serialize)]
pub struct Shape {
    pub points: Vec<Coord>,
    pub width_m: f64,
    pub fill: bool,
}

#[derive(Clone, Debug, Deserialize, PartialEq, Serialize)]
pub struct Edit {
    pub id: String,
    pub kind: String,
    pub at: i64,

    /// Erases and deletions observed before submitting this addition.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub seen: Vec<String>,

    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub shapes: Vec<Shape>,

    #[serde(skip_serializing_if = "Option::is_none")]
    pub start: Option<i64>,

    #[serde(skip_serializing_if = "Option::is_none")]
    pub end: Option<i64>,

    #[serde(skip_serializing_if = "Option::is_none")]
    pub target: Option<String>,

    #[serde(skip_serializing_if = "Option::is_none")]
    pub stream: Option<String>,

    #[serde(skip_serializing_if = "Option::is_none")]
    pub import: Option<i64>,
}

fn hex(byte: u8) -> bool {
    byte.is_ascii_digit() || matches!(byte, b'a'..=b'f')
}

fn uuid(id: &str) -> bool {
    id.len() == 36
        && id.bytes().enumerate().all(|(i, byte)| {
            if matches!(i, 8 | 13 | 18 | 23) {
                byte == b'-'
            } else {
                hex(byte)
            }
        })
}

fn stream(id: &str) -> Option<Stream> {
    if id.len() != 32 || !id.bytes().all(hex) {
        return None;
    }
    Some(Stream(u128::from_str_radix(id, 16).ok()?.to_be_bytes()))
}

fn ordered(start: Option<i64>, end: Option<i64>) -> bool {
    !matches!((start, end), (Some(a), Some(b)) if a >= b)
}

impl Edit {
    fn origin(&self) -> Option<Origin> {
        Some(Origin {
            stream: stream(self.stream.as_deref()?)?,
            import: Some(u64::try_from(self.import.filter(|&i| i > 0)?).ok()?),
        })
    }

    fn all_time(&self) -> bool {
        self.start.is_none() && self.end.is_none()
    }

    fn check(&self) -> Result<(), Error> {
        let kind = self.kind.as_str();
        if !uuid(&self.id)
            || self.seen.iter().any(|id| !uuid(id) || *id == self.id)
            || (!self.seen.is_empty() && !matches!(kind, "paint" | "import"))
            || (!self.all_time() && kind != "delete")
            || !ordered(self.start, self.end)
            || (kind != "undo" && self.target.is_some())
            || (!matches!(kind, "import" | "remove")
                && (self.stream.is_some() || self.import.is_some()))
        {
            return EditSnafu.fail();
        }
        let valid = match kind {
            "paint" | "erase" => !self.shapes.is_empty(),
            "import" => self.origin().is_some(),
            "delete" => true,
            "remove" => self.shapes.is_empty() && self.origin().is_some(),
            "undo" => {
                self.shapes.is_empty()
                    && self
                        .target
                        .as_deref()
                        .is_some_and(|id| uuid(id) && id != self.id)
            }
            _ => false,
        };
        ensure!(valid, EditSnafu);
        shape::check(&self.shapes)
    }

    /// Check the wire contract and raster budget before accepting an edit.
    pub fn validate(&self) -> Result<(), Error> {
        self.check()?;
        shape::raster(&self.shapes)?;
        Ok(())
    }

    /// Permanent rules only. Reversible erasures never change raw history.
    pub fn rejects(&self, origin: Origin, fix: &Fix) -> bool {
        match self.kind.as_str() {
            "remove" => self.origin() == Some(origin),
            "delete" => {
                self.applies(fix.time_ms)
                    && (self.shapes.is_empty() || self.shapes.iter().any(|s| s.contains(fix.point)))
            }
            _ => false,
        }
    }

    fn applies(&self, time: i64) -> bool {
        if self.all_time() {
            time <= self.at
        } else {
            self.start.is_none_or(|start| time >= start) && self.end.is_none_or(|end| time < end)
        }
    }

    // The interval can be wholly between two observations. Only test the
    // portion of the short arc whose timestamps the deletion actually covers.
    fn crosses(&self, a: &Fix, b: &Fix) -> bool {
        let start = self.start.map_or(a.time_ms, |t| t.max(a.time_ms));
        let end = if self.all_time() {
            self.at.min(b.time_ms)
        } else {
            if self.end.is_some_and(|end| end <= start) {
                return false;
            }
            self.end.map_or(b.time_ms, |end| (end - 1).min(b.time_ms))
        };
        if start > end {
            return false;
        }
        if self.shapes.is_empty() {
            return true;
        }
        let duration = b.time_ms.abs_diff(a.time_ms) as f64;
        let (start, end) = if duration == 0.0 {
            (0.0, 1.0)
        } else {
            (
                start.abs_diff(a.time_ms) as f64 / duration,
                end.abs_diff(a.time_ms) as f64 / duration,
            )
        };
        self.shapes
            .iter()
            .any(|s| s.crosses(a.point, b.point, start, end))
    }
}

#[derive(Clone, Debug, Default, Deserialize, Eq, PartialEq, Serialize)]
pub struct Query {
    #[serde(default)]
    pub vertices: Vec<Coord>,

    pub zoom: u8,
    pub start: Option<i64>,
    pub end: Option<i64>,

    #[serde(default)]
    pub streams: Vec<String>,

    #[serde(default)]
    pub raw: bool,

    #[serde(default)]
    pub after: i64,

    pub revision: Option<i64>,
}

impl Query {
    fn check(&self) -> Result<(), Error> {
        if self.zoom > MAX_ZOOM
            || !ordered(self.start, self.end)
            || self.after < 0
            || self.revision.is_some_and(|n| n < 0)
            || self.streams.iter().any(|id| stream(id).is_none())
        {
            return QuerySnafu.fail();
        }
        Ok(())
    }

    /// Validate a map request before loading its history.
    pub fn validate(&self) -> Result<(), Error> {
        self.viewport().map(|_| ())
    }

    fn viewport(&self) -> Result<Option<Polygon>, Error> {
        if self.vertices.is_empty() {
            self.check()?;
            Ok(None)
        } else {
            self.polygon().map(Some)
        }
    }

    /// Search requires a polygon. Only the map accepts a world view.
    pub fn polygon(&self) -> Result<Polygon, Error> {
        self.check()?;
        if self.vertices.len() > 257 {
            return Err(InvalidPolygon.into());
        }
        let points = self
            .vertices
            .iter()
            .copied()
            .map(Point::try_from)
            .collect::<Result<Vec<_>, _>>()?;
        Ok(Polygon::new(&points)?)
    }

    fn overlaps(&self, first: i64, last: i64) -> bool {
        self.start.is_none_or(|start| start <= last) && self.end.is_none_or(|end| end > first)
    }
}

/// A raw sample has count zero. A single visit omits the count on the wire.
#[derive(Clone, Copy, Debug, Deserialize, Eq, Ord, PartialEq, PartialOrd, Serialize)]
pub struct Dot {
    pub lat_e7: i32,
    pub lon_e7: i32,

    #[serde(default = "one", skip_serializing_if = "singleton")]
    pub count: u64,
}

fn one() -> u64 {
    1
}

fn singleton(count: &u64) -> bool {
    *count == 1
}

impl Dot {
    fn new(point: Point, count: u64) -> Self {
        Self {
            lat_e7: point.lat_e7(),
            lon_e7: point.lon_e7(),
            count,
        }
    }
}

/// Return exactly the cells a coverage operation would touch, without saving
/// it.
pub fn preview(shapes: &[Shape]) -> Result<Vec<Coord>, Error> {
    shape::check(shapes)?;
    Ok(layers::centers(shape::raster(shapes)?))
}
