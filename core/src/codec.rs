//! One batch is one checksummed, single-segment Zstandard frame. Its body is a
//! little-endian u16 count followed by fixes in recording order. Time, latitude
//! and longitude are ZigZag deltas from the previous fix (initially zero). Each
//! row then has a provider byte, a presence mask and the present measurements
//! in increasing bit order. Integers other than the count and tags use unsigned
//! LEB128, with ZigZag for altitude. There is no time-ordering requirement.

use std::io;

use snafu::{OptionExt, ResultExt, Snafu, ensure};
use zstd::bulk::{Compressor, Decompressor};
use zstd::zstd_safe;

use crate::{Fix, InvalidPoint, Point, Provider};

const MAX_FIXES: usize = crate::sync::MAX_SAMPLES;
const WINDOW_LOG: u32 = 18;
const MAX_FRAME: usize = 1 << WINDOW_LOG;

// Time takes at most 10 bytes, each coordinate and measurement at most 5.
const MAX_BODY: usize = 2 + MAX_FIXES * (10 + 2 * 5 + 2 + 7 * 5);

#[derive(Debug, Snafu)]
pub enum Error {
    #[snafu(display("expected 1 to {MAX_FIXES} fixes, got {count}"))]
    Count { count: usize },

    #[snafu(display("expected one bounded, checksummed Zstandard frame"))]
    Frame,

    #[snafu(display("malformed fix batch"))]
    Payload,

    #[snafu(display("invalid coordinates"))]
    Point { source: InvalidPoint },

    #[snafu(display("bearing outside [0, 360000) millidegrees: {millidegrees}"))]
    Bearing { millidegrees: u32 },

    #[snafu(context(false), display("Zstandard: {source}"))]
    Zstd { source: io::Error },
}

/// Compresses 1 to 4096 fixes, rejecting invalid coordinates and bearings.
pub fn encode(fixes: &[Fix]) -> Result<Vec<u8>, Error> {
    check_count(fixes.len())?;
    let mut body = Vec::with_capacity(2 + fixes.len() * 16);
    body.extend_from_slice(&(fixes.len() as u16).to_le_bytes());
    let (mut time, mut lat, mut lon) = (0, 0, 0);
    for fix in fixes {
        let Point { lat_e7, lon_e7 } = fix.point;
        Point::new(lat_e7, lon_e7).context(PointSnafu)?;
        check_bearing(fix.bearing_mdeg)?;
        put_delta(&mut body, fix.time_ms, time);
        put_delta(&mut body, lat_e7, lat);
        put_delta(&mut body, lon_e7, lon);
        (time, lat, lon) = (fix.time_ms, lat_e7, lon_e7);

        body.push(fix.provider as u8);
        let mask = body.len();
        body.push(0);
        let fields = [
            fix.altitude_mm.map(|v| zigzag(v.into()) as u32),
            fix.speed_mm_s,
            fix.bearing_mdeg,
            fix.horizontal_mm,
            fix.vertical_mm,
            fix.speed_accuracy_mm_s,
            fix.bearing_accuracy_mdeg,
        ];
        for (bit, field) in fields.into_iter().enumerate() {
            if let Some(value) = field {
                body[mask] |= 1 << bit;
                put(&mut body, value.into());
            }
        }
    }
    compress(&body)
}

fn compress(body: &[u8]) -> Result<Vec<u8>, Error> {
    let mut encoder = Compressor::new(zstd::DEFAULT_COMPRESSION_LEVEL)?;
    encoder.window_log(WINDOW_LOG)?;
    encoder.include_checksum(true)?;
    Ok(encoder.compress(body)?)
}

