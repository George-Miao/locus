# Locus design

## Product and current status

Locus is a battery-powered GNSS logger with removable microSD storage, a low-update-rate e-paper status display, a user event button, and USB-C power. It records navigation fixes and observed timing events for later decoding on a computer. The board title is `Locus`.

The repository contains a tscircuit schematic and PCB definition, a `no_std` Rust library, an Embassy-based nRF52840 application, and a host serial/file decoder. These are implemented source paths, not evidence of a working assembled product. Hardware bring-up, sustained logging, battery life, RF performance, and power-loss durability remain unverified on physical hardware. Several known inconsistencies are listed below.

The host tests and embedded release build pass with the locked dependencies. The embedded startup code uses the current Embassy task-spawn API, the nRF52840 SPI2 interrupt name, and the Cortex-M single-core critical-section implementation. Host validation includes 24 library tests and one host-binary test, but does not exercise the embedded drivers. The task behavior described below is implemented source behavior, not successfully executed behavior on assembled hardware.

The selected display is the **Good Display GDEY0213B74**, not a generic interchangeable 2.13-inch panel. Firmware still identifies its display implementation as Waveshare V4. Compatibility must be established rather than assumed from resolution alone.

## Hardware

### Board and physical organization

`hardware/src/index.circuit.tsx` defines a 47 x 125 mm, 1.6 mm FR4, four-layer board with single-sided assembly. It declares ground pours on all four layers, with unbroken inner ground planes, four 2.7 mm mounting holes, three fiducials, and six rail test points. The fabrication notes propose JLC04161H-7628, ENIG, 1 oz outer copper and 0.5 oz inner copper. USB 90-ohm differential and RF 50-ohm grounded coplanar dimensions are design targets; they are not measured impedance results.

DAN-F10N is placed near the upper end of the board. Its footprint and annotations reserve a 41 x 41 mm component area, ask for 10 mm component clearance, and request solid ground with no signal routing beneath the module. Separate keepouts and stitching vias surround the MCU's 2.4 GHz antenna. These declarations require a future layout review against the module and antenna requirements.

**PCB routing is disabled by user request** through the board's `routingDisabled` property. Routing phases, pours, trace widths, and fabrication notes are retained as design inputs, not a completed routed PCB. Only schematic checks are allowed by default. Do not treat existing snapshots or exportable geometry as fabrication approval.

### Power domains

Sources: `hardware/src/power.circuit.tsx`, `hardware/src/mcu.circuit.tsx`, `hardware/src/io.circuit.tsx`, and `firmware/src/power.rs`.

| Domain             | Source and consumers                                                     | Current control                                                                                                            |
| ------------------ | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------- |
| `VBUS_USB`         | USB-C J1 through input protection; nPM1300 and MCU USB supply            | USB power input, not an implemented USB data service                                                                       |
| `VBAT`             | Three-pin battery connector J2 through fuse and reverse-polarity circuit | nPM1300 battery input; NTC connection is present                                                                           |
| `VSYS`             | nPM1300 U2 system output                                                 | Feeds PMIC power stages and TPS62840 U20; sampled by firmware                                                              |
| `V3V3`             | nPM1300 BUCK2, L2, and VSET2 strap                                       | Supplies MCU VDD/VDDH, PMIC VDDIO, I2C pull-ups, and GNSS backup supply                                                    |
| `VPERIPH`          | TPS62840 from `VSYS`, nominally 3.0 V                                    | PMIC GPIO1 drives active-high EN; R71 pulls EN down; supplies GNSS main power, microSD, panel logic, and interface buffers |
| `EPD_*` bias rails | Panel-controlled external boost and charge-pump components               | Display-specific voltages, not general board supply outputs                                                                |

BUCK1 has no output power stage: U2 SW1/VOUT1 are marked unconnected and firmware disables BUCK1. BUCK2 uses a 330 kohm VSET2 strap; TPS62840 uses a 52.3 kohm VSET resistor and a 2.2 uH inductor. The nominal voltages above are the design intent reflected in firmware, not bench measurements.

