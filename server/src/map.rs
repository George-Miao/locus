use compio_postgres::types::Parameter as P;
use compio_postgres::{Executor, WireTransport};
use locus_core::history::{self, Dot, Query};
use locus_core::{Fix, Point, Polygon, codec};
use serde::Serialize;
use sha2::{Digest, Sha256};

use crate::{Account, Error, Snapshot, Statements, Store, degrees};

#[derive(Debug, Serialize)]
pub struct MapPage {
    pub revision: i64,
    pub dots: Vec<Dot>,
}

/// The cursor advances by candidate chunks, including those with no exact hits.
#[derive(Debug, Serialize)]
pub struct SearchPage {
    pub revision: i64,
    pub fixes: Vec<Fix>,
    pub after: Option<i64>,
}

impl<T: WireTransport> Store<T> {
    /// Exact raw history. Visual edits do not alter raw samples or exports.
    pub async fn query(&mut self, user: Account<'_>, query: &Query) -> Result<SearchPage, Error> {
        let polygon = query.polygon()?;
        self.with_account(user, async |sql, tx, owner| {
            owner.check(query.after, query.revision)?;
            let streams: Vec<_> = query.streams.iter().map(String::as_str).collect();
            let [west, south, east, north, left, right] = envelopes(Some(&polygon));
            let params = [
                owner.id.into(),
                query.after.into(),
                query.start.unwrap_or(i64::MIN).into(),
                query.end.map_or(i64::MAX, |t| t.saturating_sub(1)).into(),
                P::text_array(&streams),
                west,
                south,
                east,
                north,
                left,
                right,
            ];
            let (rows, _) = tx.query_collect(&sql.search, &params).await?;
            let mut fixes = Vec::new();
            let mut after = None;
            for row in rows.rows() {
                after = Some(row.get(0)?);
                fixes.extend(codec::decode(row.get(1)?)?.into_iter().filter(|fix| {
                    query.start.is_none_or(|start| fix.time_ms >= start)
                        && query.end.is_none_or(|end| fix.time_ms < end)
                        && polygon.contains(fix.point)
                }));
            }
            Ok(SearchPage {
                revision: owner.revision,
                fixes,
                after: if rows.len() == 8 { after } else { None },
            })
        })
        .await
    }

    /// Rebuild at the requested zoom using the complete account observation
    /// clock, including all absences outside the viewport and time filter.
    pub async fn map(&mut self, user: Account<'_>, query: &Query) -> Result<MapPage, Error> {
        if query.after != 0 {
            return Err(Error::Cursor);
        }
        let polygon = if query.vertices.is_empty() {
            query.validate()?;
            None
        } else {
            Some(query.polygon()?)
        };
        self.with_account(user, async |sql, tx, owner| {
            owner.check(query.after, query.revision)?;
            let mut dots = if query.raw {
                sql.render(tx, owner.id, query).await?
            } else {
                sql.density(tx, owner, query, polygon.as_ref()).await?
            };
            if !query.raw
                && let Some(area) = &polygon
            {
                dots.retain(|dot| {
                    let point = Point::new(dot.lat_e7, dot.lon_e7).expect("validated density dot");
                    area.contains(point)
                });
            }
            Ok(MapPage {
                revision: owner.revision,
                dots,
            })
        })
        .await
    }
}

fn envelopes(area: Option<&Polygon>) -> [P<'static>; 6] {
    let Some(area) = area else {
        return [
            (-180.0_f64).into(),
            (-90.0_f64).into(),
            180.0_f64.into(),
            90.0_f64.into(),
            (-180.0_f64).into(),
            180.0_f64.into(),
        ];
    };
    let mut boxes = area.envelopes();
    let (sw, ne) = boxes.next().expect("a validated polygon has an envelope");
    let (left, right) = boxes.next().unwrap_or((sw, ne));
    [
        degrees(sw.lon_e7()),
        degrees(sw.lat_e7()),
        degrees(ne.lon_e7()),
        degrees(ne.lat_e7()),
        degrees(left.lon_e7()),
        degrees(right.lon_e7()),
    ]
}

impl Statements {
    async fn render(
        &self,
        tx: &mut impl Executor,
        owner: i64,
        query: &Query,
    ) -> Result<Vec<Dot>, Error> {
        let edits = self.load_edits(tx, owner, 0, false).await?;
        let streams: Vec<_> = query.streams.iter().map(String::as_str).collect();
        let mut frames = Vec::new();
        let mut cursor = 0;
        while let Some(after) = self
            .frames(tx, owner, cursor, &streams, |frame| frames.push(frame))
            .await?
        {
            cursor = after;
        }
        Ok(history::render(query, &edits, &frames)?)
    }

    async fn density(
        &self,
        tx: &mut impl Executor,
        owner: Snapshot,
        query: &Query,
        area: Option<&Polygon>,
    ) -> Result<Vec<Dot>, Error> {
        let filters = Sha256::digest(serde_json::to_vec(&(
            query.start,
            query.end,
            &query.streams,
        ))?);
        let account = P::from(owner.id);
        let zoom = P::from(i32::from(query.zoom));
        let revision = P::from(owner.revision);
        let key = P::bytea(&filters);
        let [west, south, east, north, left, right] = envelopes(area);
        let mut cursor = -1_i64;
        let mut dots = Vec::new();
        loop {
            let params = [
                account,
                zoom,
                revision,
                key,
                cursor.into(),
                west,
                south,
                east,
                north,
                left,
                right,
            ];
            let (rows, _) = tx.query_collect(&self.cached, &params).await?;
            for row in rows.rows() {
                cursor = row.get(0)?;
                dots.extend(serde_json::from_slice::<Vec<Dot>>(row.get(1)?)?);
            }
            if rows.len() < 8 {
                break;
            }
        }
        // Part zero is always selected, distinguishing a cached empty viewport
        // (including a completely empty account) from a cache miss.
        if cursor >= 0 {
            return Ok(dots);
        }
        let world = Query {
            zoom: query.zoom,
            start: query.start,
            end: query.end,
            streams: query.streams.clone(),
            ..Query::default()
        };
        let dots = self.render(tx, owner.id, &world).await?;
        tx.execute(&self.evict, &[account, zoom]).await?;
        const PART: usize = 512;
        for part in 0..dots.len().div_ceil(PART).max(1) {
            let slice = &dots[part * PART..dots.len().min((part + 1) * PART)];
            let (mut west, mut east, mut south, mut north) =
                (i32::MAX, i32::MIN, i32::MAX, i32::MIN);
            for dot in slice {
                west = west.min(dot.lon_e7);
                east = east.max(dot.lon_e7);
                south = south.min(dot.lat_e7);
                north = north.max(dot.lat_e7);
            }
            if slice.is_empty() {
                (west, east, south, north) = (0, 0, 0, 0);
            }
            let body = serde_json::to_vec(slice)?;
            tx.execute(
                &self.cache,
                &[
                    account,
                    zoom,
                    revision,
                    key,
                    (part as i64).into(),
                    degrees(west),
                    degrees(south),
                    degrees(east),
                    degrees(north),
                    P::bytea(&body),
                ],
            )
            .await?;
        }
        Ok(dots)
    }
}
