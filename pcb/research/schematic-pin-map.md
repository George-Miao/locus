# Locus MCU and internal microSD pin map

Date: 2026-11-06. Scope: native MCU and storage schematic sheets.
The case CAD is checked. No physical fit test was done. This note is not approval
for production, radio performance, USB compliance, or card speed.

## Native source and changes

The source is the SparkFun Electronics Thing Plus NINA-B306 v10 design at commit
`4046be3599e45afef76b2184f92c2ce70a39dc48`. Its schematic frame names Alex Brudner.
The embedded hardware notice is **CC BY-SA 4.0**. Keep the SparkFun attribution and
that license on the derived circuit, symbols, and footprints. [S1, S2]

The native Locus files are:

- `../kicad/mcu.kicad_sch` - U401, MCU power, USB VBUS filter, reset, and SWD pads.
- `../kicad/storage.kicad_sch` - J501, card bypass, SPI bias, and card detect.
- `../kicad/Locus-MCU.kicad_sym` - three MCU units and the ARM SWD pad symbol.
- `../kicad/Locus-MCU.pretty/NINA_B306.kicad_mod` - exact source module package.
- `../kicad/Locus-Storage.kicad_sym` - all source socket contacts and shell pads.
- `../kicad/Locus-Storage.pretty/MICROSD_TINY.kicad_mod` - exact source socket package.

The two source packages were copied from the pinned Eagle schematic library and
converted with native KiCad 10.0.7. The source board layer state was used so that
copper pads and inner-layer restrict regions were retained. Pad names, pad sizes,
pad positions, paste, and source drawings were not redesigned. The module package
has source restrict regions on F.Cu, B.Cu, In1.Cu, and In2.Cu. Their 3.75 mm source
depth is not a new module-maker keepout rule. Keep the existing PCB all-layer
antenna keepout unchanged. See `nina-b306.md` for the rule difference. [S1]

The new symbols have a different layout for clear reading. The MCU symbol shows
all 71 source lands. It puts ground pins in three connected groups. The storage
symbol shows all 15 source pads. Each footprint has source and license notes.
Neither custom footprint uses an absolute or unavailable 3D model.

The circuits use the fixed Locus GPIO map below. Other changes from the source
are the gated peripheral rail, SD pull-ups, a local 100 nF SD bypass capacitor,
33 ohm SD clock damping, 1 uF local USB VBUS bypass, a 10 kohm MCU reset pull-up,
and the verified Tag-Connect ARM SWD map. The case button and status LED use
separate GPIOs. No sensor, GPIO header, or external antenna is added.

The source reference files, case model, PCB outline, PCB component positions,
and PCB holes were not changed. No circuit generator or generator script is part
of these native files.

## Module pad, nRF pin, and Locus function

Part: **u-blox NINA-B306-00B-00**. The nRF GPIO names come from u-blox
UBX-17052099 R15, section 3.1, Table 8, pages 24-25. Dedicated supply, USB, and SWD
pins have no P0/P1 GPIO name. Directions below are relative to the MCU. [S3]

