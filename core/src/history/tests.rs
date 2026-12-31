use super::*;
use crate::Provider;
use crate::density::Cell;
use crate::sync::Upload;

const PHONE: Origin = Origin {
    stream: Stream([0x11; 16]),
    import: None,
};
const WATCH: Origin = Origin {
    stream: Stream([0x22; 16]),
    import: None,
};
const WIDTH: u32 = 1 << MAX_ZOOM;

fn cell(x: u32, y: u32) -> Cell {
    Cell {
        zoom: MAX_ZOOM,
        x: WIDTH / 2 + x,
        y: WIDTH / 4 + y,
    }
}

fn p(x: u32, y: u32) -> Coord {
    cell(x, y).center().into()
}

fn line(points: &[Coord]) -> Shape {
    Shape {
        points: points.to_vec(),
        width_m: 0.0,
        fill: false,
    }
}

fn edit(id: u64, kind: &str, shapes: Vec<Shape>) -> Edit {
    Edit {
        id: format!("00000000-0000-4000-8000-{id:012x}"),
        kind: kind.into(),
        at: 100,
        seen: Vec::new(),
        shapes,
        start: None,
        end: None,
        target: None,
        stream: None,
        import: None,
    }
}

fn undo(id: u64, target: &Edit) -> Edit {
    Edit {
        target: Some(target.id.clone()),
        ..edit(id, "undo", vec![])
    }
}

fn import(id: u64, origin: Origin, shapes: Vec<Shape>) -> Edit {
    Edit {
        stream: Some(format!("{:032x}", u128::from_be_bytes(origin.stream.0))),
        import: Some(origin.import.unwrap() as i64),
        ..edit(id, "import", shapes)
    }
}

fn fix(time: i64, x: u32) -> Fix {
    let mut f = Fix::new(time, cell(x, 0).center(), Provider::Gps);
    f.horizontal_mm = Some(1_000);
    f
}

fn street() -> Query {
    Query {
        zoom: MAX_ZOOM,
        ..Query::default()
    }
}

fn dot(x: u32, count: u64) -> Dot {
    Dot::new(cell(x, 0).center(), count)
}

#[test]
fn permanent_redaction_retains_order_identity_and_fresh_fixes() {
    let delete = edit(1, "delete", vec![line(&[p(2, 0)])]);
    let undo = undo(2, &delete);
    let fixes = [fix(0, 1), fix(100, 2), fix(80, 2), fix(101, 2), fix(99, 2)];
    let frame = PHONE.seal(81, &fixes).unwrap();
    let edits = [undo, delete];
    let parts = redact(&frame, &edits).unwrap();
    let parsed: Vec<_> = parts
        .iter()
        .map(|bytes| Upload::parse(bytes).unwrap())
        .collect();
    assert_eq!(
        parsed.iter().map(Upload::range).collect::<Vec<_>>(),
        [81..82, 82..84, 84..85, 85..86]
    );
    assert!(parsed.iter().all(|u| u.origin() == PHONE));
    assert_eq!(parsed[0].fixes(), [fixes[0]]);
    assert!(parsed[1].fixes().is_empty());
    assert_eq!(parsed[2].fixes(), [fixes[3]]);
    assert!(parsed[3].fixes().is_empty());
    let raw = Query {
        raw: true,
        ..street()
    };
    assert_eq!(
        render(&raw, &edits, &[frame]).unwrap(),
        [dot(1, 0), dot(2, 0)]
    );
    assert_eq!(
        render(&raw, &edits, &parts).unwrap(),
        [dot(1, 0), dot(2, 0)]
    );
    assert_eq!(redact(&parts[1], &edits).unwrap(), parts[1..2]);
}

#[test]
fn area_and_half_open_time_intersect_without_snapping_raw_fixes() {
    let mut inside = fix(120, 1);
    let mut nearby = inside;
    nearby.point = Point::new(nearby.point.lat_e7(), nearby.point.lon_e7() + 120).unwrap();
    let mut brush = line(&[p(1, 0)]);
    brush.width_m = 2.0;
    let mut delete = edit(1, "delete", vec![brush]);
    delete.start = Some(120);
    delete.end = Some(150);
    assert!(delete.rejects(PHONE, &inside));
    assert!(!delete.rejects(PHONE, &nearby));
    inside.time_ms = 150;
    assert!(!delete.rejects(PHONE, &inside));
    let paint = edit(2, "paint", vec![line(&[p(1, 0)])]);
    assert_eq!(
        visible_coverage(&[delete.clone(), paint.clone()]).unwrap(),
        [p(1, 0)]
    );
    delete.start = None;
    delete.end = None;
    assert!(visible_coverage(&[delete, paint]).unwrap().is_empty());
}

