//! F10 UBX parsing and RAM-only runtime configuration.
//!
//! The F10 uses UBX protocol 40. The `ublox` crate currently supports protocol
//! versions through 33. The ACK, CFG-VALSET, and 92-byte NAV-PVT formats used by
//! this module are unchanged in the F10 protocol 40 interface description. Do
//! not assume that other protocol 40 packets match protocol 33.

use core::fmt;

use heapless::Vec;
use ublox::{
    FixedBuffer,
    cfg_val::CfgVal::{
        MsgOutUbxNavPvtUart1, RateMeas, RateNav, Uart1InProtUbx, Uart1OutProtNmea, Uart1OutProtUbx,
    },
    packets::cfg_val::{CfgLayerSet, CfgValSetBuilder},
    proto33::Proto33,
};

pub use ublox::{
    UbxPacket,
    packets::nav_pvt::{
        common::{NavPvtFlags, NavPvtValidFlags},
        proto33::NavPvtRef,
    },
    proto33::PacketRef,
};
pub const CLASS_CFG: u8 = 0x06;
pub const ID_CFG_VALSET: u8 = 0x8a;
pub const CONFIG_CAPACITY: usize = 64;
pub const PARSER_CAPACITY: usize = 256;

/// Fixed-capacity UBX configuration frame storage.
pub type ConfigFrame = Vec<u8, CONFIG_CAPACITY>;

/// Fixed-capacity, allocation-free UBX parser.
pub type Parser<const N: usize = PARSER_CAPACITY> = ublox::Parser<FixedBuffer<N>, Proto33>;

/// Creates an allocation-free parser for the UBX packets supported here.
pub const fn parser<const N: usize>() -> Parser<N> {
    ublox::Parser::with_fixed_buffer()
}

/// Builds a RAM-only F10 configuration for 5 Hz UBX-NAV-PVT on UART1.
///
/// The configuration enables UBX input and output, disables NMEA output, sets
/// a 200 ms measurement period, uses one measurement per navigation solution,
/// and emits UBX-NAV-PVT for every solution. A receiver reset discards it.
pub fn ram_nav_pvt_5hz() -> ConfigFrame {
    let values = [
        Uart1InProtUbx(true),
        Uart1OutProtUbx(true),
        Uart1OutProtNmea(false),
        RateMeas(200),
        RateNav(1),
        MsgOutUbxNavPvtUart1(1),
    ];
    let mut frame = ConfigFrame::new();
    CfgValSetBuilder {
        version: 0,
        layers: CfgLayerSet::RAM,
        reserved1: 0,
        cfg_data: &values,
    }
    .extend_to(&mut frame);
    frame
}

/// A concise, human-readable view of one UBX-NAV-PVT packet.
#[derive(Clone, Copy, Debug)]
pub struct Summary<'view, 'packet>(&'view NavPvtRef<'packet>);

pub const fn summary<'view, 'packet>(packet: &'view NavPvtRef<'packet>) -> Summary<'view, 'packet> {
    Summary(packet)
}

impl fmt::Display for Summary<'_, '_> {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        let pvt = self.0;
        let valid_fix = pvt.flags().contains(NavPvtFlags::GPS_FIX_OK);
        let valid_utc = pvt
            .valid()
            .contains(NavPvtValidFlags::VALID_DATE | NavPvtValidFlags::VALID_TIME);

        write!(
            f,
            "UBX-NAV-PVT fix={:?} valid={valid_fix} utc=",
            pvt.fix_type(),
        )?;
        if valid_utc {
            write!(
                f,
                "{:04}-{:02}-{:02} {:02}:{:02}:{:02}",
                pvt.year(),
                pvt.month(),
                pvt.day(),
                pvt.hour(),
                pvt.min(),
                pvt.sec(),
            )?;
        } else {
            f.write_str("-")?;
        }
        write!(
            f,
            " itow={} ms nano={} ns lat={:.7} deg lon={:.7} deg altitude={:.3} m satellites={} speed={:.3} m/s heading={:.5} deg hacc={:.3} m vacc={:.3} m pdop={:.2}",
            pvt.itow(),
            pvt.nanosec(),
            pvt.latitude(),
            pvt.longitude(),
            pvt.height_msl(),
            pvt.num_satellites(),
            pvt.ground_speed_2d(),
            pvt.heading_motion(),
            pvt.horizontal_accuracy(),
            pvt.vertical_accuracy(),
            pvt.pdop(),
        )
    }
}
/// Returns true when an ACK packet accepts UBX-CFG-VALSET.
pub fn accepts_ram_config(packet: &UbxPacket<'_>) -> bool {
    match packet {
        UbxPacket::Proto33(PacketRef::AckAck(ack)) => {
            ack.class() == CLASS_CFG && ack.msg_id() == ID_CFG_VALSET
        }
        _ => false,
    }
}

/// Returns true when a NAK packet rejects UBX-CFG-VALSET.
pub fn rejects_ram_config(packet: &UbxPacket<'_>) -> bool {
    match packet {
        UbxPacket::Proto33(PacketRef::AckNak(ack)) => {
            ack.class() == CLASS_CFG && ack.msg_id() == ID_CFG_VALSET
        }
        _ => false,
    }
}

#[cfg(test)]
mod tests {
    use core::fmt::Write;

