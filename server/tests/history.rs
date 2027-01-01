use std::process::Command;

use base64::Engine;
use base64::engine::general_purpose::STANDARD;
use compio_postgres::{
    AuthenticationPolicy, Connection, ConnectionOptions, QueryLimits, UnixConfig, UnixOptions,
    WireLimits,
};
use locus_core::history::{Coord, Dot, Edit, Query, Shape};
use locus_core::sync::{Origin, Stream, Upload};
use locus_core::{Fix, Point, Provider};
use locus_server::{Account, Error, Store};
use tempfile::TempDir;

struct Cluster(TempDir);

impl Cluster {
    fn start() -> Self {
        let root = tempfile::tempdir().unwrap();
        let path = root.path();
        let init = Command::new("initdb")
            .current_dir(path)
            .args([
                "-D",
                "data",
                "--no-locale",
                "-E",
                "UTF8",
                "-U",
                "locus",
                "-A",
                "trust",
            ])
            .output()
            .unwrap();
        assert!(
            init.status.success(),
            "{}",
            String::from_utf8_lossy(&init.stderr)
        );
        let start = Command::new("pg_ctl")
            .current_dir(path)
            .args([
                "-D",
                "data",
                "-l",
                "server.log",
                "-o",
                "-h '' -k .. -p 5432",
                "-w",
                "start",
            ])
            .status()
            .unwrap();
        assert!(start.success());
        Self(root)
    }

    fn config(&self) -> UnixConfig {
        UnixConfig::new(
            self.0.path().join(".s.PGSQL.5432"),
            "locus",
            "postgres",
            AuthenticationPolicy::AllowAuthenticationOk,
            UnixOptions::low_latency(),
            ConnectionOptions::internet_service()
                .with_wire_limits(WireLimits::large())
                .with_query_limits(QueryLimits::large_results()),
        )
    }
}

impl Drop for Cluster {
    fn drop(&mut self) {
        let _ = Command::new("pg_ctl")
            .current_dir(self.0.path())
            .args(["-D", "data", "-m", "fast", "-w", "stop"])
            .status();
    }
}

const USER: Account<'static> = Account {
    issuer: "https://a.example",
    subject: "one",
};

fn operation(id: u64, kind: &str) -> Edit {
    Edit {
        id: format!("00000000-0000-0000-0000-{id:012x}"),
        kind: kind.into(),
        at: 100,
        seen: Vec::new(),
        shapes: Vec::new(),
        start: None,
        end: None,
        target: None,
        stream: None,
        import: None,
    }
}

fn sample(time: i64, lon: i32) -> Fix {
    Fix {
        horizontal_mm: Some(1_000),
        ..Fix::new(time, Point::new(0, lon).unwrap(), Provider::Gps)
    }
}

fn viewport() -> Query {
    Query {
        vertices: [
            (-5_000, -5_000),
            (5_000, -5_000),
            (5_000, 5_000),
            (-5_000, 5_000),
        ]
        .map(|(lon_e7, lat_e7)| Coord { lat_e7, lon_e7 })
        .to_vec(),
        zoom: 22,
        ..Query::default()
    }
}

#[compio::test]
async fn receipt_replay_polygon_query_and_offline_erasure() -> Result<(), Error> {
    let cluster = Cluster::start();
    let mut db = Store::open(Connection::connect_unix(cluster.config()).await?).await?;
    let a = USER;
    let b = Account {
        issuer: "https://b.example",
        ..a
    };
    let origin = Origin {
        stream: Stream([1; 16]),
        import: Some(1),
    };
    let other = Origin {
        stream: Stream([2; 16]),
        ..origin
    };
    let p = |x, y| Point::new(y, x).unwrap();
    let triangle = Query {
        vertices: [p(0, 0), p(10, 0), p(0, 10)].map(Coord::from).to_vec(),
        start: Some(0),
        end: Some(40),
        ..Query::default()
    };
    let sample = |time_ms, x, y| Fix::new(time_ms, p(x, y), Provider::Fused);
    let fixes = [
        sample(0, 0, 0),
        sample(10, 1, 1),
        sample(20, 5, 5),
        sample(30, 8, 8),
    ];
    let body = origin.seal(0, &fixes)?;
    assert_eq!(db.ingest(a, &body).await?, 4);
    assert_eq!(db.ingest(b, &body).await?, 4);
    assert!(matches!(
        db.ingest(a, &origin.skip(5, 1)?).await,
        Err(Error::Gap { next: 4 })
    ));
    assert!(matches!(
        db.ingest(a, &origin.seal(0, &[fixes[1]])?).await,
        Err(Error::Conflict { next: 4 })
    ));
    assert_eq!(db.query(a, &triangle).await?.fixes, fixes[..3]);
    let rule = Edit {
        start: Some(10),
        end: Some(20),
        ..operation(1, "delete")
    };
    db.edit(a, &rule).await?;
    drop(db);
    let mut db = Store::open(Connection::connect_unix(cluster.config()).await?).await?;
    assert_eq!(db.ingest(a, &body).await?, 4);
    assert_eq!(db.query(a, &triangle).await?.fixes, [fixes[0], fixes[2]]);
    let window = Query {
        start: Some(10),
        end: Some(20),
        ..triangle
    };
    assert_eq!(db.query(b, &window).await?.fixes, [fixes[1]]);
    assert_eq!(db.ingest(a, &other.seal(0, &fixes)?).await?, 4);
    assert!(db.query(a, &window).await?.fixes.is_empty());
    assert_eq!(db.ingest(a, &other.skip(4, 26)?).await?, 30);
    let edge = sample(50, -1_799_999_999, 0);
    assert_eq!(db.ingest(a, &other.seal(30, &[edge])?).await?, 31);
    let x = 1_790_000_000;
    let seam = Query {
        vertices: [p(x, -10), p(-x, -10), p(-x, 10), p(x, 10)]
            .map(Coord::from)
            .to_vec(),
        ..Query::default()
    };
    assert_eq!(db.query(a, &seam).await?.fixes, [edge]);
    Ok(())
}

