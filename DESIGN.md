# Locus design

## Product and current status

Locus is a battery-powered GNSS logger with removable microSD storage, a low-update-rate e-paper status display, a user event button, and USB-C power. It records navigation fixes and observed timing events for later decoding on a computer. The board title is `Locus`.

The repository contains a tscircuit schematic and PCB definition, a `no_std` Rust library, an Embassy-based nRF52840 application, and a host serial/file decoder. These are implemented source paths, not evidence of a working assembled product. Hardware bring-up, sustained logging, battery life, RF performance, and power-loss durability remain unverified on physical hardware.

The host tests and embedded release build pass with the locked dependencies. Host validation includes 23 library tests and one host-binary test, including shutdown-order and failed-flush invariants. These tests do not exercise the real embedded peripherals. The task behavior below is implemented source behavior, not a claim of physical hardware operation.

The selected display is the **Good Display GDEY0213B74**. Firmware still identifies its display implementation as Waveshare V4. Compatibility must be established rather than assumed from resolution alone.

## Hardware

### Board and physical organization

`hardware/src/index.circuit.tsx` defines a 47 x 125 mm, 1.6 mm FR4, four-layer board with single-sided assembly. It declares ground pours on all four layers, with unbroken inner ground planes, four 2.7 mm mounting holes, three fiducials, and six rail test points. The fabrication notes propose JLC04161H-7628, ENIG, 1 oz outer copper and 0.5 oz inner copper. USB 90-ohm differential and RF 50-ohm grounded coplanar dimensions are design targets; they are not measured impedance results.

DAN-F10N is placed near the upper end of the board. Its footprint and annotations reserve a 41 x 41 mm component area, ask for 10 mm component clearance, and request solid ground with no signal routing beneath the module. Separate keepouts and stitching vias surround the MCU's 2.4 GHz antenna. These declarations require a future layout review against the module and antenna requirements.

**PCB routing is disabled by user request** through the board's `routingDisabled` property. Routing phases, pours, trace widths, and fabrication notes are retained as design inputs, not a completed routed PCB. Only schematic checks are allowed by default. Do not treat existing snapshots or exportable geometry as fabrication approval.

### Power domains

Sources: `hardware/src/power.circuit.tsx`, `hardware/src/battery.circuit.tsx`, `hardware/src/mcu.circuit.tsx`, `hardware/src/io.circuit.tsx`, and `firmware/src/power.rs`.

| Domain             | Source and consumers                                                  | Current control                                                                                                            |
| ------------------ | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| `VBUS_USB`         | USB-C J1 through input protection; nPM1300 and MCU USB supply         | USB power input, not an implemented USB data service                                                                       |
| `VBAT`             | Four-pin J2 cell input through F21 and the reverse-polarity PMOS pair | nPM1300 battery input and filtered PCM battery sense                                                                       |
| `VSYS`             | nPM1300 U2 system output                                              | Feeds PMIC power stages and TPS62840 U20; sampled by firmware                                                              |
| `V3V3`             | nPM1300 BUCK2, L2, and VSET2 strap                                    | Supplies MCU VDD/VDDH, PMIC VDDIO, I2C pull-ups, and GNSS backup supply                                                    |
| `VPERIPH`          | TPS62840 from `VSYS`, nominally 3.0 V                                 | PMIC GPIO1 drives active-high EN; R71 pulls EN down; supplies GNSS main power, microSD, panel logic, and interface buffers |
| `EPD_*` bias rails | Panel-controlled external boost and charge-pump components            | Display-specific voltages, not general board supply outputs                                                                |
| `CELL_NEG`         | Raw cell negative, J2 pin 3                                           | PCM reference and Q40 source; must not be shorted to system GND                                                            |

BUCK1 has no output power stage: U2 SW1/VOUT1 are unconnected and firmware disables BUCK1. R1 is 0 ohm; R2 is 330 kohm, selecting BUCK2 at 3.3 V. TPS62840DLC R70 is 52.3 kohm, 1%, selecting **3.0 V**, not 3.3 V. These values follow Nordic's BUCK configuration tables and TI SLVSEC6D Table 1. The source already had complete SW2-L2-V3V3 and SW-L20-VPERIPH paths, including feedback and output capacitors. Their apparent SVG opens were symbol-stem defects; the source symbols and explicit rail labels were repaired without rewiring correct output nodes.

