use std::cmp::Ordering;

use crate::Point;

const HALF: i64 = 1_800_000_000;
const TURN: i64 = 2 * HALF;

#[derive(Clone, Copy, Debug, Eq, PartialEq, snafu::Snafu)]
#[snafu(display(
    "expected a convex ring of 3 to 256 distinct points spanning less than 180 degrees"
))]
pub struct InvalidPolygon;

/// A convex viewport, with longitude unwrapped around the first vertex.
/// Larger views should be split at the client to avoid ambiguous long edges.
#[derive(Clone, Debug)]
pub struct Polygon {
    origin: i64,
    vertices: Vec<Vertex>,
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
struct Vertex {
    x: i64,
    y: i64,
}

impl Vertex {
    fn at(p: Point, origin: i64) -> Self {
        let x = (i64::from(p.lon_e7) - origin + HALF).rem_euclid(TURN) - HALF;
        Self {
            x,
            y: i64::from(p.lat_e7),
        }
    }

    fn side(self, end: Self, point: Self) -> Ordering {
        let a = i128::from(end.x - self.x) * i128::from(point.y - self.y);
        let b = i128::from(end.y - self.y) * i128::from(point.x - self.x);
        a.cmp(&b)
    }
}

fn edges(vertices: &[Vertex]) -> impl Iterator<Item = (Vertex, Vertex)> {
    vertices
        .iter()
        .copied()
        .zip(vertices.iter().copied().cycle().skip(1))
}

impl Polygon {
    /// Accepts either winding and an optional repeated closing point.
    pub fn new(mut points: &[Point]) -> Result<Self, InvalidPolygon> {
        if !points.is_empty() && points.first() == points.last() {
            points = &points[..points.len() - 1];
        }
        if !(3..=256).contains(&points.len()) {
            return Err(InvalidPolygon);
        }
        let origin = i64::from(points[0].lon_e7);
        let mut vertices = Vec::with_capacity(points.len());
        let (mut left, mut right) = (0, 0);
        for &point in points {
            let v = Vertex::at(point, origin);
            left = left.min(v.x);
            right = right.max(v.x);
            if right - left >= HALF || vertices.contains(&v) {
                return Err(InvalidPolygon);
            }
            vertices.push(v);
        }

        // Same-turn tests alone admit self-intersecting stars. Every vertex
        // must lie on the same side of every oriented edge, regardless of
        // winding.
        let mut winding = Ordering::Equal;
        for (a, b) in edges(&vertices) {
            for &p in &vertices {
                let side = a.side(b, p);
                if side == Ordering::Equal {
                    continue;
                }
                if winding != Ordering::Equal && winding != side {
                    return Err(InvalidPolygon);
                }
                winding = side;
            }
        }
        match winding {
            Ordering::Equal => return Err(InvalidPolygon),
            Ordering::Less => vertices.reverse(),
            Ordering::Greater => {}
        }
        Ok(Self { origin, vertices })
    }

    /// Inclusive southwest and northeast corners for an index scan. A viewport
    /// crossing longitude 180 needs two boxes, including both spellings of 180.
    pub fn envelopes(&self) -> impl Iterator<Item = (Point, Point)> {
        let (mut west, mut east) = (self.origin, self.origin);
        let (mut south, mut north) = (self.vertices[0].y, self.vertices[0].y);
        for v in &self.vertices {
            west = west.min(self.origin + v.x);
            east = east.max(self.origin + v.x);
            south = south.min(v.y);
            north = north.max(v.y);
        }
        [-TURN, 0, TURN].into_iter().filter_map(move |offset| {
            let lo = (west + offset).max(-HALF);
            let hi = (east + offset).min(HALF);
            (lo <= hi).then(|| {
                (
                    Point {
                        lat_e7: south as i32,
                        lon_e7: lo as i32,
                    },
                    Point {
                        lat_e7: north as i32,
                        lon_e7: hi as i32,
                    },
                )
            })
        })
    }

    /// Includes points exactly on an edge or vertex.
    pub fn contains(&self, point: Point) -> bool {
        let p = Vertex::at(point, self.origin);
        edges(&self.vertices).all(|(a, b)| a.side(b, p) != Ordering::Less)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn p(x: i32, y: i32) -> Point {
        Point::new(y, x).unwrap()
    }

    #[test]
    fn inclusive_edges_in_both_windings() {
        let mut triangle = [p(0, 0), p(0, 10), p(10, 0), p(0, 0)];
        for _ in 0..2 {
            let polygon = Polygon::new(&triangle).unwrap();
            assert!(polygon.contains(p(0, 0)));
            assert!(polygon.contains(p(5, 5)));
            assert!(polygon.contains(p(4, 5)));
            assert!(!polygon.contains(p(5, 6)));
            triangle.reverse();
        }
    }

    #[test]
    fn date_line_is_not_greenwich() {
        let x = 1_790_000_000;
        let polygon = Polygon::new(&[p(x, -1), p(-x, -1), p(-x, 1), p(x, 1)]).unwrap();
        assert!(polygon.contains(p(1_800_000_000, 0)));
        assert!(polygon.contains(p(-1_800_000_000, 0)));
        assert!(!polygon.contains(p(0, 0)));
    }

    #[test]
    fn rejects_crossings_concavity_and_degenerate_rings() {
        assert!(Polygon::new(&[p(0, 0), p(4, 4), p(0, 4), p(4, 0)]).is_err());
        assert!(Polygon::new(&[p(0, 0), p(4, 0), p(1, 1), p(0, 4)]).is_err());
        assert!(Polygon::new(&[p(0, 0), p(1, 1), p(2, 2)]).is_err());
    }
}
