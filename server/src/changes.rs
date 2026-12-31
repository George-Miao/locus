use compio_postgres::types::Parameter as P;
use compio_postgres::{Executor, WireTransport};
use locus_core::codec;
use locus_core::history::Edit;
use serde::Serialize;

use crate::archive::origin;
use crate::ingest::Chunk;
use crate::{Account, Error, Statements, Store, stream};

#[derive(Debug, Serialize)]
pub struct Changes {
    pub revision: i64,
    pub edits: Vec<Edit>,
}

impl<T: WireTransport> Store<T> {
    /// A stable edit ID is a receipt, not a last-writer-wins register.
    pub async fn edit(&mut self, user: Account<'_>, edit: &Edit) -> Result<(), Error> {
        edit.validate()?;
        self.with_account(user, async |sql, tx, owner| {
            let key = [owner.id.into(), P::text(&edit.id)];
            let (rows, _) = tx.query_collect(&sql.existing, &key).await?;
            if let Some(row) = rows.get(0) {
                let prior: Edit = serde_json::from_slice(row.get(0)?)?;
                return if prior == *edit {
                    Ok(())
                } else {
                    Err(Error::EditConflict)
                };
            }
            let revision: i64 = tx.query_one(&sql.advance, &[owner.id.into()]).await?;
            let body = serde_json::to_vec(edit)?;
            tx.execute(
                &sql.record,
                &[
                    key[0],
                    key[1],
                    revision.into(),
                    P::text(&edit.kind),
                    P::bytea(&body),
                ],
            )
            .await?;
            match edit.kind.as_str() {
                "delete" => sql.redact(tx, owner.id, edit).await?,
                "remove" => {
                    let id = stream(edit.stream.as_deref().expect("validated import stream"))?;
                    let import = edit.import.expect("validated import ID").to_le_bytes();
                    tx.execute(
                        &sql.remove_import,
                        &[owner.id.into(), P::bytea(&id), P::bytea(&import)],
                    )
                    .await?;
                }
                _ => {}
            }
            Ok(())
        })
        .await
    }

    pub async fn changes(&mut self, user: Account<'_>, after: i64) -> Result<Changes, Error> {
        self.with_account(user, async |sql, tx, owner| {
            if after < 0 {
                return Err(Error::Cursor);
            }
            if after > owner.revision {
                return Err(Error::Stale);
            }
            Ok(Changes {
                revision: owner.revision,
                edits: sql.load_edits(tx, owner.id, after, false).await?,
            })
        })
        .await
    }
}

impl Statements {
    pub(super) async fn load_edits(
        &self,
        tx: &mut impl Executor,
        owner: i64,
        mut after: i64,
        permanent: bool,
    ) -> Result<Vec<Edit>, Error> {
        let mut edits = Vec::new();
        loop {
            let (rows, _) = tx
                .query_collect(&self.edits, &[owner.into(), after.into(), permanent.into()])
                .await?;
            for row in rows.rows() {
                after = row.get(0)?;
                edits.push(serde_json::from_slice(row.get(1)?)?);
            }
            if rows.len() < 8 {
                return Ok(edits);
            }
        }
    }

    async fn redact(&self, tx: &mut impl Executor, owner: i64, edit: &Edit) -> Result<(), Error> {
        let lo = edit.start.unwrap_or(i64::MIN);
        let hi = match (edit.start, edit.end) {
            (None, None) => edit.at,
            (_, Some(end)) => end.saturating_sub(1),
            (_, None) => i64::MAX,
        };
        // Replacement chunks get higher IDs. Scan backwards so a replacement
        // whose bounding box still overlaps the lasso is never visited again.
        let mut before = i64::MAX;
        loop {
            let (rows, _) = tx
                .query_collect(
                    &self.affected,
                    &[owner.into(), before.into(), lo.into(), hi.into()],
                )
                .await?;
            for row in rows.rows() {
                before = row.get(0)?;
                let body = row.get(3)?;
                let fixes = codec::decode(body)?;
                let chunk = Chunk {
                    receipt: row.get(1)?,
                    first: row.get(2)?,
                    fixes: &fixes,
                    body,
                };
                let source = origin(row.get(4)?, row.get(5)?);
                self.retain(tx, chunk, Some(before), source, std::slice::from_ref(edit))
                    .await?;
            }
            if rows.len() < 8 {
                return Ok(());
            }
        }
    }
}
