use std::{
    env,
    error::Error as StdError,
    fmt,
    fs::File,
    io::{self, BufReader, Read, Write},
    process::ExitCode,
    time::{Duration, Instant},
};

use locus::{
    record::{Kind, PulseKind, RECORD_LEN, Record},
    ubx::{self, PacketRef, UbxPacket},
};
use serialport::{DataBits, FlowControl, Parity, StopBits};

const DEFAULT_BAUD: u32 = 38_400;

fn main() -> ExitCode {
    match run() {
        Ok(()) => ExitCode::SUCCESS,
        Err(error) => {
            eprintln!("locus-host: {error}");
            ExitCode::FAILURE
        }
    }
}

fn run() -> Result<(), Error> {
    let Some(command) = Command::from_args()? else {
        print_usage();
        return Ok(());
    };
    match command {
        Command::Serial { port, baud } => monitor_serial(port, baud),
        Command::File { path } => decode_file(path),
    }
}

fn monitor_serial(port_name: String, baud: u32) -> Result<(), Error> {
    let mut port = serialport::new(&port_name, baud)
        .data_bits(DataBits::Eight)
        .flow_control(FlowControl::None)
        .parity(Parity::None)
        .stop_bits(StopBits::One)
        .timeout(Duration::from_millis(500))
        .open()
        .map_err(|source| Error::Open {
            port: port_name.clone(),
            source,
        })?;

    let stdout = io::stdout();
    let stderr = io::stderr();
    let mut out = stdout.lock();
    let mut err = stderr.lock();
    writeln!(out, "Opened {port_name} at {baud} baud").map_err(Error::Output)?;

    let configuration = ubx::ram_nav_pvt_5hz();
    port.write_all(configuration.as_slice())
        .map_err(Error::ConfigurationWrite)?;
    port.flush().map_err(Error::ConfigurationWrite)?;
    writeln!(
        out,
        "Sent RAM-only configuration: UBX-NAV-PVT at 5 Hz, NMEA off",
    )
    .map_err(Error::Output)?;

    let acknowledgement_deadline = Instant::now() + Duration::from_secs(2);
    let mut configured = false;
    let mut parser = ubx::parser::<{ ubx::PARSER_CAPACITY }>();
    let mut buf = [0; 256];
    loop {
        if !configured && Instant::now() >= acknowledgement_deadline {
            return Err(Error::ConfigurationTimeout);
        }

        match port.read(&mut buf) {
            Ok(0) => {}
            Ok(len) => {
                let mut packets = parser.consume_ubx(&buf[..len]);
                while let Some(packet) = packets.next() {
                    match packet {
                        Ok(packet) if ubx::rejects_ram_config(&packet) => {
                            return Err(Error::ConfigurationRejected);
                        }
                        Ok(packet) if ubx::accepts_ram_config(&packet) => {
                            if !configured {
                                configured = true;
                                writeln!(out, "F10N accepted the RAM-only configuration")
                                    .map_err(Error::Output)?;
                            }
                        }
                        Ok(UbxPacket::Proto33(PacketRef::NavPvt(pvt))) => {
                            writeln!(out, "{}", ubx::summary(&pvt)).map_err(Error::Output)?;
                        }
                        Ok(_) => {}
                        Err(error) => {
                            writeln!(err, "Discarded UBX data: {error}").map_err(Error::Output)?;
                        }
                    }
                }
            }
            Err(error)
                if matches!(
                    error.kind(),
                    io::ErrorKind::TimedOut | io::ErrorKind::Interrupted
                ) => {}
            Err(source) => return Err(Error::Read(source)),
        }
    }
}

