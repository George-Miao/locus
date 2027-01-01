//! Rebuildable, account-wide visit density. The input, not these counts, is the
//! source of truth. Rebuild after removing a run, late uploads or deletions.
//!
//! Only fixes with known horizontal uncertainty at most 20 m count. Two such
//! consecutive fixes up to 90 s apart bound an observed interval (allowing
//! one-minute stationary sampling). Both endpoint cells are treated as occupied
//! throughout: time in transit isn't evidence of absence from either endpoint.
//! Poor fixes, longer gaps and run boundaries contribute no elapsed time.
//!
//! A return requires 30 minutes of observed time outside the cell. Disjoint
//! periods of observation accumulate, but an outage itself contributes nothing.
//! Concurrent observations share one clock and overlapping visits count once.
//! This is evaluated independently at every zoom, not summed over children.

pub(crate) mod grid;

#[cfg(test)]
mod tests;

use std::cmp::Reverse;
use std::collections::{BinaryHeap, HashMap};
use std::ops::RangeInclusive;

use serde::{Deserialize, Serialize};
use snafu::{Snafu, ensure};

pub use self::grid::{Cell, MAX_ZOOM};
use crate::{Fix, Point};

const OBSERVATION_MS: u64 = 90_000;
const REVISIT_MS: u64 = 30 * 60_000;

/// An occupied cell. An omitted count denotes a single visit.
#[derive(Clone, Copy, Debug, Deserialize, Eq, PartialEq, Serialize)]
pub struct Visit {
    pub cell: Cell,

    #[serde(default = "one", skip_serializing_if = "singleton")]
    pub count: u64,
}

fn one() -> u64 {
    1
}

fn singleton(count: &u64) -> bool {
    *count == 1
}

#[derive(Clone, Copy, Debug, Eq, PartialEq, Snafu)]
pub enum Error {
    #[snafu(display("density zoom range must be nonempty and within 0..={MAX_ZOOM}"))]
    Zoom,

    #[snafu(display("series {series} goes backwards from {previous_ms} to {time_ms} ms"))]
    Unordered {
        series: usize,
        previous_ms: i64,
        time_ms: i64,
    },
}

/// Rebuild visits in `(zoom, x, y)` order. Provide one chronological series per
/// continuous track. Join adjacent storage chunks, but split a track at each
/// deleted span, even a short one. Never prefilter out poor fixes: they break
/// continuity. Include observations outside the displayed area to see absences.
/// Undated points only establish a minimum of one visit; omit them for dated
/// queries.
///
/// Within a run, motion inside the larger of the two uncertainty radii (at
/// least 3 m) stays at the previous stabilized location. Coverage can fill
/// intermediate cells only within 15 s, at most 80 m/s, with at least one
/// reported speed and a plausible displacement. The line follows the short
/// longitude arc and is skipped beyond 256 grid crossings at [`MAX_ZOOM`],
/// regardless of requested levels. No synthetic fixes enter the history.
///
/// # Errors
/// Returns an error for an invalid zoom range or decreasing time within a run.
pub fn rebuild(
    zooms: RangeInclusive<u8>,
    series: impl IntoIterator<Item = impl IntoIterator<Item = Fix>>,
    undated: impl IntoIterator<Item = Point>,
) -> Result<Vec<Visit>, Error> {
    ensure!(!zooms.is_empty() && *zooms.end() <= MAX_ZOOM, ZoomSnafu);
    let (min, max) = zooms.into_inner();
    let mut density = Density {
        min,
        max,
        cells: HashMap::new(),
    };
    observe(series.into_iter().map(|run| (false, run)), |span| {
        density.record(span);
    })?;
    for point in undated {
        density.record(Observation::single(point, 0, 0));
    }
    let mut visits: Vec<_> = density
        .cells
        .into_iter()
        .map(|(cell, state)| Visit {
            cell,
            count: state.count,
        })
        .collect();
    visits.sort_unstable_by_key(|v| v.cell);
    Ok(visits)
}

// The same sweep feeds both the all-time pyramid and filtered map queries.
// Keep wall time for filtering, the observation clock for counting and the
// original point for drawing. Only the density calculation uses the anchor.
pub(crate) struct Observation {
    pub point: Point,
    pub time_ms: i64,
    pub until_ms: i64,
    pub start: u64,
    pub end: u64,
    from: Point,
    to: Point,
    interpolate: bool,
}

impl Observation {
    fn single(point: Point, time_ms: i64, start: u64) -> Self {
        Self {
            point,
            time_ms,
            until_ms: time_ms,
            start,
            end: start,
            from: point,
            to: point,
            interpolate: false,
        }
    }

    pub(crate) fn anchor(&self, zoom: u8) -> Cell {
        Cell::at(self.from, zoom)
    }