USB-C CC signals connect to nPM1300 through protection. D+/D- reach the nRF52840 through ESD protection. Battery protection uses a fuse, a common-source AO3401A PMOS pair, a polarity-sense NPN, and a clamp diode. This is a reverse-insertion circuit, not a documented complete battery-pack protection system. Cell selection, capacity, protection requirements, and the NTC curve remain to be specified and validated. Firmware deliberately disables charging and does not program a charge rate.

SN74LVC3G34 buffers U30-U33 are powered from `VPERIPH` on MCU-to-peripheral signals. They separate the always-powered MCU side from the switched peripheral side. Return signals such as GNSS TX/PPS, SD MISO, and panel BUSY connect directly to MCU inputs. Off-state leakage, logic margins, and back-power behavior still need electrical validation. GNSS backup power remains on `V3V3` while only `VPERIPH` is off; retention after a PMIC Ship request is not established.

### Main devices and interfaces

- **nRF52840-QIAA, U5:** external 32 MHz and 32.768 kHz crystals, REG1 DC/DC components, USB, SWD, and a discrete matching network feeding a 2450AT18A100E antenna. Firmware selects both external clocks, enables REG1 DC/DC, and disables REG0 DC/DC. No BLE application is implemented.
- **DAN-F10N-00B, U6:** UART RX/TX, TIMEPULSE, EXTINT, and active-low reset are wired. Main VCC pins 52/53 use `VPERIPH`; V_BCKP pin 55 uses `V3V3`. External RF and antenna-control pins are marked unconnected in `parts.tsx`. The current design relies on the module rather than a separate external GNSS antenna connection.
- **microSD, J8:** SPI-mode CLK/CMD/DAT0/DAT3, active-low card detect, pull resistors, local capacitance, and an ESD array. DAT1/DAT2 are pulled up but not used as an SDIO bus. Storage firmware uses SPI mode 0 at 250 kHz, including normal logging.
- **Debug:** J6 exposes VTREF, SWDIO, SWDCLK, SWO, reset, and ground. J7 exposes ground, 3.3 V, GNSS UART/PPS, I2C, and SD SPI signals. These are shared bus taps, not isolated ports. Avoid driving them against the MCU or receiver. SW2 is MCU reset, SW3 is the user button, and SW1 connects to nPM1300 SHPHLD.
- **Rail access:** TP1-TP6 expose GND, USB VBUS, battery, VSYS, V3V3, and VPERIPH respectively.

### GDEY0213B74 interface and bias circuit

`hardware/src/io.circuit.tsx` selects the 122 x 250 pixel GDEY0213B74. J5 is an FH12 24-contact, 0.5 mm pitch FPC connector. Its imported pin labels follow the panel interface: BUSY 9, reset 10, D/C 11, CS 12, clock 13, and serial data 14. BS1 pin 8 is grounded for four-wire SPI. VDDIO 15 and VCI 16 share `VPERIPH`; VSS 17 is ground. NC1, NC4, TSCL, TSDA, and VPP remain unconnected. The two extra imported mount terminals are connector metal, not panel contacts.

The panel contains its controller; the board provides external bias components. GDR drives Q1 (DMN3067LW), RESE senses through R20 (2.2 ohm), and L6 is 47 uH with a 600 mA stated rating. Three MBR0530T1G diodes and the flying capacitor form the boost/negative-pump network. Local capacitors support VDD, VSH1, VSH2, VGH, VSL, VGL, and VCOM. R19 is a 1 Mohm gate pull-down. Most bias capacitors are specified at 50 V. Their presence does not prove correct waveforms or safe rail transients.

The Good Display datasheet identifies SSD1680Z8, active-high BUSY, active-low reset, and four-wire SPI when BS1 is low. Firmware uses those polarities and matching pixel dimensions, but its Waveshare V4 initialization, full-update command, orientation, sleep sequence, and waveform assumptions have not been validated for this exact panel and bias circuit. FPC contact orientation and pin numbering must also be checked against the physical panel and connector.

### MCU pin contract

The following agrees between `firmware/src/pins.rs`, peripheral construction in `firmware/src/firmware/mod.rs`, and the MCU traces in `hardware/src/mcu.circuit.tsx`. Device destinations come from `io.circuit.tsx` and `power.circuit.tsx`. This is a source-level comparison, not continuity testing. Firmware constructors currently duplicate the pin assignments rather than deriving them from `pins.rs`.

