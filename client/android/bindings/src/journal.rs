use locus_core::Fix;
use locus_core::history::{self, Edit, Query};
use locus_core::sync::{self, Origin, Stream, Upload};

use crate::Coordinates;

#[derive(Debug, thiserror::Error, uniffi::Error)]
#[uniffi(flat_error)]
enum JournalError {
    #[error(transparent)]
    History(#[from] history::Error),

    #[error(transparent)]
    Frame(#[from] sync::Error),

    #[error(transparent)]
    Json(#[from] serde_json::Error),

    #[error("invalid stream id")]
    Stream,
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
    hex::decode_to_slice(stream, &mut id).map_err(|_| JournalError::Stream)?;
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

#[uniffi::export]
fn render_map(query: String, edits: String, frames: Vec<Vec<u8>>) -> Result<String, JournalError> {
    let query: Query = serde_json::from_str(&query)?;
    let dots = history::render(&query, &parse(&edits)?, &frames)?;
    Ok(serde_json::to_string(&dots)?)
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
fn visible_coverage(edits: String) -> Result<Vec<Coordinates>, JournalError> {
    Ok(coordinates(history::visible_coverage(&parse(&edits)?)?))
}

#[uniffi::export]
fn preview_shapes(shapes: String) -> Result<Vec<Coordinates>, JournalError> {
    let shapes: Vec<history::Shape> = serde_json::from_str(&shapes)?;
    Ok(coordinates(history::preview(&shapes)?))
}
