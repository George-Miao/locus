# Locus power integration

Research date: 2026-11-06.
Scope: the native power sheet, its custom symbols, and two source footprints.
This is not a charge safety approval, a USB compliance result, or a physical fit result.

Parts updated on 2026-11-12: C105/C106 use CL32B226KAJNNNE,
J100 uses USB4105-GF-A, and L100 uses DFE252012F-1R5M=P2.
U201 and all circuit connections are unchanged.

## Native source and changes

The source files are:

- `../kicad/power.kicad_sch`, an A3 native KiCad sheet.
- `../kicad/Locus-Power.kicad_sym`, the exact source USB pad interface and the MAX17048 TDFN symbol.
- `../kicad/Locus-Power.pretty/USB-C-GCT-USB4105-GF-A.kicad_mod`.
- `../kicad/Locus-Power.pretty/MAX17048_DFN-8.kicad_mod`.
- `../kicad/Locus-FR4.pretty/L_Murata_DFE252012F.kicad_mod`.

The power leaf uses project path `/a036590f-0783-4f11-8f36-130595fd7e73/11584272-00bc-44f9-97c0-1ec257404458`. Signal ports use the root sheet. GND is an explicit common global power net. The sheet has no global signal labels.

This design replaces the SparkFun MCP73831, source-select PMOS and LDO with BQ24074RGTR, TPS63031DSKR and TPS22917DBVR. The change gives a charger power path, hardware USB100/USB500 input modes, a real cell-temperature input, and a fixed 3.3 V buck-boost supply. It does not add USB-PD or a new sensor. The MCU stays on `3V3`. GNSS, display and SD use `3V3_PERIPH`. Raw `USB_VBUS`, `SYS` and `VBAT` are not peripheral 3.3 V supplies.

The initial source import used native KiCad 10.0.7. The selected footprint blocks were copied to project libraries. The 2026-11-12 replacement uses new GCT and Murata footprints. No circuit generator or upstream-file change was made.

## Primary source index

