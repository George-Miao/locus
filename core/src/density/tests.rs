use super::{Cell, Error, MAX_ZOOM, Visit, rebuild};
use crate::{Fix, Point, Provider};

const WIDTH: u32 = 1 << MAX_ZOOM;

fn cell(column: u32) -> Cell {
    Cell {
        zoom: MAX_ZOOM,
        x: WIDTH / 2 + column,
        y: WIDTH / 4,
    }
}

fn fix(seconds: i64, column: u32) -> Fix {
    let mut fix = Fix::new(seconds * 1000, cell(column).center(), Provider::Gps);
    fix.horizontal_mm = Some(1000);
    fix
}

fn trip(away_minutes: i64) -> Vec<Fix> {
    let mut run = vec![fix(0, 0)];
    run.extend((1..=away_minutes + 1).map(|minute| fix(minute * 60, 1)));
    run.push(fix((away_minutes + 2) * 60, 0));
    run
}

fn fine(series: impl IntoIterator<Item = impl IntoIterator<Item = Fix>>) -> Vec<Visit> {
    rebuild(MAX_ZOOM..=MAX_ZOOM, series, []).unwrap()
}

#[test]
fn observed_returns_do_not_inflate_the_parent() {
    let mut run = trip(30);
    run.extend((33..=63).map(|minute| fix(minute * 60, 1)));
    run.push(fix(64 * 60, 0));
    let visits = rebuild(MAX_ZOOM - 1..=MAX_ZOOM, [run], []).unwrap();
    assert_eq!(visits[0].cell, cell(0).parent());
    assert_eq!(visits[0].count, 1);
    assert_eq!(visits[1].cell, cell(0));
    assert_eq!(visits[1].count, 3);
    assert_eq!(visits[2].cell, cell(1));
    assert_eq!(visits[2].count, 1);
    assert_eq!(fine([trip(29)])[0].count, 1);
}

#[test]
fn overlapping_devices_share_elapsed_time_and_presence() {
    assert_eq!(fine([trip(30), trip(30)])[0].count, 2);
    assert_eq!(fine([trip(20), trip(20)])[0].count, 1);
    let home = vec![fix(15 * 60, 0), fix(16 * 60, 0)];
    assert_eq!(fine([trip(30), home])[0].count, 1);
}

#[test]
fn missing_evidence_does_not_advance_the_clock() {
    let mut gap = trip(30);
    gap.remove(15);
    assert_eq!(fine([gap])[0].count, 1);

    let mut before = trip(30);
    let after = before.split_off(16);
    assert_eq!(fine([after, before])[0].count, 1);

    for radius in [None, Some(20_001)] {
        let mut poor = trip(30);
        poor[15].horizontal_mm = radius;
        poor[15].point = cell(5).center();
        let visits = fine([poor]);
        assert_eq!(visits.len(), 2);
        assert_eq!(visits[0].count, 1);
    }
}

#[test]
fn deadband_rejects_boundary_jitter_without_losing_slow_motion() {
    let mut run = [fix(0, 0), fix(1, 1), fix(2, 2), fix(3, 3)];
    for fix in &mut run {
        fix.horizontal_mm = Some(20_000);
    }
    let visits = fine([run]);
    assert_eq!(visits.len(), 2);
    assert_eq!(visits[0].cell, cell(0));
    assert_eq!(visits[1].cell, cell(3));
}

#[test]
fn only_plausible_adjacent_fixes_fill_a_line() {
    let mut a = fix(0, 0);
    let b = fix(5, 4);
    assert_eq!(fine([[a, b]]).len(), 2);
    a.speed_mm_s = Some(7600);
    let visits = fine([[a, b]]);
    for (column, visit) in (0..5).zip(&visits) {
        assert_eq!(visit.cell, cell(column));
    }
    assert_eq!(visits.len(), 5);
    assert_eq!(fine([[a], [b]]).len(), 2);
    assert_eq!(fine([[a, fix(0, 4)]]).len(), 2);
    assert_eq!(fine([[a, fix(16, 4)]]).len(), 2);
    let mut bad = fix(2, 2);
    bad.horizontal_mm = None;
    assert_eq!(fine([[a, bad, b]]).len(), 2);
    a.speed_mm_s = Some(0);
    assert_eq!(fine([[a, b]]).len(), 2);
    a.speed_mm_s = Some(100_000);
    assert_eq!(fine([[a, fix(1, 10)]]).len(), 2);
}

#[test]
fn diagonal_corner_crossings_mark_neither_side_cell() {
    let mut a = fix(0, 0);
    let mut b = fix(4, 0);
    a.speed_mm_s = Some(10_000);
    a.point = Point::new(1300, -1300).unwrap();
    b.point = Point::new(-1300, 1300).unwrap();
    let visits = fine([[a, b]]);
    assert_eq!(visits.len(), 4);
    for visit in visits {
        assert_eq!(visit.cell.x - WIDTH / 4, visit.cell.y);
    }
}

#[test]
fn interpolation_wraps_the_short_way_across_the_date_line() {
    let mut a = fix(0, 0);
    let mut b = fix(4, 0);
    a.speed_mm_s = Some(7200);
    a.point = Cell { x: 1, ..cell(0) }.center();
    b.point = Cell {
        x: WIDTH - 2,
        ..cell(0)
    }
    .center();
    let columns: Vec<_> = fine([[a, b]]).iter().map(|v| v.cell.x).collect();
    assert_eq!(columns, [0, 1, WIDTH - 2, WIDTH - 1]);
    let east = Point::new(0, 1_800_000_000).unwrap();
    let west = Point::new(0, -1_800_000_000).unwrap();
    assert_eq!(Cell::at(east, MAX_ZOOM), Cell::at(west, MAX_ZOOM));
}

#[test]
fn near_polar_lines_are_bounded_even_in_coarse_queries() {
    let mut a = fix(0, 0);
    let mut b = fix(2, 0);
    a.point = Point::new(899_999_000, 0).unwrap();
    b.point = Point::new(899_999_000, 900_000_000).unwrap();
    a.speed_mm_s = Some(9000);
    assert_eq!(fine([[a, b]]).len(), 2);
    assert_eq!(rebuild(6..=6, [[a, b]], []).unwrap().len(), 2);
    for zoom in 0..=MAX_ZOOM {
        let south = Cell::at(Point::new(-900_000_000, 0).unwrap(), zoom);
        assert_eq!(Cell::at(south.center(), zoom), south);
    }
}

#[test]
fn undated_presence_is_a_floor_and_singletons_round_trip() {
    let old = cell(0).center();
    let new = cell(3).center();
    let visits = rebuild(MAX_ZOOM..=MAX_ZOOM, [trip(30)], [old, old, new, new]).unwrap();
    assert_eq!(visits[0].count, 2);
    assert_eq!(visits[2].cell, cell(3));
    assert_eq!(visits[2].count, 1);
    let json = serde_json::to_value(&visits).unwrap();
    assert_eq!(json[0]["count"], 2);
    assert!(json[2].get("count").is_none());
    assert_eq!(serde_json::from_value::<Vec<Visit>>(json).unwrap(), visits);
}

#[test]
fn rejects_unordered_runs_and_invalid_zooms() {
    assert!(matches!(
        rebuild(0..=1, [[fix(1, 0), fix(0, 1)]], []),
        Err(Error::Unordered { series: 0, .. })
    ));
    assert_eq!(
        rebuild(0..=MAX_ZOOM + 1, [[fix(0, 0)]], []),
        Err(Error::Zoom)
    );
}
