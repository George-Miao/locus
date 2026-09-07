use core::fmt;

use nmea::ParseResult;

/// A concise, human-readable view of one parsed NMEA sentence.
#[derive(Clone, Copy, Debug)]
pub struct Summary<'a>(&'a ParseResult);

impl<'a> Summary<'a> {
    /// Creates a summary for a parsed sentence.
    pub const fn new(sentence: &'a ParseResult) -> Self {
        Self(sentence)
    }
}

/// Creates a concise, human-readable view of a parsed NMEA sentence.
pub const fn summary(sentence: &ParseResult) -> Summary<'_> {
    Summary::new(sentence)
}

impl fmt::Display for Summary<'_> {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self.0 {
            ParseResult::GGA(data) => write!(
                f,
                "GGA fix={} utc={} lat={} lon={} altitude={} satellites={} hdop={}",
                MaybeDebug(data.fix_type.as_ref()),
                Maybe(data.fix_time),
                Coordinate(data.latitude),
                Coordinate(data.longitude),
                Meters(data.altitude),
                Maybe(data.fix_satellites),
                Maybe(data.hdop),
            ),
            ParseResult::GLL(data) => write!(
                f,
                "GLL valid={} utc={} lat={} lon={}",
                data.valid,
                Maybe(data.fix_time),
                Coordinate(data.latitude),
                Coordinate(data.longitude),
            ),
            ParseResult::GNS(data) => write!(
                f,
                "GNS modes={:?} utc={} lat={} lon={} altitude={} satellites={} hdop={}",
                data.faa_modes,
                Maybe(data.fix_time),
                Coordinate(data.lat),
                Coordinate(data.lon),
                Meters(data.alt),
                data.nsattelites,
                Maybe(data.hdop),
            ),
            ParseResult::GSA(data) => write!(
                f,
                "GSA fix={:?} satellites-used={} pdop={} hdop={} vdop={}",
                data.mode2,
                data.fix_sats_prn.len(),
                Maybe(data.pdop),
                Maybe(data.hdop),
                Maybe(data.vdop),
            ),
            ParseResult::GSV(data) => {
                write!(
                    f,
                    "GSV constellation={:?} page={}/{} visible={} satellites=[",
                    data.gnss_type, data.sentence_num, data.number_of_sentences, data.sats_in_view,
                )?;

                let mut first = true;
                for satellite in data.sats_info.iter().flatten() {
                    if !first {
                        f.write_str(", ")?;
                    }
                    first = false;
                    write!(
                        f,
                        "{} el={} az={} snr={}",
                        satellite.prn(),
                        Degrees(satellite.elevation()),
                        Degrees(satellite.azimuth()),
                        Decibels(satellite.snr()),
                    )?;
                }
                f.write_str("]")
            }
            ParseResult::RMC(data) => write!(
                f,
                "RMC status={:?} date={} utc={} lat={} lon={} speed={} course={}",
                data.status_of_fix,
                Maybe(data.fix_date),
                Maybe(data.fix_time),
                Coordinate(data.lat),
                Coordinate(data.lon),
                Speed(data.speed_over_ground),
                Degrees(data.true_course),
            ),
            ParseResult::TXT(data) => write!(
                f,
                "TXT level={} part={}/{} text={}",
                text_level(data.text_ident),
                data.seq,
                data.count,
                data.text,
            ),
            ParseResult::VTG(data) => write!(
                f,
                "VTG speed={} course={}",
                Speed(data.speed_over_ground),
                Degrees(data.true_course),
            ),
            ParseResult::ZDA(data) => write!(f, "ZDA utc={}", Maybe(data.utc_date_time()),),
            ParseResult::Unsupported(kind) => write!(f, "NMEA {kind} is unsupported"),
            sentence => write!(f, "NMEA {sentence:?}"),
        }
    }
}

struct Maybe<T>(Option<T>);

impl<T> fmt::Display for Maybe<T>
where
    T: fmt::Display,
{
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match &self.0 {
            Some(value) => value.fmt(f),
            None => f.write_str("-"),
        }
    }
}

struct MaybeDebug<'a, T>(Option<&'a T>);

impl<T> fmt::Display for MaybeDebug<'_, T>
where
    T: fmt::Debug,
{
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self.0 {
            Some(value) => write!(f, "{value:?}"),
            None => f.write_str("-"),
        }
    }
}

struct Coordinate(Option<f64>);

impl fmt::Display for Coordinate {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self.0 {
            Some(value) => write!(f, "{value:.7} deg"),
            None => f.write_str("-"),
        }
    }
}

struct Meters(Option<f32>);

impl fmt::Display for Meters {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self.0 {
            Some(value) => write!(f, "{value:.1} m"),
            None => f.write_str("-"),
        }
    }
}

struct Degrees(Option<f32>);

impl fmt::Display for Degrees {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self.0 {
            Some(value) => write!(f, "{value:.1} deg"),
            None => f.write_str("-"),
        }
    }
}

struct Decibels(Option<f32>);

impl fmt::Display for Decibels {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self.0 {
            Some(value) => write!(f, "{value:.0} dB-Hz"),
            None => f.write_str("-"),
        }
    }
}

struct Speed(Option<f32>);

impl fmt::Display for Speed {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self.0 {
            Some(knots) => write!(f, "{knots:.2} kn ({:.2} km/h)", knots * 1.852),
            None => f.write_str("-"),
        }
    }
}

const fn text_level(id: u8) -> &'static str {
    match id {
        0 => "error",
        1 => "warning",
        2 => "notice",
        7 => "user",
        _ => "unknown",
    }
}

#[cfg(test)]
mod tests {
    use core::fmt::Write;

    use super::*;

    #[test]
    fn formats_a_readable_fix_summary_without_allocation() {
        let sentence = nmea::parse_bytes(
            b"$GPGGA,092750.000,5321.6802,N,00630.3372,W,1,8,1.03,61.7,M,55.2,M,,*76",
        )
        .unwrap();
        let mut output = Buffer::new();

        write!(&mut output, "{}", summary(&sentence)).unwrap();

        assert_eq!(
            output.as_str(),
            "GGA fix=Gps utc=09:27:50 lat=53.3613367 deg lon=-6.5056200 deg altitude=61.7 m satellites=8 hdop=1.03",
        );
    }

    #[test]
    fn labels_satellite_signal_strength_as_db_hz() {
        let sentence = nmea::parse_bytes(
            b"$GPGSV,3,2,11,14,25,170,00,16,57,208,39,18,67,296,40,19,40,246,00*74",
        )
        .unwrap();
        let mut output = Buffer::new();

        write!(&mut output, "{}", summary(&sentence)).unwrap();

        assert!(output.as_str().contains("snr=39 dB-Hz"));
    }

    struct Buffer {
        bytes: [u8; 384],
        len: usize,
    }

    impl Buffer {
        const fn new() -> Self {
            Self {
                bytes: [0; 384],
                len: 0,
            }
        }

        fn as_str(&self) -> &str {
            core::str::from_utf8(&self.bytes[..self.len]).unwrap()
        }
    }

    impl Write for Buffer {
        fn write_str(&mut self, text: &str) -> fmt::Result {
            let end = self.len + text.len();
            if end > self.bytes.len() {
                return Err(fmt::Error);
            }
            self.bytes[self.len..end].copy_from_slice(text.as_bytes());
            self.len = end;
            Ok(())
        }
    }
}