fn decode_file(path: String) -> Result<(), Error> {
    let file = File::open(&path).map_err(|source| Error::FileOpen {
        path: path.clone(),
        source,
    })?;
    let stdout = io::stdout();
    let mut out = stdout.lock();
    let stats = decode_records(BufReader::new(file), &mut out)?;
    writeln!(
        out,
        "Decoded {} records; skipped {} corrupt or torn bytes",
        stats.records, stats.skipped,
    )
    .map_err(Error::Output)
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
struct DecodeStats {
    records: u64,
    skipped: u64,
}

fn decode_records(mut input: impl Read, out: &mut impl Write) -> Result<DecodeStats, Error> {
    let mut window = [0_u8; RECORD_LEN];
    let mut stats = DecodeStats {
        records: 0,
        skipped: 0,
    };
    let filled = fill(&mut input, &mut window).map_err(Error::FileRead)?;
    if filled != RECORD_LEN {
        stats.skipped = filled as u64;
        return Ok(stats);
    }

    loop {
        match Record::decode(window) {
            Ok(record) => {
                print_record(out, &record)?;
                stats.records += 1;
                let filled = fill(&mut input, &mut window).map_err(Error::FileRead)?;
                if filled != RECORD_LEN {
                    stats.skipped += filled as u64;
                    return Ok(stats);
                }
            }
            Err(_) => {
                window.copy_within(1..RECORD_LEN, 0);
                stats.skipped += 1;
                match input
                    .read(&mut window[RECORD_LEN - 1..])
                    .map_err(Error::FileRead)?
                {
                    0 => {
                        stats.skipped += (RECORD_LEN - 1) as u64;
                        return Ok(stats);
                    }
                    _ => {}
                }
            }
        }
    }
}

fn fill(input: &mut impl Read, bytes: &mut [u8]) -> io::Result<usize> {
    let mut filled = 0;
    while filled < bytes.len() {
        match input.read(&mut bytes[filled..])? {
            0 => break,
            count => filled += count,
        }
    }
    Ok(filled)
}

fn print_record(out: &mut impl Write, record: &Record) -> Result<(), Error> {
    match record.kind() {
        Some(Kind::Navigation) => {
            let nav = record.navigation_data().ok_or(Error::RecordKind)?;
            writeln!(
                out,
                "NAV seq={} mono_us={} utc={} nano={} itow_ms={} valid=0x{:02x} fix={} flags=0x{:02x} lat_e7={} lon_e7={} h_msl_mm={} hacc_mm={} vacc_mm={} speed_mm_s={} heading_e5={} pdop_e2={} sv={}",
                nav.sequence,
                nav.monotonic_us,
                nav.utc,
                nav.utc_nanoseconds,
                nav.itow_ms,
                nav.valid_flags,
                nav.fix_type,
                nav.flags,
                nav.latitude_e7,
                nav.longitude_e7,
                nav.height_msl_mm,
                nav.horizontal_accuracy_mm,
                nav.vertical_accuracy_mm,
                nav.ground_speed_mm_s,
                nav.heading_e5,
                nav.pdop_e2,
                nav.satellites,
            )
            .map_err(Error::Output)
        }
        Some(Kind::Pulse) => {
            let name = match record.pulse_kind() {
                Some(PulseKind::Pps) => "PPS",
                Some(PulseKind::UserEvent) => "USER_EVENT",
                None => "UNKNOWN_PULSE",
            };
            writeln!(
                out,
                "{name} seq={} mono_us={}",
                record.sequence(),
                record.monotonic_us(),
            )
            .map_err(Error::Output)
        }
        Some(Kind::Gap) => writeln!(
            out,
            "GAP seq={} mono_us={} dropped={}",
            record.sequence(),
            record.monotonic_us(),
            record.dropped_count().unwrap_or(0),
        )
        .map_err(Error::Output),
        None => writeln!(
            out,
            "UNKNOWN seq={} mono_us={}",
            record.sequence(),
            record.monotonic_us(),
        )
        .map_err(Error::Output),
    }
}

enum Command {
    Serial { port: String, baud: u32 },
    File { path: String },
}

impl Command {
    fn from_args() -> Result<Option<Self>, Error> {
        let mut args = env::args().skip(1);
        let Some(first) = args.next() else {
            return Err(Error::Usage);
        };
        if first == "-h" || first == "--help" {
            return Ok(None);
        }
        if first == "--file" {
            let path = args.next().ok_or(Error::Usage)?;
            if args.next().is_some() {
                return Err(Error::Usage);
            }
            return Ok(Some(Self::File { path }));
        }

        let baud = args
            .next()
            .map(|value| value.parse().map_err(|_| Error::InvalidBaud(value.clone())))
            .transpose()?
            .unwrap_or(DEFAULT_BAUD);
        if args.next().is_some() {
            return Err(Error::Usage);
        }
        Ok(Some(Self::Serial { port: first, baud }))
    }
}

fn print_usage() {
    println!("Usage: locus-host <serial-port> [baud]");
    println!("       locus-host --file <GNSSLOG.BIN>");
    println!("Serial mode configures 5 Hz UBX-NAV-PVT. File mode recovers binary records.");
}

#[derive(Debug)]
enum Error {
    Usage,
    InvalidBaud(String),
    Open {
        port: String,
        source: serialport::Error,
    },
    FileOpen {
        path: String,
        source: io::Error,
    },
    ConfigurationWrite(io::Error),
    ConfigurationRejected,
    ConfigurationTimeout,
    Read(io::Error),
    FileRead(io::Error),
    Output(io::Error),
    RecordKind,
}

impl fmt::Display for Error {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            Self::Usage => f.write_str("usage: locus-host <serial-port> [baud] or --file <path>"),
            Self::InvalidBaud(value) => write!(f, "invalid baud rate: {value}"),
            Self::Open { port, source } => write!(f, "cannot open {port}: {source}"),
            Self::FileOpen { path, source } => write!(f, "cannot open {path}: {source}"),
            Self::ConfigurationWrite(source) => {
                write!(f, "cannot send RAM configuration: {source}")
            }
            Self::ConfigurationRejected => f.write_str("F10N rejected the RAM configuration"),
            Self::ConfigurationTimeout => {
                f.write_str("F10N did not acknowledge the RAM configuration within 2 seconds")
            }
            Self::Read(source) => write!(f, "cannot read serial data: {source}"),
            Self::FileRead(source) => write!(f, "cannot read log file: {source}"),
            Self::Output(source) => write!(f, "cannot write output: {source}"),
            Self::RecordKind => f.write_str("record kind and payload do not match"),
        }
    }
}

