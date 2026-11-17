# SparkFun NINA-B306 reference inputs

Research date: 2026-11-05. Product: WRL-20854.
Scope: source circuits and package limits. This is not a complete electrical design.

## Source revision and BOM status

- The pinned SparkFun commit is `4046be3599e45afef76b2184f92c2ce70a39dc48`, dated 2023-03-23.
- The native schematic frame says `REV=v10`, designer Alex Brudner. The files use Eagle 9.6.2. The CDN ZIP also says `v10`, but its file hashes differ from the GitHub files. Use the pinned GitHub files as the circuit source. Keep the CDN files as a separate source. [S1]
- The production notes specify four copper layers and a 1.6 mm PCB. The native layer set is `1,2,15,16`. The source board outline is 22.86 x 66.04 mm. These are reference board dimensions, not module dimensions. The product page says 2.30 inches long; the native board and hookup guide give 2.60 inches. [S1, S2]
- No maker procurement BOM was found in the pinned recursive tree, the CDN ZIP, or the product document list. The tree has no BOM, CSV, XLSX, or license file. [S1, S2]
- `schematic-derived-parts.csv` has 61 rows from the schematic and board. It includes test pads and copper jumpers. It is a **derived parts inventory**, not a maker procurement BOM. Internal `PROD_ID` values are not manufacturer order codes. [S1]

The exact files are in `../reference/nina-b306/`. `sources.json` records each URL, revision, license notice, and SHA256. `SHA256SUMS` records the hashes. `packaging-and-circuits.json` records the derived placement and net evidence.

## NINA-B306 body

Use the NINA-B3x6 table, not the NINA-B3x2 table. The module includes its PCB trace antenna. [S3, section 5.3, pages 43-44]

| Item | Nominal | Tolerance or limit |
| --- | --- | --- |
| Module PCB width | 10.00 mm | +0.20/-0.10 mm |
| Module PCB length | 15.00 mm | +0.20/-0.10 mm |
| Module thickness | 2.23 mm | +0.40/-0.20 mm |
| Maximum body, without depanel tabs | 10.20 x 15.20 x 2.63 mm | Does not include solder allowance |
| Depanel residual at marked locations | 0.10 mm | +0.25/-0.10 mm; maximum 0.35 mm |
| Seating plane coplanarity | 0.10 mm | +0.02/-0.10 mm |

Do not add a depanel residual to each axis without using the marked locations in Figure 15. A case reserve can be larger than this body. Label the reserve as clearance, not as the part size.

The open-CPU module uses the Nordic nRF52840, with 1 MB flash and 256 kB RAM. The SparkFun product page's 250 kB value is not the module specification. NINA-B306-01B has no external 32.768 kHz crystal. Do not substitute it for the other variant without a clock and firmware review. [S2, S3 sections 1.3 and 4.2.8]

The maker data sheet UBX-17052099 R15 lists NINA-B306-00B-00 and NINA-B306-01B-00 as Mass Production. The product page's unavailable text is hidden in its HTML. It is not a visible status notice. This corrects the earlier reading of that page. R15 has two dates: 2025-06-03 on page 2 and 2026-02-16 in its revision history. Use the document number and revision to identify it. [S3, S5, S13]

Select maker order code **NINA-B306-00B**, type **NINA-B306-00B-00**,
with JLC **C6127317**. This choice is applied in all three schematic units
and the board. The public record reports 58 parts and permits purchase.
It is not a reservation. Keep the 32.768 kHz crystal variant. [S5, S15]

The older C18202982 record has zero stock and blocks purchase. It is not
selected, so its conflicting lifecycle text does not require a supplier reply.
Do not substitute -01B. See `jlc-smt-confirmation.md` for the current choices. [S14]

## Antenna, ground and case rules

The NINA-B3x6 rules are in the system integration manual, sections 3.3.3.2, pages 38-39. They differ from the B3x2 rules. [S4]

1. Place the module at the center of a host PCB edge. Point the antenna end out from the product.
2. Use a large ground plane. Extend it at least 10 mm on both sides of the module along the PCB edge. Figure 13 also shows a ground extent greater than 10 mm behind the module.
3. Use ground below the module, except for the antenna cutout in Figure 14. The cutout is 8.0 mm across the 10 mm module width and 3.1 mm deep at the antenna end.
4. Keep the four antenna ground pads connected. Do not remove the ground below the entire antenna end.
5. Make the antenna cutout apply to all copper layers. The official u-blox Altium library records the change to a multilayer polygon cutout for NINA-Bx06 on 2020-10-22. [S6]
6. Keep high or large parts, including metal, at least 10 mm from the antenna.
7. Keep the casing at least 10 mm from the antenna. The manual does not limit this rule to the outward XY direction. A close front or rear cover also misses the stated rule.
8. Do not obstruct the outward antenna with nearby objects in the intended use.

