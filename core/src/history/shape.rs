use std::collections::HashSet;

use super::{Coord, Error, Shape};
use crate::Point;
use crate::density::grid::{self, TURN};
use crate::density::{Cell, MAX_ZOOM};

const WIDTH: i64 = 1 << MAX_ZOOM;
const STEP: f64 = TURN as f64 / WIDTH as f64;
const METERS: f64 = 40_030_230.0 / WIDTH as f64;
const MAX_POINTS: usize = 65_536;
pub(super) const MAX_CELLS: usize = 262_144;
const MAX_STEPS: u64 = 4_194_304;

// Fractional finest-grid coordinates. Unwrap each stroke segment along the
// short arc. A lasso uses one common origin so it has an unambiguous inside.
#[derive(Clone, Copy)]
struct Xy {
    x: f64,
    y: f64,
}

impl Xy {
    fn new(point: Coord) -> Self {
        Self {
            x: (f64::from(point.lon_e7) + TURN as f64 / 2.0) / STEP,
            y: (TURN as f64 / 4.0 - f64::from(point.lat_e7)) / STEP,
        }
    }

    fn near(mut self, x: f64) -> Self {
        self.x += ((x - self.x) / WIDTH as f64).round() * WIDTH as f64;
        self
    }

    fn scale(self, scale: f64) -> Self {
        Self {
            x: self.x * scale,
            ..self
        }
    }

    fn distance2(self, b: Self) -> f64 {
        (self.x - b.x).powi(2) + (self.y - b.y).powi(2)
    }
}

#[derive(Clone, Copy)]
struct Segment {
    a: Xy,
    b: Xy,
}

impl Segment {
    fn new(a: Coord, b: Coord) -> Self {
        let a = Xy::new(a);
        Self {
            a,
            b: Xy::new(b).near(a.x),
        }
    }

    fn at(self, t: f64) -> Xy {
        Xy {
            x: self.a.x + (self.b.x - self.a.x) * t,
            y: self.a.y + (self.b.y - self.a.y) * t,
        }
    }

    fn longitude_scale(self) -> f64 {
        let latitude = 90.0 - (self.a.y + self.b.y) * 180.0 / WIDTH as f64;
        latitude.to_radians().cos()
    }

    fn scaled(self, scale: f64) -> Self {
        Self {
            a: self.a.scale(scale),
            b: self.b.scale(scale),
        }
    }

    fn distance2(self, p: Xy) -> f64 {
        let length2 = self.a.distance2(self.b);
        if length2 == 0.0 {
            return self.a.distance2(p);
        }
        let dot =
            (p.x - self.a.x) * (self.b.x - self.a.x) + (p.y - self.a.y) * (self.b.y - self.a.y);
        self.at((dot / length2).clamp(0.0, 1.0)).distance2(p)
    }

    fn side(self, p: Xy) -> f64 {
        (self.b.x - self.a.x) * (p.y - self.a.y) - (self.b.y - self.a.y) * (p.x - self.a.x)
    }

    fn touches(self, path: Self, radius: f64) -> bool {
        let middle = (self.a.x + self.b.x) / 2.0;
        let a = path.a.near(middle);
        let path = Self {
            a,
            b: path.b.near(a.x),
        };
        if self.side(path.a) * self.side(path.b) < 0.0
            && path.side(self.a) * path.side(self.b) < 0.0
        {
            return true;
        }
        let scale = self.longitude_scale();
        let edge = self.scaled(scale);
        let path = path.scaled(scale);
        let limit = radius.powi(2).max(1e-18);
        edge.distance2(path.a) <= limit
            || edge.distance2(path.b) <= limit
            || path.distance2(edge.a) <= limit
            || path.distance2(edge.b) <= limit
    }

    // Clip the centerline against a horizontal band before scanning columns.
    // A long diagonal costs its length, not the area of its bounding box.
    fn columns(self, top: f64, bottom: f64) -> Option<(f64, f64)> {
        if self.a.y.min(self.b.y) > bottom || self.a.y.max(self.b.y) < top {
            return None;
        }
        let dy = self.b.y - self.a.y;
        if dy == 0.0 {
            return Some((self.a.x.min(self.b.x), self.a.x.max(self.b.x)));
        }
        let x = |y: f64| self.at(((y - self.a.y) / dy).clamp(0.0, 1.0)).x;
        let (a, b) = (x(top), x(bottom));
        Some((a.min(b), a.max(b)))
    }