/// Decodes exactly one batch, rejecting corrupt, oversized or trailing data.
pub fn decode(bytes: &[u8]) -> Result<Vec<Fix>, Error> {
    let [0x28, 0xb5, 0x2f, 0xfd, descriptor, ..] = bytes else {
        return FrameSnafu.fail();
    };
    // RFC 8878: single segment and checksum, no dictionary or reserved bits.
    // The upper two bits select the content size width. For a single segment
    // that size is also the window size, so both are bounded before allocation.
    ensure!(
        bytes.len() <= MAX_FRAME && descriptor & 0x3f == 0x24,
        FrameSnafu
    );
    let Ok(Some(size)) = zstd_safe::get_frame_content_size(bytes) else {
        return FrameSnafu.fail();
    };
    ensure!(
        size <= MAX_BODY as u64 && zstd_safe::find_frame_compressed_size(bytes) == Ok(bytes.len()),
        FrameSnafu
    );
    let mut decoder = Decompressor::new()?;
    decoder.window_log_max(WINDOW_LOG)?;
    let body = decoder.decompress(bytes, size as usize)?;
    let (count, mut input) = body.split_first_chunk().context(PayloadSnafu)?;
    let count = usize::from(u16::from_le_bytes(*count));
    check_count(count)?;
    ensure!(input.len() >= count * 5, PayloadSnafu);

    let mut fixes = Vec::with_capacity(count);
    let (mut time, mut lat, mut lon) = (0_i64, 0_i32, 0_i32);
    for _ in 0..count {
        time = delta(&mut input, time)?;
        lat = delta(&mut input, lat)?;
        lon = delta(&mut input, lon)?;
        let point = Point::new(lat, lon).context(PointSnafu)?;
        let provider = Provider::try_from(byte(&mut input)?).map_err(|_| Error::Payload)?;
        let mask = byte(&mut input)?;
        ensure!(mask & 0x80 == 0, PayloadSnafu);
        let mut fields = [None; 7];
        for (bit, field) in fields.iter_mut().enumerate() {
            if mask & (1 << bit) != 0 {
                *field = Some(u32::try_from(get(&mut input)?).map_err(|_| Error::Payload)?);
            }
        }
        check_bearing(fields[2])?;
        fixes.push(Fix {
            time_ms: time,
            point,
            provider,
            altitude_mm: fields[0].map(|v| unzigzag(v.into()) as i32),
            speed_mm_s: fields[1],
            bearing_mdeg: fields[2],
            horizontal_mm: fields[3],
            vertical_mm: fields[4],
            speed_accuracy_mm_s: fields[5],
            bearing_accuracy_mdeg: fields[6],
        });
    }
    ensure!(input.is_empty(), PayloadSnafu);
    Ok(fixes)
}

fn check_count(count: usize) -> Result<(), Error> {
    ensure!((1..=MAX_FIXES).contains(&count), CountSnafu { count });
    Ok(())
}

fn check_bearing(bearing: Option<u32>) -> Result<(), Error> {
    if let Some(millidegrees @ 360_000..) = bearing {
        return BearingSnafu { millidegrees }.fail();
    }
    Ok(())
}

// A difference between two i64 timestamps can require 65 signed bits.
fn put_delta<T: Into<i128>>(output: &mut Vec<u8>, value: T, previous: T) {
    put(output, zigzag(value.into() - previous.into()));
}

fn delta<T: Into<i128> + TryFrom<i128>>(input: &mut &[u8], previous: T) -> Result<T, Error> {
    T::try_from(previous.into() + unzigzag(get(input)?)).map_err(|_| Error::Payload)
}

fn zigzag(value: i128) -> u128 {
    ((value << 1) ^ (value >> 127)) as u128
}

fn unzigzag(value: u128) -> i128 {
    (value >> 1) as i128 ^ -((value & 1) as i128)
}

fn put(output: &mut Vec<u8>, mut value: u128) {
    while value >= 0x80 {
        output.push(value as u8 | 0x80);
        value >>= 7;
    }
    output.push(value as u8);
}

fn byte(input: &mut &[u8]) -> Result<u8, Error> {
    input.split_off_first().copied().context(PayloadSnafu)
}