[INFERENCE] Treat the battery foil, display metal, microSD shell, USB shell, screws and shielding as metal obstacles. The manual gives no smaller battery-specific clearance. PC and ABS cause less effect than the other plastic type named in the manual, but this is not a waiver of the 10 mm rule. [S4]

### Difference from the SparkFun layout

The native module origin is `(11.23,58.24)` mm, rotation R0. Its nominal body spans X 6.23 to 16.23 mm and Y 50.74 to 65.74 mm. The antenna faces the 66.04 mm board edge. The side ground extents are only about 6.2 and 6.6 mm. [S1]

The SparkFun footprint has an 8.0 x 3.75 mm restrict region at local X -4 to 4 mm and Y 4 to 7.75 mm on the top and bottom layers. It is not the current manufacturer's all-layer 8.0 x 3.1 mm rule. The inner ground polygon spans the board. Do not copy only these two restrict rectangles into a four-layer design. [S1, S4, S6]

The local Locus footprint keeps the larger 8.0 x 3.75 mm area on all four copper layers. Each area blocks tracks, vias, pads and copper pours. This does not correct the PCB edge, metal or case clearance faults.

The FR-4 correction sets zero mask expansion on the local NINA and microSD
pads. Their openings now match their copper size. Copper, pad numbers,
paste and keepouts are unchanged. The USB and fuel-gauge mask changes are
recorded in `power-integration.md` and `jlcpcb-fr4.md`. These are local
manufacturing changes, not unchanged copies of the source mask.

SparkFun states that its board has a maximum radio range of 20-25 feet at high TX power due to its design limits. The long-range module claim is not a range claim for this board or the new Locus board. [S2]

For the rough Locus layout, a middle-row module away from an edge and within 10 mm of the battery, display or case is an explicit RF deviation. It can show rough fit. It does not show compliance with the u-blox layout rules or usable radio range.

## Circuits present in the reference

These blocks are on one source board and share its rails. Their presence is not evidence that parts from three boards can be joined without a new power and signal design. [S1, S2]

| Block | Native parts and circuit |
| --- | --- |
| MCU and radio | U2 NINA-B306, `IC-16760`; 3.3 V VCC and VCC_IO, decoupling, USB, SWD and reset |
| USB device input | J1 `CONN-14122`; 5.1 kohm CC pull-downs R1/R2; U1 DT1042-04SO-7 ESD array; shield jumper; ferrite and capacitors for module VBUS |
| Source selection | Q1 DMG2305UX-7 P-channel MOSFET and D3 BAT60A Schottky diode; the selected rail feeds the regulator through MEAS |
| 3.3 V regulator | U3 XC6222B331MR-G, `VREG-16775`, SOT23-5; 700 mA LDO; input/output capacitors; EN pull-up |
| Cell charger | U4 MCP73831, `IC-09995`, SOT23-5; R10 2.0 kohm sets the maker's 500 mA rate; C9/C10 4.7 uF; charge LED and jumper; J5 single-cell battery input |
| Fuel gauge | U5 MAX17048, `IC-12551`, DFN-8; battery supply and CELL sense; I2C address 0x36; alert to module IO39; QSTRT tied to ground |
| microSD | J4 friction socket, `CONN-13500`; direct 3.3 V SPI signals and card detect; C11 10 uF on the 3.3 V rail |
| Environmental sensor | U7 BME280, I2C 0x76 |
| Motion sensor | U6 ISM330DHCX, I2C 0x6B; interrupt pins to IO21/IO22; Mode 1 only |
| Other support | 2.2 kohm I2C pull-ups and disconnect jumper, Qwiic connector, reset switch, SWD pads, status/power LEDs, WS2812 RGB LED, test pads and header breakouts |

No cell-protection IC or cell-temperature input is shown in this source design. The MCP73831 is not proof of battery pack protection. The native value does not give the full charger order suffix. Select the required charge voltage and options from the actual part data before purchase. The 500 mA charge rate must agree with the selected cell limits. [S1]

The LDO rating is not a verified system current budget. Its dropout and heat limits still apply. The USB connector's contact current rating is not permission to draw that current from a USB source. No USB-PD controller is shown. [S1, S2]

The MAX17048 is a model-based fuel gauge, not a series cell-protection switch or a current-shunt coulomb counter. Its temperature compensation needs host firmware. The saved chip maker sheet is 19-6171 Rev 7, November 2016. [S7]

### Signal assignments to retain or change as one set

These are u-blox module IO names from the source schematic, not a new Arduino pin map. [S1]

| Function | Module IO |
| --- | --- |
| SD data from card, DAT0/SDO | IO48 / QSPI_D1 |
| SD command/data to card | IO50 / QSPI_D0 |
| SD clock | IO52 / QSPI_CLK |
| SD chip select | IO51 / QSPI_CS |
| SD detect | IO37 |
| I2C clock/data | IO42 / IO43 |
| Battery alert | IO39 |
| GNSS-style UART source header TX/RX | IO7 / IO5; header naming is in the source |

