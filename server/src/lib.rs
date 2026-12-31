//! PostgreSQL history store. Keep one store per Compio worker connection.

mod archive;
mod changes;
mod ingest;
mod map;
mod statements;

use compio_postgres::types::Parameter as P;
use compio_postgres::{Connection, Executor, Transaction, WireTransport};
use locus_core::{codec, history, sync};
use statements::Statements;

pub use self::archive::BackupPage;
pub use self::changes::Changes;
pub use self::map::{MapPage, SearchPage};

/// Pass verified OIDC claims, never identity supplied in an upload.
#[derive(Clone, Copy, Debug)]
pub struct Account<'a> {
    pub issuer: &'a str,
    pub subject: &'a str,
}

#[derive(Debug, thiserror::Error)]
pub enum Error {
    #[error(transparent)]
    Database(#[from] compio_postgres::Error),

    #[error(transparent)]
    Row(#[from] compio_postgres::types::CodecError),

    #[error(transparent)]
    Upload(#[from] sync::Error),

    #[error(transparent)]
    Chunk(#[from] codec::Error),

    #[error(transparent)]
    History(#[from] history::Error),

    #[error(transparent)]
    Json(#[from] serde_json::Error),

    #[error("missing sequences starting at {0}")]
    Gap(i64),

    #[error("overlapping or conflicting upload, next sequence is {0}")]
    Conflict(i64),

    #[error("history changed; restart from the first page")]
    Stale,

    #[error("an edit ID cannot be reused with a different operation")]
    EditConflict,

    #[error("expected a 32-character lowercase hexadecimal stream ID")]
    Stream,

    #[error("import ID must be a positive signed 64-bit number")]
    Import,

    #[error("invalid page cursor")]
    Cursor,
}

pub struct Store<T: WireTransport> {
    db: Connection<T>,
    sql: Statements,
}

#[derive(Clone, Copy)]
struct Snapshot {
    id: i64,
    revision: i64,
}

impl Snapshot {
    fn check(self, after: i64, revision: Option<i64>) -> Result<(), Error> {
        if after < 0 {
            return Err(Error::Cursor);
        }
        if (after != 0 || revision.is_some()) && revision != Some(self.revision) {
            return Err(Error::Stale);
        }
        Ok(())
    }
}

impl<T: WireTransport> Store<T> {
    pub async fn open(mut db: Connection<T>) -> Result<Self, Error> {
        db.simple_collect(include_str!("schema.sql")).await?;
        let sql = Statements::prepare(&mut db).await?;
        Ok(Self { db, sql })
    }

    // Hold the same row lock for the revision check, all reads, writes and
    // cache publication. A first upload from an unknown device cannot race a
    // deletion, nor can a read combine data from two revisions.
    async fn with_account<R>(
        &mut self,
        user: Account<'_>,
        action: impl AsyncFnOnce(&Statements, &mut Transaction<'_, T>, Snapshot) -> Result<R, Error>,
    ) -> Result<R, Error> {
        let mut tx = self.db.begin().await?;
        let result = async {
            let params = [P::text(user.issuer), P::text(user.subject)];
            let (mut rows, _) = tx.query_collect(&self.sql.account, &params).await?;
            if rows.len() == 0 {
                (rows, _) = tx.query_collect(&self.sql.create, &params).await?;
            }
            let row = rows.get(0).expect("account upsert returns the locked row");
            let owner = Snapshot {
                id: row.get(0)?,
                revision: row.get(1)?,
            };
            action(&self.sql, &mut tx, owner).await
        }
        .await;
        match result {
            Ok(value) => {
                tx.commit().await?;
                Ok(value)
            }
            Err(error) => {
                tx.rollback().await?;
                Err(error)
            }
        }
    }
}

fn stream(id: &str) -> Result<[u8; 16], Error> {
    let mut bytes = [0; 16];
    if id.bytes().any(|c| c.is_ascii_uppercase()) {
        return Err(Error::Stream);
    }
    hex::decode_to_slice(id, &mut bytes).map_err(|_| Error::Stream)?;
    Ok(bytes)
}

fn degrees(e7: i32) -> P<'static> {
    (f64::from(e7) / 10_000_000.0).into()
}