    use super::*;

    #[test]
    fn decodes_f10_nav_pvt_with_fixed_storage() {
        let frame = nav_pvt_fixture();
        let mut parser = parser::<256>();
        let mut found = false;

        let mut packets = parser.consume_ubx(&frame);
        while let Some(packet) = packets.next() {
            let packet = packet.unwrap();
            if let UbxPacket::Proto33(PacketRef::NavPvt(pvt)) = packet {
                found = true;
                assert_eq!(pvt.fix_type(), ublox::GnssFixType::Fix3D);
                assert!(pvt.flags().contains(NavPvtFlags::GPS_FIX_OK));
                assert_eq!(pvt.num_satellites(), 12);
                assert_eq!(pvt.latitude(), 38.967_346);
                assert_eq!(pvt.longitude(), -76.953_857_8);
                assert_eq!(pvt.height_msl(), 57.0);
                assert_eq!(pvt.pdop(), 1.48);
            }
        }

        assert!(found, "parser did not return UBX-NAV-PVT");
    }

    #[test]
    fn formats_f10_nav_pvt_without_allocation() {
        let frame = nav_pvt_fixture();
        let mut parser = parser::<256>();
        let mut output = Buffer::new();

        let mut packets = parser.consume_ubx(&frame);
        while let Some(packet) = packets.next() {
            if let UbxPacket::Proto33(PacketRef::NavPvt(pvt)) = packet.unwrap() {
                write!(&mut output, "{}", summary(&pvt)).unwrap();
            }
        }

        assert_eq!(
            output.as_str(),
            "UBX-NAV-PVT fix=Fix3D valid=true utc=2026-09-07 01:52:17 itow=123456 ms nano=0 ns lat=38.9673460 deg lon=-76.9538578 deg altitude=57.000 m satellites=12 speed=0.017 m/s heading=0.00000 deg hacc=0.800 m vacc=1.200 m pdop=1.48",
        );
    }

    #[test]
    fn builds_the_expected_ram_only_configuration() {
        assert_eq!(
            ram_nav_pvt_5hz().as_slice(),
            &[
                0xb5, 0x62, 0x06, 0x8a, 0x24, 0x00, 0x00, 0x01, 0x00, 0x00, 0x01, 0x00, 0x73, 0x10,
                0x01, 0x01, 0x00, 0x74, 0x10, 0x01, 0x02, 0x00, 0x74, 0x10, 0x00, 0x01, 0x00, 0x21,
                0x30, 0xc8, 0x00, 0x02, 0x00, 0x21, 0x30, 0x01, 0x00, 0x07, 0x00, 0x91, 0x20, 0x01,
                0x6d, 0x0e,
            ],
        );
    }

    #[test]
    fn identifies_valset_acknowledgement() {
        let mut parser = parser::<32>();
        let mut accepted = false;

        let frame = [0xb5, 0x62, 0x05, 0x01, 0x02, 0x00, 0x06, 0x8a, 0x98, 0xc1];
        let mut packets = parser.consume_ubx(&frame);
        while let Some(packet) = packets.next() {
            accepted = accepts_ram_config(&packet.unwrap());
        }

        assert!(accepted);
    }

    fn nav_pvt_fixture() -> [u8; 100] {
        let mut payload = [0; 92];
        payload[0..4].copy_from_slice(&123_456_u32.to_le_bytes());
        payload[4..6].copy_from_slice(&2026_u16.to_le_bytes());
        payload[6..12].copy_from_slice(&[9, 7, 1, 52, 17, 0x07]);
        payload[12..16].copy_from_slice(&30_u32.to_le_bytes());
        payload[20] = 3;
        payload[21] = 1;
        payload[23] = 12;
        payload[24..28].copy_from_slice(&(-769_538_578_i32).to_le_bytes());
        payload[28..32].copy_from_slice(&389_673_460_i32.to_le_bytes());
        payload[32..36].copy_from_slice(&100_000_i32.to_le_bytes());
        payload[36..40].copy_from_slice(&57_000_i32.to_le_bytes());
        payload[40..44].copy_from_slice(&800_u32.to_le_bytes());
        payload[44..48].copy_from_slice(&1_200_u32.to_le_bytes());
        payload[60..64].copy_from_slice(&17_i32.to_le_bytes());
        payload[68..72].copy_from_slice(&50_u32.to_le_bytes());
        payload[72..76].copy_from_slice(&10_000_u32.to_le_bytes());
        payload[76..78].copy_from_slice(&148_u16.to_le_bytes());

        let mut frame = [0; 100];
        frame[0..6].copy_from_slice(&[0xb5, 0x62, 0x01, 0x07, 92, 0]);
        frame[6..98].copy_from_slice(&payload);
        let checksum = checksum(&frame[2..98]);
        frame[98..100].copy_from_slice(&checksum);
        frame
    }

    fn checksum(bytes: &[u8]) -> [u8; 2] {
        let mut a = 0_u8;
        let mut b = 0_u8;
        for byte in bytes {
            a = a.wrapping_add(*byte);
            b = b.wrapping_add(a);
        }
        [a, b]
    }

    struct Buffer {
        bytes: [u8; 256],
        len: usize,
    }

    impl Buffer {
        const fn new() -> Self {
            Self {
                bytes: [0; 256],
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
