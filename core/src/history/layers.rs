use std::collections::{HashMap, HashSet};

use super::{Coord, Coverage, Edit, Error, shape};
use crate::density::{Cell, MAX_ZOOM, grid};
use crate::sync::{Origin, Stream};
use crate::{Fix, Polygon};

/// Only imports have an origin here: removal applies to every piece of that
/// import, even pieces received after the removal, but never to a second copy.
pub(super) struct Rules<'a> {
    deletes: Vec<&'a Edit>,
    removed: HashSet<(Stream, u64)>,
}

impl<'a> Rules<'a> {
    pub fn new(edits: &'a [Edit]) -> Result<Self, Error> {
        let mut deletes = Vec::new();
        let mut removed = HashSet::new();
        for edit in edits {
            match edit.kind.as_str() {
                "delete" => {
                    edit.check()?;
                    deletes.push(edit);
                }
                "remove" => {
                    edit.check()?;
                    let origin = edit.origin().ok_or(Error::Edit)?;
                    removed.insert((origin.stream, origin.import.ok_or(Error::Edit)?));
                }
                _ => {}
            }
        }
        Ok(Self { deletes, removed })
    }

    pub fn removed(&self, origin: Origin) -> bool {
        origin
            .import
            .is_some_and(|id| self.removed.contains(&(origin.stream, id)))
    }

    pub fn deleted(&self, origin: Origin, fix: &Fix) -> bool {
        self.deletes.iter().any(|edit| edit.rejects(origin, fix))
    }

    pub fn breaks(&self, a: &Fix, b: &Fix) -> bool {
        a.time_ms > b.time_ms || self.deletes.iter().any(|edit| edit.crosses(a, b))
    }
}

#[derive(Default)]
pub(super) struct Layers {
    erased: HashMap<Cell, i64>,
    pub undated: HashSet<Cell>,
}

impl Layers {
    // Resolve undo before examining any shapes. An undo may arrive first,
    // and can only cancel a paint or reversible erase, never a tombstone.
    pub fn new(
        edits: &[Edit],
        rules: &Rules<'_>,
        undated: bool,
        streams: &HashSet<Stream>,
        indexed: Option<(&Coverage, u8, Option<&Polygon>)>,
    ) -> Result<Self, Error> {
        let mut undone = HashSet::new();
        for edit in edits {
            if !matches!(edit.kind.as_str(), "delete" | "remove") {
                edit.check()?;
            }
            if edit.kind == "undo" {
                undone.insert(edit.target.as_deref().ok_or(Error::Edit)?);
            }
        }
        let additions = undated
            && (indexed.is_some()
                || edits.iter().any(|e| {
                    !e.shapes.is_empty() && matches!(e.kind.as_str(), "paint" | "import")
                }));
        let mut layers = Self::default();
        let mut barriers = Vec::new();
        for edit in edits {
            match edit.kind.as_str() {
                "erase" if !undone.contains(edit.id.as_str()) => {}
                "delete" if additions && edit.all_time() => {}
                _ => continue,
            }
            let cells = shape::raster(&edit.shapes)?;
            if edit.kind == "erase" {
                for &cell in &cells {
                    let cutoff = layers.erased.entry(cell).or_insert(edit.at);
                    *cutoff = (*cutoff).max(edit.at);
                }
            }
            if additions {
                barriers.push((edit.id.as_str(), cells));
            }
        }
        if !additions {
            return Ok(layers);
        }
        for edit in edits {
            match edit.kind.as_str() {
                "paint" if streams.is_empty() && !undone.contains(edit.id.as_str()) => {}
                "import" if !edit.shapes.is_empty() => {
                    let origin = edit.origin().ok_or(Error::Edit)?;
                    if rules.removed(origin)
                        || (!streams.is_empty() && !streams.contains(&origin.stream))
                    {
                        continue;
                    }
                }
                _ => continue,
            }
            let mut cells = shape::raster(&edit.shapes)?;
            for (id, mask) in &barriers {
                if edit.seen.iter().any(|seen| seen == *id) {
                    continue;
                }
                // An all-time deletion without a shape covers the world.
                if mask.is_empty() {
                    cells.clear();
                    break;
                }
                cells.retain(|cell| !mask.contains(cell));
                if cells.is_empty() {
                    break;
                }
            }
            layers.undated.extend(cells);
        }
        if let Some((index, zoom, viewport)) = indexed {
            index.extend(
                &mut layers.undated,
                rules,
                streams,
                &barriers,
                zoom,
                viewport,
            );
        }
        Ok(layers)
    }

    pub fn has_erasures(&self) -> bool {
        !self.erased.is_empty()
    }

    pub fn hidden(&self, cell: Cell, time: i64) -> bool {
        self.erased.get(&cell).is_some_and(|&cutoff| time <= cutoff)
    }

    pub fn hides(&self, fix: &Fix) -> bool {
        self.has_erasures() && self.hidden(Cell::at(fix.point, MAX_ZOOM), fix.time_ms)
    }

    pub fn breaks(&self, a: &Fix, b: &Fix) -> bool {
        if !self.has_erasures() {
            return false;
        }
        let mut hidden = false;
        // Never create an interpolated bridge when transferring a visible
        // track to another account that won't receive this account's masks.
        let _ = grid::between(a.point, b.point, MAX_ZOOM, 256, |cell| {
            hidden |= self.hidden(cell, a.time_ms);
        });
        hidden
    }
}

pub(super) fn centers(cells: HashSet<Cell>) -> Vec<Coord> {
    let mut cells: Vec<_> = cells.into_iter().collect();
    cells.sort_unstable();
    cells.into_iter().map(|cell| cell.center().into()).collect()
}

/// Undated additions still visible after all removals, erases and deletions.
/// A cross-account transfer carries these cells, not the source edit log.
pub fn visible_coverage(edits: &[Edit]) -> Result<Vec<Coord>, Error> {
    let rules = Rules::new(edits)?;
    Ok(centers(
        Layers::new(edits, &rules, true, &HashSet::new(), None)?.undated,
    ))
}