SD DAT1 and DAT2 have no signal connection in this reference. This is an SPI circuit, not a proven four-bit SDIO design. The source SD example uses SdFat and a 4 MHz SPI setting. A higher card speed, different card, shared display bus, or new trace layout is not tested here. [S1]

A newly bought NINA module must not be assumed to have the SparkFun Arduino bootloader. The guide describes a bootloader on the shipped development board. Keep a real SWD and reset path for the custom PCB. [S2, S4 section 2.4]

## Internal microSD package and access

The exact source part identity is **SparkFun CONN-13500**, J4, device `MICRO-SD FRICTION`, footprint `MICROSD_TINY`. This is not the push-push part sold as the older Transflash socket. Its maker footprint is the available primary 2D drawing. It gives no manufacturer order code or socket height. [S1]

| Native local geometry | Limits or size |
| --- | --- |
| Shell outline | X -5.65 to 5.65; Y -3.00 to 3.45 mm; 11.30 x 6.45 mm |
| Drawn card outline | X -5.05 to 5.85; Y -11.85 to 3.15 mm; 10.90 x 15.00 mm |
| Main keepout | X -5.588 to 5.588; Y -2.921 to 3.429 mm |
| Card/access keepout | X -5.080 to 5.842; Y -16.510 to -2.921 mm |
| Union bounding envelope | 11.430 x 19.939 mm; not a toleranced socket body |
| Socket body Z | Not specified in the source |
| Exact withdrawal clearance | Not specified by an identified socket maker |

J4 is on the back of the source PCB at `(12.1412,10.8)` mm, rotation MR0. This position is not a requirement for the custom PCB. Keep the slot and the installed card inside the Locus case. Open the case for card service. Do not add an external slot just because the source board has one. [S1]

The SanDisk sheet gives a card size of 14.99 x 10.92 x 1.02 mm. It gives no mechanical tolerance. Do not use the slightly smaller drawn card outline as a maximum card body. [S8, page 2]

[INFERENCE] A straight withdrawal from the native drawing needs about 6.15 mm of card travel to move the inserted leading edge past the shell mouth. The combined shell and full withdrawal sweep is about 21.45 mm long before finger access. The 19.939 mm maker keepout is therefore not proof of full removal access. This is a planning estimate, not a manufacturer ejection specification.

The current SparkFun KiCad generic friction socket uses **CONN-20948**, not CONN-13500. It links a Molex 1050270001 sheet. That link does not prove the old socket identity or footprint compatibility. The Molex page and drawing requests timed out. The saved current library and its history show the different ID. A 3 mm rough height space is an allocation, not an exact part height. [S9]

Missing prerequisite for a final socket footprint and case: a vendor cross-reference and drawing for CONN-13500, or a separately selected socket with its own drawing. Do not mark this item as a known-height production part.

## USB-C package

The native J1 is `USB-C-16P-4LAYER-ISOLATED`, internal CONN-14122. The SparkFun enclosure library maps CONN-14122 to the sold COM-15111 connector. That product now links BSC drawing **A40-00119-C52-12**, revision A, 2015-04-16. [S1, S10, S11]

| Current linked drawing value | Nominal or limit |
| --- | --- |
| Overall plan width | 8.94 mm; 9.14 mm with the drawing's general two-place tolerance |
| Plan depth | 7.35 +/-0.25 mm; maximum 7.60 mm |
| Height above PCB datum | 3.21 +/-0.10 mm; maximum 3.31 mm |
| Front shell width | 8.34 mm, +0.06/-0.02 mm |
| Mouth height | 2.56 +/-0.04 mm |
| Mounting projection below PCB top datum | About 0.90 mm; use the drawing for holes and slots |

Use **9.14 x 7.60 x 3.31 mm** as the current linked connector maximum envelope, then add case and assembly clearance. This is not the USB cable plug or overmould envelope. The drawing does not specify the cable access volume. [S11]

The older SparkFun-linked A40-00119-A52-12 drawing has different height details. Neither source proves the exact historical supplier order code installed on all WRL-20854 boards. Do not call A52 and C52 interchangeable without a pad, shell and mounting review. Do not replace this reference with the old Locus GCT4110 envelope by assumption. [S11]

The native USB library warns that the four-layer isolated variant needs inner-layer clearance around the shield mounting legs. Retain the intended shield net and verify the new PCB's mounting slots and copper clearances. [S1]

## License and use limits

