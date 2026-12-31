use compio_postgres::{Executor, PreparedStatement};

pub(super) struct Statements {
    pub account: PreparedStatement,
    pub create: PreparedStatement,
    pub advance: PreparedStatement,
    pub progress: PreparedStatement,
    pub replay: PreparedStatement,
    pub overlap: PreparedStatement,
    pub accept: PreparedStatement,
    pub insert: PreparedStatement,
    pub existing: PreparedStatement,
    pub record: PreparedStatement,
    pub edits: PreparedStatement,
    pub affected: PreparedStatement,
    pub remove: PreparedStatement,
    pub remove_import: PreparedStatement,
    pub search: PreparedStatement,
    pub archive: PreparedStatement,
    pub cached: PreparedStatement,
    pub evict: PreparedStatement,
    pub cache: PreparedStatement,
}

impl Statements {
    pub async fn prepare(db: &mut impl Executor) -> Result<Self, compio_postgres::Error> {
        Ok(Self {
            account: db
                .prepare(
                    "SELECT id, revision FROM accounts
                     WHERE issuer = $1 AND subject = $2 FOR UPDATE",
                )
                .await?,
            create: db
                .prepare(
                    "INSERT INTO accounts (issuer, subject) VALUES ($1, $2)
                     ON CONFLICT (issuer, subject) DO UPDATE SET subject = EXCLUDED.subject
                     RETURNING id, revision",
                )
                .await?,
            advance: db
                .prepare(
                    "WITH expired AS (DELETE FROM density WHERE account = $1)
                     UPDATE accounts SET revision = revision + 1 WHERE id = $1 RETURNING revision",
                )
                .await?,
            progress: db
                .prepare(
                    "SELECT next_seq FROM receipts WHERE account = $1 AND stream = $2
                     ORDER BY first_seq DESC LIMIT 1",
                )
                .await?,
            replay: db
                .prepare(
                    "SELECT id, digest = $5 FROM receipts WHERE account = $1 AND stream = $2
                     AND first_seq <= $3 AND next_seq >= $4 AND import_id = $6
                     ORDER BY first_seq DESC LIMIT 1",
                )
                .await?,
            overlap: db
                .prepare(
                    "SELECT first_seq, body FROM chunks WHERE receipt = $1
                     AND first_seq < $3 AND first_seq > $2::bigint - coalesce(samples, 4096)
                     ORDER BY first_seq",
                )
                .await?,
            accept: db
                .prepare(
                    "INSERT INTO receipts (account, stream, first_seq, next_seq, digest, \
                     import_id)
                     VALUES ($1,$2,$3,$4,$5,$6) RETURNING id",
                )
                .await?,
            insert: db
                .prepare(
                    "INSERT INTO chunks (receipt, first_seq, samples, min_ms, max_ms, bounds, \
                     body)
                     VALUES ($1,$2,$3,$4,$5,ST_MakeEnvelope($6,$7,$8,$9,4326),$10)",
                )
                .await?,
            existing: db
                .prepare("SELECT body FROM edits WHERE account = $1 AND id = $2")
                .await?,
            record: db
                .prepare(
                    "INSERT INTO edits (account, id, revision, kind, body) VALUES ($1,$2,$3,$4,$5)",
                )
                .await?,
            edits: db
                .prepare(
                    "SELECT revision, body FROM edits WHERE account = $1 AND revision > $2
                     AND (NOT $3::boolean OR kind IN ('delete', 'remove'))
                     ORDER BY revision LIMIT 8",
                )
                .await?,
            affected: db
                .prepare(
                    "SELECT c.id, c.receipt, c.first_seq, c.body, r.stream, r.import_id
                     FROM chunks c JOIN receipts r ON r.id = c.receipt
                     WHERE r.account = $1 AND c.id < $2 AND c.max_ms >= $3 AND c.min_ms <= $4
                     ORDER BY c.id DESC LIMIT 8",
                )
                .await?,
            remove: db.prepare("DELETE FROM chunks WHERE id = $1").await?,
            remove_import: db
                .prepare(
                    "DELETE FROM chunks c USING receipts r WHERE c.receipt = r.id
                     AND r.account = $1 AND r.stream = $2 AND r.import_id = $3",
                )
                .await?,
            search: db
                .prepare(
                    "SELECT c.id, c.body FROM chunks c JOIN receipts r ON r.id = c.receipt
                     WHERE r.account = $1 AND c.id > $2 AND c.max_ms >= $3 AND c.min_ms <= $4
                     AND (cardinality($5::text[]) = 0 OR encode(r.stream, 'hex') = ANY($5))
                     AND (c.bounds && ST_MakeEnvelope($6,$7,$8,$9,4326)
                       OR c.bounds && ST_MakeEnvelope($10,$7,$11,$9,4326)) ORDER BY c.id LIMIT 8",
                )
                .await?,
            archive: db
                .prepare(
                    "SELECT r.id, r.stream, r.import_id, r.first_seq, r.next_seq,
                            c.first_seq, c.samples, c.body
                     FROM (SELECT * FROM receipts WHERE account = $1 AND id > $2
                           AND (cardinality($3::text[]) = 0 OR encode(stream, 'hex') = ANY($3))
                           ORDER BY id LIMIT 8) r
                     LEFT JOIN chunks c ON c.receipt = r.id ORDER BY r.id, c.first_seq",
                )
                .await?,
            cached: db
                .prepare(
                    "SELECT part, body FROM density
                     WHERE account = $1 AND zoom = $2 AND revision = $3 AND filters = $4
                     AND part > $5 AND (part = 0 OR bounds && ST_MakeEnvelope($6,$7,$8,$9,4326)
                       OR bounds && ST_MakeEnvelope($10,$7,$11,$9,4326)) ORDER BY part LIMIT 8",
                )
                .await?,
            evict: db
                .prepare("DELETE FROM density WHERE account = $1 AND zoom = $2")
                .await?,
            cache: db
                .prepare(
                    "INSERT INTO density (account, zoom, revision, filters, part, bounds, body)
                     VALUES ($1,$2,$3,$4,$5,ST_MakeEnvelope($6,$7,$8,$9,4326),$10)",
                )
                .await?,
        })
    }
}