#[test]
fn skip_time_hole_and_crossed_area_each_break_interpolation_across_frames() {
    let mut a = fix(0, 0);
    a.speed_mm_s = Some(7_600);
    let b = fix(5_000, 4);
    let late = PHONE.seal(1, &[b]).unwrap();
    let first = PHONE.seal(0, &[a]).unwrap();
    let frames = [late, first.clone()];
    let expected: Vec<_> = (0..=4).map(|x| dot(x, 1)).collect();
    assert_eq!(render(&street(), &[], &frames).unwrap(), expected);
    let ends = [dot(0, 1), dot(4, 1)];
    let skipped = [
        first,
        PHONE.skip(1, 1).unwrap(),
        PHONE.seal(2, &[b]).unwrap(),
    ];
    assert_eq!(render(&street(), &[], &skipped).unwrap(), ends);
    let time = Edit {
        start: Some(1_000),
        end: Some(2_000),
        ..edit(1, "delete", vec![])
    };
    let area = Edit {
        at: 6_000,
        ..edit(2, "delete", vec![line(&[p(2, 0)])])
    };
    for delete in [time, area] {
        let edits = [delete];
        assert_eq!(render(&street(), &edits, &frames).unwrap(), ends);
        let same = PHONE.seal(0, &[a, b]).unwrap();
        assert_eq!(visible_runs(&same, &edits).unwrap(), [vec![a], vec![b]]);
    }
}

#[test]
fn import_removal_is_scoped_by_both_stream_and_import_even_for_delayed_frames() {
    let a = Origin {
        import: Some(7),
        ..PHONE
    };
    let b = Origin {
        import: Some(7),
        ..WATCH
    };
    let c = Origin {
        import: Some(8),
        ..PHONE
    };
    let mut remove = import(1, a, vec![]);
    remove.kind = "remove".into();
    let additions = [
        remove.clone(),
        import(2, a, vec![line(&[p(0, 0)])]),
        import(3, b, vec![line(&[p(1, 0)])]),
        import(4, c, vec![line(&[p(2, 0)])]),
    ];
    assert_eq!(visible_coverage(&additions).unwrap(), [p(1, 0), p(2, 0)]);
    let mut old = fix(0, 0);
    old.horizontal_mm = None;
    let frame = a.seal(0, &[old]).unwrap();
    let cleaned = redact(&frame, &additions).unwrap();
    let tombstone = Upload::parse(&cleaned[0]).unwrap();
    assert_eq!(tombstone.origin(), a);
    assert!(tombstone.fixes().is_empty());
    let mut new = fix(1, 4);
    new.horizontal_mm = None;
    let copy = b.seal(0, &[new]).unwrap();
    assert_eq!(visible_runs(&copy, &additions).unwrap(), [vec![new]]);
    let frames = [frame, copy];
    assert_eq!(render(&street(), &[remove], &frames).unwrap(), [dot(4, 1)]);
    let only_b = Query {
        streams: vec!["22".repeat(16)],
        ..street()
    };
    assert_eq!(
        render(&only_b, &additions, &frames).unwrap(),
        [dot(1, 1), dot(4, 1)]
    );
}

#[test]
fn indexed_imports_match_strokes_across_tile_edges_masks_and_viewports() {
    let a = Origin {
        import: Some(1),
        ..PHONE
    };
    let b = Origin {
        import: Some(2),
        ..WATCH
    };
    let erase = edit(1, "erase", vec![line(&[p(254, 0), p(256, 0)])]);
    let delete = edit(2, "delete", vec![line(&[p(257, 0)])]);
    let mut remove = import(3, b, vec![]);
    remove.kind = "remove".into();
    let mut fresh = import(4, a, vec![line(&[p(254, 0)])]);
    fresh.seen.push(erase.id.clone());
    let imports = [
        import(
            5,
            a,
            vec![line(&[p(258, 0), p(254, 0)]), line(&[p(258, 0)])],
        ),
        fresh,
        import(6, b, vec![line(&[p(255, 0), p(260, 2)])]),
    ];
    let mut coverage = Coverage::default();
    for edit in &imports {
        coverage.add(edit).unwrap();
    }
    let frames = [PHONE.seal(0, &[fix(99, 258)]).unwrap()];
    let masks = [
        erase.clone(),
        delete,
        remove,
        undo(7, &erase),
        edit(8, "delete", vec![]),
    ];
    for n in 0..=masks.len() {
        let edits = &masks[..n];
        let wire: Vec<_> = imports.iter().chain(edits).cloned().collect();
        for query in [
            Query::default(),
            Query {
                zoom: 14,
                ..street()
            },
            Query {
                zoom: 18,
                ..street()
            },
            Query {
                streams: vec!["11".repeat(16)],
                ..street()
            },
            Query {
                vertices: vec![p(255, 0), p(257, 0), p(257, 2), p(255, 2)],
                ..street()
            },
            Query {
                start: Some(1),
                ..street()
            },
            Query {
                raw: true,
                ..street()
            },
            street(),
        ] {
            assert_eq!(
                coverage.render(&query, edits, &frames).unwrap(),
                render(&query, &wire, &frames).unwrap(),
                "{n} masks, {query:?}"
            );
        }
    }
}

