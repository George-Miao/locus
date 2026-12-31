//! A stream belongs to one writer in one account. Restore into a new stream.
//! Acknowledgments always name the first outstanding sequence, never a time.

use std::ops::Range;

use crate::{Fix, codec};

/// Maximum number of sequence positions in one upload, including skips.
pub const MAX_SAMPLES: usize = 4096;

/// Stream ID, first sequence, count, flags, then optional import ID. All
/// integers use little endian. The remaining bytes are one compressed chunk, or
/// empty for a permanent skip of samples erased before upload.
const HEADER: usize = 16 + 8 + 2 + 1;

#[derive(Clone, Copy, Debug, Eq, PartialEq, Hash)]
pub struct Stream(pub [u8; 16]);

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct Origin {
    pub stream: Stream,

    /// A local import number is unique only within its stream.
    pub import: Option<u64>,
}

#[derive(Debug, thiserror::Error)]
pub enum Error {
    #[error("invalid upload header or sample count")]
    Header,

    #[error("sequence range outside storage limits")]
    Range,

    #[error(transparent)]
    Chunk(#[from] codec::Error),
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Disposition {
    Append,
    CheckReceipt,
    Gap,
    Overlap,
}

/// An upload validated against its declared length and decoded once.
#[derive(Debug)]
pub struct Upload<'a> {
    origin: Origin,
    range: Range<i64>,
    fixes: Vec<Fix>,
    payload: &'a [u8],
}

fn extent(first: i64, count: usize) -> Result<Range<i64>, Error> {
    if !(1..=MAX_SAMPLES).contains(&count) {
        return Err(Error::Header);
    }
    if first < 0 {
        return Err(Error::Range);
    }
    Ok(first..first.checked_add(count as i64).ok_or(Error::Range)?)
}

/// Divide pending fixes in acquisition order, sealing at the next five-minute
/// boundary, a clock reset or the hard sample limit. The final slice may still
/// be open when recording continues.
pub fn chunks(mut pending: &[Fix]) -> impl Iterator<Item = &[Fix]> {
    std::iter::from_fn(move || {
        let first = pending.first()?;
        let bucket = first.time_ms.div_euclid(300_000);
        let limit = pending.len().min(MAX_SAMPLES);
        let count = pending[..limit]
            .windows(2)
            .position(|pair| {
                pair[1].time_ms < pair[0].time_ms || pair[1].time_ms.div_euclid(300_000) != bucket
            })
            .map_or(limit, |offset| offset + 1);
        let (chunk, rest) = pending.split_at(count);
        pending = rest;
        Some(chunk)
    })
}

impl Origin {
    /// Seal a contiguous sequence of samples, retaining the compressed payload
    /// for local storage and retransmission without recompression.
    pub fn seal(self, first: i64, fixes: &[Fix]) -> Result<Vec<u8>, Error> {
        extent(first, fixes.len())?;
        let body = codec::encode(fixes)?;
        Ok(self.frame(first, fixes.len(), &body))
    }

    /// Advance past locally erased samples without sending their locations.
    pub fn skip(self, first: i64, count: usize) -> Result<Vec<u8>, Error> {
        extent(first, count)?;
        Ok(self.frame(first, count, &[]))
    }

    /// Reassemble a stored, validated chunk without compressing it again.
    /// Only an empty body denotes a skip.
    pub fn frame(self, first: i64, count: usize, body: &[u8]) -> Vec<u8> {
        let mut frame =
            Vec::with_capacity(HEADER + usize::from(self.import.is_some()) * 8 + body.len());
        frame.extend(self.stream.0);
        frame.extend(first.to_le_bytes());
        frame.extend((count as u16).to_le_bytes());
        frame.push(u8::from(self.import.is_some()) | (u8::from(body.is_empty()) << 1));
        if let Some(id) = self.import {
            frame.extend(id.to_le_bytes());
        }
        frame.extend_from_slice(body);
        frame
    }
}

fn take<const N: usize>(bytes: &mut &[u8]) -> Result<[u8; N], Error> {
    let (head, tail) = bytes.split_first_chunk::<N>().ok_or(Error::Header)?;
    *bytes = tail;
    Ok(*head)
}

impl<'a> Upload<'a> {
    pub fn parse(mut bytes: &'a [u8]) -> Result<Self, Error> {
        let stream = Stream(take(&mut bytes)?);
        let first = i64::from_le_bytes(take(&mut bytes)?);
        let count = usize::from(u16::from_le_bytes(take(&mut bytes)?));
        let range = extent(first, count)?;
        let [flags] = take(&mut bytes)?;
        if flags > 3 {
            return Err(Error::Header);
        }
        let import = if flags & 1 != 0 {
            Some(u64::from_le_bytes(take(&mut bytes)?))
        } else {
            None
        };
        let fixes = if flags & 2 != 0 {
            if !bytes.is_empty() {
                return Err(Error::Header);
            }
            Vec::new()
        } else {
            let fixes = codec::decode(bytes)?;
            if fixes.len() != count {
                return Err(Error::Header);
            }
            fixes
        };
        Ok(Self {
            origin: Origin { stream, import },
            range,
            fixes,
            payload: bytes,
        })
    }