    fn touches_cell(self, x: f64, y: f64, w: f64, radius2: f64) -> bool {
        if self
            .columns(y, y + 1.0)
            .is_some_and(|(a, b)| b >= x && a <= x + w)
        {
            return true;
        }
        // For disjoint segments and rectangles, one closest point is an
        // endpoint of the segment or a corner of the rectangle.
        [self.a, self.b].into_iter().any(|p| {
            p.distance2(Xy {
                x: p.x.clamp(x, x + w),
                y: p.y.clamp(y, y + 1.0),
            }) <= radius2
        }) || [x, x + w].into_iter().any(|x| {
            [y, y + 1.0]
                .into_iter()
                .any(|y| self.distance2(Xy { x, y }) <= radius2)
        })
    }
}

impl Shape {
    fn edges(&self) -> impl Iterator<Item = (Coord, Coord)> + '_ {
        let count = self.points.len();
        let close = self.fill || count == 1;
        self.points
            .iter()
            .copied()
            .zip(self.points.iter().copied().cycle().skip(1))
            .take(if close {
                count
            } else {
                count.saturating_sub(1)
            })
    }

    fn radius(&self) -> f64 {
        if self.fill {
            0.0
        } else {
            self.width_m / (METERS * 2.0)
        }
    }

    fn inside(&self, p: Xy) -> bool {
        let origin = Xy::new(self.points[0]).x;
        let p = p.near(origin);
        let mut inside = false;
        for (a, b) in self.edges() {
            let a = Xy::new(a).near(origin);
            let b = Xy::new(b).near(origin);
            if (a.y > p.y) != (b.y > p.y) && p.x < a.x + (p.y - a.y) * (b.x - a.x) / (b.y - a.y) {
                inside = !inside;
            }
        }
        inside
    }

    pub(super) fn contains(&self, p: Point) -> bool {
        let p = Xy::new(p.into());
        if self.fill && !self.points.is_empty() && self.inside(p) {
            return true;
        }
        let radius2 = self.radius().powi(2).max(1e-18);
        self.edges().any(|(a, b)| {
            let edge = Segment::new(a, b);
            let scale = edge.longitude_scale();
            let p = p.near((edge.a.x + edge.b.x) / 2.0).scale(scale);
            edge.scaled(scale).distance2(p) <= radius2
        })
    }

    pub(super) fn crosses(&self, a: Point, b: Point, start: f64, end: f64) -> bool {
        let path = Segment::new(a.into(), b.into());
        let part = Segment {
            a: path.at(start),
            b: path.at(end),
        };
        (self.fill && self.inside(part.a))
            || self
                .edges()
                .any(|(a, b)| Segment::new(a, b).touches(part, self.radius()))
    }
}

pub(super) fn check(shapes: &[Shape]) -> Result<(), Error> {
    let mut remaining = MAX_POINTS;
    for shape in shapes {
        remaining = remaining
            .checked_sub(shape.points.len())
            .ok_or(Error::Limit)?;
        if shape.points.is_empty() || !shape.width_m.is_finite() || shape.width_m < 0.0 {
            return Err(Error::Shape);
        }
        for &p in &shape.points {
            Point::try_from(p)?;
        }
        if shape.fill {
            let first = Xy::new(shape.points[0]);
            let (mut left, mut right) = (first.x, first.x);
            let mut area = 0.0;
            for (a, b) in shape.edges() {
                let a = Xy::new(a).near(first.x);
                let b = Xy::new(b).near(first.x);
                left = left.min(a.x);
                right = right.max(a.x);
                area += Segment { a, b }.side(first);
            }
            if area == 0.0 || right - left >= WIDTH as f64 / 2.0 {
                return Err(Error::Shape);
            }
        }
    }
    Ok(())
}

struct Raster {
    cells: HashSet<Cell>,
    remaining: u64,
}

impl Raster {
    fn charge(&mut self, count: i64) -> Result<(), Error> {
        self.remaining = self
            .remaining
            .checked_sub(count as u64)
            .ok_or(Error::Limit)?;
        Ok(())
    }