#[test]
fn causality_not_clocks_or_delivery_order_decides_paint_and_undo() {
    let mut old = edit(1, "paint", vec![line(&[p(0, 0), p(2, 0)])]);
    old.at = i64::MAX;
    let erase = edit(2, "erase", vec![line(&[p(0, 0)])]);
    let delete = edit(3, "delete", vec![line(&[p(1, 0)])]);
    let mut edits = vec![delete.clone(), erase.clone(), old.clone()];
    assert_eq!(visible_coverage(&edits).unwrap(), [p(2, 0)]);
    edits.reverse();
    assert_eq!(visible_coverage(&edits).unwrap(), [p(2, 0)]);
    let mut fresh = import(
        4,
        Origin {
            import: Some(1),
            ..PHONE
        },
        old.shapes.clone(),
    );
    fresh.at = -100;
    fresh.seen.push(erase.id.clone());
    edits.push(fresh.clone());
    assert_eq!(visible_coverage(&edits).unwrap(), [p(0, 0), p(2, 0)]);
    edits.pop();
    fresh.seen.push(delete.id.clone());
    edits.push(fresh);
    assert_eq!(
        visible_coverage(&edits).unwrap(),
        [p(0, 0), p(1, 0), p(2, 0)]
    );
    let cancelled = [
        undo(5, &erase),
        undo(6, &delete),
        old.clone(),
        erase,
        delete,
    ];
    assert_eq!(visible_coverage(&cancelled).unwrap(), [p(0, 0), p(2, 0)]);
    assert!(visible_coverage(&[undo(7, &old), old]).unwrap().is_empty());
}

#[test]
fn concave_lasso_brush_lines_and_preview_agree_at_the_date_line() {
    let mut lasso = line(&[p(0, 0), p(4, 0), p(4, 1), p(1, 1), p(1, 4), p(0, 4)]);
    lasso.fill = true;
    let points = preview(&[lasso.clone()]).unwrap();
    assert!(points.contains(&p(1, 3)));
    assert!(points.contains(&p(3, 1)));
    assert!(!points.contains(&p(3, 3)));
    let delete = edit(1, "delete", vec![lasso.clone()]);
    let mut inside = fix(1, 0);
    inside.point = cell(1, 3).center();
    assert!(delete.rejects(PHONE, &inside));
    inside.point = cell(3, 3).center();
    assert!(!delete.rejects(PHONE, &inside));
    let west = |x| Coord::from(Cell { x, ..cell(0, 0) }.center());
    let stroke = line(&[west(WIDTH - 2), west(1)]);
    let marks = preview(&[stroke.clone()]).unwrap();
    assert_eq!(marks, [west(0), west(1), west(WIDTH - 2), west(WIDTH - 1)]);
    let mut brush = line(&[p(5, 5)]);
    brush.width_m = 12.0;
    let painted = preview(&[brush.clone()]).unwrap();
    assert!(painted.contains(&p(5, 4)));
    assert!(!painted.contains(&p(4, 4)));
    let shapes = vec![stroke, brush, lasso];
    assert_eq!(
        visible_coverage(&[edit(2, "paint", shapes.clone())]).unwrap(),
        preview(&shapes).unwrap()
    );
}

fn trip() -> Vec<Fix> {
    let mut fixes = vec![fix(0, 0)];
    fixes.extend((1..=31).map(|n| fix(60_000 * n, 1)));
    fixes.push(fix(32 * 60_000, 0));
    fixes
}

