use std::collections::HashSet;

use super::layers::{Layers, Rules};
use super::{Edit, Error};
use crate::Fix;
use crate::sync::{Origin, Upload};

/// Rewrite permanently rejected positions as skips. Sequence numbers, import
/// identities and receipts for untouched frames must survive redaction.
pub fn redact(frame: &[u8], edits: &[Edit]) -> Result<Vec<Vec<u8>>, Error> {
    let upload = Upload::parse(frame)?;
    let fixes = upload.fixes();
    if fixes.is_empty() {
        return Ok(vec![frame.to_vec()]);
    }
    let origin = upload.origin();
    let first = upload.range().start;
    let rules = Rules::new(edits)?;
    if rules.removed(origin) {
        return Ok(vec![origin.skip(first, fixes.len())?]);
    }
    let mut frames = Vec::new();
    let mut start = 0;
    let mut skip = false;
    for (index, fix) in fixes.iter().enumerate() {
        if rules.deleted(origin, fix) == skip {
            continue;
        }
        if index > start {
            let sequence = first + start as i64;
            frames.push(if skip {
                origin.skip(sequence, index - start)?
            } else {
                origin.seal(sequence, &fixes[start..index])?
            });
        }
        skip = !skip;
        start = index;
    }
    frames.push(if skip {
        origin.skip(first + start as i64, fixes.len() - start)?
    } else if start == 0 {
        frame.to_vec()
    } else {
        origin.seal(first + start as i64, &fixes[start..])?
    });
    Ok(frames)
}

// A run borrows contiguous slices of decoded frames. Don't concatenate or
// re-decode a multi-year account merely to walk it in timestamp order.
pub(super) struct Run<'a> {
    pub imported: bool,
    parts: Vec<&'a [Fix]>,
}

impl Run<'_> {
    pub fn fixes(&self) -> impl Iterator<Item = Fix> + '_ {
        self.parts.iter().flat_map(|slice| slice.iter().copied())
    }
}

/// `transfer` also removes reversible erasures. For a density query those
/// observations still contribute to the shared clock and only the affected
/// finest cells are masked, including interpolated ones.
pub(super) fn runs<'a>(
    uploads: &'a [Upload<'_>],
    rules: &Rules<'_>,
    transfer: Option<&Layers>,
) -> Vec<Run<'a>> {
    let mut runs: Vec<Run<'_>> = Vec::new();
    let mut previous: Option<(Origin, i64, &Fix)> = None;
    for upload in uploads {
        let origin = upload.origin();
        if rules.removed(origin) {
            continue;
        }
        let first = upload.range().start;
        let fixes = upload.fixes();
        let mut start = 0;
        for (index, fix) in fixes.iter().enumerate() {
            let sequence = first + index as i64;
            let removed = rules.deleted(origin, fix) || transfer.is_some_and(|m| m.hides(fix));
            let split = removed
                || previous.is_none_or(|(last, next, a)| {
                    last != origin
                        || sequence != next
                        || rules.breaks(a, fix)
                        || transfer.is_some_and(|m| m.breaks(a, fix))
                });
            if split {
                if start < index {
                    runs.last_mut()
                        .expect("surviving slice has a run")
                        .parts
                        .push(&fixes[start..index]);
                }
                start = index;
                if removed {
                    start += 1;
                    previous = None;
                    continue;
                }
                runs.push(Run {
                    imported: origin.import.is_some(),
                    parts: Vec::new(),
                });
            }
            previous = Some((origin, sequence + 1, fix));
        }
        if start < fixes.len() {
            runs.last_mut()
                .expect("surviving slice has a run")
                .parts
                .push(&fixes[start..]);
        }
    }
    runs
}

/// Surviving tracks for an explicit cross-account import. Keep each run
/// independent: the destination will not receive the original deletion log.
pub fn visible_runs(frame: &[u8], edits: &[Edit]) -> Result<Vec<Vec<Fix>>, Error> {
    let uploads = [Upload::parse(frame)?];
    let rules = Rules::new(edits)?;
    let layers = Layers::new(edits, &rules, false, &HashSet::new(), None)?;
    Ok(runs(&uploads, &rules, Some(&layers))
        .iter()
        .map(|run| run.fixes().collect())
        .collect())
}
