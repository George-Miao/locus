use base64::Engine;
use base64::engine::general_purpose::STANDARD;
use compio_postgres::types::Parameter as P;
use compio_postgres::{Executor, WireTransport};
use locus_core::codec;
use locus_core::sync::{Origin, Stream};
use serde::Serialize;

use crate::{Account, Error, Statements, Store};

#[derive(Debug, Serialize)]
pub struct BackupPage {
    pub revision: i64,
    pub frames: Vec<String>,
    pub after: Option<i64>,
}

impl<T: WireTransport> Store<T> {
    /// A receipt is indivisible for paging, even if a deletion split the body.
    pub async fn backup(
        &mut self,
        user: Account<'_>,
        after: i64,
        revision: Option<i64>,
    ) -> Result<BackupPage, Error> {
        self.with_account(user, async |sql, tx, owner| {
            owner.check(after, revision)?;
            let mut frames = Vec::new();
            let after = sql
                .frames(tx, owner.id, after, &[], |bytes| {
                    frames.push(STANDARD.encode(bytes));
                })
                .await?;
            Ok(BackupPage {
                revision: owner.revision,
                frames,
                after,
            })
        })
        .await
    }
}

pub(super) fn origin(stream: &[u8], import: &[u8]) -> Origin {
    Origin {
        stream: Stream(
            stream
                .try_into()
                .expect("stream length constrained by schema"),
        ),
        import: (!import.is_empty()).then(|| {
            u64::from_le_bytes(
                import
                    .try_into()
                    .expect("import length constrained by schema"),
            )
        }),
    }
}

impl Statements {
    pub(super) async fn frames(
        &self,
        tx: &mut impl Executor,
        owner: i64,
        after: i64,
        streams: &[&str],
        mut emit: impl FnMut(Vec<u8>),
    ) -> Result<Option<i64>, Error> {
        let (rows, _) = tx
            .query_collect(
                &self.archive,
                &[owner.into(), after.into(), P::text_array(streams)],
            )
            .await?;
        let mut rows = rows.rows().peekable();
        let mut receipts = 0;
        let mut cursor = after;
        while let Some(mut row) = rows.next() {
            receipts += 1;
            cursor = row.get(0)?;
            let source = origin(row.get(1)?, row.get(2)?);
            let mut next: i64 = row.get(3)?;
            let end: i64 = row.get(4)?;
            while let Some(first) = row.get::<Option<i64>>(5)? {
                if first > next {
                    emit(source.skip(next, (first - next) as usize)?);
                }
                let body: &[u8] = row.get(7)?;
                let count = match row.get::<Option<i32>>(6)? {
                    Some(count) => count as usize,
                    None => codec::decode(body)?.len(),
                };
                emit(source.frame(first, count, body));
                next = first + count as i64;
                let Some(following) = rows.peek() else { break };
                if following.get::<i64>(0)? != cursor {
                    break;
                }
                row = rows.next().expect("peeked chunk of the same receipt");
            }
            if next < end {
                emit(source.skip(next, (end - next) as usize)?);
            }
        }
        Ok((receipts == 8).then_some(cursor))
    }
}
