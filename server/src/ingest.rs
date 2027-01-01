use compio_postgres::types::Parameter as P;
use compio_postgres::{Executor, WireTransport};
use locus_core::history::Edit;
use locus_core::sync::{Disposition, Origin, Upload};
use locus_core::{Fix, codec};
use sha2::{Digest, Sha256};

use crate::{
    Account, ConflictSnafu, Error, GapSnafu, ImportSnafu, Statements, Store, degrees, stream,
};

impl<T: WireTransport> Store<T> {
    /// Return the durable next sequence only after receipt and data commit
    /// together.
    pub async fn ingest(&mut self, user: Account<'_>, bytes: &[u8]) -> Result<i64, Error> {
        let batch = Upload::parse(bytes)?;
        let origin = batch.origin();
        if origin
            .import
            .is_some_and(|id| id == 0 || id > i64::MAX as u64)
        {
            return ImportSnafu.fail();
        }
        let digest = Sha256::digest(bytes);
        self.with_account(user, async |sql, tx, owner| {
            let stream = P::bytea(&origin.stream.0);
            let seq = batch.range();
            let next = sql.next(tx, owner.id, stream).await?;
            let import = origin.import.map(u64::to_le_bytes);
            let params = [
                owner.id.into(),
                stream,
                seq.start.into(),
                seq.end.into(),
                P::bytea(&digest),
                P::bytea(import.as_ref().map_or(&[], |id| id.as_slice())),
            ];
            match batch.disposition(next) {
                Disposition::Gap => return GapSnafu { next }.fail(),
                Disposition::Overlap => return ConflictSnafu { next }.fail(),
                Disposition::CheckReceipt => {
                    return if sql.matches(tx, &params, &batch).await? {
                        Ok(next)
                    } else {
                        ConflictSnafu { next }.fail()
                    };
                }
                Disposition::Append => {}
            }
            let receipt = tx.query_one(&sql.accept, &params).await?;
            if !batch.fixes().is_empty() {
                let rules = sql.load_edits(tx, owner.id, 0, true).await?;
                let chunk = Chunk {
                    receipt,
                    first: seq.start,
                    fixes: batch.fixes(),
                    body: batch.payload(),
                };
                sql.retain(tx, chunk, None, origin, &rules).await?;
            }
            tx.query_one::<i64>(&sql.advance, &[owner.id.into()])
                .await?;
            Ok(seq.end)
        })
        .await
    }

    pub async fn progress(&mut self, user: Account<'_>, id: &str) -> Result<i64, Error> {
        let bytes = stream(id)?;
        self.with_account(user, async |sql, tx, owner| {
            sql.next(tx, owner.id, P::bytea(&bytes)).await
        })
        .await
    }
}

pub(super) struct Chunk<'a> {
    pub receipt: i64,
    pub first: i64,
    pub fixes: &'a [Fix],
    pub body: &'a [u8],
}

impl Statements {
    async fn next(&self, tx: &mut impl Executor, owner: i64, stream: P<'_>) -> Result<i64, Error> {
        Ok(tx
            .query_opt::<i64>(&self.progress, &[owner.into(), stream])
            .await?
            .unwrap_or(0))
    }

    // An original retry is identified by its digest even after a deletion.
    // A restored backup may instead retry smaller surviving runs or skips.
    // Compare those with the retained sequence slots; never append on replay.
    async fn matches(
        &self,
        tx: &mut impl Executor,
        params: &[P<'_>],
        batch: &Upload<'_>,
    ) -> Result<bool, Error> {
        let (rows, _) = tx.query_collect(&self.replay, params).await?;
        let Some(row) = rows.get(0) else {
            return Ok(false);
        };
        if row.get::<bool>(1)? {
            return Ok(true);
        }
        let seq = batch.range();
        let receipt: i64 = row.get(0)?;
        let (chunks, _) = tx
            .query_collect(
                &self.overlap,
                &[receipt.into(), seq.start.into(), seq.end.into()],
            )
            .await?;
        let mut matched = 0;
        for row in chunks.rows() {
            let first: i64 = row.get(0)?;
            let fixes = codec::decode(row.get(1)?)?;
            let start = first.max(seq.start);
            let end = (first + fixes.len() as i64).min(seq.end);
            if start >= end {
                continue;
            }
            let offset = (start - seq.start) as usize;
            let len = (end - start) as usize;
            let i = (start - first) as usize;
            if batch.fixes().get(offset..offset + len) != Some(&fixes[i..i + len]) {
                return Ok(false);
            }
            matched += len;
        }
        Ok(matched == batch.fixes().len())
    }

    // Receipt gaps are permanent skips. Only rewrite chunks that actually lost
    // fixes, keeping original payloads for the common unmodified upload path.
    pub(super) async fn retain(
        &self,
        tx: &mut impl Executor,
        chunk: Chunk<'_>,
        existing: Option<i64>,
        origin: Origin,
        rules: &[Edit],
    ) -> Result<(), Error> {
        if rules.is_empty() {
            return self.store(tx, &chunk, 0, chunk.fixes.len()).await;
        }
        let mut first = 0;
        for (index, fix) in chunk.fixes.iter().enumerate() {
            if !rules.iter().any(|rule| rule.rejects(origin, fix)) {
                continue;
            }
            if first == 0
                && let Some(id) = existing
            {
                tx.execute(&self.remove, &[id.into()]).await?;
            }
            if first < index {
                self.store(tx, &chunk, first, index).await?;
            }
            first = index + 1;
        }
        if first < chunk.fixes.len() && (first != 0 || existing.is_none()) {
            self.store(tx, &chunk, first, chunk.fixes.len()).await?;
        }
        Ok(())
    }

    async fn store(
        &self,
        tx: &mut impl Executor,
        chunk: &Chunk<'_>,
        first: usize,
        end: usize,
    ) -> Result<(), Error> {
        let fixes = &chunk.fixes[first..end];
        let encoded;
        let bytes = if fixes.len() == chunk.fixes.len() {
            chunk.body
        } else {
            encoded = codec::encode(fixes)?;
            &encoded
        };
        let (mut lo, mut hi) = (i64::MAX, i64::MIN);
        let (mut west, mut east, mut south, mut north) = (i32::MAX, i32::MIN, i32::MAX, i32::MIN);
        for fix in fixes {
            lo = lo.min(fix.time_ms);
            hi = hi.max(fix.time_ms);
            west = west.min(fix.point.lon_e7());
            east = east.max(fix.point.lon_e7());
            south = south.min(fix.point.lat_e7());
            north = north.max(fix.point.lat_e7());
        }
        tx.execute(
            &self.insert,
            &[
                chunk.receipt.into(),
                (chunk.first + first as i64).into(),
                (fixes.len() as i32).into(),
                lo.into(),
                hi.into(),
                degrees(west),
                degrees(south),
                degrees(east),
                degrees(north),
                P::bytea(bytes),
            ],
        )
        .await?;
        Ok(())
    }
}