| ID | Primary source and revision | Use |
| --- | --- | --- |
| S1 | [SparkFun NINA-B306 native source](https://github.com/sparkfun/SparkFun_Thing_Plus_NINA-B306/tree/4046be3599e45afef76b2184f92c2ce70a39dc48), commit `4046be3599e45afef76b2184f92c2ce70a39dc48`, 2023-03-23; native frame v10 | Saved reference circuit, USB pad names, USB footprint and MAX17048 footprint |
| S2 | [BSC A40-00119-C52-12 drawing](https://cdn.sparkfun.com/assets/8/4/b/7/9/A40-00119-C52-12.pdf), rev A, 2015-04-16; saved as `../reference/nina-b306/usb-A40-00119-C52-12.pdf` | Current SparkFun-linked connector drawing |
| S3 | [TI BQ24074 data sheet](https://www.ti.com/lit/ds/symlink/bq24074.pdf), SLUS810N, September 2008, revised October 2021 | Pins, power path, current modes, timers, TS and charger bypass |
| S4 | [TI TPS63030/TPS63031 data sheet](https://www.ti.com/lit/ds/symlink/tps63031.pdf), SLVS696D, October 2008, revised April 2020 | Fixed 3.3 V converter, pins, inductor and capacitor network |
| S5 | [TI TPS22917x data sheet](https://www.ti.com/lit/ds/symlink/tps22917.pdf), SLVSDW8B, September 2017, revised December 2021 | Active-high gate, CT-to-VIN connection and discharge branch |
| S6 | [Maxim MAX17048/MAX17049 maker sheet served by SparkFun](https://cdn.sparkfun.com/assets/5/2/7/6/6/MAX17048-MAX17049.pdf), 19-6171 Rev 7, November 2016; saved as `../reference/nina-b306/power-MAX17048-MAX17049-SparkFun.pdf` | Exact TDFN pin map, raw-cell supply, address and host duties |
| S7 | [ST USBLC6-2 maker sheet](https://www.st.com/resource/en/datasheet/usblc6-2.pdf) | USB ESD part identity; full PDF request timed out, so its revision was not read |
| S8 | [AOS AO3400A data sheet](https://www.aosmd.com/sites/default/files/res/datasheets/AO3400A.pdf), Rev 3.1, July 2023 | Selected SOT-23 gate/source/drain map and on-resistance at a 2.5 V gate drive |
| S9 | [Wurth 74438334015 maker sheet](https://www.we-online.com/components/products/datasheet/74438334015.pdf) | Former L100 choice; retained below as a comparison record, not the fitted part |
| S10 | [Littelfuse 1206L050 product](https://www.littelfuse.com/products/fuses-overcurrent-protection/polyswitch-resettable-pptc-devices/surface-mount-polyswitch-resettable-pptc-devices/1206l/1206l050) and [1206L maker sheet](https://www.littelfuse.com/assetdocs/littelfuse-ptc-1206l-datasheet?assetguid=2b6a1515-d4ee-4c83-8bd4-152b4901b8f5) | 0.5 A hold, 1 A trip, 6 V resettable fuse; sheet revision was not read |
| S11 | [JST PH series](https://www.jst-mfg.com/product/pdf/eng/ePH.pdf), also cited by the installed stock PH footprint | Real S2B-PH-K board connector and stock footprint identity; no pack plug-polarity approval |
| S12 | [KiCad symbol source](https://gitlab.com/kicad/libraries/kicad-symbols) and [KiCad footprint source](https://gitlab.com/kicad/libraries/kicad-footprints) | Installed native stock symbols and real fitted-part footprints |
| S13 | [Coilcraft LPS3015 maker sheet](https://www.coilcraft.com/getmedia/5d262731-85ef-4348-8ab4-1044b4fc3cb8/lps3015.pdf), Document 436-1/436-2, revised 2021-12-13 | TI's example inductor research only; not the fitted part |
| S14 | [Samsung CL31B106KAHNNN product data](https://product.samsungsem.com/mlcc/CL31B106KAHNNN.do) and [component-library curve](https://weblib.samsungsem.com/mlcc/mlcc-ec.do?partNumber=CL31B106KAHNNN), read 2026-11-06 | C101/C102/C103: 10 uF, 25 V, X7R, 1206; order code CL31B106KAHNNNE |
| S15 | [Samsung CL32B226KPJNNN product data](https://product.samsungsem.com/mlcc/CL32B226KPJNNN.do), read 2026-11-06 | Former 10 V output-capacitor choice; replaced on 2026-11-12 |
| S16 | [GCT USB4105 drawing B4, 2023-12-18](https://gct.co/files/drawings/usb4105.pdf); [selection evidence](j100-replacement.md) | USB4105-GF-A, lands, 0.95 mm stakes and size limits |
| S17 | [Murata DFE252012F series sheet](https://www.murata.com/~/media/webrenewal/products/inductor/chip/tokoproducts/wirewoundmetalalloychiptype/m_dfe252012f.ashx); [selection evidence](l100-replacements.md) | DFE252012F-1R5M=P2, current criteria, lands and copper restrictions |
| S18 | [Samsung CL32B226KAJNNN product data](https://product.samsungsem.com/mlcc/CL32B226KAJNNN.do); [exact-part curve and package evidence](c105-c106-replacements.md), read 2026-11-12 | C105/C106: CL32B226KAJNNNE, 22 uF, 25 V, X7R, 10%, 1210 |

The installed symbols used here are from `kicad-symbols-1b2b42d49b`. The installed footprints are from `kicad-footprints-25a0b01dd7`. The sheet embeds the stock pin geometry. Inherited TPS63031, USBLC6-2SC6 and AO3400A symbols include their parent geometry, not only the child properties. [S12]

The fitted `Locus-FR4` copies use project silkscreen rules. The new Murata
footprint uses its maker's land pattern and mounting-layer copper limits.
The schematic and PCB use the same local IDs. See `jlcpcb-fr4.md`.

## USB-C input

J100 is GCT USB4105-GF-A in `Locus-Power:USB-C-GCT-USB4105-GF-A`. It keeps the SparkFun logical pad names, not the old BSC product identity. The connections are:

- VBUS contacts to `VBUS1` and `VBUS2`.
- CC1 to `A5`, and CC2 to `B5`.
- D+ to `A6` and `B6`.
- D- to `A7` and `B7`.
- Ground to `GND` and `GND2`.
- Shield to `SHLD1` through `SHLD8`.

Both USB2 orientations join before U101. A8 and B8 are unused SBU contacts, with explicit no-connect marks. R101 and R102 are separate 5.1 kohm, 1% CC pull-downs. They do not connect CC1 to CC2. R100 is a fitted 0 ohm shield-to-ground path. F100 is a Littelfuse 1206L050YR resettable PTC in the USB input path. Its 0.5 A hold rating is not permission to draw 500 mA from a USB source. [S1, S10]

The GCT drawing controls the new footprint. Eight narrow lands move by 0.01 mm to the drawing position. The four wide lands remain shortened for the 0.25 mm locator-hole clearance. The original GND and GND2 direct copper connections, isolated shield net and no-shell-paste process are kept. Slots, placement and the USB data-pair routes do not move. See `j100-replacement.md` for the maker-pattern differences. [S16]

The four shell holes are native plated slots. All eight logical shield pad names remain. Named pads use zero local mask expansion. No shell paste aperture is present. Solder the four shell slots from the mounting side after both reflows. This is not a solder-fill or mechanical-strength approval. [S16]

The earlier BSC C52 drawing check found short front slots and a 0.8 mm recommended PCB thickness. The slots were corrected before the new part selection. BSC C52 is no longer fitted, so its drawing does not control the new GCT connector. Use S16 and the current manual shell-solder process, not the earlier BSC limits.

U101 is the stock USBLC6-2SC6 symbol with its inherited pin geometry resolved. Its actual topology is I/O1 on pins 1 and 6, I/O2 on pins 3 and 4, GND on 2 and VBUS on 5. The footprint is `Locus-FR4:SOT-23-6`, not the USBLC6-2P6 leadless footprint. The native wires use the two channels in flow-through form. The stock pin table and the official indexed ST family diagram agree on these groups. The full ST PDF timed out; no claim is made that its current revision or full test conditions were read. [S7, S12]

C100 is 1 uF, 10 V, X7R, 10%. Place it at BQ IN13 and ground. The MCU sheet has a 1 nF capacitor on each side of the VBUS ferrite and 1 uF at the NINA VBUS input. The total of these fitted bypass capacitors is 2.002 uF nominal, or 2.2022 uF if all are at +10%. This leaves margin below 10 uF for the much smaller device and trace capacitance. Keep the complete raw-VBUS capacitance below 10 uF with tolerance. The SYS and BAT capacitors are behind the power path, not direct raw-VBUS capacitors. [S3, Sections 9.3.4.1 and 10.2.2.5; shared MCU circuit]

### F100 to U100 input copper

The old feed used 77.2 mm of 0.30 mm In2.Cu between the two VBUS
transition vias. The revised board retains the NINA connection and adds
69.31 mm of 0.85 mm B.Cu in parallel with most of the old feed. Five
additional 0.60/0.30 mm through vias and 9.06 mm of 0.55 mm In2.Cu
take the wide route around other nets and the J401 alignment holes.
Both paths use one 1.38 mm section of 0.50 mm In2.Cu. A second 0.50 mm
section runs 2.80 mm between the two J101 pins. It has 0.15 mm clearance
to each pad. Keep the 0.75 mm finished holes on the 2 mm pitch.
The rear USB data pair, its In2.Cu return strip and antenna keepouts
are unchanged.

| Copper section | Calculated resistance at 20 C |
| --- | ---: |
| Old In2.Cu branch | 292 milliohm |
| Added rear copper | 40.2 milliohm |
| Added 0.55 mm In2.Cu sections | 18.7 milliohm |
| Common 0.50 mm In2.Cu section | 3.1 milliohm |
| 0.50 mm In2.Cu section at J101 | 6.4 milliohm |
| Complete network between the original transition vias, traces only | 56.2 milliohm |
| Shared front traces from F100 pad 2 and to U100 pin 13 | 11.3 milliohm |
| F100 pad 2 to U100 pin 13, traces only | 303 milliohm before; 67.6 milliohm after |

These are centerline calculations with `R = rho * length / (width *
thickness)`, copper resistivity 1.724e-8 ohm m, 35 um outer copper and
15.2 um inner copper from the saved stack. At a hypothetical 500 mA
through this feed with the other VBUS loads off, the calculated trace
drop falls from 152 mV to 34 mV. This is not a source-current grant.
The calculation excludes barrel plating, the PTC, contacts, return
copper and hot resistance. Measure the connector voltage and U100 IN
simultaneously under a granted load; TI gives an input voltage regulation
threshold as high as 4.63 V. Reduced trace loss is not a guarantee of
500 mA at U100. [S3, Sections 8.5 and 9.3.4.1.1]

## USB current and suspend policy

The BQ24074 limit applies to current through IN13. NINA VBUS is fed from raw `USB_VBUS` through the MCU-sheet ferrite. That current is outside the BQ limit. Thus, the BQ100/BQ500 settings alone do not prove whole-board USB compliance.

At reset, charge and peripheral power are off. Keep both off before source approval. Firmware must include raw NINA VBUS current, the MCU load, conversion losses and charger load in the source budget. Measure complete connector input current during bring-up. Charge may need to stop during load peaks. No complete SD peak-load budget is claimed.

The BQ data-sheet standby setting is EN1/EN2 = 11. It can remove SYS when USB is the only source. Loss of SYS would remove the MCU's driven EN state and let the hardware pull-downs return to USB100. For USB-only suspend, retain the BQ supply, disable charge and peripheral power, and use the MCU's low-current USB suspend mode. Do not request 11 unless a battery is proved present and the supply state is safe. This is a firmware mode rule, not added hardware. [S3, Table 7-2 and power-path sections]

## BQ24074RGTR pins and rails

| Pin | Name | Native connection |
| --- | --- | --- |
| 1 | TS | `NTC_TS`, to TP101 for a real external 103AT-2 NTC |
| 2, 3 | BAT | `VBAT`, protected one-cell pack positive |
| 4 | CE, active low | `CHARGER_CE_N`, R106 to SYS and Q100 drain |
| 5 | EN2 | `USB_EN2`, with R109 100 kohm to ground |
| 6 | EN1 | `USB_EN1`, with R108 100 kohm to ground |
| 7 | PGOOD, open-drain | `USB_PGOOD_N`, R111 100 kohm to 3V3 |
| 8 | VSS | GND |
| 9 | CHG, open-drain | `CHG_N`, R110 100 kohm to 3V3 |
| 10, 11 | OUT | `SYS`, nominal 4.4 V with valid USB input |
| 12 | ILIM | R103, 6.49 kohm, 1%, to ground |
| 13 | IN | `USB_VBUS`, after F100 |
| 14 | TMR | R105, 68.1 kohm, 1%, to ground |
| 15 | ITERM | Open, with an explicit no-connect mark |
| 16 | ISET | R104, 4.42 kohm, 1%, to ground |
| 17 | EP | GND, in addition to pin 8 |

The pin map is from S3, Figure 7-2 and Table 7-1, and matches the stock symbol. BAT3, OUT11 and EP17 are stacked stock pins. Pin8 remains connected; the thermal pad does not replace it. C101 and C102 are Samsung CL31B106KAHNNNE, 10 uF, 25 V, X7R, 10%, in 1206. The maker specifies 4.7-47 uF ceramic on OUT and BAT. The selected parts have a calculated 5.56 uF each at the conservative 5 V check point, with bias, tolerance and temperature included. See the capacitor calculation below. [S3, Section 10.2.2.5; S14]

The selected footprint is `Locus-FR4:VQFN-16-1EP_3x3mm_P0.5mm_EP1.6x1.6mm`, with the copper geometry assigned by the BQ24074RGT stock symbol. It has 16 perimeter pads at 0.5 mm pitch and EP17. The current S3 pin-view figure names RGT0016B, but the current appended package drawing is RGT0016C, drawing 4222419/E, July 2025, with a 1.68 mm nominal EP. The PDF package addendum is dated 2026-09-18. Do not call the stock land pattern an exact copy of that later C appendix. Check the orderable package drawing, stencil and thermal-via layout before manufacture. The sheet has a real RGT footprint, not a generic placeholder. [S3, PDF pages 52-54; S12]

### U100 ground return and heat spreading

The 1.6 mm square exposed pad now has an explicit front copper connection
through VSS pin 8 to three GND vias. In native PCB coordinates their
centers are (85.2, 92.05), (85.6, 92.5) and (85.2, 92.9) mm, or
2.17 to 2.98 mm from the EP center. The first was the original single
nearby via. The two new 0.50/0.20 mm through vias have 0.40 mm copper
branches to that via. All three reach In1 GND and the outer ground
copper. The nearby SYS trace bends around the fanout at its original
0.30 mm width. No via is drilled in the exposed pad or in a paste
aperture. The original stencil and tented-via process are retained.

C100 pad 1 is 1.69 mm of front trace from U100 IN. C100 pad 2 now
has a 0.50 mm wide, 0.85 mm long front connection to its own GND via
at (85.55, 84.53) mm. Previously the closest GND via center was
6.73 mm from pad 2. The local return uses the In1 GND plane between
the capacitor and the EP/VSS via cluster, not the long VBUS route.

This is an off-pad alternative to TI's recommended array under the EP,
not a measured thermal equivalent. Heat must still pass through the
front copper around pin 8; the explicit strap narrows to 0.25 mm for
about 0.8 mm. At 5 V IN, 3.4 V BAT and 201 mA, the linear charging
path alone would dissipate about 0.32 W, excluding system load. Via
count cannot establish junction temperature or freedom from thermal
regulation. Check EP solder coverage, temperature and current foldback
in the closed case using a battery simulator. Keep charging the actual
pack disabled: the nominal 50 C TS cutoff is above its 45 C charge
limit. Neither this copper change nor a cool prototype qualifies it.
[S3, Sections 9.3.6 and 12.3; [pack drawing](battery-larger.md)]

## Input modes and charge settings

The order in this table is the root-interface order, EN1 then EN2. TI's table prints EN2 first. [S3, Table 7-2]

| USB_EN1 | USB_EN2 | BQ mode |
| --- | --- | --- |
| 0 | 0 | USB100 |
| 1 | 0 | USB500 |
| 0 | 1 | External ILIM resistor |
| 1 | 1 | Standby / USB suspend |

Use USB500 only after a source grant. The specified USB100 current range is 90/95/100 mA min/typ/max. USB500 is 450/475/500 mA. These limits share current between the system and charger. A CC resistor is not a source grant. [S3, Section 8.5]

The following values are calculations, not measurements. Resistor-inclusive ranges use 1% tolerance. Data-sheet factor limits apply only under the stated data-sheet conditions.

| Setting | Maker equation and factor | Calculated result |
| --- | --- | --- |
| R103 ILIM, 6.49 kohm | `IIN_MAX = kILIM / RILIM`; low-current factor 1330/1525/1720 A-ohm | 234.98 mA nominal; 202.90-267.70 mA with factor and resistor limits |
| R104 ISET, 4.42 kohm | `ICHG = kISET / RISET`; factor 797/890/975 A-ohm | 180.32/201.36/220.59 mA at exact resistance; 178.53-222.82 mA with 1% resistance |
| R105 TMR, 68.1 kohm | `tMAXCH = 10 * RTMR * kTMR`; factor 36/48/60 s/kohm | 9.08 h nominal; 6.742-11.464 h with factor and resistor limits |
| R105 precharge timer | `tPRECHG = RTMR * kTMR` | 54.48 min nominal; 40.451-68.781 min with factor and resistor limits |

RILIM must be fitted even when USB100 or USB500 is selected. TI gives an allowed 1.1-8 kohm resistor range. The 6.49 kohm value and its 1% limits are inside that range. Its calculated current limits stay inside the stated 200-500 mA low-current factor band. It is not a hard 200 mA ceiling. Source approval and the whole-board current budget still apply. [S3, Section 9.3.4.1, Equation 1 and electrical table]

ITERM15 is open. The normal internal threshold is 10% nominal, 9-11% of programmed fast-charge current. USB100 uses a different 2.7/3.3/4.0% min/typ/max threshold. At nominal 201.36 mA, these nominal termination currents are about 20.14 mA normally and 6.64 mA in USB100. System load, DPPM, input limits and thermal regulation can reduce actual charge current. The timer can slow or stop; its range is not a hard wall-clock charge deadline. [S3, Sections 9.3.5.2 and 9.3.5.6, and electrical table]

## Charge is disabled by default

R106 pulls active-low CE up from SYS through 10 kohm. Q100 is AOS AO3400A: pin1 gate, pin2 source, pin3 drain. Its source is grounded. `CHARGE_ENABLE` drives its gate, and R107 is a 100 kohm gate pull-down. High enables charge by pulling CE low. Low or high-Z leaves the pull-up to stop charge. The MCU does not receive the approximately 4.4 V SYS pull-up directly. [S3, Table 7-1; S8]

BQ CE has a typical internal 285 kohm pull-down. With a 10 kohm external pull-up and nominal SYS = 4.4 V, the calculated CE high level is 4.25 V. CE high must be at least 1.4 V and CE low no more than 0.4 V. Check both levels over the intended supply and temperature range during board tests. [S3, electrical table]

AO3400A has a specified maximum on-resistance of 48 mohm at VGS = 2.5 V, ID = 3 A and 25 C. This is a stated low-voltage gate-drive test point, not only a threshold-voltage value. The CE pull-up current is about 0.44 mA at nominal SYS. The SOT-23 footprint and pin order are unchanged. [S8]

## Cell connector, TS and pack qualification

J101 is a real JST S2B-PH-K horizontal board connector. Its electrical contract is pin1 VBAT positive and pin2 GND. A PHR-2 plug name does not prove the supplied pack wire order. Check the sample plug before connection. [S11; saved battery research]

The pack must be a protected one-cell Li-ion pack with a 4.2 V charge basis. The pack has no proved integrated NTC. Fit an external Semitec 103AT-2, 10 kohm NTC between TP101 and TP102, and bond it to the cell. These are real solder pads for the required external thermistor. No fixed 10 kohm TS bypass is fitted. An open thermistor is above the cold threshold; a short is below the hot threshold. Both must inhibit charge on BQ24074. [S3, Sections 9.3.6 and 10.2.2.3]

The nominal hardware NTC window is 0 to 50 C, not 0 to 45 C. It is not an all-tolerance temperature guarantee. TI lists 72/75/78 uA TS bias, 270/300/330 mV hot threshold, and 2.0/2.1/2.2 V cold threshold. A TS fault stops charge and timer counting; CHG can remain low during the fault. The TS-disable exception described for BQ24072/73 does not apply to BQ24074. [S3, electrical table and Section 9.3.6]

The [pack drawing](battery-larger.md) limits charging to 0 to 45 C. Neither
the MCU nor the fuel gauge measures the cell thermistor. Keep the pack
disconnected for USB tests. Before charging a cell, add an independent
temperature cutoff with allowance for errors. Test it with a battery
simulator. Verify that an open or shorted sensor stops battery current.
Do not use CHG alone to make this check.

**Keep charge disabled until the actual pack limits are obtained and checked.** Required limits include charge regulation voltage, current, precharge, termination, temperature range, protection behavior and connector polarity. The BQ regulation range is 4.16/4.20/4.23 V min/typ/max. A nominal 4.2 V pack description alone does not approve that full range. The current, timer, termination and TS ranges above must all be compatible with the actual pack. No pack is declared approved by this sheet.

## TPS63031DSKR fixed 3.3 V converter

The stock TPS63031DSK inherits TPS63030DSK geometry. The native sheet includes the inherited pins and fixed-3.3 V identity. It uses `Locus-FR4:WSON-10-1EP_2.5x2.5mm_P0.5mm_EP1.2x2mm`, with unchanged stock copper and paste geometry. [S4, pin table and DSK0010A drawing; S12]

| Pin | Name | Native connection |
| --- | --- | --- |
| 1 | VOUT | 3V3 |
| 2 | L2 | One end of L100 |
| 3 | PGND | GND |
| 4 | L1 | Other end of L100 |
| 5 | VIN | SYS, with C103 10 uF local input bypass |
| 6 | EN | SYS |
| 7 | PS/SYNC | GND, for power-save mode |
| 8 | VINA | SYS, with C104 100 nF to control ground |
| 9 | GND | GND |
| 10 | FB | Direct to 3V3; no adjustable divider |
| 11 | EP | GND, stacked with PGND in the stock symbol |

SYS at about 4.4 V is within the 1.8-5.5 V input range. With power-save mode enabled, the stated output tolerance is -3% to +6%, or 3.201-3.498 V at a 3.3 V basis. Do not use the tighter forced-PWM figure for this connection. C104 must not exceed the maker's 220 nF control-bypass limit. Keep input, inductor and output loops short. Keep control and power ground return paths separate, then join them near an IC ground pin. [S4, Sections 7.3, 7.5, 9.2.2 and 11.1]

L100 is Murata DFE252012F-1R5M=P2, 1.5 uH, 20%, in `Locus-FR4:L_Murata_DFE252012F`. DCR is 58 milliohm maximum at the stated 20 C reference. The 3.8 A rating uses 30% inductance drop, not 10%. The thermal rating is 2.7 A at 40 C rise. The typical curve supports the 1.3 A selection basis, but does not give a guaranteed hot-current limit. Its two 0.8 x 2.0 mm lands are centered at X = +/-1.00 mm. F.Cu rule areas exclude copper from the central strip and exclude vias and unrelated copper below the maximum body. L1 and L2 enter through the outer pad edges. Inner and rear planes are retained. [S17]

TI's example LPS3015 part was also researched. Coilcraft Document 436 lists LPS3015-152MRC with 2.2 A typical Isat at 10% drop. It is not fitted. The selected Murata land pattern comes from its own maker drawing, not a guessed match to a Coilcraft or Wurth package. [S4, S13, S17]

The TI application uses 10 uF input, 100 nF VINA bypass and 2 x 10 uF nominal output. C103 is the same selected 10 uF, 25 V, 1206 part as C101/C102. C104 remains 100 nF. C105/C106 are Samsung CL32B226KAJNNNE, 22 uF, 25 V, X7R, 10%, in 1210. The 20 uF effective output target is a project constraint, not a claimed TI minimum. [S4, Figure 6 and Sections 9.2.2.3.1-9.2.2.3.3; S14; S18]

### Selected capacitor calculation

The maker component library plots typical DC-bias data. The calculations use the plotted percentage change, nominal capacitance, a 0.90 tolerance factor and a 0.85 X7R temperature factor: `C = Cnom * (1 + bias_percent / 100) * 0.90 * 0.85`. The X7R temperature range is -55 to +125 C. This estimate is not a guaranteed combined-corner or aging limit. [S14; S18]

| Parts | Check voltage | Maker bias change | Calculated capacitance per part | Required capacitance per part |
| --- | --- | --- | --- | --- |
| C101/C102/C103, CL31B106KAHNNNE | 5 V | -27.29878% | 5.56 uF | 4.7 uF for BQ OUT/BAT |
| C105/C106, CL32B226KAJNNNE | 3.5 V | -8.83375% | 15.3433 uF | 10 uF project target |

The 5 V point is above the regulated SYS and BAT voltages. The 3.5 V point covers the converter's stated 3.498 V upper output limit in power-save mode. The output pair gives 30.68656 uF on this basis. These are estimates from typical curves, not measured values or guaranteed production-lot limits.

The 1206 part is at most 1.8 mm high. The new 1210 part is at most 2.7 mm high, with the same body and termination limits as the former part. Its existing lands and placement are retained. These lands differ from Samsung's preferred reflow pattern; the part change does not remove that existing process limit. [S14; S18]

## TPS22917DBVR peripheral gate

U103 is the active-high TPS22917, not TPS22917L. It uses `Locus-FR4:SOT-23-6`, with unchanged stock copper and paste geometry. [S5, Tables 5-1 and 6-1; S12]

| Pin | Name | Native connection |
| --- | --- | --- |
| 1 | VIN | Main 3V3, with C107 1 uF local bypass |
| 2 | GND | GND |
| 3 | ON | PERIPH_EN, with R112 100 kohm to GND |
| 4 | CT | C108 1 nF to VIN, not to GND |
| 5 | QOD | R113 1 kohm to VOUT |
| 6 | VOUT | 3V3_PERIPH, with C110 1 uF local bypass |

C108 is rated 16 V; TI recommends at least 7 V for this CT capacitor. QOD's internal discharge resistance is 150 ohm typical. R113 is in that discharge branch, not in the GNSS power feed. A CT capacitor sets slew rate; it is not a current limiter. The leaf-sheet load capacitance and startup sequence still determine inrush. [S5, Sections 7.3, 9.3.2, 9.3.3 and 10.2.2.1]

Keep PERIPH_EN low until the firmware power policy permits startup. Before rail-off, all MCU pins attached to GNSS, display and SD must be high-Z, with no pull-ups. They must also stay high-Z during MCU reset until the gated rail is on. This is needed to prevent I/O back-power. The power gate alone does not provide signal isolation.

**PCB constraint:** total series resistance from main 3V3 through the switch and copper to MAX-F10S VCC must be below 0.2 ohm. Allow 100 mA for GNSS startup. VCC and V_IO use the same 3V3_PERIPH rail, within 2.7-3.6 V. VIO_SEL is open for 3.3 V I/O. V_BCKP is open, so rail-off loses backup state. See `max-f10s-antenna.md` for the maker rules.

TI lists 90 mohm typical at 3.6 V and 25 C, and maxima of 110/140/150/160 mohm at 3.6 V for the stated temperature ranges. It does not list a guaranteed maximum at exactly 3.3 V. Check the actual rail, temperature, switch and copper against the full-path limit. [S5, Section 7.5]

The MAX-F10S layout keeps the wide rear supply route and adds a new local feed to pins 7 and 8. C202 and C203 are both 100 nF local bypass parts; C201 is 10 uF. The old DAN layout estimate of 0.030 ohm at 20 C and 0.038 ohm at 85 C is historical. It is not a result for the new route.

At 20 C the calculated trace resistance from U102 pin 1 to U103 pin 1 is
16.0 milliohm. The direct route from U103 pin 6 to U201 pin 8 adds
22.3 milliohm without credit for parallel copper. The two layer changes
add about 4.1 milliohm if the 0.30 and 0.20 mm holes have 18 um plating
over 1.6 mm. This leaves about 158 milliohm for the switch and all other
losses at 20 C. With a copper coefficient of 0.00393 per C, the allowance
falls to about 147 milliohm at 85 C. There is no guaranteed hot margin.
Measure the drop between the regulator and U201 under load. Reject
20 mV or more at 100 mA with other switched loads off. Then check the
supply voltage with the display and card active.

The selected JLC04161H-3313 basis uses 35 um outer copper. Via plating and actual supply resistance still need a fabrication or physical check. Do not treat a routed and connected net as a proved voltage-drop result.

## MAX17048G+T10 fuel gauge

The saved maker sheet's TDFN map is not the WLP map. The selected part is MAX17048G+T10, 8-pin TDFN-EP, package code T822+3. The custom symbol matches the saved maker page 6 and source footprint. [S6, pages 6 and 18]

| TDFN pin | Name | Native connection |
| --- | --- | --- |
| 1 | CTG | GND |
| 2 | CELL | VBAT, protected pack positive |
| 3 | VDD | VBAT, with C109 100 nF local bypass |
| 4 | GND | GND |
| 5 | ALRT | BAT_ALERT_N; R116 100 kohm to 3V3 |
| 6 | QSTRT | GND |
| 7 | SCL | I2C_SCL; R114 2.2 kohm to 3V3 |
| 8 | SDA | I2C_SDA; R115 2.2 kohm to 3V3 |
| 9 | EP | GND; pad number 9 follows the source footprint |

MAX17048 measures the one-cell voltage through VDD. CELL2 is not internally connected on MAX17048, but is still tied to pack positive in the source and maker application. Do not import the MAX17049 sense arrangement. The supply operating range is 2.5-4.5 V. SCL, SDA and ALRT accept logic referenced to the system supply. The fixed seven-bit I2C address is binary `0110110`, or 0x36; the write/read address bytes are 0x6C/0x6D. [S6, pages 2, 6, 15 and 16]

The copied source DFN footprint has pads 1-4 at Y = +0.99 mm in KiCad, pads 5-8 at Y = -0.99 mm, 0.5 mm pitch, and central EP9. Source pad numbers, copper and paste are retained. The FR-4 correction replaces the nine drawn mask polygons with 1:1 pad-owned openings. All ten custom paste polygons remain; no pad-generated paste was added. The source states that its land pattern follows Maxim 90-0065, with reduced paste on the center ground pad. The maker identifies outline 21-0168 and land pattern 90-0065. This is the real saved source DFN-8 land pattern, not a WLP substitute. [S1, S6]

The gauge is not a cell protector, a current-shunt coulomb counter, or a temperature sensor. Temperature compensation is a host duty. Its default cell model is suitable for some cells, not every selected pack. Check the model and use real pack qualification data before relying on SOC or alerts. [S6, pages 1 and 7]

## Pin types, footprints and power flags

The native sheet retains stock IC pin types. CHG, PGOOD and ALRT are open-drain outputs, not driven-high supplies. Passive contacts stay passive. It uses one PWR_FLAG on the real external USB supply net after the passive fuse and one on common ground. No power-output flag is added to the BQ BAT power-output net. No IC pin type was changed to hide a power check.

All fitted sheet parts have real footprints. The NTC is external and uses the two real solder pads required for its leads. It is not a substitute for a fitted power IC. Capacitor parts and bias estimates are selected above. NTC attachment, pack limits, part supply and the routed power path still need the stated physical checks.

## Source notice and use limits

The SparkFun native frame states Creative Commons Attribution-ShareAlike 4.0. Keep attribution to SparkFun Electronics and the pinned source revision. The copied footprint geometry and derived source interfaces retain that notice. The changes are the native symbol layout, explicit source pad interfaces, native footprint conversion, source milling-layer mapping, USB ESD part, charger power path and TS, fixed buck-boost supply, and peripheral rail gate. [S1]

TI, Maxim, ST, AOS, Samsung, BSC, Coilcraft, Wurth, Littelfuse and JST documents keep their own notices. They are not relicensed as Locus hardware. Installed KiCad stock libraries keep their library notices. Do not replace the SparkFun design notice with the different license of a later SparkFun KiCad library.

Source access limits were not bypassed. Direct Coilcraft and Wurth PDF requests returned HTTP 403. A Nexperia 2N7002 PDF request returned HTTP 403; that part is not fitted. Q100 is the separately sourced AO3400A. The ST full PDF request timed out. No alternate mirror, proxy or download route was used for blocked requests. A further download of those blocked documents needs user approval. Existing saved reference files remain unchanged.

The whole-project native KiCad checks and exports are complete. See `../../DESIGN.md`, Schematic checks, for the results and files. Native library updates preserve the selected parts. No physical board, charge safety, USB compliance, RF, or complete SD peak-current result is claimed.

## Later engineering decision - passive assembly selection

This section records the decision after the dated public supply review in
`jlc-smt-confirmation.md`. It replaces the passive supplier questions as
design gates. The earlier dated findings remain unchanged. Select the parts
below now; do not wait for factory approval of ordinary resistor or bypass
choices. This is not an order release or a claim of a powered-board test.

The scope is the 22 generic BOM groups, containing 45 fitted parts, and the
22 already named fitted passives. The selections are now applied to the native
schematic and PCB. No case or reference file was changed.
See `jlc-smt-confirmation.md` for native checks and current exports.

### Complete generic-part mapping

The JLC links identify the exact order codes. Their positive stock readings
are in the dated confirmation record, not reservations. P1-P15 below are the
primary source index for this decision. "High" means a supported part choice
for this circuit, not tested system performance. The stated values and
ratings are applied as native properties with Manufacturer, MPN and
the proved JLC code.

| Refs | Maker and full MPN | Proven JLC code | Native value and rating decision | Source | Confidence |
| --- | --- | --- | --- | --- | --- |
| C100,C107,C110 | Fenghua `0603B105K100NT` | [C167338](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C167338) | 1 uF, 10 V, X7R, 10%; keep 0603 | P1 | High |
| C104,C109 | Yageo `CC0603KRX7R9BB104` | [C14663](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C14663) | 100 nF, 50 V, X7R, 10%; raise recorded voltage from 16 V; keep 0603 | P2 | High |
| C108 | CCTC `TCC0603COG102J500CT` | [C376765](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C376765) | 1 nF, 50 V, C0G, 5%; raise recorded voltage from 16 V; keep CT-to-VIN connection and 0603 | P3 | High |
| C201 | Samsung Electro-Mechanics `CL10A106KP8NNNC` | [C19702](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C19702) | 10 uF, 10 V, X5R, 10%; tighten recorded tolerance from 20%; keep 0603 | P4 | High choice; medium transient margin |
| C202 | Yageo `CC0603KRX7R9BB104` | [C14663](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C14663) | 100 nF, 50 V, X7R, 10%; raise recorded voltage from 16 V; keep 0603 | P2 | High |
| C203 | Yageo `CC0603KRX7R9BB104` | [C14663](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C14663) | 100 nF, 50 V, X7R, 10%; replaces the old 33 pF DAN bypass; keep 0603 | P2; MAX-F10S integration manual | High |
| C401 | Samsung Electro-Mechanics `CL10A475KP8NNNC` | [C1705](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C1705) | 4.7 uF, 10 V, X5R, 10%; keep 0603; do not select NRND CL10A475KO8NNNC | P6 | High |
| C402,C403,C407,C502 | Yageo `CC0603KRX7R9BB104` | [C14663](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C14663) | 100 nF, 50 V, X7R, 10%; update recorded voltage to 50 V; keep 0603 | P2 | High |
| C404,C405 | CCTC `TCC0603COG102J500CT` | [C376765](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C376765) | 1 nF, 50 V, C0G, 5%; record the actual voltage and tolerance; keep 0603 | P3 | High |
| C406 | Fenghua `0603B105K100NT` | [C167338](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C167338) | 1 uF, 10 V, X7R, 10%; keep 0603 | P1 | High |
| C501 | Samsung Electro-Mechanics `CL10A106KP8NNNC` | [C19702](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C19702) | 10 uF, 10 V, X5R, 10%; keep 0603 | P4 | High choice; medium card-load margin |
| FB401 | Murata `BLM15PX121SN1D` | [C88970](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C88970) | 120 ohm at 100 MHz, 25%; DCR 55 milliohm maximum initially; 2 A at 85 C, 1.1 A at 125 C; keep 0402 | P7 | High |
| R100 | UNI-ROYAL `0603WAF0000T5E` | [C21189](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C21189) | 0 ohm jumper; less than 50 milliohm, 1 A rated, 2 A overload; no precision tolerance claim; keep 0603 | P8 | High |
| R101,R102 | UNI-ROYAL `0603WAF5101T5E` | [C23186](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C23186) | 5.1 kohm, 1%, 0.1 W; keep 0603 | P8 | High |
| R103 | UNI-ROYAL `0603WAF6491T5E` | [C23088](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C23088) | 6.49 kohm, 1%, 0.1 W; keep 0603 | P8 | High |
| R104 | UNI-ROYAL `0603WAF4421T5E` | [C23043](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C23043) | 4.42 kohm, 1%, 0.1 W; keep 0603 | P8 | High |
| R105 | UNI-ROYAL `0603WAF6812T5E` | [C25976](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C25976) | 68.1 kohm, 1%, 0.1 W; keep 0603 | P8 | High |
| R106,R402,R501-R506 | UNI-ROYAL `0603WAF1002T5E` | [C25804](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C25804) | 10 kohm, 1%, 0.1 W; keep 0603; old GNSS pull-up R201 removed | P8 | High |
| R107-R112,R116 | UNI-ROYAL `0603WAF1003T5E` | [C25803](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C25803) | 100 kohm, 1%, 0.1 W; keep 0603 | P8 | High |
| R113 | UNI-ROYAL `0603WAF1001T5E` | [C21190](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C21190) | 1 kohm, 1%, 0.1 W; keep 0603 | P8 | High |
| R114,R115 | UNI-ROYAL `0603WAF2201T5E` | [C4190](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C4190) | 2.2 kohm, 1%, 0.1 W; keep 0603 | P8 | High |
| R401 | UNI-ROYAL `0603WAF330JT5E` | [C23140](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C23140) | 33 ohm, 1%, 0.1 W; keep 0603 and its series-clock function | P8 | High |

All of these parts have two non-polarized terminals. Keep native pads 1 and 2
and their nets. No replacement land pattern is required. The existing
0603 resistor pads are 0.80 x 0.95 mm at 1.65 mm center spacing. The 0603
capacitor pads are 0.90 x 0.95 mm at 1.55 mm spacing. These are ordinary
1608 metric lands, not proof that every maker uses that exact recommended
pattern. The UNI-ROYAL body is 1.60 +/-0.10 x 0.80 +/-0.10 x 0.45 +/-0.10 mm.
The selected Samsung 0603 bodies are 1.60 +/-0.10 x 0.80 +/-0.10 x
0.80 +/-0.10 mm. [P4, P6, P8; dated native geometry record]

### Already named passives and supply decisions

| Refs | Maker and fitted MPN decision | Supply identity and route | Package and native change | Confidence |
| --- | --- | --- | --- | --- |
| C101-C103 | Keep Samsung Electro-Mechanics `CL31B106KAHNNNE` | [JLC C14860](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C14860) | Keep 10 uF, 25 V, X7R, 10%, 1206, 1.8 mm maximum height; no electrical change [S14] | High |
| C105,C106 | Samsung Electro-Mechanics `CL32B226KAJNNNE` | JLC C309062 | 22 uF, 25 V, X7R, 10%, 1210, 2.7 mm maximum height; existing lands retained [S18] | High identity and package confidence; typical-curve limits apply |
| C301,C303-C310 | Select Samsung Electro-Mechanics `CL21B105KBFNNNE` | [JLC C28323](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C28323) | Replace TDK MPN only; keep 1 uF, 50 V, X7R, 10% and existing 0805 footprint; maximum height 1.35 mm [P9] | High identity and reference-circuit match; medium loaded-rail confidence |
| C302 | Select Yageo `CC0603KRX7R9BB104` | [JLC C14663](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C14663) | Replace zero-stock TDK MPN; retain 100 nF, 50 V, X7R, 10%, existing 0603 footprint; maximum height 0.90 mm [P2] | High |
| F100 | Keep Littelfuse `1206L050YR` | [JLC C163512](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C163512) | Populate maker and full MPN; keep 1206, 0.50 A hold at 20 C, 1.00 A trip at 20 C, 6 V [P10] | High identity; temperature limits below apply |
| L100 | Murata `DFE252012F-1R5M=P2` | JLC C909806 | 1.5 uH, 20%; new `Locus-FR4:L_Murata_DFE252012F` lands and rule areas; short L1/L2 route changes [S17] | High identity and land confidence; hot-current and circuit tests remain |
| L301 | Keep Coilcraft `LPS4018-473MRC` | [JLC C5189599](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C5189599) | Keep 47 uH, 20%, existing LPS4018 footprint; DCR is 0.650 ohm maximum, not 0.065 ohm [P13] | High identity; medium peak-current margin |
| R301 | Vishay `CRCW06032R20FKEAHP` | [JLC C2086340](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C2086340) | 2.2 ohm, 1%, 0603. Retain the 0.10 W design limit. | Check the first display refresh |
| R302,R303 | Keep Vishay `CRCW060310K0FKEA` | [JLC C844918](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C844918) | Keep 10 kohm, 1%, 0603; 0.10 W standard-operation basis [P14] | High |
| R304 | Keep Vishay `CRCW0603100KFKEA` | [JLC C844916](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C844916) | Keep 100 kohm, 1%, 0603; 0.10 W standard-operation basis [P14] | High |

The 2026-11-12 public JLC records identify the full selected MPNs.
C309062 returned 132711 stock and 101204 presale parts. C909806 returned
5168 stock and 4410 presale parts. These fields are separate, not quantities
to add. Both records allow purchase and report SMT assembly.
These choices replace the former exact-part customer-supply routes.
Stock is not reserved. See the two replacement reports for timestamps,
source responses and maker checks.

The new direct JLC readings returned `code=200`, the exact requested code
and full MPN: C28323 had `stockCount=3633910` and
`canPresaleNumber=2690566`; C14663 had `stockCount=36080983` and
`canPresaleNumber=25727092`. Do not add these fields together. Both records
state SMT assembly. These readings close the display capacitor identity
and immediate public stock questions, not future inventory reservation.

### Resistor voltage, power and zero-ohm checks

UNI-ROYAL specifies 0.1 W through 70 C, then a linear reduction to zero
at 155 C. That gives about 82.4 mW at 85 C. The maximum working voltage is
75 V, but the actual continuous limit is the lower of 75 V and
`sqrt(allowed_power * resistance)`. The selected nonzero parts have 1%
tolerance and 100 ppm/C TCR. The 33-ohm code contains `330J`, where J in
that resistance field means multiplication by 0.1; the tolerance field F
still means 1%. [P8]

The following are conservative calculations, not measured dissipation.
They use the lowest 1% resistance. The 5.5 V bound for the power-setting
and CC resistors deliberately exceeds their normal pin voltage.

| Resistor duty | Applied calculation voltage | Maximum calculated power |
| --- | ---: | ---: |
| R101,R102, 5.1 kohm | 5.5 V | 5.99 mW each |
| R103, 6.49 kohm | 5.5 V | 4.71 mW |
| R104, 4.42 kohm | 5.5 V | 6.91 mW |
| R105, 68.1 kohm | 5.5 V | 0.449 mW |
| Any selected 10 kohm pull-up or pull-down, including R106 | 5.5 V | 3.06 mW |
| Selected 100 kohm logic bias | 3.5 V | 0.124 mW |
| R113 discharge, ignoring the extra internal 150 ohm | 3.5 V | 12.37 mW |
| R114,R115 I2C pull-ups | 3.5 V | 5.62 mW each |

The largest calculated DC dissipation is only 15.1% of the 85 C power
allowance. The smallest applicable continuous-voltage rating in these DC
rows is about 9.0 V for the 1 kohm part at 85 C, above its 3.5 V duty.
The existing 1% charge-current and timer calculations remain valid at the
resistor reference temperature; TCR and IC temperature behavior remain
part of those circuits' real operating error.

R401 drives the high-impedance SD clock input, not a DC load across 3.5 V.
A conservative upper bound that assigns all capacitive switching loss to
R401 is `P = Cload * V^2 * f`. At 3.5 V and an assumed 32 MHz upper
clock check, a 20 pF load gives 7.84 mW. The 85 C power allowance permits
about 210 pF at that frequency. The actual clock load and edge shape were
not measured. This is ample ordinary clock-damping margin, not permission
to drive a shorted clock continuously.

R100 is a shield-to-ground link. The netlist shows that the normal USB
return contacts connect directly to GND; this jumper is not in the normal
charger-current path. At an illustrative 0.5 A its less-than-50-milliohm
resistance gives less than 25 mV drop and 12.5 mW. Keep the 1 A rated
current and the separate 2 A short overload limit. Neither number is an
ESD pulse qualification. [P8; `../build/locus.net.xml`]

The [Vishay CRCW0603-HP data sheet](https://www.vishay.com/docs/20043/crcwhpe3.pdf)
gives 0.33 W at 70 C and the same reflow land pattern as the original
CRCW0603. The pulse rating is higher, but the permitted resistance change
after 8000 hours at rated power is 4%, not 2%. Do not increase the design
load. At 0.10 W, R301 has an RMS current
limit of about 0.212 A at 2.2 ohm +1%, before temperature derating. The
SSD1681 reference requires at least 0.05 W, so this part meets the stated
reference requirement. A 0.5 A boost peak does not mean 0.5 A continuous
through R301; the unknown pulse duty remains a bring-up limit. [P14, P15]

### VBUS filter and fuse limits

FB401 is only in the NINA USB VBUS branch. The BQ24074 input does not pass
through it. Murata specifies 120 ohm at 100 MHz, +/-25%, DCR 55 milliohm
maximum initially and 70 milliohm after the listed reliability tests,
2 A through 85 C and 1.1 A at 125 C. Its body is
1.00 +/-0.05 x 0.50 +/-0.05 x 0.50 +/-0.05 mm. The native 0402 pads are
0.59 x 0.64 mm at 0.97 mm centers. Do not treat 120 ohm as DC resistance
or as broadband attenuation. [P7]

Even a conservative 0.5 A steady branch check gives only 27.5 mV and
13.75 mW with initial DCR, or 35 mV and 17.5 mW using the post-test value.
That current is below even the 125 C rated current. The real USB branch
is not the whole-board 3.3 V supply. Retain this bead with high confidence
for that role. Its current ratings still depend on the maker's mounting
conditions; this calculation does not certify a 2 A continuous native
PCB path.

C406 plus C405 is 1.001 uF nominal behind the bead. Using +10% on C406
and +5% on C405 gives 1.10105 uF. At 5.5 V that stores about 16.65 uJ.
Small stored energy does not bound the instantaneous plug-in current.
Murata warns against surge current above the rated value, so plug-in
overshoot, ringing and EMI remain unmeasured risks. This is not a reason
to leave the exact bead MPN undecided. The complete directly connected
VBUS capacitance is 2.002 uF nominal and 2.2021 uF at these tolerance
limits, below the 10 uF project limit.

Keep F100 as the exact 6 V 1206L050YR for non-PD USB. The 0.50 A hold
rating is at 20 C still air. The maker's reference hold currents are
0.42 A at 40 C, 0.35 A at 60 C and 0.25 A at 85 C. A 500 mA BQ setting
is therefore not a guaranteed no-trip operating point in a warm enclosure,
and the NINA branch adds current outside the BQ limit. Firmware must
respect the whole-board source and thermal budget. Do not call this a
500 mA constant-current limiter or a USB surge clamp. [P10]

### Effective capacitance and the rail choices

Keep C101-C103 at 5.56 uF estimated per CL31B106KAHNNNE at 5 V.
The selected CL32B226KAJNNNE output parts give 15.3433 uF each at 3.5 V.
The pair gives about 30.68656 uF, above the 20 uF effective project target.
Nominal output capacitance remains 44 uF. [S14, S18]

Samsung's public Component Library returned the following exact-part
DC-bias curves. The selected parts use the normal packaging suffix; the
base part number selects the electrical curve. The calculations use the
same method as the earlier power selection:
`Cestimate = Cnominal * (1 + bias_percent / 100) * 0.90 * 0.85`.
The 0.85 temperature factor covers X5R to 85 C or X7R to 125 C, as
applicable. Values between curve samples are linearly interpolated.
These are estimates from typical curves, not guaranteed corner or
production-lot minima; aging is not included.

| Part and refs | Check voltage | Typical bias change | Calculated capacitance |
| --- | ---: | ---: | ---: |
| CL10A106KP8NNNC, C201/C501 | 3.3 V | -55.71169% | 3.388 uF each |
| CL10A106KP8NNNC, C201/C501 | 3.5 V | -58.32279% | 3.188 uF each |
| CL10A475KP8NNNC, C401 | 3.3 V | -55.31267% | 1.607 uF |
| CL10A475KP8NNNC, C401 | 3.5 V | -58.05758% | 1.508 uF |
| CL21B105KBFNNNE, display | 3.5 V | -0.42348% | 0.7618 uF |
| CL21B105KBFNNNE, display | 5 V | -2.47484% | 0.7461 uF |
| CL21B105KBFNNNE, display | 17 V | -24.19678% | 0.5799 uF |
| CL21B105KBFNNNE, display | 20.5 V | -31.01845% | 0.5277 uF |
| CL21B105KBFNNNE, display | 25 V | -39.37650% | 0.4638 uF |

The rail check uses 3.5 V because TPS63031 power-save mode can reach
3.498 V. C201 and C501 are local bypass, not the converter output network
and not an isolated 10 uF energy store. Keep them: they meet the existing
10 uF nominal requirement on a low-impedance rail with the unchanged
large output pair. The DAN-F10N manual specifies a supply path below
0.2 ohm; it does not state a 10 uF effective local-capacitor minimum.
At an illustrative 100 mA load, 0.2 ohm adds 20 mV static drop.
Conversely, 3.188 uF alone would lose about 0.314 V in 10 us at 100 mA.
Do not rely on the local part alone to cover an SD burst or a slow
converter response. The residual risk is the actual card and simultaneous
load transient, not a missing supplier approval. [P4; DAN manual below]

C401 is also supported despite its bias loss. The NINA-B3 integration
manual section 3.4.1 explicitly has no strict local bypass-capacitance
requirement; it recommends a short, wide supply connection and says that
local bypass can help. The existing pair of 100 nF capacitors and main
converter capacitors remain. This closes the plain 4.7 uF part choice
without claiming that the nominal 4.7 uF remains at 3.3 V. [P6; NINA
manual below]

The 100 nF parts have 50 V ratings while operating at no more than 5.5 V
in normal use. C104 is at most 110 nF by its nominal tolerance, below
the TPS63031 220 nF control-bypass ceiling. The C0G 1 nF timing and USB
parts avoid Class II bias loss. The Fenghua 1 uF parts meet the recorded
10 V X7R nominal bypass requirements; no exact biased minimum is claimed.
They do not replace the separately checked converter energy-storage
capacitors. [P1-P3; S3-S5]

### Display decision and its limits

Do not claim that C76645 / C2012X7R1H105KT000N proves the exact
C2012X7R1H105K125AB delivery code. The available evidence still does not
close that mapping. Instead, choose the exact stocked Samsung
CL21B105KBFNNNE / C28323 for all nine 1 uF positions.

The maker explicitly lists the E order suffix, 1 uF, 50 V, X7R, 10%,
Mass Production, and dimensions 2.00 +/-0.10 x 1.25 +/-0.10 x
1.25 +/-0.10 mm. Its 1.35 mm maximum height is below the former
TDK 1.45 mm maximum. It has normal nickel-barrier/tin terminations.
It is a two-terminal, non-polarized 0805 part. Keep the existing
`Locus-FR4:C_0805_2012Metric` pads and nets. No footprint change is needed.
C302 uses the already selected Yageo 100 nF part, with the same
0603 two-terminal interface and a 0.90 mm maximum height. [P2, P9]

SSD1681 specifies nominal 1 uF X5R/X7R rail capacitors and a 1 uF X7R
flying capacitor rated at least 25 V. It does not give a numeric
effective-capacitance minimum. Its normal VGH setting reaches 20 V,
with 20.5 V in the regulator table, and VGL follows -VGH. VSH1/VSH2
reach 17 V and VSL reaches -17 V. VCOM can reach a magnitude of about
20 V from VSL plus the -3 V DC offset. [INFERENCE] The connected
charge-pump topology puts approximately the boost voltage across the
flying capacitor, not the full VGH-to-VGL span. Use 20.5 V for the
high-rail check and 25 V as an additional design check, not as an
observed startup peak. [P15]

The Samsung part therefore has a supported voltage, dielectric, package
and nominal-value match, plus about 0.528 uF estimated at the high-rail
check. This is a bounded engineering selection, not proof of ripple or
startup with the actual panel. Its remaining risk is loaded-rail ripple,
startup overshoot and panel waveform demand. Keep 50 V parts and the
existing topology; do not silently downgrade to 10 V 1 uF parts.

### Former Wurth choice - not fitted

This section keeps the earlier maker evidence for comparison. The Murata
choice and rule areas in S17 now control L100.

The maker-authored sheet available from P11 is revision 003.001,
2024-03-12. It was read and its first-page drawing was inspected.
This closes the earlier missing primary PDF evidence under the user's
request to use a public source. It is not a nearby inductor's sheet.

| 74438334015 property | Maker value and condition |
| --- | --- |
| Inductance | 1.5 uH, +/-20%, at 100 kHz and 10 mA |
| DCR | 80 milliohm typical, 96 milliohm maximum, at 20 C |
| Saturation current | 3.9 A typical at 10% inductance drop; 7.1 A typical at 30% drop |
| Performance rated current | 3.3 A for 40 K rise, on IEC 62024-2:2020 Class C test copper, 40 mm wide and 105 um thick |
| Body | 3.0 +/-0.2 x 3.0 +/-0.2 mm; 1.2 mm maximum height |
| Operating limits | -40 to +125 C component temperature; 80 V maximum operating voltage |
| Packaging | 12 mm tape, 8 mm pitch, 1000 parts on 178 mm reel |

The 3.9 A typical 10%-drop point is three times the existing 1.3 A
inductor-selection basis. At 1.3 A, 96 milliohm gives about 0.162 W
of DC copper loss at the stated 20 C DCR. This excludes core loss
and the hot-resistance increase. The 3.3 A test-board result is not
a 3.3 A promise on this PCB. The maker's 2023 PCN changed the rated
current test to the large Class C copper and changed this part's
published number from 2.0 A to 3.3 A, with no form, fit or function
change. Do not confuse this with a new inductor design. [P11, P12]

The recommended pattern has a 3.4 x 3.4 mm outer square and a
0.8 mm central gap. This gives two 1.3 x 3.4 mm pads centered at
X = +/-1.05 mm, which matched the earlier native copper geometry.
For a centered footprint whose pads lie along X, the central strip
is X = -0.40 to +0.40 mm and Y = -1.70 to +1.70 mm.

The drawing labels the strip "Solder Resist" and says "No vias and
traces in restricted area." Apply that rule to tracks on the component
mounting copper layer and to vias that penetrate that area. The sheet
does not state an all-layer routing prohibition and does not explicitly
ban copper pours. [INFERENCE] Excluding a mounting-layer copper pour
from the same strip is a conservative local implementation choice.
There is no evidence here to remove buried or opposite-layer ground
planes. The earlier footprint had one F.Cu keepout for that strip.
It has been replaced by four Murata rule areas. The new L1 and L2 routes
enter through the outer pad edges. Other copper layers are retained.

L301 also remains the exact Coilcraft LPS4018-473MRC. Its published
0.51 A 10%-drop saturation point gives only 2% margin over a 0.5 A
peak basis. Its 0.45 A RMS value uses a 20 C rise and 0.68 A uses
40 C rise. Do not replace those conditions with JLC's simplified
current label. Peak current, sense-resistor duty and temperature remain
real first-board limits; the exact supply identity and land pattern
are already resolved. [P13]

### Primary sources for this decision

- P1: [Fenghua exact 0603B105K100NT page and linked general MLCC specification](https://www.fhcomp.com/zh-cn/product_info/?prod_code=0603B105K100NT). The order key identifies X7R, 1 uF, 10 V, 10%, nickel-barrier termination and tape packaging.
- P2: [Yageo CC0603KRX7R9BB104 maker specification](https://yageogroup.com/download/specsheet/CC0603KRX7R9BB104). Exact 100 nF, 50 V, X7R, 10%, 1608 metric, tin termination.
- P3: [CCTC maker specification DRAAW108N/0, 2025-01-16, hosted by LCSC](https://datasheet.lcsc.com/datasheet/pdf/71a9f8eccc4da164324d4a716182c5e3.pdf?productCode=C376765). Use its part-number key and C0G/0603 tables with the exact JLC identity.
- P4: [Samsung CL10A106KP8NNN product and complete order codes](https://product.samsungsem.com/mlcc/CL10A106KP8NNN.do); [exact-part Component Library](https://weblib.samsungsem.com/mlcc/mlcc-ec.do?partNumber=CL10A106KP8NNN).
- P5: [Yageo CC0603JRNPO9BN330 maker specification](https://yageogroup.com/download/specsheet/CC0603JRNPO9BN330).
- P6: [Samsung CL10A475KP8NNN product and complete order codes](https://product.samsungsem.com/mlcc/CL10A475KP8NNN.do); [exact-part Component Library](https://weblib.samsungsem.com/mlcc/mlcc-ec.do?partNumber=CL10A475KP8NNN).
- P7: [Murata maker reference specification JENF243A-0018AJ-01, hosted by LCSC](https://datasheet.lcsc.com/datasheet/pdf/f85b01b3a1a015a5ec4a9f03876e0063.pdf?productCode=C88970), pages 3-4 and 7-8. Use the PX121 row, not an AG121 bead.
- P8: [UNI-ROYAL SMD-SP-001 V10, 2025-07-28](https://www.uni-royal.cn/en/images/userfile/file/1753752986c56505e6d9ab55c7.pdf), pages 2-6. Order code, dimensions, voltage, power, TCR and jumper-current limits.
- P9: [Samsung CL21B105KBFNNN product and complete order codes](https://product.samsungsem.com/mlcc/CL21B105KBFNNN.do); [exact-part Component Library](https://weblib.samsungsem.com/mlcc/mlcc-ec.do?partNumber=CL21B105KBFNNN); [maker MLCC catalogue hosted by LCSC](https://datasheet.lcsc.com/datasheet/pdf/02336ea48ea44ca18c72517dd3cb7b47.pdf?productCode=C28323), part-number key for normal termination.
- P10: [Littelfuse 1206L maker sheet, 2017-03-22, served by JLC](https://jlcpcb.com/api/file/downloadByFileSystemAccessId/8588909033121701888), ratings, temperature table and ordering key. The sheet is dated evidence, not an assertion that a newer revision was obtained.
- P11: [Wurth 74438334015 maker sheet rev 003.001, 2024-03-12, public PDF copy](https://novapart.co/media/0/D/A/8E1BC7207B3BAAD0.pdf); [original maker URL](https://www.we-online.com/components/products/datasheet/74438334015.pdf). The original direct request returned HTTP 403. A separate [maker sheet rev 002.000, 2020-09-19](https://xonstorage.z8.web.core.windows.net/pdf/wurth_74438334015_apr22_xonlink.pdf) has the same land dimensions and old 2 A thermal figure.
- P12: [Wurth PCN_IndMAPI_20230331, maker notice hosted by DigiKey](https://mm.digikey.com/Volume0/opasdata/d220001/medias/docus/4906/PCN_IndMAPI_20230331.pdf). Exact 74438334015 row: 2.0 A to 3.3 A because of the rated-current test conditions.
- P13: [Coilcraft LPS4018-473 maker page](https://www.coilcraft.com/en-us/products/power/shielded-inductors/ferrite-drum/lps/lps4018/lps4018-473/) and [maker dimension drawing](https://www.coilcraft.com/getattachment/d8b3e874-fe66-42c1-bb23-7d42846deccf/lps4018d.gif?lang=en-US). Current definitions, DCR, suffix and geometry are also preserved in the dated confirmation note.
- P14: [Vishay D/CRCW e3, document 20035, 2026-04-14](https://www.vishay.com/docs/20035/dcrcwe3.pdf), especially the visually inspected page-2 standard/extended table.
- P15: [Solomon Systech SSD1681 rev 0.13, maker document hosted by Adafruit](https://cdn-learn.adafruit.com/assets/assets/000/099/573/original/SSD1681.pdf), pages 5 and 35-38; existing local copy in `../reference/display-154/`.
- [DAN-F10N integration manual R02, 2025-06-18](https://content.u-blox.com/sites/default/files/documents/DAN-F10N_IntegrationManual_UBXDOC-963802114-13252.pdf), section 4.1.1.
- [NINA-B3 integration manual R15, 2025-04-23](https://content.u-blox.com/sites/default/files/NINA-B3_SIM_UBX-17056748.pdf), sections 1.4 and 3.4.1.

The Samsung data were returned by the public
`https://weblib.samsungsem.com/graph/mlccEcMakeGraphJson.do` chart request,
with `graphType=DCBias`, `simulationType=CHAR`, and `paramList` entries
containing the exact base `partsName`, `vdc=0`, and `degC=25`. The maker
page's public session token was used. The returned `DeltaC` series
supplied the percentage values above; the stated test signal was 1 V
at 1 kHz. No account data, supplier contact, order or upload was used.
Native ERC and DRC now pass. See the current assembly decision report.
No physical power, thermal or soldering test was performed.
