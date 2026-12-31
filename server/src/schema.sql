-- Serialize first startup across workers. The schema batch runs in one implicit
-- transaction; no connection retains this lock while serving requests.
DO $$ BEGIN PERFORM pg_advisory_xact_lock(1819239285); END $$;
CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE IF NOT EXISTS accounts (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    issuer text NOT NULL,
    subject text NOT NULL,
    revision bigint NOT NULL DEFAULT 0,
    UNIQUE (issuer, subject)
);

-- Receipts survive erasure. They contain no coordinates or capture times.
CREATE TABLE IF NOT EXISTS receipts (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    account bigint NOT NULL REFERENCES accounts ON DELETE CASCADE,
    stream bytea NOT NULL CHECK (octet_length(stream) = 16),
    first_seq bigint NOT NULL CHECK (first_seq >= 0),
    next_seq bigint NOT NULL CHECK (next_seq > first_seq),
    import_id bytea NOT NULL CHECK (octet_length(import_id) IN (0, 8)),
    digest bytea NOT NULL,
    UNIQUE (account, stream, first_seq)
);
CREATE INDEX IF NOT EXISTS receipt_order ON receipts (account, id);

CREATE TABLE IF NOT EXISTS chunks (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    receipt bigint NOT NULL REFERENCES receipts ON DELETE CASCADE,
    first_seq bigint NOT NULL,
    samples integer NOT NULL CHECK (samples BETWEEN 1 AND 4096),
    min_ms bigint NOT NULL,
    max_ms bigint NOT NULL,
    bounds geometry(Geometry, 4326) NOT NULL,
    body bytea NOT NULL,
    UNIQUE (receipt, first_seq)
);
CREATE INDEX IF NOT EXISTS chunk_bounds ON chunks USING gist(bounds);

CREATE TABLE IF NOT EXISTS edits (
    account bigint NOT NULL REFERENCES accounts ON DELETE CASCADE,
    id text NOT NULL,
    revision bigint NOT NULL,
    kind text NOT NULL,
    body bytea NOT NULL,
    PRIMARY KEY (account, id),
    UNIQUE (account, revision)
);

-- One rebuildable, complete filtered view per zoom. Never sum counts from
-- separate streams, dates, viewports or child cells.
CREATE TABLE IF NOT EXISTS density (
    account bigint NOT NULL REFERENCES accounts ON DELETE CASCADE,
    zoom integer NOT NULL,
    revision bigint NOT NULL,
    filters bytea NOT NULL,
    part bigint NOT NULL,
    bounds geometry(Geometry, 4326) NOT NULL,
    body bytea NOT NULL,
    PRIMARY KEY (account, zoom, part)
);
CREATE INDEX IF NOT EXISTS density_bounds ON density USING gist(bounds);

-- Promote pre-edit interval tombstones without reopening deleted intervals.
-- The old compressed chunks carry their own sample count in the codec.
DO $$
BEGIN
    IF to_regclass('erasures') IS NOT NULL THEN
        ALTER TABLE accounts ADD COLUMN revision bigint NOT NULL DEFAULT 0;
        ALTER TABLE chunks ADD COLUMN samples integer CHECK (samples BETWEEN 1 AND 4096);
        INSERT INTO edits (account, id, revision, kind, body)
        SELECT account, id, row_number() OVER (PARTITION BY account ORDER BY start_ms, end_ms),
               'delete', convert_to(json_build_object('id', id, 'kind', 'delete', 'at', end_ms - 1,
                                                      'start', start_ms, 'end', end_ms)::text, 'UTF8')
        FROM (SELECT *, md5(row(account, start_ms, end_ms)::text)::uuid::text AS id FROM erasures) e;
        UPDATE accounts SET revision = (SELECT count(*) FROM edits WHERE account = accounts.id)
                                    + (SELECT count(*) FROM receipts WHERE account = accounts.id);
        DROP TABLE erasures;
    END IF;
END $$;
