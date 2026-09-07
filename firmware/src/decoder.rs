use core::fmt;

use nmea::ParseResult;

/// Maximum NMEA sentence size accepted by the underlying parser.
pub const MAX_SENTENCE_LEN: usize = nmea::SENTENCE_MAX_LEN;

/// An allocation-free decoder for a stream of UART bytes.
pub struct Decoder {
    buf: [u8; MAX_SENTENCE_LEN],
    len: usize,
    active: bool,
}

impl Decoder {
    /// Creates an empty decoder.
    pub const fn new() -> Self {
        Self {
            buf: [0; MAX_SENTENCE_LEN],
            len: 0,
            active: false,
        }
    }

    /// Consumes one byte and returns a result when a complete sentence arrives.
    ///
    /// Bytes before `$` are ignored. A new `$` restarts collection, so the decoder
    /// recovers after binary data or a damaged sentence. Both CR and LF terminate a
    /// sentence.
    pub fn push(&mut self, byte: u8) -> Option<Result<ParseResult, DecodeError>> {
        match byte {
            b'$' => {
                self.buf[0] = byte;
                self.len = 1;
                self.active = true;
                None
            }
            b'\r' | b'\n' if self.active => {
                self.active = false;
                let result = nmea::parse_bytes(&self.buf[..self.len]).map_err(DecodeError::from);
                self.len = 0;
                Some(result)
            }
            _ if !self.active => None,
            _ if self.len == self.buf.len() => {
                self.len = 0;
                self.active = false;
                Some(Err(DecodeError::SentenceTooLong {
                    capacity: MAX_SENTENCE_LEN,
                }))
            }
            _ => {
                self.buf[self.len] = byte;
                self.len += 1;
                None
            }
        }
    }
}

impl Default for Decoder {
    fn default() -> Self {
        Self::new()
    }
}

/// A sentence error that does not borrow from the decoder buffer.
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum DecodeError {
    /// The sentence exceeded the fixed decoder buffer.
    SentenceTooLong { capacity: usize },
    /// The sentence was not valid ASCII or UTF-8.
    InvalidEncoding,
    /// The received checksum did not match the sentence content.
    Checksum { calculated: u8, found: u8 },
    /// The sentence type is not enabled or supported.
    Unsupported,
    /// The sentence structure was invalid.
    Malformed,
}

impl fmt::Display for DecodeError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::SentenceTooLong { capacity } => {
                write!(f, "sentence exceeds {capacity} bytes")
            }
            Self::InvalidEncoding => f.write_str("sentence is not valid ASCII"),
            Self::Checksum { calculated, found } => write!(
                f,
                "checksum mismatch: calculated {calculated:02X}, received {found:02X}",
            ),
            Self::Unsupported => f.write_str("sentence type is not supported"),
            Self::Malformed => f.write_str("sentence is malformed"),
        }
    }
}

impl core::error::Error for DecodeError {}

impl From<nmea::Error<'_>> for DecodeError {
    fn from(error: nmea::Error<'_>) -> Self {
        match error {
            nmea::Error::Utf8Decoding | nmea::Error::ASCII => Self::InvalidEncoding,
            nmea::Error::ChecksumMismatch { calculated, found } => {
                Self::Checksum { calculated, found }
            }
            nmea::Error::SentenceLength(_) | nmea::Error::ParameterLength { .. } => {
                Self::SentenceTooLong {
                    capacity: MAX_SENTENCE_LEN,
                }
            }
            nmea::Error::Unsupported(_)
            | nmea::Error::Unknown(_)
            | nmea::Error::UnknownGnssType(_)
            | nmea::Error::DisabledSentence => Self::Unsupported,
            _ => Self::Malformed,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const GGA: &[u8] =
        b"$GPGGA,092750.000,5321.6802,N,00630.3372,W,1,8,1.03,61.7,M,55.2,M,,*76\r\n";

    #[test]
    fn decodes_a_sentence_from_a_noisy_byte_stream() {
        let mut decoder = Decoder::new();
        let mut result = None;

        for byte in b"noise".iter().chain(GGA) {
            if let Some(sentence) = decoder.push(*byte) {
                result = Some(sentence);
            }
        }

        let sentence = result.expect("stream did not produce a sentence").unwrap();
        let ParseResult::GGA(gga) = sentence else {
            panic!("expected a GGA sentence");
        };
        assert!((gga.latitude.unwrap() - 53.361_336_666_666_67).abs() < 1e-10);
        assert!((gga.longitude.unwrap() - -6.505_62).abs() < 1e-10);
        assert_eq!(gga.fix_satellites, Some(8));
    }

    #[test]
    fn reports_a_bad_checksum() {
        let mut decoder = Decoder::new();
        let mut result = None;

        for byte in b"$GPGGA,,,,,,0,,,,,,,,*00\n" {
            result = decoder.push(*byte).or(result);
        }

        assert!(matches!(
            result.expect("stream did not produce a result"),
            Err(DecodeError::Checksum { .. })
        ));
    }

    #[test]
    fn resynchronizes_after_an_overlong_sentence() {
        let mut decoder = Decoder::new();
        assert_eq!(decoder.push(b'$'), None);

        for _ in 1..MAX_SENTENCE_LEN {
            assert_eq!(decoder.push(b'X'), None);
        }
        assert_eq!(
            decoder.push(b'X'),
            Some(Err(DecodeError::SentenceTooLong {
                capacity: MAX_SENTENCE_LEN,
            }))
        );

        let mut recovered = None;
        for byte in GGA {
            recovered = decoder.push(*byte).or(recovered);
        }
        assert!(matches!(recovered, Some(Ok(ParseResult::GGA(_)))));
    }
}