impl StdError for Error {
    fn source(&self) -> Option<&(dyn StdError + 'static)> {
        match self {
            Self::Open { source, .. } => Some(source),
            Self::FileOpen { source, .. }
            | Self::ConfigurationWrite(source)
            | Self::Read(source)
            | Self::FileRead(source)
            | Self::Output(source) => Some(source),
            Self::Usage
            | Self::InvalidBaud(_)
            | Self::ConfigurationRejected
            | Self::ConfigurationTimeout
            | Self::RecordKind => None,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn file_decoder_recovers_all_record_kinds_after_corruption() {
        let nav = Record::navigation(locus::record::Navigation {
            sequence: 1,
            monotonic_us: 10,
            utc: 20_260_907_123_456,
            latitude_e7: 1,
            longitude_e7: -2,
            height_msl_mm: 3,
            horizontal_accuracy_mm: 4,
            vertical_accuracy_mm: 5,
            ground_speed_mm_s: 6,
            heading_e5: 7,
            pdop_e2: 8,
            satellites: 9,
            fix_type: 3,
            flags: 3,
            valid_flags: 7,
            itow_ms: 123_000,
            utc_nanoseconds: -20,
        });
        let pps = Record::pulse(2, 11, PulseKind::Pps);
        let user = Record::pulse(3, 12, PulseKind::UserEvent);
        let gap = Record::gap(4, 13, 2);
        let mut input = Vec::new();
        input.extend_from_slice(&[0xaa, 0xbb, 0xcc]);
        input.extend_from_slice(nav.as_bytes());
        input.extend_from_slice(pps.as_bytes());
        input.extend_from_slice(&[0xff; 5]);
        input.extend_from_slice(user.as_bytes());
        input.extend_from_slice(gap.as_bytes());
        input.extend_from_slice(&[1, 2]);
        let mut output = Vec::new();

        let stats = decode_records(input.as_slice(), &mut output).unwrap();

        assert_eq!(
            stats,
            DecodeStats {
                records: 4,
                skipped: 10
            }
        );
        let output = String::from_utf8(output).unwrap();
        assert!(output.contains("NAV seq=1"));
        assert!(output.contains("PPS seq=2"));
        assert!(output.contains("USER_EVENT seq=3"));
        assert!(output.contains("GAP seq=4"));
    }
}
