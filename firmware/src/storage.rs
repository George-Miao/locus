//! Storage batching and corruption recovery policy.

use crate::record::{MAGIC, RECORD_LEN, Record};

/// Flush after this many complete records even if the time limit did not expire.
pub const FLUSH_RECORDS: u8 = 8;
/// Flush at least once per second while records arrive.
pub const FLUSH_INTERVAL_MS: u64 = 1_000;

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub struct FlushPolicy {
    pending: u8,
    elapsed_ms: u64,
}

impl FlushPolicy {
    pub const fn new() -> Self {
        Self {
            pending: 0,
            elapsed_ms: 0,
        }
    }

    pub fn record_written(&mut self) -> bool {
        self.pending = self.pending.saturating_add(1);
        self.pending >= FLUSH_RECORDS
    }

    pub fn time_elapsed(&mut self, elapsed_ms: u64) -> bool {
        self.elapsed_ms = self.elapsed_ms.saturating_add(elapsed_ms);
        self.pending != 0 && self.elapsed_ms >= FLUSH_INTERVAL_MS
    }

    pub fn flushed(&mut self) {
        self.pending = 0;
        self.elapsed_ms = 0;
    }

    pub const fn has_pending(&self) -> bool {
        self.pending != 0
    }

    pub const fn pending_records(&self) -> u8 {
        self.pending
    }
}

impl Default for FlushPolicy {
    fn default() -> Self {
        Self::new()
    }
}

/// Finds valid fixed-size records while skipping torn or corrupt input.
///
/// The iterator advances one byte after a false magic or CRC match. This permits
/// resynchronization after an arbitrary damaged region, including a partial final
/// sector from sudden power loss.
pub struct Recovery<'a> {
    bytes: &'a [u8],
    offset: usize,
}

impl<'a> Recovery<'a> {
    pub const fn new(bytes: &'a [u8]) -> Self {
        Self { bytes, offset: 0 }
    }
}

impl<'a> Iterator for Recovery<'a> {
    type Item = (usize, Record);

    fn next(&mut self) -> Option<Self::Item> {
        while self.offset + RECORD_LEN <= self.bytes.len() {
            let offset = self.offset;
            if self.bytes[offset..offset + MAGIC.len()] != MAGIC {
                self.offset += 1;
                continue;
            }

            let mut bytes = [0; RECORD_LEN];
            bytes.copy_from_slice(&self.bytes[offset..offset + RECORD_LEN]);
            match Record::decode(bytes) {
                Ok(record) => {
                    self.offset += RECORD_LEN;
                    return Some((offset, record));
                }
                Err(_) => self.offset += 1,
            }
        }
        None
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::record::PulseKind;

    #[test]
    fn flushes_on_count_or_time_and_resets() {
        let mut policy = FlushPolicy::new();
        for _ in 1..FLUSH_RECORDS {
            assert!(!policy.record_written());
        }
        assert!(policy.record_written());
        policy.flushed();
        assert!(!policy.has_pending());
        assert_eq!(policy.pending_records(), 0);
        assert!(policy.record_written() == (FLUSH_RECORDS == 1));
        assert!(policy.time_elapsed(FLUSH_INTERVAL_MS));
    }

    #[test]
    fn recovery_skips_noise_corruption_and_torn_tail() {
        let first = Record::pulse(7, 100, PulseKind::Pps);
        let second = Record::pulse(8, 200, PulseKind::UserEvent);
        let corrupt = Record::pulse(9, 300, PulseKind::Pps);
        let mut bytes = [0xaa; RECORD_LEN * 3 + 19];
        bytes[3..3 + RECORD_LEN].copy_from_slice(first.as_bytes());
        let corrupt_offset = 3 + RECORD_LEN;
        bytes[corrupt_offset..corrupt_offset + RECORD_LEN].copy_from_slice(corrupt.as_bytes());
        bytes[corrupt_offset + 22] ^= 1;
        let second_offset = corrupt_offset + RECORD_LEN + 2;
        bytes[second_offset..second_offset + RECORD_LEN].copy_from_slice(second.as_bytes());

        let found: heapless::Vec<_, 2> = Recovery::new(&bytes).collect();
        assert_eq!(found.len(), 2);
        assert_eq!(found[0].0, 3);
        assert_eq!(found[0].1.sequence(), 7);
        assert_eq!(found[1].0, second_offset);
        assert_eq!(found[1].1.sequence(), 8);
    }
}
