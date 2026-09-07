#![no_std]

//! Allocation-free GNSS decoding, recoverable log records, and nRF52840 firmware.

pub mod display;
pub mod pins;
pub mod power;
pub mod record;
pub mod storage;

#[cfg(feature = "embedded")]
pub mod firmware;
mod decoder;
mod summary;
pub mod ubx;

pub use decoder::{DecodeError, Decoder, MAX_SENTENCE_LEN};
pub use nmea::ParseResult;
pub use summary::{Summary, summary};