USB-C CC signals connect to nPM1300 through protection. D+/D- reach the nRF52840 through ESD protection. The USB connector's component rating does not authorize drawing that current from a host. Firmware starts and remains at a 100 mA input limit without assuming USB enumeration or a higher-current source.

SN74LVC3G34 buffers U30-U33 are powered from `VPERIPH` on MCU-to-peripheral signals. They support partial power-down, but their specified off-state leakage is not zero: TI SCES366L gives up to +/-10 uA under its stated 5.5 V test condition. Direct return signals remain MCU inputs with pulls disabled. Do not externally drive shared debug signals while the peripheral rail is off. The software retains `V3V3` after controlled peripheral shutdown so these input states remain valid while the peripheral and display bias rails discharge.

The SD card return is not connected directly across the two logic voltages. A legacy SD output-high minimum of 0.75 x VDD gives only 2.25 V at a 3.0 V supply, below the nRF52840's 0.7 x 3.3 V = 2.31 V input-high requirement. U35 **SN74LVC1T45DCKR** translates `SD_MISO_CARD` on port A at VPERIPH to `SD_MISO` on port B at V3V3. DIR follows VPERIPH for A-to-B operation. Its 2.0 V input threshold in the 3.0-3.6 V band provides margin; outside listed supply bands TI specifies 0.7 x the input supply.