    pub(crate) fn cells(&self, zoom: u8, mut mark: impl FnMut(Cell)) {
        let first = self.anchor(zoom);
        mark(first);
        if self.from != self.to {
            let last = Cell::at(self.to, zoom);
            if last != first {
                if self.interpolate {
                    let _ = grid::between(self.from, self.to, zoom, 256, &mut mark);
                }
                mark(last);
            }
        }
    }
}

pub(crate) fn observe(
    series: impl IntoIterator<Item = (bool, impl IntoIterator<Item = Fix>)>,
    mut record: impl FnMut(Observation),
) -> Result<(), Error> {
    let mut runs: Vec<_> = series
        .into_iter()
        .map(|(imported, run)| (run.into_iter().peekable(), imported, None))
        .collect();
    let mut pending = BinaryHeap::new();
    for (index, (run, ..)) in runs.iter_mut().enumerate() {
        if let Some(fix) = run.peek() {
            pending.push(Reverse((fix.time_ms, index)));
        }
    }

    // Sweep intervals in start order. The clock measures the union of all
    // observed intervals through `until`. Any overlap with the next interval
    // is already on the clock, even if another device contributed it.
    let mut until = i64::MIN;
    let mut observed = 0_u64;
    while let Some(Reverse((time_ms, index))) = pending.pop() {
        let (run, imported, anchor) = &mut runs[index];
        let mut fix = run.next().expect("queued runs have a pending fix");
        let next = run.peek();
        if let Some(next) = next {
            ensure!(
                next.time_ms >= time_ms,
                UnorderedSnafu {
                    series: index,
                    previous_ms: time_ms,
                    time_ms: next.time_ms,
                }
            );
            pending.push(Reverse((next.time_ms, index)));
        }
        let Some(radius) = accuracy(&fix, *imported) else {
            continue;
        };
        let start = observed - until.max(time_ms).abs_diff(time_ms);
        let point = fix.point;
        fix.point = anchor.take().unwrap_or(point);
        let mut span = Observation::single(fix.point, time_ms, start);
        span.point = point;
        if let Some(next) = next
            && let Some(other) = accuracy(next, *imported)
            && time_ms.abs_diff(next.time_ms) <= OBSERVATION_MS
        {
            let elapsed = time_ms.abs_diff(next.time_ms);
            span.end += elapsed;
            span.until_ms = next.time_ms;
            until = until.max(next.time_ms);
            observed = observed.max(span.end);
            if fix.point != next.point {
                let meters = grid::distance_m(fix.point, next.point);
                if meters <= radius.max(other).max(3.0) {
                    // Keep the anchor, not the last raw position: many small
                    // steps in one direction must eventually leave the cell.
                    *anchor = Some(fix.point);
                } else {
                    span.to = next.point;
                    span.interpolate = plausible(&fix, next, meters, elapsed);
                }
            }
        }
        record(span);
    }
    Ok(())
}

fn accuracy(fix: &Fix, imported: bool) -> Option<f64> {
    // A dated GPX/KML position may not carry a sensor accuracy reading.
    // Trust the submitted position without synthesizing a reading in history.
    fix.horizontal_mm
        .or(imported.then_some(0))
        .filter(|&mm| mm <= 20_000)
        .map(|mm| f64::from(mm) / 1000.0)
}

fn plausible(a: &Fix, b: &Fix, meters: f64, elapsed_ms: u64) -> bool {
    if elapsed_ms == 0 || elapsed_ms > 15_000 {
        return false;
    }
    let (low, high) = match (a.speed_mm_s, b.speed_mm_s) {
        (Some(x), Some(y)) => (x.min(y), x.max(y)),
        (Some(x), None) | (None, Some(x)) => (x, x),
        (None, None) => return false,
    };
    // Allow for acceleration and noisy pedestrian speed estimates: the range
    // spanned by the endpoints with a factor of two and 2 m/s of slack.
    let speed = meters * 1000.0 / elapsed_ms as f64;
    speed <= 80.0
        && speed + 2.0 >= f64::from(low) / 2000.0
        && speed <= f64::from(high) / 500.0 + 2.0
}

struct Density {
    min: u8,
    max: u8,
    cells: HashMap<Cell, State>,
}

#[derive(Default)]
pub(crate) struct State {
    pub count: u64,
    last_end: u64,
}

impl State {
    pub(crate) fn record(&mut self, span: &Observation) {
        if self.count == 0 || span.start.saturating_sub(self.last_end) >= REVISIT_MS {
            self.count += 1;
        }
        self.last_end = self.last_end.max(span.end);
    }
}

impl Density {
    fn record(&mut self, span: Observation) {
        let mut previous = None;
        span.cells(self.max, |cell| {
            let mut sibling = previous.replace(cell);
            let mut here = cell;
            // A common ancestor was already marked for this same interval.
            while Some(here) != sibling {
                self.cells.entry(here).or_default().record(&span);
                if here.zoom == self.min {
                    break;
                }
                here = here.parent();
                sibling = sibling.map(Cell::parent);
            }
        });
    }
}
