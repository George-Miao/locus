use serde::{Deserialize, Serialize};

use crate::Point;

/// At the equator, a level-22 cell is about 9.55 m on each side.
pub const MAX_ZOOM: u8 = 22;

// One full turn in E7 units. Scale by 2^zoom before dividing so cell boundaries
// do not depend on floating-point rounding or on the requested zoom range.
pub(crate) const TURN: i64 = 3_600_000_000;

/// A plate carrée grid starting at the north-west corner of the world.
/// `x` runs east over 2^zoom columns, `y` south over half as many rows (one
/// row at zoom zero). Width on the ground decreases with latitude. Unlike Web
/// Mercator, this grid includes the poles. Both spellings of 180° share a cell.
#[derive(Clone, Copy, Debug, Deserialize, Eq, Hash, Ord, PartialEq, PartialOrd, Serialize)]
pub struct Cell {
    pub zoom: u8,
    pub x: u32,
    pub y: u32,
}

impl Cell {
    pub(crate) fn at(point: Point, zoom: u8) -> Self {
        Self {
            zoom,
            x: ((east(point) << zoom) / TURN) as u32,
            y: ((south(point) << zoom) / TURN) as u32,
        }
    }

    pub(super) fn parent(self) -> Self {
        Self {
            zoom: self.zoom - 1,
            x: self.x >> 1,
            y: self.y >> 1,
        }
    }

    /// Returns the cell's geographic midpoint, rounded to E7 precision.
    ///
    /// # Panics
    /// Panics if the zoom or coordinates are outside the grid.
    pub fn center(self) -> Point {
        assert!(self.zoom <= MAX_ZOOM && self.x < 1 << self.zoom);
        assert!(self.y < 1 << self.zoom.saturating_sub(1));
        let midpoint = |n, z| (i64::from(n) * TURN + TURN / 2) >> z;
        Point {
            lat_e7: (TURN / 4 - midpoint(self.y, self.zoom.max(1))) as i32,
            lon_e7: (midpoint(self.x, self.zoom) - TURN / 2) as i32,
        }
    }
}

fn east(point: Point) -> i64 {
    (i64::from(point.lon_e7) + TURN / 2) % TURN
}

fn south(point: Point) -> i64 {
    // The last row includes its southern boundary.
    (TURN / 4 - i64::from(point.lat_e7)).min(TURN / 2 - 1)
}

fn longitude_delta(a: Point, b: Point) -> i64 {
    (i64::from(b.lon_e7) - i64::from(a.lon_e7) + TURN / 2).rem_euclid(TURN) - TURN / 2
}

// A local approximation only used for short-distance gating, not routing.
pub(super) fn distance_m(a: Point, b: Point) -> f64 {
    let latitude = (f64::from(a.lat_e7 + b.lat_e7) / 2e7).to_radians();
    let dx = longitude_delta(a, b) as f64 * latitude.cos();
    let dy = f64::from(b.lat_e7 - a.lat_e7);
    (dx * dx + dy * dy).sqrt() * (40_030_230.0 / TURN as f64)
}

// Walk grid crossings rather than sampling at a fixed distance: even a very
// short diagonal can pass through a third cell. At an exact corner advance
// both axes together, so touching a corner alone doesn't paint either side.
pub(crate) fn between(
    a: Point,
    b: Point,
    zoom: u8,
    limit: u64,
    mut visit: impl FnMut(Cell),
) -> Option<u64> {
    let x0 = east(a) << zoom;
    let y0 = south(a) << zoom;
    let dx = longitude_delta(a, b) << zoom;
    let dy = (south(b) - south(a)) << zoom;
    // Near the poles even a short step can cross arbitrarily many columns.
    let finest = |n: i64| (n << (MAX_ZOOM - zoom)).div_euclid(TURN);
    let steps = finest(x0).abs_diff(finest(x0 + dx)) + finest(y0).abs_diff(finest(y0 + dy));
    if steps > limit {
        return None;
    }
    let mut x = x0 / TURN;
    let mut y = y0 / TURN;
    let end_x = (x0 + dx).div_euclid(TURN);
    let end_y = (y0 + dy) / TURN;

    let first = |start: i64, delta: i64| {
        if delta > 0 {
            TURN - start % TURN
        } else {
            start % TURN
        }
    };
    let mut to_x = first(x0, dx);
    let mut to_y = first(y0, dy);
    loop {
        // Compare the two crossing times by cross multiplication. An axis
        // ending exactly on a boundary must not step beyond the endpoint.
        let tx = i128::from(to_x) * i128::from(dy.abs());
        let ty = i128::from(to_y) * i128::from(dx.abs());
        let step_x = x != end_x && (y == end_y || tx <= ty);
        let step_y = y != end_y && (x == end_x || ty <= tx);
        if step_x {
            x += dx.signum();
            to_x += TURN;
        }
        if step_y {
            y += dy.signum();
            to_y += TURN;
        }
        if x == end_x && y == end_y {
            return Some(steps);
        }
        visit(Cell {
            zoom,
            x: x.rem_euclid(1 << zoom) as u32,
            y: y as u32,
        });
    }
}