fn get(input: &mut &[u8]) -> Result<u128, Error> {
    let mut value = 0;
    for shift in (0..70).step_by(7) {
        let b = byte(input)?;
        value |= u128::from(b & 0x7f) << shift;
        if b < 0x80 {
            ensure!(shift == 0 || b != 0, PayloadSnafu);
            return Ok(value);
        }
    }
    PayloadSnafu.fail()
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample() -> Fix {
        Fix {
            time_ms: i64::MAX,
            point: Point::new(900_000_000, 1_800_000_000).unwrap(),
            provider: Provider::Gps,
            altitude_mm: Some(i32::MIN),
            speed_mm_s: Some(u32::MAX),
            bearing_mdeg: Some(359_999),
            horizontal_mm: Some(0),
            vertical_mm: Some(123),
            speed_accuracy_mm_s: Some(456),
            bearing_accuracy_mdeg: Some(789),
        }
    }

    #[test]
    fn preserves_clock_reversals_dateline_crossings_and_missing_measurements() {
        let first = sample();
        let opposite = Point::new(-900_000_000, -1_800_000_000).unwrap();
        let mut sparse = Fix::new(i64::MIN, opposite, Provider::Fused);
        sparse.altitude_mm = Some(i32::MAX);
        sparse.bearing_accuracy_mdeg = Some(0);
        let fixes = [
            first,
            sparse,
            Fix::new(first.time_ms, first.point, Provider::Network),
            Fix::new(first.time_ms, first.point, Provider::Unknown),
        ];
        assert_eq!(decode(&encode(&fixes).unwrap()).unwrap(), fixes);
    }

    #[test]
    fn enforces_count_in_both_directions() {
        let fixes = vec![sample(); MAX_FIXES + 1];
        assert!(matches!(encode(&[]), Err(Error::Count { count: 0 })));
        assert!(matches!(encode(&fixes), Err(Error::Count { count: 4097 })));
        let full = &fixes[..MAX_FIXES];
        assert_eq!(decode(&encode(full).unwrap()).unwrap(), full);
        for count in [0_u16, 4097] {
            let frame = compress(&count.to_le_bytes()).unwrap();
            assert!(
                matches!(decode(&frame), Err(Error::Count { count: n }) if n == usize::from(count))
            );
        }
    }

    #[test]
    fn requires_one_complete_checksummed_frame() {
        let mut bytes = encode(&[sample()]).unwrap();
        for end in 0..bytes.len() {
            assert!(decode(&bytes[..end]).is_err());
        }
        let body = zstd::bulk::decompress(&bytes, MAX_BODY).unwrap();
        let unchecked = zstd::bulk::compress(&body, 3).unwrap();
        assert!(matches!(decode(&unchecked), Err(Error::Frame)));
        assert!(decode(&bytes.repeat(2)).is_err());
        bytes.push(0);
        assert!(decode(&bytes).is_err());
        bytes.pop();
        *bytes.last_mut().unwrap() ^= 1;
        assert!(matches!(decode(&bytes), Err(Error::Zstd { .. })));
    }

    #[test]
    fn rejects_oversized_input_and_window() {
        let mut bytes = encode(&[sample()]).unwrap();
        bytes.resize(MAX_FRAME + 1, 0);
        assert!(matches!(decode(&bytes), Err(Error::Frame)));
        let large = compress(&vec![0; MAX_BODY + 1]).unwrap();
        assert!(matches!(decode(&large), Err(Error::Frame)));
        let mut window = encode(&[sample()]).unwrap();
        window[4] &= !0x20;
        window.insert(5, 0xa0);
        assert!(matches!(decode(&window), Err(Error::Frame)));
    }

    #[test]
    fn rejects_malformed_rows_inside_valid_frames() {
        for body in [
            &[1, 0, 0, 0, 0, 4, 0][..],
            &[1, 0, 0, 0, 0, 1, 0x80],
            &[1, 0, 0, 0, 0, 1, 1],
            &[1, 0, 0, 0, 0, 1, 0, 0],
            &[1, 0, 0x80, 0, 0, 0, 1, 0],
            &[1, 0, 0, 0, 0, 1, 2, 0x80, 0x80, 0x80, 0x80, 0x10],
        ] {
            assert!(matches!(
                decode(&compress(body).unwrap()),
                Err(Error::Payload)
            ));
        }
        let mut overflow = vec![1, 0];
        put(&mut overflow, 1 << 64);
        overflow.extend_from_slice(&[0, 0, 1, 0]);
        assert!(matches!(
            decode(&compress(&overflow).unwrap()),
            Err(Error::Payload)
        ));
    }

    #[test]
    fn rejects_invalid_coordinates_and_bearings_on_both_paths() {
        let mut fix = sample();
        fix.bearing_mdeg = Some(360_000);
        assert!(matches!(
            encode(&[fix]),
            Err(Error::Bearing {
                millidegrees: 360_000
            })
        ));
        fix.point.lat_e7 = 900_000_001;
        assert!(matches!(encode(&[fix]), Err(Error::Point { .. })));

        let mut body = vec![1, 0, 0, 0, 0, 1, 4];
        put(&mut body, 360_000);
        assert!(matches!(
            decode(&compress(&body).unwrap()),
            Err(Error::Bearing {
                millidegrees: 360_000
            })
        ));
        let mut body = vec![1, 0, 0];
        put(&mut body, zigzag(900_000_001));
        body.extend_from_slice(&[0, 1, 0]);
        assert!(matches!(
            decode(&compress(&body).unwrap()),
            Err(Error::Point { .. })
        ));
    }
}
