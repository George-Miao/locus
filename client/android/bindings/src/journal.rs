use std::sync::Mutex;

use locus_core::Fix;
use locus_core::history::{self, Coord, Coverage, Edit, Query, Shape};
use locus_core::sync::{self, Origin, Stream, Upload};
use snafu::{ResultExt, Snafu};

use crate::Coordinates;

#[derive(Debug, Snafu, uniffi::Error)]
#[uniffi(flat_error)]
enum JournalError {
    #[snafu(transparent)]
    History { source: history::Error },

    #[snafu(transparent)]
    Frame { source: sync::Error },

    #[snafu(transparent)]
    Json { source: serde_json::Error },

    #[snafu(display("invalid stream id"))]
    Stream { source: hex::FromHexError },
}

#[derive(uniffi::Record)]
struct FrameInfo {
    stream: String,
    first: i64,
    next: i64,
    fixes: Vec<Fix>,
}

#[uniffi::export]
fn inspect_frame(frame: Vec<u8>) -> Result<FrameInfo, JournalError> {
    let batch = Upload::parse(&frame)?;
    Ok(FrameInfo {
        stream: hex::encode(batch.origin().stream.0),
        first: batch.range().start,
        next: batch.range().end,
        fixes: batch.fixes().to_vec(),
    })
}

#[uniffi::export]
fn seal_frames(
    stream: String,
    import_id: Option<i64>,
    mut first: i64,
    fixes: Vec<Fix>,
) -> Result<Vec<Vec<u8>>, JournalError> {
    let mut id = [0; 16];
    hex::decode_to_slice(stream, &mut id).context(StreamSnafu)?;
    let origin = Origin {
        stream: Stream(id),
        import: import_id.map(|id| id as u64),
    };
    sync::chunks(&fixes)
        .map(|chunk| {
            let frame = origin.seal(first, chunk)?;
            first += chunk.len() as i64;
            Ok(frame)
        })
        .collect()
}

fn parse(edits: &str) -> Result<Vec<Edit>, JournalError> {
    let edits: Vec<Edit> = serde_json::from_str(edits)?;
    for edit in &edits {
        edit.validate()?;
    }
    Ok(edits)
}

#[uniffi::export]
fn validate_edit(edit: String) -> Result<(), JournalError> {
    serde_json::from_str::<Edit>(&edit)?.validate()?;
    Ok(())
}

#[uniffi::export]
fn redact_frame(frame: Vec<u8>, edits: String) -> Result<Vec<Vec<u8>>, JournalError> {
    Ok(history::redact(&frame, &parse(&edits)?)?)
}

// The SQLite-only representation preserves the original E7 endpoints. On
// the wire, including backups, each run is still an ordinary import stroke.
fn unpack(body: &[u8], runs: &[u8]) -> Result<Edit, JournalError> {
    let mut edit: Edit = serde_json::from_slice(body)?;
    if runs.is_empty() {
        return Ok(edit);
    }
    let (rows, tail) = runs.as_chunks::<12>();
    if edit.kind != "import" || !edit.shapes.is_empty() || !tail.is_empty() || rows.len() > 4096 {
        return Err(history::Error::Edit.into());
    }
    edit.shapes = rows
        .iter()
        .map(|row| {
            let lat_e7 = i32::from_be_bytes(row[0..4].try_into().unwrap());
            let first = i32::from_be_bytes(row[4..8].try_into().unwrap());
            let last = i32::from_be_bytes(row[8..12].try_into().unwrap());
            let point = |lon_e7| Coord { lat_e7, lon_e7 };
            Shape {
                points: if first == last {
                    vec![point(first)]
                } else {
                    vec![point(first), point(last)]
                },
                width_m: 0.0,
                fill: false,
            }
        })
        .collect();
    Ok(edit)
}

#[uniffi::export]
fn expand_edit(body: Vec<u8>, runs: Vec<u8>) -> Result<Vec<u8>, JournalError> {
    Ok(serde_json::to_vec(&unpack(&body, &runs)?)?)
}