    pub fn origin(&self) -> Origin {
        self.origin
    }

    pub fn range(&self) -> Range<i64> {
        self.range.clone()
    }

    pub fn fixes(&self) -> &[Fix] {
        &self.fixes
    }

    pub fn payload(&self) -> &'a [u8] {
        self.payload
    }

    /// A replay needs a matching durable receipt, not just an old sequence.
    pub fn disposition(&self, next: i64) -> Disposition {
        use std::cmp::Ordering;
        match self.range.start.cmp(&next) {
            Ordering::Equal => Disposition::Append,
            Ordering::Greater => Disposition::Gap,
            Ordering::Less if self.range.end <= next => Disposition::CheckReceipt,
            Ordering::Less => Disposition::Overlap,
        }
    }
}

/// Yield surviving runs with original sequence numbers. Never interpolate
/// between runs, even if a deletion fell entirely between two observations.
pub fn surviving<'a>(
    first: i64,
    fixes: &'a [Fix],
    deleted: &'a [Range<i64>],
) -> impl Iterator<Item = (i64, &'a [Fix])> {
    let mut pos = 0;
    std::iter::from_fn(move || {
        while pos < fixes.len()
            && deleted
                .iter()
                .any(|span| span.contains(&fixes[pos].time_ms))
        {
            pos += 1;
        }
        if pos == fixes.len() {
            return None;
        }
        let start = pos;
        pos += 1;
        while pos < fixes.len() {
            let a = fixes[pos - 1].time_ms;
            let b = fixes[pos].time_ms;
            if deleted
                .iter()
                .any(|span| span.start <= a.max(b) && span.end > a.min(b))
            {
                break;
            }
            pos += 1;
        }
        Some((first + start as i64, &fixes[start..pos]))
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{Point, Provider};

    const ORIGIN: Origin = Origin {
        stream: Stream([1; 16]),
        import: Some(u64::MAX),
    };
    fn fix(time: i64) -> Fix {
        Fix::new(time, Point::new(12, 34).unwrap(), Provider::Gps)
    }

    #[test]
    fn sealing_keeps_order_across_boundaries_and_clock_resets() {
        let fixes = [-1, 0, 299_999, 300_000, 300_001, 300_000].map(fix);
        let parts: Vec<_> = chunks(&fixes).collect();
        assert_eq!(
            parts,
            [&fixes[..1], &fixes[1..3], &fixes[3..5], &fixes[5..]]
        );
        let high_rate = vec![fix(0); MAX_SAMPLES + 1];
        assert_eq!(
            chunks(&high_rate).map(<[Fix]>::len).collect::<Vec<_>>(),
            [MAX_SAMPLES, 1]
        );
    }

    #[test]
    fn holes_cannot_advance_a_cursor_but_erased_sequences_can() {
        let frame = ORIGIN.skip(50, 26).unwrap();
        let skip = Upload::parse(&frame).unwrap();
        assert_eq!(skip.origin(), ORIGIN);
        assert!(skip.payload().is_empty());
        assert_eq!(skip.disposition(49), Disposition::Gap);
        assert_eq!(skip.disposition(50), Disposition::Append);
        assert_eq!(skip.disposition(60), Disposition::Overlap);
        assert_eq!(skip.disposition(76), Disposition::CheckReceipt);
        let next = ORIGIN.seal(76, &[fix(12), fix(11)]).unwrap();
        let upload = Upload::parse(&next).unwrap();
        assert_eq!(upload.disposition(skip.range().end), Disposition::Append);
        assert_eq!(upload.fixes(), [fix(12), fix(11)]);
        assert_eq!(upload.range(), 76..78);
    }

    #[test]
    fn truncated_upload_is_never_a_skip() {
        let frame = ORIGIN.seal(0, &[fix(0)]).unwrap();
        for n in 0..frame.len() {
            assert!(Upload::parse(&frame[..n]).is_err());
        }
        assert!(ORIGIN.skip(i64::MAX, 1).is_err());
        assert!(ORIGIN.skip(0, 0).is_err());
        assert!(ORIGIN.skip(0, MAX_SAMPLES + 1).is_err());
    }

    #[test]
    fn erasures_preserve_identity_when_capture_clock_reverses() {
        let fixes = [0, 10, 20, 30, 0].map(fix);
        let runs: Vec<_> = surviving(20, &fixes, &[10..20, 21..22]).collect();
        assert_eq!(
            runs,
            [
                (20, &fixes[..1]),
                (22, &fixes[2..3]),
                (23, &fixes[3..4]),
                (24, &fixes[4..])
            ]
        );
    }
}