U35 isolates both ports when either supply is at ground. R85 defines the card-side input against VPERIPH; R97, 100 kohm to ground, defines the MCU-side node while isolated. C86/C87 bypass the separate supplies. The MCU remains on P0.22 and no firmware change is required for this hardware addition. Guaranteed high impedance at a rail of zero is not a guarantee across every intermediate ramp voltage; measure the actual shutdown and restart transitions. References: [TI SCES515N](https://www.ti.com/lit/ds/symlink/sn74lvc1t45.pdf), sections 5.3/5.5/7.4, and [Nordic GPIO electrical limits](https://docs.nordicsemi.com/r/bundle/ps_nrf52840/page/gpio.html).

### Battery protection and temperature sensing

The design basis is one **bare Molicel INR-21700-P45B**, 4500 mAh typical, 4.2 V normal charge target, and 2.5 V discharge endpoint. It is not assumed to contain PCM protection. The board is not rated for the cell's 45 A published discharge capability.

`battery.circuit.tsx` adds U40 BQ29737DSER and Q40/Q41 AO3400A charge/discharge switches. The return path is:

```text
CELL_NEG -> Q40 source/drain -> R104 -> Q41 drain/source -> GND
```

R104 is WSL2512R1800FEA, 180 milliohm, 1%, with a conservative 0.9 W design allowance. U40 senses the protected positive battery node through R100 and system ground through R101. The positive path retains F21 and the common-source Q20/Q21 reverse-polarity pair. Q22, R74 and D21 now reference raw `CELL_NEG`, so a normal PCM undervoltage cutoff does not by itself remove the reverse-path gate reference.

Reverse-cell leakage exposed a separate problem in the first PCM draft: floating `CELL_NEG` could rise above the filtered BAT input. Q42 now clamps U40's filtered BAT supply through R108 to `CELL_NEG`; R106 biases its gate from `BAT_FUSED`, and R107 bleeds the protected output to system GND. R100 remains 330 ohm but is now 1206 / 0.25 W. R108 is 10 ohm and limits C100 discharge current.

The clamp is a component-supported discrete design, not a manufacturer-qualified reverse-insertion reference circuit. Its settled-state analysis bounds the possible USB-fed shunt loop below 17 mA in a 5.5 V source envelope and provides a DC margin to the protector's -0.3 V BAT-to-VSS limit. The loop must not be assigned the normal short-circuit detection timeout when U40 is unpowered. The RC filter and typical MOSFET timing do not prove hot-insertion absolute-maximum compliance. Scope BAT-to-VSS, VMINUS-to-VSS, COUT and both gate references during insertion, bounce and USB transitions before assembly acceptance.

J2 is JST B4B-PH-K-S(LF)(SN), with PHR-4 housing and four SPH-002T-P0.5S contacts:

| Contact | Function                                              |
| ------- | ----------------------------------------------------- |
| 1       | Cell positive through the board fuse and reverse path |
| 2       | NTC sense to nPM1300                                  |
| 3       | Raw `CELL_NEG`                                        |
| 4       | Independent NTC return to system `GND`                |

TH1 is **Eaton NRL3104F3380B1F**, 10 kohm at 25 C, 1%, B25/50 = 3380 K, 1%. Eaton's code `104` means 1.0 x 10^4 ohm in this series. Attach its insulated bead to the cell and connect its two leads only to J2 contacts 2 and 4. Do not connect the bead, leads, or return to the cell can or `CELL_NEG`. A four-wire harness is required; contacts 3 and 4 must not be joined.

The BQ29737 factory thresholds are OV 4.250 V / 1 s, UV 2.800 V / 96 ms, charge overcurrent -50 mV / 16 ms, discharge overcurrent +100 mV / 16 ms, and short circuit +300 mV / 250 us. These are nominal fault thresholds, not permitted normal charging voltages. They have datasheet tolerances. At 25 C, R104 and the two maximum 2.5 V gate-drive on-resistances give approximate trip intervals of 0.144-0.337 A charging and 0.324-0.617 A discharging. Actual load peaks, temperature and gate voltage must be checked for nuisance trips.

For a downstream short through R104, the stated 4.27 V / minimum-resistance / 375 us case bounds prospective current at 24.079 A, R104 energy at 0.038557 J, and the load-line energy of any one series FET at 0.009639 J. The manufacturer resistor pulse calculator supports more energy than this single-pulse estimate. **These calculations do not qualify MOSFET SOA, inductive turn-off, repeated faults, fuse coordination, or raw-cell/harness faults that bypass R104.** F21's nominal melting I-squared-t is below the worst-case calculated pulse, so the fuse may open. Reset-only recovery is not promised.

U2 must be nPM1300 revision 2, marked **QEAA-D00**. The orderable `nPM1300-QEAA-R` number does not guarantee that build. Rev1 QEAA-C00 has a PCM-release erratum; do not raise the P45B charge voltage to work around it. With a correct cell and a commissioned charger, the topology permits charge recovery through Q40's body diode. Actual undervoltage, overcurrent, insertion, reversed-cell and USB-transition recovery remains unverified.

Firmware configures a staged 4.20 V / 100 mA profile and 10 mA termination, but **charging remains disabled** pending physical battery and NTC validation. The ideal 4500 mAh / 100 mA charging time alone exceeds 45 hours, so this conservative staged profile is not a qualified full-cycle charger profile for the PMIC's finite safety timer. No safety-timer bypass or repeated reset policy is implemented.

### Main devices and interfaces

- **nRF52840-QIAA-F-R, U5:** the current F build with external 32 MHz and exactly 32.768 kHz crystals, REG1 DC/DC, USB and SWD. SCL was already H2/P0.27 in source and remains there with R18; N24 is explicitly NC for Fxx and later. Nordic Config5 revision 1.3 identifies the old DEC5 capacitor as unnecessary on Fxx+. The retained three-element MCU RF match is a supported reference option, not regulatory approval.
- **DAN-F10N-00B, U6:** UART RX/TX, TIMEPULSE, EXTINT, and active-low reset are wired. Main VCC pins 52/53 use `VPERIPH`; V_BCKP pin 55 uses `V3V3`. External RF and antenna-control pins are marked unconnected in `parts.tsx`. The current design relies on the module rather than a separate external GNSS antenna connection.
- **microSD, J8:** SPI-mode CLK/CMD/DAT0/DAT3, active-low card detect, pull resistors, local capacitance, and an ESD array. DAT1/DAT2 are pulled up but not used as an SDIO bus. Storage firmware uses SPI mode 0 at 250 kHz, including normal logging.
- **Debug:** J6 exposes VTREF, SWDIO, SWDCLK, SWO, reset, and ground. J7 exposes ground, 3.3 V, GNSS UART/PPS, I2C, and SD SPI signals. These are shared bus taps, not isolated ports. Avoid driving them against the MCU or receiver. SW2 is MCU reset, SW3 is the user button, and SW1 connects to nPM1300 SHPHLD.
- **Rail access:** TP1-TP6 expose GND, USB VBUS, battery, VSYS, V3V3, and VPERIPH respectively.

X1 is Abracon ABM11W-32.0000MHZ-8-D1X-T3, CL 8 pF. X2 is ABS07-32.768KHZ-9-T, CL 9 pF, and its symbol displays exactly 32.768 kHz. Their source land patterns were checked against the manufacturer drawings. The 12 pF external loads remain reference starting values; effective load, drive, startup and frequency still require measurement.

The selected BLE antenna is **Johanson 2450AT18A0100001E**. C60 = 1 pF, L10 = 2.7 nH and L11 = 3.9 nH are its evaluation-board matching values, with tuning footprints retained. Its Rev4.0 drawing requires corner mounting and a ground-clearance region. The current A1 position at (21.3, 4.7) on the 47 x 125 mm board is not a board corner. Placement, clearance, feed geometry and matching must be corrected or approved in a later PCB/RF review; the existing keepout alone is not compliance.

### GDEY0213B74 interface and bias circuit

`hardware/src/io.circuit.tsx` selects the 122 x 250 pixel GDEY0213B74. J5 is **Hirose FH12-24S-0.5SH(55)**: 24 contacts at 0.5 mm pitch, horizontal insertion, bottom contacts, for 0.3 mm FPC. Exposed FPC conductors face the PCB. The manufacturer drawing places contact 1 at the left when the solder row is above the opening. The source land pattern is rotated 180 degrees from that view: contact 1 is at positive X on the negative-Y solder row, and contact 24 is at negative X. The integral panel tail is 0.30 +/-0.03 mm. The assembled fold direction and pin-1 mating orientation still need physical confirmation.

BUSY is contact 9, reset 10, D/C 11, CS 12, clock 13, and data 14. BS1 contact 8 is grounded for four-wire SPI. VDDIO 15 and VCI 16 share the 3.0 V `VPERIPH` rail; VSS 17 is ground. NC1, NC4, TSCL, TSDA and VPP remain open. Contacts 25/26 in the source model are connector mounting lands, not panel contacts.

The panel's page-29 reference circuit is implemented with Q1 **Si1308EDL-T1-GE3**, D1-D3 **MBR0530T1G**, and L6 **LQH44PH470MPRL**, 47 uH. Q1 uses physical G1/S2/D3; the diodes use physical K1/A2. L6 has a 600 mA thermal rating at 85 C and 750 mA at the stated 30% inductance-drop criterion. R19 is a 1 Mohm, 1%, 0603 gate resistor; R20 is 2.2 ohm, 1%, 0805. The board's D1/D2 reference names differ from the panel drawing, but their orientations and nodes match.

**C40 remains 4.7 uF.** C32/C40 are GRM31CR71H475KA12L, 50 V X7R 1206. The 1 uF reservoirs use GRM31CR72A105KA01L, 100 V X7R 1206. These larger packages deliberately improve DC-bias retention compared with the reference's smaller package examples.

| Capacitor selection   | Typical effective value at 20 V | At 25 V       |
| --------------------- | ------------------------------- | ------------- |
| 4.7 uF, 50 V X7R 1206 | About 3.0 uF                    | About 2.6 uF  |
| 1 uF, 100 V X7R 1206  | About 0.88 uF                   | About 0.81 uF |

These are estimates from manufacturer SimSurfing graphs at 25 C / 1 Vrms, not guaranteed minimum values. Temperature, aging, tolerance, ripple and actual DC bias still apply. C33 is an additional 100 nF / 50 V input bypass, not a substitute high-voltage reservoir.

The datasheet identifies SSD1680Z8, active-high BUSY and active-low reset. Firmware now waits 10 ms after software reset, requires BUSY assertion followed by deassertion for refresh completion, and waits for idle before deep sleep. BUSY stays high in deep sleep, so it is not awaited low after command 0x10/0x01. The remaining Waveshare V4 waveform and orientation assumptions still need verification on this exact panel.

### MCU pin contract

The following agrees between `firmware/src/pins.rs`, peripheral construction in `firmware/src/firmware/mod.rs`, and the MCU traces in `hardware/src/mcu.circuit.tsx`. Device destinations come from `io.circuit.tsx` and `power.circuit.tsx`. This is a source-level comparison, not continuity testing. Firmware constructors currently duplicate the pin assignments rather than deriving them from `pins.rs`.

| Signal      | MCU GPIO | Connected device or use                                   |
| ----------- | -------- | --------------------------------------------------------- |
| I2C_SDA     | P0.26    | U2 SDA; J7 tap                                            |
| I2C_SCL     | P0.27    | U2 SCL; J7 tap                                            |
| GNSS_RX     | P0.06    | MCU TX through U30 to U6 RXD pin 9                        |
| GNSS_TX     | P0.08    | MCU RX from U6 TXD pin 10                                 |
| GNSS_PPS    | P0.11    | U6 TIMEPULSE pin 20                                       |
| GNSS_EVENT  | P0.12    | Through U30 to U6 EXTINT pin 17                           |
| GNSS_RESET  | P0.15    | Through U30 to U6 RESET_N pin 16                          |
| SD_SCK      | P0.19    | Through U31 to J8 CLK                                     |
| SD_MOSI     | P0.20    | Through U31 to J8 CMD                                     |
| SD_MISO     | P0.22    | U35 B port; card DAT0 and ESD connect to its 3.0 V A port |
| SD_CS       | P0.24    | Through U31 to J8 DAT3_CS                                 |
| SD_DETECT   | P0.25    | J8 card-detect switch to ground; external pull-up         |
| EPD_SCK     | P0.17    | Through U32 to J5 pin 13                                  |
| EPD_MOSI    | P0.21    | Through U32 to J5 pin 14                                  |
| EPD_CS      | P0.23    | Through U32 to J5 pin 12                                  |
| EPD_DC      | P0.16    | Through U33 to J5 pin 11                                  |
| EPD_RESET   | P0.13    | Through U33 to J5 pin 10                                  |
| EPD_BUSY    | P0.14    | J5 pin 9                                                  |
| PMIC_INT    | P0.28    | U2 GPIO0, configured as power-loss warning                |
| USER_BUTTON | P1.11    | SW3 to ground; firmware pull-up                           |

GNSS RX/TX names describe the module's direction, not the MCU's. PMIC GPIO1 controlling peripheral power is not an nRF GPIO assignment.

## Software

### Build boundaries

`firmware/Cargo.toml` defines the `locus` crate and defaults to the `host` feature and `locus-host` binary. The library is `no_std`; embedded-only drivers and task modules are feature-gated. `src/bin/embed.rs` starts the Embassy executor with RTT logging and `panic-probe`.

`firmware/.cargo/config.toml` defines `cargo embed` as a release build for `thumbv7em-none-eabihf` with only `embedded` enabled. Its runner is `probe-rs run --chip nRF52840_xxAA`. `memory.x` assigns 1024 KiB flash from address zero and 256 KiB RAM from `0x20000000`. There is no reserved bootloader/SoftDevice region in this map. `build.rs` supplies the linker search path; target flags include `link.x` and `defmt.x`. Having `uf2conv` in the Nix shell does not establish a UF2 bootloader or update path.

### Embedded task graph and data flow

`firmware/src/firmware/mod.rs` initializes inactive control states, external clocks, PMIC I2C, and a 16-second watchdog with six task handles. The power task runs first. Only a `Boot::Ready` signal permits GNSS, PPS, button, storage, and display tasks to start.

1. **Power:** configures nPM1300 at I2C address `0x6b`, forces GPIO1 low, disables charging and BUCK1, checks BUCK2, sets both USB startup and active limits to 100 mA, programs the staged battery/NTC settings, and configures GPIO0 power-loss warning before enabling TPS62840. GPIO0 is open-drain with the real R105 10 kohm pull-up to V3V3; GPIO1 is push-pull. Internal pulls are explicitly disabled.
2. **GNSS:** resets the receiver and communicates at 38400 baud without parity. It sends RAM-only CFG-VALSET for UBX input/output, NMEA output off, a 200 ms measurement period, and NAV-PVT every solution. ACK waits are two seconds, with retries and receiver resets after repeated failure. It parses fixed-size 128-byte UART reads using a fixed-capacity UBX parser and creates navigation records, including invalid-fix observations.
3. **PPS:** records software observation time at each rising GPIO edge. It does not use hardware timer capture or discipline the local clock.
4. **Button:** debounces for 30 ms. A short press produces a 10 ms EXTINT pulse after release and logs the debounced press time. A two-second hold requests shutdown. Thus the recorded press time and actual EXTINT edge are different events; receiver event-time messages are not logged.
5. **Storage:** mounts volume 0 and appends to root `GNSSLOG.BIN`, creating it if absent. The application does not format a card. It flushes after eight records or approximately one second with pending data. FAT timestamps use a fixed value rather than receiver UTC.
6. **Display:** creates a 4000-byte framebuffer and requests a full refresh at startup and every 60 seconds. SPI is transmit-only, mode 0, 2 MHz. A retained work future services the watchdog every second while waiting; shutdown does not cancel an active waveform. Refresh observation requires BUSY high then low within eight seconds. Failure latches a display fault and prevents a later successful sleep from falsely authorizing rail-off. The timing policy still requires physical validation.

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

Startup requires sampled VSYS of at least 3.6 V before enabling peripherals and above 3.4 V afterward. This checks PMIC register state and VSYS, not the actual VPERIPH voltage. Runtime shutdown starts on a rising active-high POF warning, low VSYS, PMIC/charger errors, or a long button press. GPIO0's R105 pull-up is connected to the always-on V3V3 rail; the ADC fallback remains one second.

Controlled shutdown is ordered: stop and acknowledge GNSS/PPS/button producers; drain the now-stable log queue; check final SD writes, flush, file/directory/volume closure; complete display work and deep sleep; then turn off VPERIPH. Failures have explicit acknowledgements rather than a false success signal. A 30-second observation deadline latches a fault and leaves software-controlled rails on; it is not a forced-off deadline.

After driver teardown, firmware explicitly configures P0.08 (GNSS_TX), P0.11 (GNSS_PPS), P0.22 (SD_MISO), and P0.14 (EPD_BUSY) as inputs with `Pull::None`. Drivers borrow the owned pins, and reconfiguration occurs after those borrows end. No automatic Ship request follows controlled shutdown: V3V3 and the input states are retained while unmeasured peripheral and display-bias voltages decay. This consumes standby power, including R105's nominal 0.33 mA when POF is low.

This is not a power-loss durability guarantee. The nPM1300 POF hardware can disconnect VSYS after a typical 30 ms wait, much sooner than an SD flush or display update. There is no demonstrated energy reserve. Synchronous SD/FAT calls can block other tasks and delay software deadlines. Abrupt input loss can still lose queued data and filesystem metadata despite correct controlled-shutdown ordering.

## Remaining validation and release gates

- **Battery protection:** qualify reversed-cell insertion with and without USB, PCM recovery, current thresholds over voltage/temperature, normal load peaks, repeated shorts, inductive turn-off and fuse coordination. MOSFET SOA graph inspection was blocked by the tool permission layer, even after requested approval; pulse-current and resistor-energy calculations are not substitutes. A raw-cell/harness short bypassing R104 is not proven protected by F21.
- **Battery and NTC assembly:** inspect genuine P45B cells, rev2 QEAA-D00 PMIC marking, harness polarity, independent NTC return, bead insulation and thermal coupling. Nordic threshold codes 749/658/337/337 follow its nominal 10 kohm table; real Eaton curve and tolerances must be measured at the intended 0/10/45/45 C boundaries.
- **Charging:** the staged 100 mA profile remains disabled and is not a production full-cycle profile. Commission a valid USB-source, charge-current and safety-timer policy without defeating protection or charging-temperature limits.
- **Radio and clocks:** A1 needs correct corner placement or manufacturer approval, followed by matching, VNA and emissions checks. Crystal load, startup and drive need board measurements. Keep tuning options until those checks are complete.
- **Power and off-state signals:** measure V3V3/VPERIPH sequencing, display-bias decay and overshoot, buffer leakage, direct-return injection, GNSS backup current, reset/watchdog paths and external-debug attachment. No exact microSD card model or card-specific off-state behavior has been qualified.
- **Display:** verify physical FPC pin-1 mating, contact side, tail strain relief, effective capacitance, bias waveforms and refresh/sleep behavior. A datasheet match and a successful build do not prove panel operation.
- **PCB and manufacturing:** routing remains disabled. New battery parts and changed crystal/antenna/connector land patterns need placement, clearance, copper, thermal, soldering and assembly review. The schematic uses a compact three-column 485 x 380 mm sheet; this does not change the 47 x 125 mm PCB. Generated artifacts are not fabrication approval.

The source-derived BOM is [hardware/BOM.csv](hardware/BOM.csv). Component and assembly evidence is maintained in [hardware/bom-metadata.json](hardware/bom-metadata.json). [hardware/reports/erc.json](hardware/reports/erc.json) records electrical invariants, metadata failures and all remaining source warnings. `pnpm run artifacts` in `hardware/` regenerates those files, the source/schematic circuit JSON, and the schematic SVG with PCB generation disabled.

## References

- [Current Good Display documentation](https://www.good-display.com/companyfile/635.html) and [official GDEY0213B74 PDF](https://v4.cecdn.yun300.cn/100001_1909185148/GDEY0213B74.pdf), Rev1.0 dated 2021-03-17: pages 7-11, 16, 29 and 31. The current page-29 component table is absent from the older Seeed-hosted mirror.
- [Nordic nPM1300 PS v1.3](https://docs.nordicsemi.com/r/bundle/ps_npm1300/page/chapters/charger.html), March 2026: charger, NTC, GPIO, VBUSIN and POF register tables. [Rev2 build identification](https://docs.nordicsemi.com/r/bundle/errata_npm1300_rev2/page/err/npm1300/rev2/latest/err_300.html).
- [Nordic nRF52840 pin table](https://docs.nordicsemi.com/r/bundle/ps_nrf52840/page/pin.html) and [ordering information](https://docs.nordicsemi.com/r/bundle/ps_nrf52840/page/ordering_info.html), PS v1.11, October 2024. Nordic Config5 reference revision 1.3, 2021-10-19, sheet 1, explicitly omits the legacy DEC5 capacitor on Fxx and later.
- [TI TPS62840](https://www.ti.com/lit/ds/symlink/tps62840.pdf), SLVSEC6D, Table 1; [TI BQ2970 family](https://www.ti.com/lit/ds/symlink/bq2970.pdf), SLUSBU9I, August 2024, protection tables and sections 8.4.3/8.4.6.
- Exact antenna, crystal, connector, MOSFET, resistor, thermistor and capacitor sources are linked per reference in the BOM metadata.
- F10 protocol-40 interface description, named as the compatibility reference in `firmware/src/ubx.rs`.
- Waveshare V4 reference driver, named as the display mapping reference in `firmware/src/display.rs`; not a substitute for exact-panel validation.
- Local source of truth: `hardware/src/{index,power,mcu,io}.circuit.tsx`, `hardware/src/parts.tsx`, imported component definitions under `hardware/imports/`, and `firmware/src/`.