| Module pad | nRF GPIO or dedicated pin | Locus net or function | Connection rule |
| ---: | --- | --- | --- |
| 1 | P0.13 | EPD_SCK | MCU output; display SPI only |
| 2 | P0.14 | EPD_MOSI | MCU output; display SPI only |
| 3 | P0.15 | EPD_CS_N | MCU output |
| 4 | P0.16 | EPD_DC | MCU output |
| 5 | P0.24 | GNSS_TX | MCU input; GNSS transmits |
| 6 | GND | GND | Connect to ground plane |
| 7 | P0.25 | GNSS_RX | MCU output; GNSS receives |
| 8 | P1.00 / SWO | MCU_SWO | J401 pad 6 |
| 9 | VCC_IO | 3V3 | Same rail as pad 10; C403 100 nF nearby |
| 10 | VCC | 3V3 | Always on; C402 100 nF nearby; C401 4.7 uF bulk |
| 11 | SWDCLK | MCU_SWCLK | J401 pad 4 |
| 12 | GND | GND | Connect to ground plane |
| 13 | No GPIO | NC_B306 | Source land retained; explicit no-connect; not ANT |
| 14 | GND | GND | Connect to ground plane |
| 15 | SWDIO | MCU_SWDIO | J401 pad 2 |
| 16 | P0.03 | Unused IO16 | Explicit no-connect |
| 17 | P0.28 | Unused IO17 | Explicit no-connect |
| 18 | P0.02 | Unused IO18 | Explicit no-connect |
| 19 | P0.18 / RESET_N | MCU_RESET_N | R402 to 3V3; C407 to GND; J401 pad 3 |
| 20 | P0.31 | Unused IO20 | Explicit no-connect |
| 21 | P1.12 | STATUS_LED_N | Open-drain sink; low lights D401, high-Z turns it off |
| 22 | P1.13 | Unused IO22 | Explicit no-connect |
| 23 | P0.29 | BUTTON_N | Input; R403 pulls high, SW401 grounds it when pressed |
| 24 | P0.30 | Unused IO24 | Explicit no-connect |
| 25 | P0.04 | Unused IO25 | Explicit no-connect |
| 26 | GND | GND | Connect to ground plane |
| 27 | P0.05 | Unused IO27 | Explicit no-connect |
| 28 | P0.09 / NFC1 | Unused NFC1 | Explicit no-connect |
| 29 | P0.10 / NFC2 | Unused NFC2 | Explicit no-connect |
| 30 | GND | GND | Connect to ground plane |
| 31 | VBUS | USB_VBUS_MCU | USB_VBUS through FB401; not 3V3 |
| 32 | P0.11 | Unused IO32 | Explicit no-connect |
| 33 | P1.09 | Unused IO33 | Explicit no-connect |
| 34 | P1.08 | PERIPH_EN | MCU output; gate defaults off |
| 35 | P1.01 | CHG_N | MCU input |
| 36 | P1.02 | USB_PGOOD_N | MCU input |
| 37 | P1.03 | SD_DETECT_N | MCU input; R506 uses card rail |
| 38 | P1.10 | USB_EN1 | MCU output to power control |
| 39 | P1.11 | BAT_ALERT_N | MCU input |
| 40 | P1.15 | USB_EN2 | MCU output to power control |
| 41 | P1.14 | CHARGE_ENABLE | MCU output; charge defaults off |
| 42 | P0.26 | I2C_SCL | Open-drain clock output |
| 43 | P0.06 | I2C_SDA | Open-drain data I/O |
| 44 | P0.27 | EPD_RESET_N | MCU output |
| 45 | P0.07 | EPD_BUSY | MCU input |
| 46 | P0.12 | GNSS_PPS | MCU input; no pull-down |
| 47 | P0.23 | Unused IO47 | Explicit no-connect |
| 48 | P0.21 | SD_MISO | MCU input; separate SD SPI bus |
| 49 | P0.22 | GNSS_RESET_N | Open-drain only; never drive high |
| 50 | P0.20 | SD_MOSI | MCU output; separate SD SPI bus |
| 51 | P0.17 | SD_CS_N | MCU output; separate SD SPI bus |
| 52 | P0.19 | SD_SCK_MCU | R401 33 ohm to SD_SCK; place R401 at this pad |
| 53 | GND | GND | Connect to ground plane |
| 54 | USB_DP | USB_DP | USB device data; connector and ESD on Power sheet |
| 55 | USB_DM | USB_DM | USB device data; connector and ESD on Power sheet |
| 56 | EGP | GND | Connect to ground plane |
| 57 | EGP | GND | Connect to ground plane |
| 58 | EGP | GND | Connect to ground plane |
| 59 | EGP | GND | Connect to ground plane |
| 60 | EGP | GND | Connect to ground plane |
| 61 | EGP | GND | Connect to ground plane |
| 62 | EGP | GND | Connect to ground plane |
| 63 | EGP | GND | Connect to ground plane |
| 64 | EGP | GND | Connect to ground plane |
| 65 | EGP | GND | Connect to ground plane |
| 66 | EGP | GND | Connect to ground plane |
| 67 | EGP | GND | Connect to ground plane |
| 68 | EAGP | GND | Antenna ground; keep connected |
| 69 | EAGP | GND | Antenna ground; keep connected |
| 70 | EAGP | GND | Antenna ground; keep connected |
| 71 | EAGP | GND | Antenna ground; keep connected |