    fn insert(&mut self, x: i64, y: i64) -> Result<(), Error> {
        self.cells.insert(Cell {
            zoom: MAX_ZOOM,
            x: x.rem_euclid(WIDTH) as u32,
            y: y as u32,
        });
        if self.cells.len() > MAX_CELLS {
            return Err(Error::Limit);
        }
        Ok(())
    }

    fn line(&mut self, a: Point, b: Point) -> Result<(), Error> {
        self.cells.insert(Cell::at(a, MAX_ZOOM));
        if a != b {
            let steps = grid::between(
                a,
                b,
                MAX_ZOOM,
                self.remaining.min(2 * MAX_CELLS as u64),
                |cell| {
                    if self.cells.len() <= MAX_CELLS {
                        self.cells.insert(cell);
                    }
                },
            )
            .ok_or(Error::Limit)?;
            self.remaining -= steps;
            self.cells.insert(Cell::at(b, MAX_ZOOM));
        }
        if self.cells.len() > MAX_CELLS {
            return Err(Error::Limit);
        }
        Ok(())
    }

    fn brush(&mut self, edge: Segment, radius: f64) -> Result<(), Error> {
        let top = (edge.a.y.min(edge.b.y) - radius).floor().max(0.0) as i64;
        let bottom = (edge.a.y.max(edge.b.y) + radius)
            .floor()
            .min((WIDTH / 2 - 1) as f64) as i64;
        self.charge(bottom - top + 1)?;
        let scale = edge.longitude_scale();
        let dx = (radius / scale).min(WIDTH as f64);
        let scaled = edge.scaled(scale);
        for y in top..=bottom {
            let Some((left, right)) = edge.columns(y as f64 - radius, y as f64 + 1.0 + radius)
            else {
                continue;
            };
            let start = (left - dx).floor() as i64;
            let end = (right + dx).floor() as i64;
            self.charge(end - start + 1)?;
            for x in start..=end {
                if scaled.touches_cell(x as f64 * scale, y as f64, scale, radius * radius) {
                    self.insert(x, y)?;
                }
            }
        }
        Ok(())
    }

    fn fill(&mut self, shape: &Shape) -> Result<(), Error> {
        let origin = Xy::new(shape.points[0]).x;
        let row = |p| (Xy::new(p).y - 0.5).ceil() as i64;
        let (mut top, mut bottom) = (WIDTH / 2, 0);
        for &p in &shape.points {
            top = top.min(row(p));
            bottom = bottom.max(row(p));
        }
        self.charge(bottom - top)?;
        let mut rows = vec![Vec::new(); (bottom - top) as usize];
        for (a, b) in shape.edges() {
            let (a, b) = if row(a) <= row(b) { (a, b) } else { (b, a) };
            let range = row(a)..row(b);
            self.charge(range.end - range.start)?;
            let a = Xy::new(a).near(origin);
            let b = Xy::new(b).near(origin);
            for y in range {
                let x = a.x + (y as f64 + 0.5 - a.y) * (b.x - a.x) / (b.y - a.y);
                rows[(y - top) as usize].push(x);
            }
        }
        for (y, mut xs) in (top..bottom).zip(rows) {
            xs.sort_unstable_by(f64::total_cmp);
            for pair in xs.chunks_exact(2) {
                let start = (pair[0] - 0.5).ceil() as i64;
                let end = (pair[1] - 0.5).ceil() as i64;
                self.charge(end - start)?;
                for x in start..end {
                    self.insert(x, y)?;
                }
            }
        }
        Ok(())
    }
}

// Input is structurally validated before any allocation based on geometry.
pub(super) fn raster(shapes: &[Shape]) -> Result<HashSet<Cell>, Error> {
    let mut raster = Raster {
        cells: HashSet::new(),
        remaining: MAX_STEPS,
    };
    for shape in shapes {
        for (a, b) in shape.edges() {
            if shape.radius() == 0.0 {
                raster.line(a.try_into()?, b.try_into()?)?;
            } else {
                raster.brush(Segment::new(a, b), shape.radius())?;
            }
        }
        if shape.fill {
            raster.fill(shape)?;
        }
    }
    Ok(raster.cells)
}
