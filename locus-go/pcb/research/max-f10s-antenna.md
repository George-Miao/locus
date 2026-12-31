# MAX-F10S and 9002137 chip antenna

Checked: 2026-11-12. This is the current native KiCad design.

## Selected design

U201 is u-blox MAX-F10S-00B, full type MAX-F10S-00B-00, ROM SPG 6.00.
AE201 is KYOCERA AVX 9002137. It uses the **9002137-06 L1/L2/L5/L6**
reference copper pattern, not the -05 L1-only pattern. DAN-F10N, its large
footprint, its opening and R201 are removed from the current design.

The PCB stays 44.2 x 66.2 x 1.6 mm. The case body is 47.4 x 69.8 x 16.1 mm.
The top is flat. The display, MCU, internal SD and rear battery stay in place.

This is an RF prototype, not a claim of equal reception to DAN-F10N.
The chip has linear polarization. The receiver, copper antenna, matching
parts, PCB, battery, case and hand form one RF installation.

## Receiver pins and power

The native footprint follows the maker's top view at zero rotation:
pin 1 is lower right, pin 9 upper right, pin 10 upper left and pin 18 lower
left. It has 18 electrical lands, with no central ground pad. [1][2]

| Pin | Function | Locus connection |
| ---: | --- | --- |
| 1, 10, 12 | GND | Solid ground |
| 2 | TXD | GNSS_TX to U401 pad 5 and TP205 |
| 3 | RXD | GNSS_RX from U401 pad 7 and TP204 |
| 4 | TIMEPULSE | GNSS_PPS to U401 pad 46 and TP203 |
| 5 | EXTINT | Open |
| 6 | V_BCKP | Open; no backup supply |
| 7 | V_IO | 3V3_PERIPH, C203 100 nF |
| 8 | VCC | 3V3_PERIPH, C202 100 nF and C201 10 uF |
| 9 | RESET_N | GNSS_RESET_N, U401 pad 49 and TP201 |
| 11 | RF_IN | GNSS_RF from matching circuit |
| 13 | LNA_EN | Open |
| 14 | VCC_RF | Open; this is an output |
| 15 | VIO_SEL | Open for 3.3 V I/O |
| 16, 17 | SDA, SCL | Open; UART is used |
| 18 | SAFEBOOT_N | TP202 only; normally open |

VCC and V_IO use the same switched rail. Its valid range is 2.7-3.6 V.
Do not ground VIO_SEL on this 3.3 V circuit. Do not connect V_BCKP to the
4.2 V battery. Rail-off loses backup RAM and RTC state. [1][2]

Allow 100 mA for receiver startup, in addition to the other switched loads.
Keep total receiver supply-path resistance below 0.2 ohm, including the
TPS22917 and copper. The former DAN route estimate does not prove this path.
The V_IO ramp limit is 25-35000 us/V. Keep the TPS22917 slew capacitor.
Its typical slew estimate is within this range; the board waveform is not
measured. C201/C202/C203 are Locus bypass choices, not maker minimum values.
See [the power rules](power-integration.md).

Use open-drain reset. A low pulse of at least 1 ms causes a cold start.
Do not add a reset capacitor. SAFEBOOT_N connects internally to TIMEPULSE
through 1 kohm. Keep PPS free of pull-downs during startup. Ground TP202
only for service startup, then release it. All host pins must be high
impedance, with pulls disabled, before 3V3_PERIPH turns off. [1][2]

## Passive RF circuit

RF_IN is internally DC blocked and matched to 50 ohm. The receiver has
SAW-LNA-SAW filtering. Keep its default low-gain mode. No external LNA,
active-antenna bias circuit or extra RF blocking capacitor is fitted. [2]

The antenna chip is not a complete two-pad antenna solution. The native
`AVX_9002137_06_Radiator` footprint includes the maker's shaped copper and
chip lands. The matching positions follow the -06 reference. [3][4]

| Ref | Maker position | Starting value | Selected MPN | JLC code |
| --- | --- | --- | --- | --- |
| AE201 | Antenna | 9002137 | KYOCERA AVX 9002137 | C28347681 |
| U201 | Receiver | MAX-F10S | MAX-F10S-00B | C30005563 |
| C204 | R0 shunt | 0.5 pF | Murata GJM1555C1HR50WB01D | C76912 |
| C205 | S1 series | 2 pF | Murata GJM1555C1H2R0BB01D | C161316 |
| L201 | P2 shunt | 8.2 nH | Murata LQW15AN8N2G80D | C307610 |
| R202 | S2 series | 0 ohm | UNI-ROYAL 0402WGF0000TCE | C17168 |
| C206 | P1 shunt | Not fitted | No purchase part | None |
| C207 | P3 shunt | Not fitted | No purchase part | None |
| C208 | P4 shunt | Not fitted | No purchase part | None |

C205 is high-Q C0G, 50 V, +/-0.1 pF. It replaces the low-stock C88885
candidate without a value or footprint change. Stock is not reserved.
Current supply and placement evidence is in [the assembly record](jlc-smt-confirmation.md).

The three unused shunts have native DNP flags and a separate no-paste
footprint. Their copper and mask lands remain for RF tuning. Do not apply
paste to these positions in the first build.

| Net | Connected pins |
| --- | --- |
| GNSS_ANT | AE201.1, C204.2, C206.2, C205.1 |
| GNSS_MATCH | C205.2, L201.2, C207.2, R202.1 |
| GNSS_RF | R202.2, C208.2, U201.11 |
| GND | AE201.2 and the other shunt terminals |

The values are the maker's reference starting match, not a tuned Locus result.

## Copper layout and limits

