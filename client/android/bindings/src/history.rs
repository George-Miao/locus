use locus_core::density::{self, Visit};
use locus_core::{Fix, InvalidPoint, InvalidPolygon, Point, Polygon, codec};

#[derive(Debug, snafu::Snafu, uniffi::Error)]
#[uniffi(flat_error)]
pub(crate) enum HistoryError {
    #[snafu(transparent)]
    Coordinates { source: InvalidPoint },

    #[snafu(transparent)]
    Chunk { source: codec::Error },

    #[snafu(transparent)]
    Viewport { source: InvalidPolygon },

    #[snafu(transparent)]
    Density { source: density::Error },
}

#[uniffi::export]
fn encode_chunk(fixes: Vec<Fix>) -> Result<Vec<u8>, HistoryError> {
    Ok(codec::encode(&fixes)?)
}

#[uniffi::export]
fn decode_chunk(bytes: Vec<u8>) -> Result<Vec<Fix>, HistoryError> {
    Ok(codec::decode(&bytes)?)
}

#[uniffi::export]
fn query_chunk(bytes: Vec<u8>, vertices: Vec<Point>) -> Result<Vec<Fix>, HistoryError> {
    let viewport = Polygon::new(&vertices)?;
    let mut fixes = codec::decode(&bytes)?;
    fixes.retain(|fix| viewport.contains(fix.point));
    Ok(fixes)
}

/// Pass continuous tracks, not storage chunks. Split tracks at deleted spans.
#[uniffi::export]
fn rebuild_visits(
    min_zoom: u8,
    max_zoom: u8,
    tracks: Vec<Vec<Fix>>,
    undated: Vec<Point>,
) -> Result<Vec<Visit>, HistoryError> {
    Ok(density::rebuild(min_zoom..=max_zoom, tracks, undated)?)
}