### Pad 13 and ground groups

The Eagle package has a physical land for **every number from 1 to 71**. The
standalone source library line 90 defines pad 13 at X=0, Y=3.225 mm. The device
connection map omits only pad 13. The data sheet says that ANT is internally
disconnected on NINA-B3x6 and that ANT pad 13 is only used with NINA-B301. Thus,
physical pad 13 is kept, but it has an explicit no-connect and no RF net. [S1, S3]

There are 22 ground lands: 6, 12, 14, 26, 30, 53, and 56-71. The native symbol
keeps all of them. The ordinary ground group, EGP group 56-67, and antenna EAGP
group 68-71 each have a wired endpoint. All three endpoints go to GND. The maker
says to connect all available ground pins to solid ground, even though they are
connected inside the module. Keep the four antenna ground pads connected. [S3, S4]

### Pin-use limits

Use standard drive strength on the radio-sensitive GPIOs. The data sheet
recommends frequencies below 10 kHz on the marked pins. The Locus power controls
and status inputs use these pins at low rates. The SD clock and display SPI use
other pins. This assignment is not a radio performance result. Do not use the
unused NFC pins as ordinary GPIOs without the maker's NFC-field review. [S3]

## Case button and status LED

SW401 is a normally open, side-actuated [Alps Alpine SKRTLAE010](https://tech.alpsalpine.com/e/products/detail/SKRTLAE010/).
The [manufacturer specification KRT-701](https://tech.alpsalpine.com/cms.media/product_spec_skrtlae010_en_1db35b7ed3.pdf)
gives 1.6 ±0.5 N initial operating force and 0.20 +0.20/−0.10 mm travel to make.
The right wall pushes its 2 mm diameter stem toward −X. On the front side of
the PCB the anchor is (120.15, 78.80) mm, +90°; the two guide bosses locate
in 0.90 mm NPTHs 4.25 mm apart. The free stem face is 2.05 ±0.10 mm from
their centerline toward +X, 1.70 mm above the seating plane. At board X=122.10
the free stem projects 0.10 mm nominally past the edge (case face X=22.20,
Y=21.20). The nearest frame land ends 0.33 mm inside the board and each guide
hole has 1.50 mm of FR-4 to the edge. The footprint
retains the recommended signal-land centers, guide holes and 2.0 x 1.2 mm
front-copper prohibition. For the project's 0.25 mm minimum hole-to-copper
clearance, only the boss-facing corners of the outer 0.75 x 1.8 lands are
clipped (0.30 x 0.55 mm), and the two 1.3 x 0.9 frame feet have their solder
lands shifted 0.12 mm toward the plunger. Check joints and retention on a
sample; these departures from the manufacturer's drawing are not qualified.

Maker terminals 1 and 3 are internally common. Both outer lands use native
pin 1 (`BUTTON_N`); the middle terminal is pin 2 (`GND`). Both shell feet
are `SH` (`GND`). R403 is still 2.7 kohm to always-on 3V3: 1.22 mA pressed,
within the maker's 10 µA at 1 V to 50 mA at 12 V resistive rating. Configure
P0.29 as a digital input without an internal pull. Qualify both edges for
more than 20 ms stable in firmware: the maker allows 10 ms initial bounce
and 20 ms following its operating-life test.

Order [LCSC C110293](https://www.lcsc.com/product-detail/C110293.html) /
[JLCPCB C110293](https://jlcpcb.com/partdetail/AlpsAlpine-SKRTLAE010/C110293).
LCSC showed 64,110 in stock when checked; this is not a reservation. The local
`Locus.3dshapes/SKRTLAE010.step` is the unmodified `SKRTLA.STEP` from the
[maker's CAD package](https://tech.alpsalpine.com/cms.media/product_3dcad_skrtlae010_en_0a8d627682.zip),
SHA256 `76e422e19538ae935a1fbf7da5e8d7041c9118613cf06483219163bdf915632d`.
It is a nominal solid, not a tolerance model; redistribution rights are not established.

D401 is a green, top-emitting [Lite-On LTST-C190KGKT, C125094](https://www.lcsc.com/product-detail/C125094.html).
The [LED drawing](https://datasheet.lcsc.com/datasheet/pdf/023ed7b8a405405e92089c3a13e8fa1b.pdf)
shows a 1.6 x 0.8 x 0.8 mm package. D401 pad 2 (anode) connects to 3V3
through 1 kohm R404; pad 1 (cathode) connects to STATUS_LED_N. Set the
GPIO low to light the LED. Release it with no pull-down to turn the LED
off, including at reset and during USB suspend. The resistor limits current
to less than 3.3 mA even if the LED is shorted. Use standard drive strength.
Brightness through the case, contact travel and debounce need a physical test.

## Supply and USB circuit

VCC_IO pad 9 is tied to the same always-on 3V3 rail as VCC pad 10. This is a maker
requirement, not a second selectable I/O voltage. C402 and C403 are 100 nF each;
put each capacitor at its named module pad. C401 is 4.7 uF bulk bypass. [S3]

The module USB interface is a full-speed USB 2.0 **device**. Pad 31 needs USB VBUS,
not 3V3. The Power sheet owns the USB-C connector, CC resistors, and data ESD.
The MCU sheet has only the USB endpoint and the module VBUS filter. [S3, S4]

FB401 is a 120 ohm at 100 MHz ferrite bead in a real 0402 footprint. The value is
impedance at that frequency, not DC resistance. C404 is 1 nF before the bead.
C405 is 1 nF after it. These values follow source FB1, C1, and C4. C406 adds 1 uF
locally at the filtered module VBUS input. [S1]

The Power sheet has 1 uF on raw USB_VBUS at the BQ input and no extra connector
bypass capacitor. The combined raw USB load includes the post-ferrite load:

| Raw USB branch | Nominal capacitor sum |
| --- | ---: |
| Power sheet BQ input | 1.000 uF |
| MCU C404, before FB401 | 0.001 uF |
| MCU C405 and C406, after FB401 | 1.001 uF |
| Total | **2.002 uF** |
| Total with all values at +10% | **2.2022 uF** |

This is below the requested 10 uF sum. It is not an inrush or USB compliance
measurement. Module USB VBUS current is outside the BQ input-current limit.
Measure the whole-board USB input current, not only the charger branch.

## SWD, reset, and first flash

J401 uses the local footprint
`Locus-FR4:Tag-Connect_TC2030-IDC-NL_2x03_P1.27mm_Vertical`.
Its stock copper pads and holes are unchanged; its silk lines are wider.
It has pogo contact pads, not a fitted header. It is excluded from the fitted-part
BOM. The signal map comes from the **TC2030-CTX** cable and **ARM20-CTX** adapter
connection tables. Do not use the SparkFun source J3 numbering. [S5, S6]

Use the [TC2030-CTX-NL cable](https://www.tag-connect.com/product/tc2030-ctx-nl-6-pin-no-legs-cable-with-10-pin-micro-connector-for-cortex-processors)
for a 10-pin Cortex probe. J401 has no holes for retaining legs.
Use pin 1 for voltage sense only. Supply power through USB.

| J401 footprint pad | Signal | Module pad |
| ---: | --- | ---: |
| 1 | VREF, target 3V3 sense | VCC 10 and VCC_IO 9 rail |
| 2 | MCU_SWDIO | 15 |
| 3 | MCU_RESET_N | 19 |
| 4 | MCU_SWCLK | 11 |
| 5 | GND | Ground plane |
| 6 | MCU_SWO | 8 |

The source J3 uses pad 3 for SWCLK and pad 6 for RESET. That map is not the
Tag-Connect ARM cable map. J401 uses the table above. [S1, S5, S6]

The stock footprint has six 0.7874 mm contact pads, three 0.9906 mm alignment
holes, and no solder paste on the contact pads. The maker requires no tracks or
vias in the shaded keepout, and 0.508 mm clearance from a contact pad to other
tracks or signals. The project footprint now prohibits front tracks in that
keepout. The board rule sets 0.508 mm from a contact pad to foreign traces,
vias and pours. Reset exits on the outer side of pad 3. [S7]

Program before the display is installed. No connected-cable height is confirmed
for the 3.2 mm space below the display glass. A retention clip uses space below
the board. There is no claim that a cable or clip fits in the closed case. [S7]

R402 is a 10 kohm pull-up to always-on 3V3. C407 is 100 nF to GND. The SparkFun
reference uses 100 nF and the module's internal reset pull-up, with no external
reset pull-up. The maker gives a typical internal pull-up of 13 kohm and a reset
low limit of 0.3 times VCC. Table 22 gives 55 ms maximum for the time to release
a pin reset. It gives no maximum external capacitance or timing condition for
100 nF. No exact reset-release time is claimed for this circuit. The chosen
debugger must be able to drive this reset load low. [S1, S3, S4]

A blank module needs its first firmware through SWD. Do not assume the SparkFun
Arduino bootloader or any USB bootloader is installed. Make SWDCLK and SWDIO
accessible. Keep pad 19 assigned to RESET_N in firmware. VREF is target-voltage
sense, not an instruction to power the board from a probe. [S3, S4]

Before an erase or flash, save the module's UICR production data. Restore the
module's own Bluetooth address and other required production data after the
flash. The integration manual warns that flashing can erase the address.
CUSTOMER[0] and CUSTOMER[1], starting at `0x10001080`, hold the address. Do not
copy one module's address to another module. [S4]

## Internal microSD circuit and selected socket

J501 is **Molex 1051620001**, JLC **C3177046**. It uses the retained
15-land `MICROSD_TINY` pin map. It is a friction socket, not a push-push socket.
The maker drawing SD-105162-001 revision D supports the selected land pattern.
`CONN-13500` remains only in the source symbol identifier. It does not prove
the maker identity of an old SparkFun lot. Do not substitute the newer
13-land CONN-20948 / Molex 1050270001. See `nina-b306.md`, Later connector decision.

All 15 physical source pads are in the native symbol and footprint:

| Socket pad name | Contact or function | Locus connection |
| --- | --- | --- |
| 1 | DAT2; reserved for SPI data use | R505 10 kohm to 3V3_PERIPH; no MCU signal |
| 2 | DAT3 / CS_N | SD_CS_N; R501 10 kohm to 3V3_PERIPH |
| 3 | CMD / DI | SD_MOSI; R502 10 kohm to 3V3_PERIPH |
| 4 | VDD | 3V3_PERIPH; C501 10 uF plus C502 100 nF nearby |
| 5 | CLK | SD_SCK from R401 on MCU sheet |
| 6 | VSS | GND |
| 7 | DAT0 / DO | SD_MISO; R503 10 kohm to 3V3_PERIPH |
| 8 | DAT1; reserved for SPI data use | R504 10 kohm to 3V3_PERIPH; no MCU signal |
| 9 | Socket DET contact | SD_DETECT_N; R506 10 kohm to 3V3_PERIPH |
| GND1 | Shell | GND |
| GND2 | Shell | GND |
| GND3 | Shell | GND |
| GND4 | Shell | GND |
| GND5 | Shell | GND |
| GND6 | Shell | GND |

The source device connects pad 6 and GND1-GND6 to ground. Pad 9 is the socket
detect contact, not a ninth card signal contact. The selected Molex drawing
shows the unloaded contact gap; the product sheet states an open switch.
**[INFERENCE]** With the shell grounded and the existing pull-up, no card gives
high and an inserted card gives low on `SD_DETECT_N`. This is the supported
switch state, not a performed insertion test. Check it during first-board bring-up.

R501-R505 are external 10 kohm pull-ups on CMD and DAT0-DAT3. Espressif's primary
SPI design guide explicitly requires these pull-ups, even when the contacts have
no host connection. The SanDisk product-family manual also says to pull up all
data lines and warns that floating DAT1 and DAT2 can cause high current. [S8, S9]
The saved SanDisk Ultra product sheet does not contain these electrical rules.
The 10 kohm choice has direct SPI guidance, but it is not a claim that a current
SD Association numeric table was checked. DAT1 and DAT2 are unused as signals;
they are not left without bias and do not get no-connect flags across their
resistor connections.

All card pull-ups, including detect, go to **3V3_PERIPH**, never always-on 3V3.
R401 is 33 ohm on the MCU sheet. Put it at U401 pad 52, before the clock trace.
It is a damping choice. No higher SPI speed or card compatibility is claimed.
Use a separate SPI bus for the display.

Keep the card and socket inside the case. Open the front case for card service.
There is no external card slot. Use a conservative 1.60 mm maximum body height,
plus the separate 0.10 mm solder allowance. The PCB socket center is still
1.1 mm from the rough case model center. Finger access and withdrawal are not tested.

## Required firmware power states

These are Locus integration rules. They are not a claim that firmware exists.

1. Keep main 3V3 on for the MCU. The peripheral gate and charge default off.
2. During reset, keep all GPIOs connected to GNSS, display, and SD at high
   impedance, with pull-ups and pull-downs disabled. Keep that state until the
   gated rail is enabled and stable. Do not let a pin or an internal pull-up
   supply a device whose rail is off.
3. Before the gated rail turns off, stop GNSS, display, and SD transfers. Put
   every connected MCU signal in the same high-impedance state. This includes
   MOSI, SCK, chip selects, reset outputs, and input pins. Do not leave CS high
   from the always-on MCU when card power is off.
4. Use open-drain control for GNSS_RESET_N. Release it; do not drive it high.
   Do not enable a pull-down on GNSS_PPS, including at startup.
5. Use separate display and SD SPI buses. Reconfigure their pins only after the
   peripheral rail is on and stable. Card pull-ups use that rail.
6. In USB-only suspend, keep the BQ supply on, turn charge off, turn the peripheral
   gate off, and use low-current MCU USB suspend. Do not set BQ EN1/EN2 to `11`
   in this state: loss of the MCU supply would reset the GPIO control state.
7. With an attached battery verified, BQ standby can leave the MCU on the battery.
   Do not assume a battery is present. Charge can need to stop during load peaks.
8. Measure all USB input current, including the direct module VBUS branch.
   The BQ input-current limit alone does not limit the whole board.

## Native integration

Hidden module ground pins use the KiCad power name GND. The physical EGP and
EAGP pad groups are unchanged. This avoids separate implicit global power nets
for pads that are all connected to the same ground plane.

The MCU sheet has PWR_FLAG `#FLG0401` after FB401. It marks the real external USB
supply through the passive ferrite. It does not connect VBUS to 3V3 or add a
second physical supply.

## Exact limits and hand-off

- J501 now has an exact maker part, drawing and supported detect state.
  Its public JLC record reports stock. The distributor marks it NRND.
  Do not replace it with a different socket by name.
- U401 uses NINA-B306-00B / type NINA-B306-00B-00, JLC C6127317.
  U201 uses MAX-F10S-00B / type MAX-F10S-00B-00, JLC C30005563.
  Its host GPIO assignments are unchanged. Use open-drain GNSS_RESET_N,
  no PPS pull-down, and high-Z host pins before GNSS rail-off.
  See `max-f10s-antenna.md` for its new physical pin map and RF limits.
- The R15 data sheet has a date conflict: page 2 says 3-Jun-2025; the R15 revision
  row on page 54 says 16-Feb-2026. This note cites the document number and R15,
  not a single publication date. Older PDFs under `upstream/Documentation/` are
  not the R15 pin source.
- The reset sources do not give a maximum external capacitance or an exact
  release time for this 100 nF load. Debugger reset drive still needs review.
- The connected SWD cable and any rear clip have no confirmed closed-case fit.
  No fitted header is added below the screen.
- Passive order codes are applied. Maker ratings and typical DC-bias estimates
  are in `power-integration.md`. They do not replace circuit measurements.
- Native ERC and DRC with all severities pass. The PDF, XML netlist, BOM and
  position files are current. All board pad/net mappings match the XML export.
  All six exported pages were reviewed. Fresh PCB and schematic editors show
  the current files; both windows were checked with niri captures.
  No computer tools or physical fit tests were used.

## Primary source index

Saved source URLs, licenses, and hashes are also in
`../reference/nina-b306/sources.json` and `nina-b306.md`.

- **S1:** [SparkFun Electronics pinned native design](https://github.com/sparkfun/SparkFun_Thing_Plus_NINA-B306/tree/4046be3599e45afef76b2184f92c2ce70a39dc48).
  Saved as `../reference/nina-b306/upstream/Hardware/`. The schematic connection
  maps are at lines 23499-23515 for microSD and 25794-25844 for the module.
  Source USB values are at lines 28716-28718. Source reset C7 is at line 28727.
- **S2:** [Existing source and package review](nina-b306.md), with links to the
  SparkFun product, guide, package data, and CC BY-SA 4.0 source notice. The
  [CC BY-SA 4.0 legal text](https://creativecommons.org/licenses/by-sa/4.0/legalcode.txt)
  is saved as `../reference/nina-b306/CC-BY-SA-4.0-legalcode.txt`.
- **S3:** [u-blox NINA-B3 data sheet, UBX-17052099 R15](https://content.u-blox.com/sites/default/files/NINA-B3_DataSheet_UBX-17052099.pdf),
  saved as `../reference/nina-b306/NINA-B3_DataSheet_UBX-17052099.pdf`.
  Sections 2.1.2, 2.2.1, 2.3.5-2.3.6, 2.4.6, 2.9, 3.1 Table 8, and 4.2.9 Table 22.
- **S4:** [u-blox integration manual, UBX-17056748 R15](https://content.u-blox.com/sites/default/files/NINA-B3_SIM_UBX-17056748.pdf),
  saved as `../reference/nina-b306/NINA-B3_SIM_UBX-17056748.pdf`.
  Sections 1.5.1, 1.6, 1.7.5, 2.2.2, 2.4.1, 3.3.3, 3.4.1, and 3.5.5.
- **S5:** [Tag-Connect TC2030-CTX cable sheet](https://www.tag-connect.com/wp-content/uploads/bsk-pdf-manager/TC2030-CTX_1.pdf),
  page 1, Connections table.
- **S6:** [Tag-Connect ARM20-CTX adapter sheet](https://www.tag-connect.com/wp-content/uploads/bsk-pdf-manager/ARM20-CTX_19.pdf),
  page 1, Connections table.
- **S7:** [Tag-Connect No-Legs TC2030 footprint drawing](https://www.tag-connect.com/wp-content/uploads/bsk-pdf-manager/2026/10/No-Legs-TC2030-Footprints.pdf),
  revision 12/05/19, page 1. The native KiCad stock footprint is
  `Connector.pretty/Tag-Connect_TC2030-IDC-NL_2x03_P1.27mm_Vertical.kicad_mod`.
- **S8:** [Espressif ESP-IDF SD pull-up requirements](https://docs.espressif.com/projects/esp-idf/en/stable/esp32/api-reference/peripherals/sd_pullup_requirements.html),
  opening SPI-mode rule and Solutions - No Pull-ups. This is host-maker SPI
  design guidance, not a u-blox electrical specification.
- **S9:** [SanDisk SD Card Product Family OEM Product Manual, version 2.2](https://resources.ampheo.com/static/datasheets/western-digital/sdsdq-2048-k.pdf),
  June 2007, printed page 3-2 Table 3-1 note b and page 3-3 Table 3-2.
  This is an older maker-authored product-family manual served by a distributor,
  not a current electrical specification for every SanDisk Ultra card.

The u-blox documents, connector maker drawings, and card documents retain their
own notices. They are not relicensed as CC hardware files.