Native KiCad coordinates are in mm, X right and Y down:

- AE201 center: (99.4, 67.7), rotation 0 degrees.
- U201 center: (103.7, 86.5), rotation +90 degrees.
- Inner and rear copper void: X 86.4-109.4, Y 66.9-77.0.
- Front track, via and pour restriction: X 86.34-109.46, Y 66.9-77.05.
  The antenna footprint's intentional copper pads are allowed there.
- Eight ground vias sit outside the void at X 85.8 and 110.1,
  at Y 68.3, 70.5, 72.7 and 74.9.
- Do not add a ground via at C204. Its ground wing is part of the antenna.
- Keep In1 ground continuous below the receiver and its feed. Do not extend
  the antenna void below the receiver. Keep unrelated signals out from
  under U201. The unused former GNSS routes are removed.

The reference has broad matching bars. Locus uses 0.17 mm feed traces over
In1 ground. The `GNSSFeed` net class sets a 0.30 mm clearance for
`GNSS_ANT`, `GNSS_MATCH` and `GNSS_RF`. At PCB Y = 88 mm the filled
front ground is 0.301 mm from each edge of the feed. The JLC04161H-3313 basis gives
0.0994 mm dielectric height, 0.035 mm outer copper and Er 4.1. A first-order
Hammerstad-Jensen microstrip estimate gives 50.736 ohm. Mask, nearby copper,
pad transitions and the antenna match are not included. This is not an
impedance measurement or a controlled-impedance order guarantee.

The reference board is 90 x 40 mm. Locus is 66.2 x 44.2 mm. Its battery
reserve overlaps the copper-void projection by **4.25 mm**; the maximum
battery body projection overlaps by **3.75 mm**. Plastic, the pouch and
hand loading can change efficiency and matching. A good return-loss result
alone does not prove good antenna efficiency. Measure both L1 and L5 with
the final case and battery before a production release.

## Models and assembly

The receiver uses the official generic MAX STEP model. Its internal detail
is not specific to MAX-F10S. The separate case reserve is 11.3 x 9.8 x 2.7 mm
after rotation, including the maximum body and tab length, plus 0.1 mm solder.
This gives 1.3 mm clearance below the roof. The antenna model is a nominal
1.0 x 0.55 x 0.4 mm envelope, with a separate 1.1 x 0.62 x 0.5 mm limit.
See [model provenance](3d-radio-models.md).

The MAX footprint has 18 numbered copper/mask lands and 36 unnumbered
paste-only rectangles. Each pair forms a maker T-shaped opening. The current
whole-board process uses flat 0.15 mm foil, equal to the maker's 150 um basis. [2]
The MAX paste pattern is unchanged. The board with SW401 and D401 has 363
openings. All meet the nominal area-ratio limit. The minimum is 0.662 at U102.
Use the paste Gerbers without automatic aperture changes. The small U102
margin still needs a first-print check. See `jlc-smt-confirmation.md`.

Keep the rear-first, front-module-last reflow order. Solder USB shell legs
and J101 by hand after reflow. Use the maker's moisture handling and reflow
limits. An outline fit and clean DRC do not qualify this process.

## Navigation defaults

UART defaults to 9600 baud, 8N1. No firmware is changed in this redesign.
Keep normal GPS L5 health checks. The maker's pre-operational GPS L5 note
is a dated satellite-status statement, not a hardware L1-only limitation.
Other supported dual-band constellations are not disabled by that GPS note.
No unhealthy-signal override or OTP write is added. [1][2]

## Verification

Native all-severity ERC and DRC pass, including schematic parity. Physical
numbered pads match the XML netlist. The eight Edge.Cuts records and all
three mounting footprints exactly match the prior PCB. Sixty unaffected
routed nets retain their copper records.

Both separate case STEP and STL files pass their export gates. The PCB and
whole assembly STEP files reload with valid B-reps, but each has one aggregate
mesh non-manifold edge. They are view/fit assemblies, not printable solids.
See `model/build/checks.json` and `model/build/step-gates.json`.

No RF, powered-board, reflow or physical case test was done. No order was placed.

## Sources

1. [MAX-F10S data sheet, UBXDOC-963802114-12732 R03, 2025-04-09](https://content.u-blox.com/sites/default/files/documents/MAX-F10S_DataSheet_UBXDOC-963802114-12732.pdf). Pin top view, electrical limits, package and UART tables.
2. [MAX-F10S integration manual, UBXDOC-963802114-12892 R01, 2024-08-14](https://content.u-blox.com/sites/default/files/documents/MAX-F10S_IntegrationManual_UBXDOC-963802114-12892.pdf). Power pp. 60-62, RF/layout pp. 64-68, reflow pp. 70-72, passive circuit pp. 78-79, reset and L5 health rules.
3. [KYOCERA AVX 9002137 data sheet, TDS-ANT-0105 Rev 1, 2024-08-21](https://datasheets.kyocera-avx.com/9002137.pdf). The -06 multiband circuit, copper pattern and mechanical limits.
4. [Maker 9002137-06 Gerber archive](https://www.kyocera-avx.com/download/antennas/GERBER/9002137-06_GERBERS.zip) and [drawing archive](https://www.kyocera-avx.com/download/antennas/3D-DXF/9002137-06-GNSS-L1-L2-L5-L6_3D-DXF.zip). Maker source terms remain applicable; no upstream file was changed.
5. [Murata C205 sheet](https://datasheet.lcsc.com/datasheet/pdf/43b3a099e02b4c7496c97734c8c3e597.pdf?productCode=C161316). GJM1555C1H2R0BB01D, high-Q C0G, 2 pF, 50 V, +/-0.1 pF.