| Signal      | MCU GPIO | Connected device or use                           |
| ----------- | -------- | ------------------------------------------------- |
| I2C_SDA     | P0.26    | U2 SDA; J7 tap                                    |
| I2C_SCL     | P0.27    | U2 SCL; J7 tap                                    |
| GNSS_RX     | P0.06    | MCU TX through U30 to U6 RXD pin 9                |
| GNSS_TX     | P0.08    | MCU RX from U6 TXD pin 10                         |
| GNSS_PPS    | P0.11    | U6 TIMEPULSE pin 20                               |
| GNSS_EVENT  | P0.12    | Through U30 to U6 EXTINT pin 17                   |
| GNSS_RESET  | P0.15    | Through U30 to U6 RESET_N pin 16                  |
| SD_SCK      | P0.19    | Through U31 to J8 CLK                             |
| SD_MOSI     | P0.20    | Through U31 to J8 CMD                             |
| SD_MISO     | P0.22    | J8 DAT0                                           |
| SD_CS       | P0.24    | Through U31 to J8 DAT3_CS                         |
| SD_DETECT   | P0.25    | J8 card-detect switch to ground; external pull-up |
| EPD_SCK     | P0.17    | Through U32 to J5 pin 13                          |
| EPD_MOSI    | P0.21    | Through U32 to J5 pin 14                          |
| EPD_CS      | P0.23    | Through U32 to J5 pin 12                          |
| EPD_DC      | P0.16    | Through U33 to J5 pin 11                          |
| EPD_RESET   | P0.13    | Through U33 to J5 pin 10                          |
| EPD_BUSY    | P0.14    | J5 pin 9                                          |
| PMIC_INT    | P0.28    | U2 GPIO0, configured as power-loss warning        |
| USER_BUTTON | P1.11    | SW3 to ground; firmware pull-up                   |

GNSS RX/TX names describe the module's direction, not the MCU's. PMIC GPIO1 controlling peripheral power is not an nRF GPIO assignment.

## Software

### Build boundaries

`firmware/Cargo.toml` defines the `locus` crate and defaults to the `host` feature and `locus-host` binary. The library is `no_std`; embedded-only drivers and task modules are feature-gated. `src/bin/embed.rs` starts the Embassy executor with RTT logging and `panic-probe`.

`firmware/.cargo/config.toml` defines `cargo embed` as a release build for `thumbv7em-none-eabihf` with only `embedded` enabled. Its runner is `probe-rs run --chip nRF52840_xxAA`. `memory.x` assigns 1024 KiB flash from address zero and 256 KiB RAM from `0x20000000`. There is no reserved bootloader/SoftDevice region in this map. `build.rs` supplies the linker search path; target flags include `link.x` and `defmt.x`. Having `uf2conv` in the Nix shell does not establish a UF2 bootloader or update path.

### Embedded task graph and data flow

`firmware/src/firmware/mod.rs` initializes inactive control states, external clocks, PMIC I2C, and a 16-second watchdog with six task handles. The power task runs first. Only a `Boot::Ready` signal permits GNSS, PPS, button, storage, and display tasks to start.

1. **Power:** configures nPM1300 at I2C address `0x6b`, disables charging and BUCK1, checks BUCK2 status, programs power-loss warning, then enables TPS62840 through GPIO1.
2. **GNSS:** resets the receiver and communicates at 38400 baud without parity. It sends RAM-only CFG-VALSET for UBX input/output, NMEA output off, a 200 ms measurement period, and NAV-PVT every solution. ACK waits are two seconds, with retries and receiver resets after repeated failure. It parses fixed-size 128-byte UART reads using a fixed-capacity UBX parser and creates navigation records, including invalid-fix observations.
3. **PPS:** records software observation time at each rising GPIO edge. It does not use hardware timer capture or discipline the local clock.
4. **Button:** debounces for 30 ms. A short press produces a 10 ms EXTINT pulse after release and logs the debounced press time. A two-second hold requests shutdown. Thus the recorded press time and actual EXTINT edge are different events; receiver event-time messages are not logged.
5. **Storage:** mounts volume 0 and appends to root `GNSSLOG.BIN`, creating it if absent. The application does not format a card. It flushes after eight records or approximately one second with pending data. FAT timestamps use a fixed value rather than receiver UTC.
6. **Display:** creates a 4000-byte monochrome framebuffer, renders fix, satellite, storage, record/drop, receiver-time, uptime, and power status, then requests a full refresh at startup and every 60 seconds. SPI is transmit-only, mode 0, 2 MHz. Init and refresh BUSY timeouts are three and eight seconds. Display errors leave logging tasks running and trigger later initialization retries, subject to the watchdog defect below.