#[compio::test]
async fn deletion_between_pages_invalidates_search_and_backup() -> Result<(), Error> {
    let cluster = Cluster::start();
    let mut db = Store::open(Connection::connect_unix(cluster.config()).await?).await?;
    let mut writer = Store::open(Connection::connect_unix(cluster.config()).await?).await?;
    let source = Origin {
        stream: Stream([8; 16]),
        import: None,
    };
    let first = source.seal(0, &[sample(0, 0), sample(1, 0), sample(2, 0)])?;
    db.ingest(USER, &first).await?;
    for seq in 3..12 {
        db.ingest(USER, &source.seal(seq, &[sample(seq, 0)])?)
            .await?;
    }
    let mut query = viewport();
    let page = db.query(USER, &query).await?;
    let archive = db.backup(USER, 0, None).await?;
    assert_eq!(page.revision, archive.revision);
    query.after = page.after.unwrap();
    assert!(matches!(db.query(USER, &query).await, Err(Error::Stale)));
    query.revision = Some(page.revision);

    // Splitting a previously returned chunk gives its survivors new row IDs.
    // Continuing by row ID alone would silently return those samples twice.
    let delete = Edit {
        start: Some(1),
        end: Some(2),
        ..operation(1, "delete")
    };
    writer.edit(USER, &delete).await?;
    assert!(matches!(db.query(USER, &query).await, Err(Error::Stale)));
    assert!(matches!(
        db.backup(USER, archive.after.unwrap(), query.revision)
            .await,
        Err(Error::Stale)
    ));

    let mut query = viewport();
    let mut times = Vec::new();
    loop {
        let page = db.query(USER, &query).await?;
        times.extend(page.fixes.iter().map(|fix| fix.time_ms));
        query.revision = Some(page.revision);
        let Some(after) = page.after else { break };
        query.after = after;
    }
    times.sort_unstable();
    assert_eq!(times, [0, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
    assert_eq!(query.revision, Some(archive.revision + 1));
    assert_eq!(db.ingest(USER, &first).await?, 12);
    let mut cursor = 0;
    let mut seq = 0;
    loop {
        let page = db.backup(USER, cursor, query.revision).await?;
        for encoded in page.frames {
            let frame = STANDARD.decode(encoded).expect("backup frames are base64");
            let upload = Upload::parse(&frame)?;
            assert_eq!(upload.origin(), source);
            assert_eq!(upload.range().start, seq);
            if seq == 1 {
                assert_eq!(upload.range(), 1..2);
                assert!(upload.fixes().is_empty());
            } else {
                assert_eq!(upload.fixes(), [sample(seq, 0)]);
            }
            assert_eq!(db.ingest(USER, &frame).await?, 12);
            seq = upload.range().end;
        }
        let Some(after) = page.after else { break };
        cursor = after;
    }
    assert_eq!(seq, 12);
    assert_eq!(db.progress(USER, &hex::encode(source.stream.0)).await?, 12);
    assert_eq!(db.changes(USER, archive.revision).await?.edits, [delete]);
    Ok(())
}

#[compio::test]
async fn import_identity_retries_area_rules_and_late_frames() -> Result<(), Error> {
    let cluster = Cluster::start();
    let mut db = Store::open(Connection::connect_unix(cluster.config()).await?).await?;
    let a = Origin {
        stream: Stream([1; 16]),
        import: Some(77),
    };
    let b = Origin {
        stream: Stream([2; 16]),
        ..a
    };
    let track = [sample(10, 0), sample(20, 4_000), sample(101, 0)];
    let one = a.seal(0, &track)?;
    db.ingest(USER, &one).await?;
    let area = Shape {
        points: vec![track[0].point.into()],
        width_m: 8.0,
        fill: false,
    };
    let import = Edit {
        stream: Some(hex::encode(a.stream.0)),
        import: Some(77),
        shapes: vec![area.clone()],
        ..operation(1, "import")
    };
    db.edit(USER, &import).await?;
    let revision = db.changes(USER, 0).await?.revision;
    db.edit(USER, &import).await?;
    let mut conflict = import.clone();
    conflict.at += 1;
    assert!(matches!(
        db.edit(USER, &conflict).await,
        Err(Error::EditConflict)
    ));
    let changes = db.changes(USER, 0).await?;
    assert_eq!(changes.revision, revision);
    assert_eq!(changes.edits, [import]);
    let delete = Edit {
        shapes: vec![area],
        ..operation(2, "delete")
    };
    db.edit(USER, &delete).await?;
    db.ingest(USER, &b.seal(0, &track)?).await?;
    let mut query = viewport();
    for stream in [a.stream, b.stream] {
        query.streams = vec![hex::encode(stream.0)];
        assert_eq!(db.query(USER, &query).await?.fixes, track[1..]);
    }
    let remove = Edit {
        stream: Some(hex::encode(a.stream.0)),
        import: Some(77),
        ..operation(3, "remove")
    };
    db.edit(USER, &remove).await?;
    db.edit(USER, &remove).await?;
    assert_eq!(db.ingest(USER, &one).await?, 3);
    assert_eq!(db.ingest(USER, &a.seal(3, &[sample(200, 0)])?).await?, 4);
    assert_eq!(db.query(USER, &viewport()).await?.fixes, track[1..]);
    let archive = db.backup(USER, 0, None).await?;
    let mut skipped = 0;
    for encoded in archive.frames {
        let bytes = STANDARD.decode(encoded).expect("backup frames are base64");
        let upload = Upload::parse(&bytes)?;
        if upload.origin() == a {
            assert!(upload.fixes().is_empty());
            assert_eq!(upload.range().start, skipped);
            skipped = upload.range().end;
        }
    }
    assert_eq!(skipped, 4);
    Ok(())
}

#[compio::test]
async fn density_rebuilds_from_all_selected_observations() -> Result<(), Error> {
    let cluster = Cluster::start();
    let mut db = Store::open(Connection::connect_unix(cluster.config()).await?).await?;
    let local = Origin {
        stream: Stream([3; 16]),
        import: None,
    };
    let away = Origin {
        stream: Stream([4; 16]),
        ..local
    };
    let query = viewport();
    let dot = Dot {
        lat_e7: 0,
        lon_e7: 0,
        count: 1,
    };
    db.ingest(USER, &local.seal(0, &[sample(0, 0), sample(1_920_000, 0)])?)
        .await?;
    let page = db.map(USER, &query).await?;
    assert_eq!(page.dots, [dot]);
    let visits: Vec<_> = (0..=32).map(|i| sample(i * 60_000, 1_000_000)).collect();
    db.ingest(USER, &away.seal(0, &visits)?).await?;
    let page = db.map(USER, &query).await?;
    assert_eq!(page.dots, [Dot { count: 2, ..dot }]);
    drop(db);
    let mut db = Store::open(Connection::connect_unix(cluster.config()).await?).await?;
    assert_eq!(db.map(USER, &query).await?.dots, page.dots);
    let local_only = Query {
        streams: vec![hex::encode(local.stream.0)],
        ..viewport()
    };
    assert_eq!(db.map(USER, &local_only).await?.dots, [dot]);
    let dated = Query {
        start: Some(1),
        end: Some(1_920_000),
        ..viewport()
    };
    assert!(db.map(USER, &dated).await?.dots.is_empty());
    assert_eq!(db.map(USER, &query).await?.dots, page.dots);
    let erase = Edit {
        at: 2_000_000,
        shapes: vec![Shape {
            points: vec![Coord {
                lat_e7: 0,
                lon_e7: 0,
            }],
            width_m: 20.0,
            fill: false,
        }],
        ..operation(2, "erase")
    };
    db.edit(USER, &erase).await?;
    assert!(db.map(USER, &query).await?.dots.is_empty());
    let raw = Query {
        raw: true,
        ..viewport()
    };
    assert_eq!(db.map(USER, &raw).await?.dots, [Dot { count: 0, ..dot }; 2]);
    let undo = Edit {
        target: Some(erase.id),
        ..operation(3, "undo")
    };
    db.edit(USER, &undo).await?;
    assert_eq!(db.map(USER, &query).await?.dots, page.dots);
    let delete = Edit {
        start: Some(60_000),
        end: Some(1_920_000),
        ..operation(1, "delete")
    };
    db.edit(USER, &delete).await?;
    assert_eq!(db.map(USER, &query).await?.dots, [dot]);
    assert!(matches!(
        db.map(
            USER,
            &Query {
                revision: Some(page.revision),
                ..query
            }
        )
        .await,
        Err(Error::Stale)
    ));
    Ok(())
}