#[test]
fn overlapping_devices_share_one_clock_with_out_of_view_evidence() {
    let trip = trip();
    let frames = [PHONE.seal(0, &trip).unwrap(), WATCH.seal(0, &trip).unwrap()];
    let paint = edit(1, "paint", vec![line(&[p(0, 0)])]);
    assert_eq!(
        render(&street(), &[paint], &frames).unwrap(),
        [dot(0, 2), dot(1, 1)]
    );
    let mut view = street();
    let home = p(0, 0);
    view.vertices = [(-50, -50), (-50, 50), (50, 50), (50, -50)]
        .map(|(x, y)| Coord {
            lat_e7: home.lat_e7 + y,
            lon_e7: home.lon_e7 + x,
        })
        .to_vec();
    assert_eq!(render(&view, &[], &frames).unwrap(), [dot(0, 2)]);
    let present = WATCH.seal(0, &[fix(15 * 60_000, 0)]).unwrap();
    assert_eq!(
        render(&view, &[], &[frames[0].clone(), present]).unwrap(),
        [dot(0, 1)]
    );
    let coarse = Query {
        zoom: MAX_ZOOM - 1,
        ..street()
    };
    let parent = Cell::at(cell(0, 0).center(), coarse.zoom);
    assert_eq!(
        render(&coarse, &[], &frames).unwrap(),
        [Dot::new(parent.center(), 1)]
    );
}

#[test]
fn reversible_erase_hides_old_visits_not_raw_data_and_restarts_counts() {
    let trip = trip();
    let mut erase = edit(1, "erase", vec![line(&[p(0, 0)])]);
    erase.at = 60_000;
    let old = PHONE.seal(0, &trip[..1]).unwrap();
    let edits = [erase.clone()];
    assert!(visible_runs(&old, &edits).unwrap().is_empty());
    assert!(
        render(&Query::default(), &edits, std::slice::from_ref(&old))
            .unwrap()
            .is_empty()
    );
    let raw = Query {
        raw: true,
        ..street()
    };
    assert_eq!(
        render(&raw, &edits, std::slice::from_ref(&old)).unwrap(),
        [dot(0, 0)]
    );
    let frames = [PHONE.seal(1, &trip[1..]).unwrap(), old];
    assert_eq!(
        render(&street(), &edits, &frames).unwrap(),
        [dot(0, 1), dot(1, 1)]
    );
    let undone = [undo(2, &erase), erase];
    assert_eq!(
        render(&street(), &undone, &frames).unwrap(),
        [dot(0, 2), dot(1, 1)]
    );
}

#[test]
fn filter_counts_an_occupied_interval_with_no_sample_inside_it() {
    let frames = [PHONE.seal(0, &[fix(-30_000, 0), fix(30_000, 0)]).unwrap()];
    let mut query = Query {
        start: Some(0),
        end: Some(1_000),
        ..street()
    };
    let paint = edit(1, "paint", vec![line(&[p(1, 0)])]);
    assert_eq!(render(&query, &[paint], &frames).unwrap(), [dot(0, 1)]);
    query.raw = true;
    assert!(render(&query, &[], &frames).unwrap().is_empty());
    query.raw = false;
    query.start = None;
    query.end = Some(-30_000);
    assert!(render(&query, &[], &frames).unwrap().is_empty());
}

#[test]
fn street_dots_retain_real_positions_and_only_raw_includes_poor_samples() {
    let mut a = fix(0, 0);
    a.point = Point::new(a.point.lat_e7(), a.point.lon_e7() + 12).unwrap();
    a.speed_mm_s = Some(7_600);
    let b = fix(5_000, 4);
    let mut poor = fix(6_000, 6);
    poor.horizontal_mm = Some(20_001);
    let mut unknown = fix(7_000, 7);
    unknown.horizontal_mm = None;
    let frames = [PHONE.seal(0, &[a, b, poor, unknown]).unwrap()];
    let paint = edit(1, "paint", vec![line(&[p(0, 0)]), line(&[p(5, 0)])]);
    let mut expected = vec![Dot::new(a.point, 1)];
    expected.extend((1..=5).map(|x| dot(x, 1)));
    assert_eq!(render(&street(), &[paint], &frames).unwrap(), expected);
    assert_eq!(
        render(
            &Query {
                raw: true,
                ..street()
            },
            &[],
            &frames
        )
        .unwrap(),
        [Dot::new(a.point, 0), dot(4, 0), dot(6, 0), dot(7, 0)]
    );
    let erase = Edit {
        at: 9_000,
        ..edit(2, "erase", vec![line(&[p(2, 0)])])
    };
    let erased = render(&street(), &[erase], &frames).unwrap();
    assert!(!erased.contains(&dot(2, 1)));
    assert!(erased.contains(&dot(3, 1)));
}

