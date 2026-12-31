use std::collections::{HashMap, HashSet};

use super::coverage::{Coverage, parent};
use super::layers::{Layers, Rules};
use super::{Dot, Edit, Error, Query, stream, tracks};
use crate::density::{self, Cell, MAX_ZOOM, Observation, State};
use crate::sync::{Stream, Upload};
use crate::{Point, Polygon};

fn uploads<'a>(frames: &'a [Vec<u8>], streams: &HashSet<Stream>) -> Result<Vec<Upload<'a>>, Error> {
    let mut uploads = Vec::new();
    for frame in frames {
        let upload = Upload::parse(frame)?;
        if streams.is_empty() || streams.contains(&upload.origin().stream) {
            uploads.push(upload);
        }
    }
    uploads.sort_unstable_by_key(|u| (u.origin().stream.0, u.range().start));
    uploads.dedup_by(|a, b| {
        a.origin() == b.origin() && a.range() == b.range() && a.fixes() == b.fixes()
    });
    if uploads.windows(2).any(|w| {
        w[0].origin().stream == w[1].origin().stream && w[0].range().end > w[1].range().start
    }) {
        return Err(Error::Overlap);
    }
    Ok(uploads)
}

#[derive(Default)]
struct Bucket {
    state: State,
    has_fix: bool,
}

struct Map<'a> {
    query: &'a Query,
    viewport: Option<Polygon>,
    cells: HashMap<Cell, Bucket>,
    positions: Vec<(Point, Cell)>,
}

impl Map<'_> {
    fn record(&mut self, span: Observation, layers: &Layers) {
        if !self.query.overlaps(span.time_ms, span.until_ms) {
            return;
        }
        // Apply erasures before rolling cells up. A neighboring unmasked
        // child can still establish a visit to the same parent.
        let zoom = self.query.zoom;
        let level = if layers.has_erasures() {
            MAX_ZOOM
        } else {
            zoom
        };
        let mut previous = None;
        span.cells(level, |cell| {
            if layers.has_erasures() && layers.hidden(cell, span.time_ms) {
                return;
            }
            let cell = parent(cell, zoom);
            if previous.replace(cell) != Some(cell) {
                self.cells.entry(cell).or_default().state.record(&span);
            }
        });
        if zoom != MAX_ZOOM || !self.query.overlaps(span.time_ms, span.time_ms) {
            return;
        }
        let actual = Cell::at(span.point, zoom);
        if layers.hidden(actual, span.time_ms) {
            return;
        }
        let anchor = span.anchor(zoom);
        // An erased anchor must not hide a good fix in an adjacent cell, nor
        // move a new visit back into the previously erased cell.
        let cell = if layers.hidden(anchor, span.time_ms) {
            actual
        } else {
            anchor
        };
        let bucket = self.cells.entry(cell).or_default();
        if cell != anchor {
            bucket.state.record(&span);
        }
        bucket.has_fix = true;
        if actual != cell {
            // Suppress synthetic centers even when this fix is just outside
            // the viewport and the center would have fallen inside it.
            self.cells.entry(actual).or_default().has_fix = true;
        }
        if self
            .viewport
            .as_ref()
            .is_none_or(|p| p.contains(span.point))
        {
            self.positions.push((span.point, cell));
        }
    }

    fn dots(mut self, undated: HashSet<Cell>) -> Vec<Dot> {
        for cell in undated {
            let bucket = self.cells.entry(parent(cell, self.query.zoom)).or_default();
            bucket.state.count = bucket.state.count.max(1);
        }
        let mut dots = Vec::with_capacity(self.positions.len());
        for (point, anchor) in self.positions {
            // Boundary jitter can place a fix outside its stabilized cell.
            // Use the real cell's color if occupied, otherwise its anchor's.
            let cell = Cell::at(point, MAX_ZOOM);
            let count = self.cells[&cell].state.count;
            let count = if count == 0 {
                self.cells[&anchor].state.count
            } else {
                count
            };
            dots.push(Dot::new(point, count));
        }
        for (cell, bucket) in self.cells {
            if bucket.has_fix {
                continue;
            }
            let point = cell.center();
            if self.viewport.as_ref().is_none_or(|p| p.contains(point)) {
                dots.push(Dot::new(point, bucket.state.count));
            }
        }
        dots.sort_unstable();
        dots.dedup();
        dots
    }
}

/// Rebuild one snapshot from all selected streams, including observations
/// outside the viewport. Apply time filters to occupied intervals, not just
/// arrivals. Raw mode preserves every surviving fix, including poor samples.
pub fn render(query: &Query, edits: &[Edit], frames: &[Vec<u8>]) -> Result<Vec<Dot>, Error> {
    snapshot(query, edits, frames, None)
}

impl Coverage {
    /// Render indexed imports with the current masks, manual edits and tracks.
    pub fn render(
        &self,
        query: &Query,
        edits: &[Edit],
        frames: &[Vec<u8>],
    ) -> Result<Vec<Dot>, Error> {
        snapshot(query, edits, frames, Some(self))
    }
}

fn snapshot(
    query: &Query,
    edits: &[Edit],
    frames: &[Vec<u8>],
    coverage: Option<&Coverage>,
) -> Result<Vec<Dot>, Error> {
    let viewport = query.viewport()?;
    let streams = query.streams.iter().filter_map(|id| stream(id)).collect();
    let rules = Rules::new(edits)?;
    let uploads = uploads(frames, &streams)?;
    if query.raw {
        let mut dots = Vec::new();
        for upload in &uploads {
            let origin = upload.origin();
            if rules.removed(origin) {
                continue;
            }
            for fix in upload.fixes() {
                if query.overlaps(fix.time_ms, fix.time_ms)
                    && viewport.as_ref().is_none_or(|p| p.contains(fix.point))
                    && !rules.deleted(origin, fix)
                {
                    dots.push(Dot::new(fix.point, 0));
                }
            }
        }
        return Ok(dots);
    }
    let undated = query.start.is_none() && query.end.is_none();
    let indexed = coverage.map(|index| (index, query.zoom, viewport.as_ref()));
    let layers = Layers::new(edits, &rules, undated, &streams, indexed)?;
    let runs = tracks::runs(&uploads, &rules, None);
    let mut map = Map {
        query,
        viewport,
        cells: HashMap::new(),
        positions: Vec::new(),
    };
    density::observe(runs.iter().map(|run| (run.imported, run.fixes())), |span| {
        map.record(span, &layers)
    })?;
    Ok(map.dots(layers.undated))
}
