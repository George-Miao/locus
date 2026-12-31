use std::collections::{HashMap, HashSet};

use super::layers::Rules;
use super::{Edit, Error, Shape, shape};
use crate::Polygon;
use crate::density::{Cell, MAX_ZOOM};
use crate::sync::{Origin, Stream};

// A tile is 256 by 256 finest cells. Keep horizontal strokes as spans, not
// individual cells. A world view normally only needs the occupied tile keys.
const LEVEL: u8 = MAX_ZOOM - 8;

#[derive(Debug)]
struct Span {
    y: u8,
    first: u8,
    last: u8,
}

#[derive(Debug)]
struct Source {
    origin: Origin,
    seen: Vec<String>,
    tiles: HashMap<Cell, Vec<Span>>,
}

impl Source {
    fn insert(&mut self, first: Cell, last: Cell) {
        let mut tile = parent(first, LEVEL);
        let end = last.x >> 8;
        while tile.x <= end {
            self.tiles.entry(tile).or_default().push(Span {
                y: first.y as u8,
                first: if tile.x == first.x >> 8 {
                    first.x as u8
                } else {
                    0
                },
                last: if tile.x == end { last.x as u8 } else { u8::MAX },
            });
            tile.x += 1;
        }
    }
}

pub(super) fn parent(cell: Cell, zoom: u8) -> Cell {
    let shift = cell.zoom - zoom;
    Cell {
        zoom,
        x: cell.x >> shift,
        y: cell.y >> shift,
    }
}

/// An index of immutable import edits. Keep masks separate: an erasure or
/// removal can arrive before or after any piece of the same import.
#[derive(Debug, Default)]
pub struct Coverage {
    sources: Vec<Source>,
}

impl Coverage {
    /// Consume one import batch without retaining its wire geometry.
    pub fn add(&mut self, edit: &Edit) -> Result<(), Error> {
        edit.check()?;
        let origin = edit
            .origin()
            .filter(|_| edit.kind == "import")
            .ok_or(Error::Edit)?;
        if edit.shapes.is_empty() {
            return Ok(());
        }
        // A bitmap run has at most 64 cells. Larger or non-horizontal strokes
        // must go through the usual rasterizer and its scan budget.
        let horizontal = edit.shapes.len() <= shape::MAX_CELLS / 64
            && edit.shapes.iter().all(|s| horizontal_run(s).is_some());
        let raster = if horizontal {
            None
        } else {
            Some(shape::raster(&edit.shapes)?)
        };
        if self
            .sources
            .last()
            .is_none_or(|s| s.origin != origin || s.seen != edit.seen)
        {
            self.sources.push(Source {
                origin,
                seen: edit.seen.clone(),
                tiles: HashMap::new(),
            });
        }
        let source = self.sources.last_mut().expect("an import has a source");
        if let Some(cells) = raster {
            for cell in cells {
                source.insert(cell, cell);
            }
        } else {
            for shape in &edit.shapes {
                let (first, last) = horizontal_run(shape).expect("checked horizontal run");
                source.insert(first, last);
            }
        }
        Ok(())
    }

    pub(super) fn extend(
        &self,
        cells: &mut HashSet<Cell>,
        rules: &Rules<'_>,
        streams: &HashSet<Stream>,
        barriers: &[(&str, HashSet<Cell>)],
        zoom: u8,
        viewport: Option<&Polygon>,
    ) {
        let bounds: Vec<_> = viewport
            .into_iter()
            .flat_map(Polygon::envelopes)
            .map(|(lo, hi)| {
                let sw = Cell::at(lo, LEVEL);
                let ne = Cell::at(hi, LEVEL);
                let east = if hi.lon_e7() == 1_800_000_000 {
                    (1 << LEVEL) - 1
                } else {
                    ne.x
                };
                (sw.x..=east, ne.y..=sw.y)
            })
            .collect();
        let visible = |cell: Cell| viewport.is_none_or(|v| v.contains(cell.center()));
        for source in &self.sources {
            if rules.removed(source.origin)
                || (!streams.is_empty() && !streams.contains(&source.origin.stream))
            {
                continue;
            }
            let masks: Vec<_> = barriers
                .iter()
                .filter(|(id, _)| !source.seen.iter().any(|seen| seen == id))
                .map(|(_, mask)| mask)
                .collect();
            if masks.iter().any(|mask| mask.is_empty()) {
                continue;
            }
            for (&tile, spans) in &source.tiles {
                if zoom <= LEVEL {
                    let cell = parent(tile, zoom);
                    if cells.contains(&cell) || !visible(cell) {
                        continue;
                    }
                    if masks.is_empty() {
                        cells.insert(cell);
                        continue;
                    }
                } else if viewport.is_some()
                    && !bounds
                        .iter()
                        .any(|(x, y)| x.contains(&tile.x) && y.contains(&tile.y))
                {
                    continue;
                }
                'tile: for span in spans {
                    for column in span.first..=span.last {
                        let fine = Cell {
                            zoom: MAX_ZOOM,
                            x: (tile.x << 8) + u32::from(column),
                            y: (tile.y << 8) + u32::from(span.y),
                        };
                        if masks.iter().any(|mask| mask.contains(&fine)) {
                            continue;
                        }
                        let cell = parent(fine, zoom);
                        if zoom <= LEVEL {
                            cells.insert(cell);
                            break 'tile;
                        }
                        if visible(cell) {
                            cells.insert(cell);
                        }
                    }
                }
            }
        }
    }
}

fn horizontal_run(shape: &Shape) -> Option<(Cell, Cell)> {
    if shape.fill || shape.width_m != 0.0 {
        return None;
    }
    let (a, b) = match shape.points.as_slice() {
        [point] => (point, point),
        [a, b] if a.lat_e7 == b.lat_e7 => (a, b),
        _ => return None,
    };
    let a = Cell::at((*a).try_into().ok()?, MAX_ZOOM);
    let b = Cell::at((*b).try_into().ok()?, MAX_ZOOM);
    (a.x.abs_diff(b.x) < 64).then_some((a.min(b), a.max(b)))
}