#[derive(uniffi::Record)]
struct StoredEdit {
    id: String,
    kind: String,
    body: String,
    runs: Option<Vec<u8>>,
}

// Keep wire receipts exact. Never turn a repeated two-point stroke into a
// singleton, or reinterpret a brush, lasso or arbitrary path as a bitmap.
fn pack(edit: &Edit) -> Option<Vec<u8>> {
    if edit.kind != "import" || !(1..=4096).contains(&edit.shapes.len()) {
        return None;
    }
    let mut bytes = Vec::with_capacity(edit.shapes.len() * 12);
    for shape in &edit.shapes {
        if shape.fill || shape.width_m != 0.0 {
            return None;
        }
        let (first, last) = match shape.points.as_slice() {
            [a] => (a, a),
            [a, b] if a.lat_e7 == b.lat_e7 && a != b => (a, b),
            _ => return None,
        };
        bytes.extend_from_slice(&first.lat_e7.to_be_bytes());
        bytes.extend_from_slice(&first.lon_e7.to_be_bytes());
        bytes.extend_from_slice(&last.lon_e7.to_be_bytes());
    }
    Some(bytes)
}

#[uniffi::export]
fn decode_edit(bytes: Vec<u8>) -> Result<StoredEdit, JournalError> {
    let mut edit: Edit = serde_json::from_slice(&bytes)?;
    edit.validate()?;
    let runs = pack(&edit);
    if runs.is_some() {
        edit.shapes.clear();
    }
    Ok(StoredEdit {
        body: serde_json::to_string(&edit)?,
        id: edit.id,
        kind: edit.kind,
        runs,
    })
}

#[uniffi::export]
fn edit_header(body: Vec<u8>) -> Result<String, JournalError> {
    let mut edit: Edit = serde_json::from_slice(&body)?;
    edit.shapes.clear();
    edit.seen.clear();
    Ok(serde_json::to_string(&edit)?)
}

#[derive(Default)]
struct Index {
    coverage: Coverage,
    edits: Vec<Edit>,
}

#[derive(uniffi::Object)]
struct MapEdits(Mutex<Index>);

#[uniffi::export]
impl MapEdits {
    #[uniffi::constructor]
    fn new() -> Self {
        Self(Mutex::default())
    }

    fn append(&self, body: Vec<u8>, runs: Vec<u8>) -> Result<(), JournalError> {
        let edit = unpack(&body, &runs)?;
        let mut index = self.0.lock().expect("map edits poisoned");
        if edit.kind == "import" {
            index.coverage.add(&edit)?;
        } else {
            edit.validate()?;
            index.edits.push(edit);
        }
        Ok(())
    }

    fn render(&self, query: String, frames: Vec<Vec<u8>>) -> Result<String, JournalError> {
        let query: Query = serde_json::from_str(&query)?;
        let index = self.0.lock().expect("map edits poisoned");
        let dots = index.coverage.render(&query, &index.edits, &frames)?;
        Ok(serde_json::to_string(&dots)?)
    }
}

#[uniffi::export]
fn visible_runs(frame: Vec<u8>, edits: String) -> Result<Vec<Vec<Fix>>, JournalError> {
    Ok(history::visible_runs(&frame, &parse(&edits)?)?)
}

fn coordinates(points: Vec<history::Coord>) -> Vec<Coordinates> {
    points
        .into_iter()
        .map(|p| Coordinates {
            lat_e7: p.lat_e7,
            lon_e7: p.lon_e7,
        })
        .collect()
}

#[uniffi::export]
fn visible_coverage(masks: String, addition: Vec<u8>) -> Result<Vec<Coordinates>, JournalError> {
    let mut edits = parse(&masks)?;
    edits.push(serde_json::from_slice(&addition)?);
    Ok(coordinates(history::visible_coverage(&edits)?))
}

#[uniffi::export]
fn preview_shapes(shapes: String) -> Result<Vec<Coordinates>, JournalError> {
    let shapes: Vec<history::Shape> = serde_json::from_str(&shapes)?;
    Ok(coordinates(history::preview(&shapes)?))
}