#[test]
fn all_time_world_deletion_blocks_backups_not_new_observed_imports() {
    let delete = edit(1, "delete", vec![]);
    let old = import(
        2,
        Origin {
            import: Some(1),
            ..PHONE
        },
        vec![line(&[p(0, 0)])],
    );
    let mut new = import(
        3,
        Origin {
            import: Some(2),
            ..PHONE
        },
        vec![line(&[p(1, 0)])],
    );
    new.seen.push(delete.id.clone());
    let edits = [new, delete, old];
    assert_eq!(visible_coverage(&edits).unwrap(), [p(1, 0)]);
    let late = WATCH.seal(0, &[fix(100, 0), fix(101, 2)]).unwrap();
    assert_eq!(
        render(&street(), &edits, &[late.clone(), late]).unwrap(),
        [dot(1, 1), dot(2, 1)]
    );
}

#[test]
fn date_line_lasso_rejects_both_spellings_but_not_greenwich() {
    let east = 1_799_998_000;
    let mut lasso = line(&[
        Coord {
            lat_e7: -2_000,
            lon_e7: east,
        },
        Coord {
            lat_e7: 2_000,
            lon_e7: east,
        },
        Coord {
            lat_e7: 2_000,
            lon_e7: -east,
        },
        Coord {
            lat_e7: -2_000,
            lon_e7: -east,
        },
    ]);
    lasso.fill = true;
    let cells = preview(&[lasso.clone()]).unwrap();
    assert!(cells.iter().any(|p| p.lon_e7 > east));
    assert!(cells.iter().any(|p| p.lon_e7 < -east));
    assert!(cells.iter().all(|p| p.lon_e7.abs() > 1_799_990_000));
    let delete = edit(1, "delete", vec![lasso]);
    let mut sample = fix(0, 0);
    assert!(!delete.rejects(PHONE, &sample));
    for lon in [-1_800_000_000, 1_800_000_000] {
        sample.point = Point::new(0, lon).unwrap();
        assert!(delete.rejects(PHONE, &sample));
    }
}

#[test]
fn a_clock_reset_is_a_track_boundary_not_a_timestamp_sort() {
    let mut a = fix(0, 0);
    a.speed_mm_s = Some(7_600);
    let b = fix(5_000, 4);
    let frame = PHONE.seal(0, &[b, a]).unwrap();
    assert_eq!(visible_runs(&frame, &[]).unwrap(), [vec![b], vec![a]]);
    assert_eq!(
        render(&street(), &[], &[frame]).unwrap(),
        [dot(0, 1), dot(4, 1)]
    );
}

#[test]
fn wire_defaults_and_invalid_or_excessive_requests() {
    let single = serde_json::to_value(dot(1, 1)).unwrap();
    assert!(single.get("count").is_none());
    assert_eq!(serde_json::from_value::<Dot>(single).unwrap(), dot(1, 1));
    assert_eq!(serde_json::to_value(dot(1, 0)).unwrap()["count"], 0);
    let remove = edit(1, "remove", vec![]);
    assert!(remove.validate().is_err());
    assert!(
        Query {
            zoom: 23,
            ..street()
        }
        .validate()
        .is_err()
    );
    assert!(
        Query {
            streams: vec!["a0".into()],
            ..street()
        }
        .validate()
        .is_err()
    );
    let mut huge = line(&[p(0, 0)]);
    huge.width_m = f64::MAX;
    assert!(matches!(preview(&[huge]), Err(Error::Limit)));
    let far = Coord {
        lat_e7: 0,
        lon_e7: 1_000_000_000,
    };
    assert!(matches!(
        preview(&[line(&[p(0, 0), far])]),
        Err(Error::Limit)
    ));
    let mut bad = line(&[p(1, 1), p(2, 1)]);
    bad.fill = true;
    assert!(preview(&[bad]).is_err());
    let a = PHONE.seal(1, &[fix(0, 0), fix(1, 1)]).unwrap();
    let b = PHONE.seal(2, &[fix(1, 3)]).unwrap();
    assert!(matches!(
        render(&street(), &[], &[a, b]),
        Err(Error::Overlap)
    ));
}