Navigation and pulse producers use a bounded eight-record channel. They never wait for storage capacity: a full channel increments drop counters. Storage discards records while unavailable, retries mounting, and emits gap records for tracked losses when writes resume. Status is shared through atomics rather than one transactional snapshot. A displayed written count means successful write calls, not guaranteed durable media commits.

The UBX wrapper deliberately uses the crate's protocol-33 parser for ACK, CFG-VALSET, and 92-byte NAV-PVT formats that source comments identify as unchanged in F10 protocol 40. It is not a general protocol-40 implementation. Separate allocation-free NMEA decoding and human-readable summaries remain public library functionality; the current host and embedded logging paths use UBX.

### Binary records

`firmware/src/record.rs` defines a fixed 72-byte, little-endian version-2 record. CRC is IEEE CRC-32 over bytes 0-67. There is no per-file header.

| Byte range, inclusive | Meaning                                                                |
| --------------------- | ---------------------------------------------------------------------- |
| 0-3                   | Magic `GLR2`                                                           |
| 4                     | Version 2                                                              |
| 5                     | Kind: navigation 1, pulse 2, gap 3                                     |
| 6                     | Navigation fix type or pulse kind: PPS 1, user event 2                 |
| 7                     | Navigation flags: bit 0 fix OK, bit 1 valid UTC                        |
| 8-11                  | Sequence, u32                                                          |
| 12-19                 | Local monotonic microseconds, u64                                      |
| 20-27                 | Decimal UTC `YYYYMMDDhhmmss`, u64; zero if unavailable                 |
| 28-31                 | Latitude, signed degrees x 10^7; gap records use a u32 drop count here |
| 32-35                 | Longitude, signed degrees x 10^7                                       |
| 36-39                 | Signed MSL height, mm                                                  |
| 40-43 / 44-47         | Horizontal / vertical accuracy, unsigned mm                            |
| 48-51                 | Signed ground speed, mm/s                                              |
| 52-55                 | Signed motion heading, degrees x 10^5                                  |
| 56-57                 | pDOP x 100, u16                                                        |
| 58 / 59               | Satellite count / raw NAV-PVT validity flags                           |
| 60-63                 | Receiver iTOW, milliseconds                                            |
| 64-67                 | Signed UTC fractional nanoseconds                                      |
| 68-71                 | CRC-32                                                                 |

Pulse and gap records leave unused navigation fields zero. Sequence and monotonic time restart at MCU boot while the same file is appended. No session identifier disambiguates restarts. Gap records are allocated by storage, so file order need not be monotonically ordered by producer sequence. Navigation timestamps are parser observation times and PPS timestamps are software edge observation times, not precision hardware captures.

### Host tools and recovery

`locus-host <serial-port> [baud]` opens an 8N1 serial device, defaulting to 38400 baud, sends the same RAM-only 5 Hz configuration, requires an ACK within two seconds, and prints NAV-PVT summaries. Unlike the embedded path, it returns an error on configuration rejection or timeout rather than resetting the receiver. This command actively changes the receiver configuration; it is not a passive terminal.

`locus-host --file <GNSSLOG.BIN>` scans a file with a 72-byte window, validates magic/version/CRC, and advances one byte after an invalid candidate. It prints recovered records and counts skipped corrupt or torn bytes. Valid unknown kinds remain skippable by fixed size. `storage::Recovery` provides analogous recovery over a byte slice. Recovery cannot reconstruct missing bytes or repair a damaged FAT filesystem. There is no USB mass-storage, USB serial bridge, wireless transfer, GPX exporter, or firmware update service implemented in the embedded application.

## Power and failure limits