- The schematic PDF and native Creative Commons frame explicitly state **CC BY-SA 4.0**. The pinned NINA README refers to a `LICENSE.md` file that is not present. Preserve the embedded notice and attribution. The official legal text is saved. [S1, S12]
- The later SparkFun KiCad library says **CC BY 4.0**. That is a different source and license. It does not replace the NINA design's CC BY-SA notice. [S9]
- The u-blox documents have copyright and copying/disclosure terms on page 2. They are not CC hardware files. The u-blox Altium README has its own permissive license. [S3, S4, S6]
- Connector drawings, chip sheets and the SanDisk sheet keep their own notices. Do not relicense them as part of the board design.
- This source review used downloads, XML extraction and PDF inspection. The integrated native circuit is described in `schematic-pin-map.md` and `power-integration.md`. Whole-project KiCad checks are in `../../DESIGN.md`, Schematic checks. Board function, antenna performance, cell safety, USB compliance and part interchangeability are not established.

## Primary source index

Exact URLs and hashes for all saved files are in `../reference/nina-b306/sources.json`.

- **S1:** [SparkFun native repository](https://github.com/sparkfun/SparkFun_Thing_Plus_NINA-B306/tree/4046be3599e45afef76b2184f92c2ce70a39dc48), saved under `upstream/`; [CDN native ZIP](https://cdn.sparkfun.com/assets/0/7/0/a/e/SparkFun_Thing_Plus_NINA-B306.zip); [schematic PDF](https://cdn.sparkfun.com/assets/f/1/e/a/a/SparkFun_Thing_Plus_NINA-B306.pdf). Native source hashes: `.sch` `f4414d63cc749d6d6da6b9022855b8eda3b90cc2be8dc161a1cb01928db73ca8`; `.brd` `cdfbfa1845b810db672da0d75493b2223f59ce5bec054f05d429d1490320a6f4`.
- **S2:** [SparkFun product](https://www.sparkfun.com/sparkfun-thing-plus-nina-b306.html) and [hookup guide](https://learn.sparkfun.com/tutorials/sparkfun-thing-plus---nina-b306-hookup-guide/all), saved as `product.html` and `hookup-guide.html`.
- **S3:** [u-blox data sheet UBX-17052099 R15, 2025-06-03](https://content.u-blox.com/sites/default/files/NINA-B3_DataSheet_UBX-17052099.pdf), `NINA-B3_DataSheet_UBX-17052099.pdf`; SHA256 `e036969a27a1cedc5ec945a129fcbb271c256037e4b1e812ecc1127672d57c4c`.
- **S4:** [u-blox integration manual UBX-17056748 R15, 2025-04-23](https://content.u-blox.com/sites/default/files/NINA-B3_SIM_UBX-17056748.pdf), `NINA-B3_SIM_UBX-17056748.pdf`; SHA256 `9087538c5d6fd10ef586a0a42a22dfa19d669ed366e62d844e4d668095df8862`.
- **S5:** [u-blox product status page](https://www.u-blox.com/en/product/nina-b30-series-open-cpu-0), `ublox-product.html`.
- **S6:** [u-blox Altium library README](https://github.com/u-blox/Altium-Designer-Library/blob/55cd21cbce3735bddc8cf85924ea2630e651dae6/README.md), `ublox-Altium-README.md`.
- **S7:** [Maxim MAX17048/MAX17049 sheet served by SparkFun](https://cdn.sparkfun.com/assets/5/2/7/6/6/MAX17048-MAX17049.pdf), `power-MAX17048-MAX17049-SparkFun.pdf`. Direct chip maker power-document requests that failed are recorded in `sources.json`.
- **S8:** [SanDisk Ultra card sheet served by SparkFun](https://cdn.sparkfun.com/assets/4/b/a/d/7/19041-microSD_Card_-_32GB__Class_10__Datasheet.pdf), `card-SanDisk-Ultra-microSD.pdf`, copyright 2023 Western Digital.
- **S9:** [SparkFun KiCad library](https://github.com/sparkfun/SparkFun-KiCad-Libraries/tree/ff1d7db03ac0d7e084147b5361e0cf5aeb1f6c40), selected exact files under `kicad/`, plus saved API history. This is comparison evidence, not a replacement BOM.
- **S10:** [SparkFun enclosure library README](https://github.com/sparkfun/SparkFun_Enclosure_Panel_Library_for_Eagle/blob/02d0437c903293b22ac1bf3e29999d91dd1ee94b/README.md), `panel-library-README.md`.
- **S11:** [SparkFun COM-15111](https://www.sparkfun.com/usb-female-type-c-connector.html), current [BSC C52 drawing](https://cdn.sparkfun.com/assets/8/4/b/7/9/A40-00119-C52-12.pdf), saved as `usb-A40-00119-C52-12.pdf`; SHA256 `ca877ef45723723df2f5aa4b875ead7893e54e3b2c6da3b434729e267266e62f`. The older A52 drawing and USB sheet are also saved.
- **S12:** [CC BY-SA 4.0 legal text](https://creativecommons.org/licenses/by-sa/4.0/legalcode.txt), `CC-BY-SA-4.0-legalcode.txt`.
- **S13:** [Current product-page CSS](https://www.u-blox.com/styles.9d2d270abe7dcc371c2e.css), read 2026-11-11. It sets the product status paragraph's `hidden` class to `display:none`. The current raw product page was also checked. Saved reference files were not changed.
- **S14:** [JLC public C18202982 record](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C18202982), read 2026-11-11. It identifies NINA-B306-00B-00 and returns `stockCount=0`, `canPresaleNumber=0`, and `isBuyComponent=0`. This is not a supplier delivery commitment.
- **S15:** [Selected JLC C6127317 record](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C6127317). It identifies NINA-B306-00B and reports 58 parts with purchase allowed. The maker R15 order-code map supplies the -00B-00 type.

## Later connector engineering decision - 2026-11-10

This section records the source and drawing decision. The native changes are
now applied as stated below. No physical fit, soldering, retention or card-detect
test was performed. Earlier dated findings remain as history.

### J100 - keep C52 and the 1.6 mm board, correct the lands

This J100 decision is historical. On 2026-11-12, GCT USB4105-GF-A replaced
C52. [The new J100 report](j100-replacement.md) controls its footprint and
process. The J501 decision later in this section is unchanged.

**Decision: keep BSC Electronics Co., Ltd. A40-00119-C52-12, purchased as SparkFun COM-15111. Keep the existing board thickness, connector placement, outline and case opening. Correct the native footprint to the C52 drawing.** Confidence is high for the current sales identity and land corrections, and medium for the assembly choice on 1.6 mm FR-4.

- The maker name printed on the controlled drawing is BSC Electronics Co., Ltd. SparkFun's enclosure library explicitly maps CONN-14122 to COM-15111, and the current COM-15111 page links the C52 drawing. CONN-14122 is a SparkFun internal code, not a separate manufacturer's order code. This chain establishes the current purchase choice, not the maker and revision fitted to every historical SparkFun board. [S10, S11]
- The C52 drawing specifies PA9T housing. Its order-code legend specifies black, gold 3 microinch contact plating, RoHS and tape/reel for this code. Do not replace it with A40-00119-A52-12: A denotes LCP, and the older drawing also differs in height. The Bestcreate/BSC website now lists a related USB connector under U06-CF2C5R-009 and refers to A52 in page metadata. That is evidence of the maker family, not a cross-reference proving C52 equivalence. Use the drawing's printed maker identity in the BOM. [S11, E1]
- SparkFun showed COM-15111 in stock at USD 2.95, without a public quantity. LCSC C21928559 identifies the same SparkFun order code but showed out of stock. No exact usable JLC assembly stock record was established for J100. Keep COM-15111 as the purchase identity; a missing JLC stock line is a sourcing/assembly condition, not an electrical reason to redesign the connector. [S11, E2]

The C52 layout says "RECOMMENDED PCB LAYOUT (TOP VIEW), THICKNESS 0.80MM". It does not specify a maximum PCB thickness, a thickness tolerance, or a slot that captures the board edge. The section view is a top-mount connector: its body seats on the PCB surface, while the locating posts and four shell legs enter holes. A 1.6 mm board therefore does not create a body/board interference just because it is thicker than 0.8 mm. The source NINA board also uses a nominal 1.6 mm four-layer stack, although that is not proof of the exact C52 lot used there. [S1, S11]

The thickness recommendation is still meaningful. The drawing shows about 0.90 mm locating-post projection and 0.96 mm shell-leg projection below the seating plane. On a nominal 1.6 mm board the shell legs end about 0.64 mm short of the far surface. They cannot provide the protruding-leg bottom fillet expected from an ordinary through-hole joint. **Keep 1.6 mm, but do not claim maker-qualified retention or a proven pin-in-paste process at that thickness.** Use plated slots and a process that wets the legs from the mounting side and fills the required part of each slot. SparkFun itself distinguishes PTH soldering of the securing legs from SMD soldering of the contacts. Residual risk: solder fill, inspection access and repeated plug-load strength are not established by this drawing review. The C52 drawing permits a 260 C peak for 10 seconds; that is a part limit, not an approved board reflow profile. [S11]

#### J100 maker targets and native changes

All coordinates below are millimetres in the unflipped `Locus-Power:USB-C-16P-4LAYER-ISOLATED` library frame, before the placed footprint's side and rotation transform. Positive Y points toward the connector mouth. Keep the shell-slot centers fixed so the placement and case relationship do not move. Copper sizes are X by Y.

| Feature or pad | Native value before this change | C52 drawing target |
| --- | --- | --- |
| Front left SHLD5 PTH and coincident SHLD6 back copper | Center (-4.320, 5.095), copper 1.00 x 1.60, drill 0.60 x 1.22 | Same center; copper 1.00 x 1.80; SHLD5 plated oval drill 0.60 x 1.40 |
| Front right SHLD8 PTH and coincident SHLD7 back copper | Center (4.320, 5.095), copper 1.00 x 1.60, drill 0.60 x 1.22 | Same center; copper 1.00 x 1.80; SHLD8 plated oval drill 0.60 x 1.40 |
| Rear SHLD1/SHLD3 and SHLD2/SHLD4 | Centers (-4.320, 0.915) and (4.320, 0.915), copper 1.00 x 2.10; SHLD1/SHLD2 drill 0.60 x 1.70 | Keep |
| Both unnumbered NPTH locating holes | Centers (+/-2.890, 1.445), diameter 0.65 | Centers (+/-2.890, 1.415), diameter 0.65 |
| All 12 SMD contact lands | Y center 0.340, Y length 1.00 | Y center 0.350, Y length 1.15 |
| GND and GND2 | X -3.225 and 3.225, width 0.60 | X -3.200 and 3.200, width 0.60 |
| VBUS1 and VBUS2 | X -2.450 and 2.450, width 0.60 | X -2.400 and 2.400, width 0.60 |
| B8, A5, B7, A6, A7, B6, A8, B5 | X -1.750, -1.250, -0.750, -0.250, 0.250, 0.750, 1.250, 1.750; width 0.30 | Keep these X coordinates and widths; apply the common new Y center and length |

The row dimensions are derived directly from the maker's layout: 5.095 - 3.68 = 1.415 for the locators; 5.095 - 4.18 = 0.915 for the rear slots; the contact Y edges are 5.095 - 5.32 = -0.225 and 5.095 - 4.17 = 0.925. Their center is 0.350 and length is 1.15. Keep the existing 1.00 mm shell-pad width; the drawing explicitly dimensions the slot width and copper length, but not this copper width. The changed front oval drill retains a nominal 0.20 mm copper allowance at each end in the 1.80 mm land. [S11]

Keep every existing pad name, net and electrical function. GND/GND2 cover A1/B12 and A12/B1; VBUS1/VBUS2 cover A4/B9 and A9/B4. A5 is CC1, B5 is CC2, A6/B6 are D+, A7/B7 are D-, and A8/B8 are SBU1/SBU2. Do not join the isolated shield to a different net or renumber coincident shield pads.

The slot, locator and contact corrections are applied in the local library
and placed footprint. The four wide GND/VBUS lands use a deliberate FR-4
change: 0.60 x 1.055 mm at local Y 0.3025 mm. This keeps 0.25 mm hole clearance.
The eight narrow contacts retain the drawing's 1.15 mm length at Y 0.35 mm.
The four shell paste polygons are removed. Solder the shell legs by hand
from the mounting side after both reflows. The inner slot keepouts and
one local USB power route are corrected. See `jlcpcb-fr4.md` for dimensions.
No connector was moved and no pad name or net was changed.

### J501 - keep the 15-land layout and select Molex 1051620001

**Decision: keep the present 15-land friction-socket form and placement, but replace the unpurchasable internal CONN-13500 BOM identity with an explicit purchase selection of Molex 1051620001, also written 105162-0001. Use JLC/LCSC C3177046.** Do not change to CONN-20948 or 1050270001. This is a separately evidenced selection for the existing form, not a claim that SparkFun fitted this exact plating suffix in every lot.

The public SparkFun history establishes the footprint lineage. Commit `fae7d554040a143cfce27993fe343faf8e6e755b`, 2018-04-14, added `MICROSD_TINY` and internal CONN-13500 with eight signal lands, detect land 9 and six shell lands. The later recentering retained those unusual land dimensions and positions. It did not add a manufacturer code. [E3]

Molex drawing **SD-105162-001, revision D, 2012-02-23**, sheets 1 and 2, supplies the missing independent maker geometry. Its 1.10 mm signal pitch, right-side detect contact, four side shell lands and two long rear shell lands match the old footprint. In particular, the 2.91 x 0.55 mm rear lands, 1.05 x 2.39 mm left side land, 1.28 mm rear-land gap and 0.72 x 0.78 mm detect land are not the newer 13-land pattern. The order-code table explicitly lists 105162-0001 with 0.76 micrometre minimum gold on the mating contact area; 105162-0101 and 105162-1001 are other plating choices and are not the selected BOM identity. [E4]

Confidence is high for the selected Molex part's pin map, nominal land compatibility and body height. Confidence is medium that this is the historical CONN-13500 maker family, and low for any claim about the exact historical plating suffix or supplier lot. That unresolved history does not prevent using a new, explicitly identified Molex part against its own drawing.

#### Current purchase evidence and limits

- The public JLC C3177046 record identifies MOLEX 1051620001, `stockCount=3155`, `canPresaleNumber=3094`, `isBuyComponent=1`, `componentStatus=yes`, `assemblyMode=smtWeld` and `assemblyProcess=SMT`. These counts are separate fields, not quantities to add, a reservation or an order acceptance. LCSC also lists C3177046 against the exact MPN. [E5]
- DigiKey listed 1051620001 with 40,258 units in stock and 30,000 factory stock, separately. Purchase codes are WM14405CT-ND for cut tape and WM14405TR-ND for tape/reel. It marks the part **Not For New Designs**. Current stock is a usable supply path, but NRND is a real continuity risk; this selection is appropriate to finish this already-routed board, not a promise of long-term replenishment. [E6]
- Molex specifies 0.5 A maximum per contact and 5 V DC maximum. Its current indexed product page specifies 5,000 mating cycles and an open card-detect switch. Do not carry over the 10,000-cycle figure from older generated sheets. [E7]
- The available Molex-generated process sheet specifies reflow maximum 250 C for 3 seconds, two cycles. A later indexed maker-generated sheet repeats this limit. Do not approve a generic 260 C profile from the JLC listing's MSL1 or SMT fields. The actual board assembly profile remains a specific process risk for the parent review. The older sheet also gives inconsistent gold thickness in its description; use the controlled drawing's order-code table for plating. [E8]

The 2024 SparkFun `MICROSD_ATOM` addition is CONN-20948 and has only four shell lands. Its signal row includes the 0.35 mm pin-4 displacement described in `jlc-smt-confirmation.md`. Molex 1050270001 is obsolete and has no valid drop-in claim here. Neither the retail name "microSD socket" nor an eight-contact count authorizes either substitution. [E9]

#### Exact J501 local board land pattern and pin map

This is the target pattern in the current unflipped `Locus-Storage:MICROSD_TINY` library frame. All lands are rectangular SMD copper on F.Cu. Sizes are physical X by Y, after any pad rotation. The current signal row is the datum and does not move. Molex's recommended layout tolerance is +/-0.05 mm. [E4]

| Native pad | Function and retained Locus net | Center X, Y | Copper X by Y |
| --- | --- | --- | --- |
| 1 | DAT2, SD_DAT2 | 3.550, 3.850 | 0.50 x 1.00 |
| 2 | CD/DAT3, SD_CS_N in SPI mode | 2.450, 3.850 | 0.50 x 1.00 |
| 3 | CMD, SD_MOSI | 1.350, 3.850 | 0.50 x 1.00 |
| 4 | VDD, 3V3_PERIPH | 0.250, 3.850 | 0.50 x 1.00 |
| 5 | CLK, SD_SCK | -0.850, 3.850 | 0.50 x 1.00 |
| 6 | VSS, GND | -1.950, 3.850 | 0.50 x 1.00 |
| 7 | DAT0, SD_MISO | -3.050, 3.850 | 0.50 x 1.00 |
| 8 | DAT1, SD_DAT1 | -4.150, 3.850 | 0.50 x 1.00 |
| 9 | DET, SD_DETECT_N | 5.310, 1.170 | 0.72 x 0.78 |
| GND1 | Maker G1, GND | 5.325, -0.100 | 1.05 x 1.08 |
| GND2 | Maker G2, GND | 5.325, -2.710 | 1.05 x 1.20 |
| GND3 | Maker G3, GND | -5.325, -2.140 | 1.05 x 1.20 |
| GND4 | Maker G4, GND | -5.325, 1.045 | 1.05 x 2.39 |
| GND5 | Left rear shell solder land, GND | -2.145, -3.385 | 2.91 x 0.55 |
| GND6 | Right rear shell solder land, GND | 2.045, -3.385 | 2.91 x 0.55 |

Three X corrections are applied: pad 9 is now 5.310 mm, and GND1/GND2 are
5.325 mm. Their former values were 5.350 mm. All other local land values
in this table are retained. The connector position and pin map are unchanged.

The drawing gives 9.60 mm between the inside edges of the left and right shell lands, so the right land center is -5.325 + 1.05/2 + 9.60 + 1.05/2 = 5.325. It gives 1.15 mm from the right edge of pin 1 to the left edge of pin 9, so pin 9's center is 3.55 + 0.50/2 + 1.15 + 0.72/2 = 5.310. The two rear lands have a 1.28 mm gap. These dimensions establish the mapping without guessing from a product photograph. [E4]

The maker drawing labels pin 9 DET and G1-G4 GND, and shows the other two solder lands as parts of the same metal shell. It shows a minimum 0.15 mm unloaded detect gap. The product specification says the card-detect switch is open. **[INFERENCE] With the shell grounded and the existing pull-up, no card means pin 9 open/high; an inserted card closes it to the shell and produces low.** Keep SD_DETECT_N and its pull-up. This is the supported switch interpretation, not a performed insertion test. Card signal pin 2 is DAT3/CS, not the separate mechanical detect pin. [E4, E7, E8]

Keep the under-contact top-layer no-trace area shown by the maker and the existing source keepouts; do not infer from the shell that exposed routing or components are safe underneath it. Mask and paste openings are separate assembly choices; the drawing establishes the copper pattern, not a final stencil.

#### Case fit and implementation boundary

The Molex drawing gives a nominal shell/body envelope of 11.30 x 6.45 x 1.45 mm. Applying its general two-decimal +/-0.15 mm tolerance gives a conservative 11.45 x 6.60 x 1.60 mm body envelope. With the project's separate 0.10 mm solder allowance, use 1.70 mm above the PCB for planning. The full connector length including the signal tails is nominally 7.60 mm; do not mistake that for shell length. There are no PCB locating holes. It is a top-mount, front-entry, push-in/pull-out socket, not a push-push ejector. [E4, E7]

The case now imports the fitted PCB STEP. The socket body space is
12.0 x 7.0 x 1.7 mm, at X=7, Y=-14.8 mm. Its footprint anchor is at
X=7, Y=-15.1 mm in the case frame. The PCB and case shapes are unchanged.
The lower card space intersects R303, R501-R506, C501 and C502.
R101 and R102 also enter the removal path. The old 3 mm socket estimate
does not approve these parts below the card. The loaded seat, removal force
and finger access remain untested. See `3d-integration.md` for measured results.

Applied native changes:

1. J100 keeps its placement, exact part and nets. Its slots, locators, lands,
   inner keepouts and local USB power route are corrected. The board stays 1.6 mm.
2. J501 uses Molex 1051620001 / C3177046. Its 15 land names, nets and placement
   are retained. Only the three small X corrections above are applied.
3. The native symbol, footprint and source notes now state the selected maker,
   body-height limit and supported detect state. The old SparkFun lot remains unidentified.
4. ERC and DRC pass with all severities. Complete exports and pin/net checks
   are recorded in `jlc-smt-confirmation.md`. Physical tests are not done.

### Added decision evidence

- **E1:** [Bestcreate maker website](https://www.bestcreate-elec.com/), which links the BSC domain, and its [related USB-C product page](https://www.bestcreate-elec.com/product/USB-C-Female-Connector.html). The C52 identity and dimensions come from the BSC-controlled drawing in S11, not this related A52 catalogue item.
- **E2:** [LCSC C21928559, SparkFun COM-15111](https://www.lcsc.com/product-detail/C21928559.html). Availability is a read-time observation, not a supply commitment.
- **E3:** [SparkFun original 15-land addition](https://github.com/sparkfun/SparkFun-Eagle-Libraries/commit/fae7d554040a143cfce27993fe343faf8e6e755b) and [later recentering](https://github.com/sparkfun/SparkFun-Eagle-Libraries/commit/d6dc705f8994fb93fc3fe0c066ff4e11590caa8a). These establish CONN-13500/MICROSD_TINY geometry, not a Molex purchase suffix.
- **E4:** [Molex official 1051620001 sales drawing](https://www.molex.com/content/dam/molex/molex-dot-com/products/automated/en-us/salesdrawingpdf/105/105162/1051620001_sd.pdf), SD-105162-001; [accessible copy of the maker drawing](https://www.ftcelectronics.ee/datasheets-c4/1051620001.pdf). Both pages of the revision D mirror were inspected at readable scale. Direct maker downloads timed out; the official drawing was also found in the public search index. The distributor's catalogue description was not used as land-pattern proof.
- **E5:** [JLC public exact-part API](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C3177046) and [LCSC C3177046](https://www.lcsc.com/product-detail/C3177046.html), read 2026-11-10. Ignore the catalogue attribute claiming no extra detect pin: the maker drawing explicitly has pin 9 DET.
- **E6:** [DigiKey 1051620001](https://www.digikey.in/en/products/detail/molex/1051620001/4555282), read 2026-11-10. Exact order codes and NRND status are distributor supply evidence, not dimensional proof.
- **E7:** [Molex current 1051620001 product page](https://www.molex.com/en-us/products/part-detail/1051620001), read through its public search index because direct requests timed out. The indexed specifications include an open detect switch, 1.10 mm pitch, 5,000 cycles, 0.5 A and 5 V DC. A generic "limited information" paragraph is not used as a lifecycle decision.
- **E8:** [Molex-generated product sheet, 2019-09-18, Distrelec mirror](https://media.distrelec.com/Web/Downloads/_t/ds/105162-0001_eng_tds.pdf); [later Molex-generated sheet, TME mirror](https://www.tme.eu/Document/8dc58a9e60020a52f68e1f9917b77bfc/1051620001.pdf). The first was read directly; the second was available in the public search index but direct retrieval was denied. Use these for the stated historical solder-process limit, not current lifecycle or plating claims.
- **E9:** [SparkFun 2024 MICROSD_ATOM/CONN-20948 addition](https://github.com/sparkfun/SparkFun-Eagle-Libraries/commit/b5db239b887d07a9f373383b96a7f5d2c823255c), a different 13-land socket.