Startup requires sampled VSYS of at least 3.6 V before enabling peripherals. After enabling, the code checks that loaded VSYS is above 3.4 V. It verifies PMIC GPIO register readback, not the actual `VPERIPH` voltage; the startup log saying rails are verified must be interpreted accordingly. Runtime shutdown begins on a falling PMIC warning edge, sampled VSYS at or below 3.4 V, PMIC status/ADC error, charger-fault status, or a long button press. The ADC fallback runs once per second.

Shutdown signals all producers, storage, and display. GNSS is held in reset; button EXTINT is driven low. An active display refresh is reset immediately, otherwise the driver attempts deep sleep. The power task waits up to three seconds for GNSS/button/display acknowledgements and storage completion, then attempts to disable `VPERIPH` and request PMIC Ship mode. If power remains available, idle tasks continue servicing watchdog handles.

This is best-effort shutdown, not a power-loss guarantee. There is no demonstrated energy reserve to sustain a three-second flush. SD/FAT calls are synchronous, so a blocked card operation can delay other tasks and the software deadline. Storage shutdown flushes already-written pending data but does not drain the record channel. A flush failure is logged yet still leads to a completion signal; timeout also does not prevent rail-off or Ship mode. Abrupt power loss may lose records, gap counts, and filesystem metadata.

## Known inconsistencies and remaining validation

These issues are documented, not fixed by this document:

- **Watchdog scheduling conflict:** the display task normally waits 60 seconds between watchdog pets, while its handle belongs to a 16-second watchdog. This is expected to cause resets during otherwise normal operation and needs implementation correction before sustained logging can be claimed.
- **Warning pull-up mismatch:** `firmware/src/firmware/power.rs` says `PMIC_INT` has an external pull-up, but current hardware traces only connect U2 GPIO0 to MCU P0.28, and firmware uses `Pull::None`. Confirm nPM1300 output-drive configuration and the required bias circuit; the comment is not evidence of a resistor.
- **Panel identity mismatch:** the hardware explicitly selects GDEY0213B74 while firmware remains named and described as Waveshare V4. Matching resolution, pin functions, and BUSY polarity do not prove matching initialization or waveforms. Do not substitute another panel on this basis.
- **Charging is incomplete by design:** battery/NTC hardware exists, but charging is disabled in firmware. USB input-current selection is performed during PMIC preparation, using CC status and conservative 100/500 mA values; no USB enumeration or ongoing source-change policy is implemented.
- **Shutdown state overstates durability:** completion can follow failed flushing, queued records can remain unwritten, and deadline expiry still permits rail-off. GPIO readback and sampled VSYS do not prove peripheral rail regulation or successful physical shutdown.
- **No automatic recovery contract after shutdown:** code requests Ship mode then idles; it does not resume logging in response to returning voltage. Wake behavior, USB-present Ship behavior, and backup-domain retention need physical confirmation.

Before fabrication or product use, complete schematic review and resolve the firmware mismatches. Later PCB placement, routing, copper/clearance checks, impedance verification, and fabrication output review require explicit authorization because routing is currently disabled. Check imported/custom footprints and exposed-pad soldering, FPC orientation, connector access, enclosure fit, and antenna clearances. On assembled hardware, measure all rails and bias waveforms, cold start and crystal operation, switched-domain leakage, USB/battery transitions, reverse insertion protection, NTC behavior, low-voltage shutdown, SD removal/stall/fill behavior, display sleep/refresh, watchdog behavior, GNSS reception, and event timing. RF, EMC/ESD, thermal, runtime, and environmental performance are not established by schematic checks.

## References

- [GDEY0213B74 datasheet, revision 1.0](https://files.seeedstudio.com/wiki/Other_Display/213-epaper/GDEY0213B74.pdf): dimensions and controller on pages 6-7, pin assignment and interface selection on pages 8-11, reference circuit and operating sequence later in the document.
- Nordic nPM1300 Product Specification v1.1 and `npmx adk/npm1300.h`, named as register references in `firmware/src/power.rs`.
- F10 protocol-40 interface description, named as the compatibility reference in `firmware/src/ubx.rs`.
- Waveshare V4 reference driver, named as the display mapping reference in `firmware/src/display.rs`; not a substitute for exact-panel validation.
- Local source of truth: `hardware/src/{index,power,mcu,io}.circuit.tsx`, `hardware/src/parts.tsx`, imported component definitions under `hardware/imports/`, and `firmware/src/`.
