# Kuriosity 1.54 inch display case input

Research date: 2026-11-05.

## Decision

Use a bare panel on the custom native KiCad PCB. Do not stack the 48 x 33 mm Waveshare carrier on this PCB. The carrier is not the glass outline. Keep microSD inside the case. The old [Adafruit 4197 note](adafruit-4197.md) is historical research, not the current display input. This note does not change its source files. [1][2][3]

The Kuriosity listing has a direct Waveshare relation: SKU 13338, a link to the Waveshare Module (B) wiki, an embedded Waveshare size drawing, and a rear photo with the Waveshare logo. Thus, the relation is not based only on pixel count. However, the stocked panel revision is **not verified**. The photo shows carrier `Rev2.1`, not a V2 panel label. The retailer states a 27.6 x 27.6 mm active area and 8 s refresh. These values agree with old product data, not the V2 mechanical drawing. Do not treat carrier Rev2.1 as panel V2. [1][2][4][5]

The Waveshare manual says that a V2 panel has a V2 label. It links separate V1 and V2 PDFs. Its summary table still mixes old dimensions with newer refresh data. Use the revision-specific drawing, not that summary, for the bezel. A V2 label or equivalent supplier confirmation is still needed before the V2 aperture becomes a release dimension. [2][3][4]

## Controlling V2 drawing

The saved [V2 specification](../reference/display-154/1.54inch-e-paper-b-v2-specification.pdf) is revision 1.1, dated 2021-01-11. Page 6 has the maker drawing, revision A1, dated 2019-11-05. A readable, rotated [page 6 image](../reference/display-154/derived-v2-mechanical-p6.png) is saved. It names SSD1681 as the drive IC. [3]

All dimensions below are mm. In the drawing's FRONT VIEW, the glass is **31.80 wide x 37.32 high**, with the IC and FPC at the bottom. The specification table on page 5 lists the same two lengths in the opposite H/V order. The drawing fixes the physical orientation. [3, pp. 5-6]

| Item | Nominal and stated tolerance | Case input |
| --- | --- | --- |
| Glass width, across the FPC exit edge | 31.80 +/-0.20 | Maximum 32.00. |
| Glass height, toward the FPC exit | 37.32 +/-0.20 | Maximum 37.52. |
| Panel thickness | 0.90 +/-0.10 | Maximum 1.00; do not add mounting preload. |
| Active area | 27.00 +/-0.10 square | Not the V1 27.60 square. |
| Active inset, top and right | 2.40 | Drawing values; general tolerance +/-0.20. |
| Active inset, left | 2.40 derived | 31.80 - 27.00 - 2.40. |
| Active inset, bottom at IC/FPC | 7.92 derived | 37.32 - 27.00 - 2.40. |
| FPC root width | 13.40 | Drawn root, not the terminal width. |
| Root right edge to glass right edge, front view | 9.59 | Nominal root left edge is 8.81 from glass left. |
| FPC terminal width | 12.50 +/-0.10 | 24 contacts at 0.50 +/-0.03 pitch. |
| Outer contact-center span | 11.50 +/-0.05 | Do not use this as terminal width. |
| Straight tail reach from glass edge to terminal tip | 14.30 | Bottom view; general tolerance +/-0.20. |
| FPC anchor reference to tip | 15.60 | Different origin from the 14.30 glass-edge reach. |
| Bare FPC thickness | 0.10 +/-0.03 | Keep separate from the stiffener. |
| FPC plus PI stiffener | 0.30 +/-0.03 | PI stiffener is 0.20 thick. |
| PI stiffener length | 6.00 | Do not fold the stiffened connector tip. |
| Exposed contact length | 3.50 +/-0.20 | Front-view terminal detail. |

The drawing has a general +/-0.20 tolerance where no other tolerance is shown. Derived nominal offsets are not independent fit tolerances. The side view shows IC, EC glue, and silicone at the FPC end. Their local rear projection is not separately dimensioned. Do not place a hard support or a component against that bond region. [3, p. 6]

### Orientation for a 48 x 70 mm case

Put the glass in portrait orientation with the IC/FPC end toward +Y. This is a 90 degree turn from the previous tail-at-+X model. The glass is nominally 31.80 along X and 37.32 along Y. Use 32.00 x 37.52 as the maximum glass space, before fit clearance. The nominal 27.00 square active area has its center at **X = 0, Y = -2.76** relative to the glass center. This is away from the IC/FPC edge. Calculation: (2.40 - 7.92) / 2 = -2.76. This offset is valid for the V2 drawing only. [3, p. 6]

The unfolded tail points to +Y. Its nominal straight space is **31.80 mm wide x 51.62 mm high**: 37.32 + 14.30 = 51.62. At the current panel position, the straight tail would enter the GNSS space. The model therefore folds it behind the glass. [3, p. 6; design calculation]

The portrait glass and exposed DAN-F10N leave room for the MCU and internal microSD on the PCB front, below raised glass. The larger battery uses the PCB rear. This is a package layout, not a proved component fit. Glass size alone does not set the glass-to-PCB gap: component height, insulation, IC/bond clearance, connector height, and the tail loop still set that gap. [3, pp. 6, 10, 33; design assumption]

## Tail fold: qualitative zone, no verified radius

The V2 drawing labels a **Bending area** at the FPC root. It does not give a numeric bend radius, a minimum loop diameter, a fold angle, or dimensioned limits for this zone. The 14.30 mm tail length is not a stated bendable length. The 6.00 mm stiffener is a separate terminal feature. [3, p. 6]

The manual's Precautions item 9 says not to bend the FPC toward the front of the screen, not to bend it along the screen's vertical direction, and not to bend it repeatedly or excessively. It recommends fixed wiring. The PDF also forbids pressure on the panel and contact with the IC bonding area. These are handling rules, not a qualified rear-fold geometry. [2, Precautions 9][3, pp. 10, 33]

A **1.1 mm rear-fold radius is an unverified design assumption**. It is not a maker limit or a qualified fit. The current fold space points toward +Y and is 0.275 mm from the GNSS body in CAD. Keep the fold behind the panel, within the marked flexible region, away from the stiffener and bond. Hold it fixed without a sharp crease. The final loop and connector position need the actual panel revision and a maker-approved radius or a physical assembly check. FPC thickness alone does not prove the radius. [2][3; design assumption]

## V1 is not the same aperture

The separately linked [V1 specification](../reference/display-154/1.54inch-e-paper-b-v1-specification.pdf) gives 31.8 x 37.3 x 1.05 mm outline and 27.6 x 27.6 mm active area. Its [page 5 drawing](../reference/display-154/derived-v1-mechanical-p5.png) shows different border and tail details. Its revision history ends with a `2.0` entry but has inconsistent date order; do not infer a current production date from it. The V1 PDF is saved only to document the unresolved revision split. Do not mix its aperture or tail dimensions into the V2 case inputs above. [4, pp. 2, 4-5]

## Schematic scope

The saved [schematic](../reference/display-154/1.54inch_e-Paper_Schematic.pdf) is the exact file linked from the current Module (B) manual. It is titled `1.54inch e-Paper Module`. It contains a 24-pin, 0.5 mm FPC connector, boost parts, TXS0108E level translation, and the carrier supply circuit. It is a carrier reference, not a custom native KiCad design. [2, Resources][6]

Its panel pin labels include VGL at pin 4, VGH at pin 5, PREVGH at pin 21, and PREVGL at pin 23. Those do not match the V2 PDF's pin table, which uses NC, VSH2, VGH, and VGL at those pins. Thus, the old carrier schematic is **not a verified V2 panel circuit**. The native circuit below uses the V2 pin table on page 7 and the SSD1681 maker circuit on page 38. Page 9 of the V2 PDF has an old pin map. Do not copy that page or the old carrier pin-for-pin. [3, pp. 7, 9][6][7, p. 38]

## Saved evidence

All sources are in `pcb/reference/display-154/`. [sources.json](../reference/display-154/sources.json) records source URLs, byte counts, SHA256 hashes, and raster derivation steps. The PDFs, schematic, and pictures are exact downloaded files. The Kuriosity HTML is the rendered browser body, not an exact HTTP response. Static `read` returned HTTP 429; a browser loaded the product and exposed its text, source image URLs, and Waveshare link. [1]

No open reuse license was established for the saved PDFs or product pictures. Keep maker attribution. Public download access is not an open hardware license.

## Sources

1. [Kuriosity product](https://kuriosity.sg/products/e-ink-display-module-1-54-three-colours-200x200), browser capture `kuriosity-product-browser.html`; rear source photo `kuriosity-module-photo-2.jpg` shows Waveshare and carrier Rev2.1.
2. [Waveshare Module (B) manual](https://www.waveshare.com/wiki/1.54inch_e-Paper_Module_(B)_Manual), saved as `waveshare-module-manual.html`. See Version Description, Parameters, Precautions, and Resources.
3. [Waveshare V2 specification](https://files.waveshare.com/upload/9/9e/1.54inch-e-paper-b-v2-specification.pdf), revision 1.1, 2021-01-11. See pages 5-10 and 33.
4. [Waveshare V1 specification](https://files.waveshare.com/upload/9/9e/1.54inch-e-paper-b-specification.pdf), separate V1 resource from the manual. See pages 2, 4-5.
5. [Waveshare module product](https://www.waveshare.com/1.54inch-e-paper-module-b.htm), saved as `waveshare-module-product.html`; [carrier size picture](https://www.waveshare.com/img/devkit/LCD/1.54inch-e-Paper-Module/1.54inch-e-Paper-Module-size.jpg), saved as `1.54inch-e-Paper-Module-size.jpg`.
6. [Manual-linked schematic](https://files.waveshare.com/upload/5/5b/1.54inch_e-Paper_Schematic.pdf), saved as `1.54inch_e-Paper_Schematic.pdf`.

The initial source review covered downloads, browser inspection, PDF inspection, and image extraction. No electrical validation or physical fold test was done. The orientation section now records the current model. The source files and historical Adafruit files were not changed.

## Native V2 panel integration - 2026-11-06

The native panel source is [display.kicad_sch](../kicad/display.kicad_sch).
The local symbols are in [Locus-Display.kicad_sym](../kicad/Locus-Display.kicad_sym).
The electrical target is the **Waveshare 1.54 inch e-Paper B V2 with SSD1681**.
The panel must have a confirmed V2 label or written maker approval before fit.
The retailer does not confirm this revision. V1 is not supported by this circuit.
The case, native PCB, component positions, and holes are unchanged. The selected
connector uses a deeper reserve in the same free space. [3][16]

### Source conflict and circuit basis

The saved V2 PDF has an internal conflict. Its page 7 table and page 6 drawing
give pin 1 NC, pin 4 NC, pin 5 VSH2, pin 20 VSH1, pin 21 VGH, and pin 23 VGL.
Its page 9 circuit has the old HLT_CTL, VGL, VGH, VSH, PREVGH, and PREVGL
labels at those positions. That circuit also shows 68uH. The new
[page 9 source image](../reference/display-154/derived-v2-reference-circuit-p9.png)
makes this conflict visible. It is a 180 dpi render of the saved PDF, not a
new maker revision. The V2 page 7 pin table controls the native connector. [3]

The Solomon Systech SSD1681 maker data resolves the external circuit. Its
page 38 circuit uses the same 24-pin map as the V2 table. Its component table
specifies **47uH**, a **2.2 ohm** sense resistor, three MBR0530 diodes, and
**1uF** rail and flying capacitors. Thus, this sheet uses 47uH, not the 68uH
value from the conflicting Waveshare drawing and not a 22uH value from another
design. The maker requires a review of the values for the panel load. This
reference circuit is a design basis, not a measured result for the retail
panel. [7, p. 38]

### Pin and net contract

All external signals use hierarchical labels. No signal has a global label.
The connector symbol has passive pins because J301 is a physical connector.
It is not a second controller IC. Its pin names are the V2 panel functions.
All control signals use 3.3 V levels. There is no TXS0108E or 5 V input.
The display SPI bus is separate from the SD bus. [3, pp. 7-8][7, pp. 7-10]

| J301 pin | V2 function | Native net or action |
| --- | --- | --- |
| 1 | NC | Explicit no-connect. Keep open. |
| 2 | GDR | EPD_GDR to Q301 gate and R302 10k pull-down. |
| 3 | RESE | EPD_RESE to Q301 source and R301 2.2 ohm sense resistor. |
| 4 | NC | Explicit no-connect. Keep open. |
| 5 | VSH2 | EPD_VSH2 to C304 1uF to GND. |
| 6 | TSCL | Explicit no-connect. No external temperature sensor. |
| 7 | TSDA | Explicit no-connect. No external temperature sensor. |
| 8 | BS1 | GND. Select 4-wire SPI. |
| 9 | BUSY | EPD_BUSY hierarchical output. High means busy. |
| 10 | RES# | EPD_RESET_N hierarchical input. Active low. |
| 11 | D/C# | EPD_DC hierarchical input. High selects data. |
| 12 | CS# | EPD_CS_N hierarchical input. Active low. |
| 13 | SCL | EPD_SCK hierarchical input. |
| 14 | SDA | EPD_MOSI hierarchical input. No read data line is used. |
| 15 | VDDIO | 3V3_PERIPH gated power input. |
| 16 | VCI | 3V3_PERIPH gated power input. C301 and C302 decouple this rail. |
| 17 | VSS | GND hierarchical power input. |
| 18 | VDD | EPD_VDD to C303 1uF to GND. Do not connect to 3.3 V. |
| 19 | VPP | Explicit no-connect. OTP programming is not used. |
| 20 | VSH1 | EPD_VSH1 to C305 1uF to GND. |
| 21 | VGH | EPD_VGH to D301 cathode and C306 1uF to GND. |
| 22 | VSL | EPD_VSL to C307 1uF to GND. |
| 23 | VGL | EPD_VGL to D303 anode and C308 1uF to GND. |
| 24 | VCOM | EPD_VCOM to C309 1uF to GND. |

The controller data says to keep unused VPP open. It also permits unused
TSCL and TSDA to remain open. Do not copy the old page 9 VPP capacitor or
connect the two NC pins together. [7, pp. 7-9, 38]

### Boost topology and selected parts

L301 connects 3V3_PERIPH to EPD_SW. Q301 drain is on EPD_SW. Its source is
on EPD_RESE, above R301. R301 returns to GND. The body diode has its anode at
source pin 2 and its cathode at drain pin 3. Gate pin 1 connects to EPD_GDR.
C310 connects EPD_SW to EPD_FLY. D301 has its anode on EPD_SW and cathode
on EPD_VGH. D302 has its anode on EPD_FLY and cathode on GND. D303 has its
anode on EPD_VGL and cathode on EPD_FLY. This is the SSD1681 maker boost and
negative charge pump, with the maker pin map. [7, p. 38][8, pp. 1-2]

| Reference | Selected MPN | Value and rating | Native footprint |
| --- | --- | --- | --- |
| Q301 | Vishay Si1308EDL-T1-GE3 | N-channel, 30 V; 0.185 ohm maximum at Vgs 2.5 V and Id 0.5 A. | Locus-FR4:SOT-323_SC-70 |
| L301 | Coilcraft LPS4018-473MRC | 47uH, 20%; DCR 0.650 ohm maximum. | Locus-FR4:L_Coilcraft_LPS4018 |
| D301-D303 | onsemi MBR0530T1G | 30 V; 0.5 A average at the stated lead temperature; Vf 0.43 V maximum at 0.5 A. Pin 1 cathode, pin 2 anode. | Locus-FR4:D_SOD-123 |
| R301 | Vishay CRCW06032R20FKEA | 2.2 ohm, 1%; 0.10 W standard rating and 0.125 W extended-operation rating. | Locus-FR4:R_0603_1608Metric |
| R302 | Vishay CRCW060310K0FKEA | 10k, 1%; gate pull-down from the Waveshare reference. | Locus-FR4:R_0603_1608Metric |
| R303 | Vishay CRCW060310K0FKEA | 10k, 1%; RESET_N pull-down. | Locus-FR4:R_0603_1608Metric |
| R304 | Vishay CRCW0603100KFKEA | 100k, 1%; CS_N pull-up to 3V3_PERIPH. | Locus-FR4:R_0603_1608Metric |
| C301, C303-C310 | Samsung CL21B105KBFNNNE / JLC C28323 | 1uF, 10%, 50 V, X7R. C310 is the flying capacitor. | Locus-FR4:C_0805_2012Metric |
| C302 | Yageo CC0603KRX7R9BB104 / JLC C14663 | 100nF, 10%, 50 V, X7R; input bypass. | Locus-FR4:C_0603_1608Metric |

The local FR-4 copies have wider silk lines. Their stock copper pads,
holes and paste geometry are unchanged. See `jlcpcb-fr4.md`.

These order codes are applied in the native schematic and PCB.
The Samsung part removes the unproved TDK ordering-code alias.
The maker's typical DC-bias curve gives about 0.528 uF at 20.5 V after
the 10% tolerance and 15% X7R temperature allowances. At 25 V, it gives
about 0.464 uF. These are estimates, not guaranteed minima or measured rails.
The SSD1681 reference uses nominal 1 uF parts and gives no effective minimum.
Check rail start-up, ripple, overshoot and display operation on the first board.
At its full 0.10 W rating, R301 has a 0.212 A RMS bound with its 1% tolerance.
Do not treat the switch's 0.5 A peak basis as continuous resistor current.
See `power-integration.md`, Later engineering decision, for the curves and sources.

R303 holds RESET_N low while the MCU pins are high-Z. R304 holds CS_N high
when the display rail is on but the MCU has not started the display. Both
resistors use the switched display circuit. Keep the MCU pins high-Z, with
no pull-up, while that rail is off.

The Si1304BDL in the SSD1681 table is not a current procurement choice.
Vishay PCN SIL-0632014 terminated it and names Si1308EDL-T1-GE3 as the
replacement. The Waveshare page 9 circuit also names Si1308EDL. The selected
part has a 1.5 V maximum gate threshold, not the SSD1681 table's 1.3 V limit.
The selection uses its specified 0.185 ohm maximum on-resistance at 2.5 V gate
drive, not the threshold as proof of conduction. The replacement keeps the
same G1, S2, D3 pin order and SC-70 package. [3, p. 9][7, p. 38][8][9]

The inductor has 0.51 A saturation current at a 10% inductance drop. Its
0.68 A RMS figure uses a 40 C rise. At a 20 C rise, the figure is 0.45 A.
The saturation margin above 0.5 A is small. Check the peak current and
temperature on the built circuit. Its body is 4.0 x 4.0 mm and less than
1.8 mm high. [10]

The 50 V X7R rail and flying capacitors exceed the maker's 25 V reference
rating. The 1uF values are nominal. DC bias reduces the effective capacitance.
Review the exact capacitor curves and rail ripple before a production release.
Do not replace these capacitors with low-voltage 1uF parts. [7, p. 38][12][13]

Keep the boost loop short. Place L301, Q301, D301-D303, and C310 together.
Keep EPD_SW and EPD_FLY copper areas small. Return R301 and the rail capacitors
to panel VSS with short paths. Keep SPI away from the boost loop. Keep control
IO low or high-impedance before 3V3_PERIPH turns off. Hold reset low until
the supply is stable. This prevents a live MCU signal from powering an unpowered
panel through an IO pin.

C303 sits at (99.15, 112.90) mm on the solder-tail side of J301.
The front trace from J301.18 to C303.1 is 4.25 mm. Its 2.56 mm front
return goes from C303.2 to the adjacent VSS pin J301.17. Neither trace
changes copper layers. C301, the separate 3V3_PERIPH input capacitor,
sits beside C302 at (111.94, 108.02) mm. It does not share the VDD net.

### Integration source references

7. [Solomon Systech SSD1681 rev 0.13](https://cdn-learn.adafruit.com/assets/assets/000/099/573/original/SSD1681.pdf), June 2019, maker document hosted by Adafruit. The approved [local PDF](../reference/display-154/SSD1681.pdf) is exact. See pin rules on pp. 7-9 and Figure 12-1 and Table 12-1 on p. 38.
8. [Vishay Si1308EDL, document 63399](https://www.vishay.com/docs/63399/si1308edl.pdf), rev C, 2014-10-06. See pin map, ordering code, and on-resistance on pp. 1-2.
9. [Vishay PCN SIL-0632014](https://mm.digikey.com/Volume0/opasdata/d220001/medias/docus/24/SIL-0632014.pdf), maker notice hosted by DigiKey. See the last-buy dates and Si1304BDL replacement on pp. 1-2.
10. [Coilcraft LPS4018, document 435](https://www.coilcraft.com/pdfs/lps4018.pdf), 2022-02-23. See the 47uH row, current definitions, ordering suffix, and package drawing.
11. [onsemi MBR0530T1 data sheet](https://www.onsemi.com/download/data-sheet/pdf/mbr0530t1-d.pdf), rev 9, October 2024. See ratings on p. 2 and SOD-123 pin order on p. 4.
12. [TDK C2012X7R1H105K125AB](https://product.tdk.com/en/search/capacitor/ceramic/mlcc/info?part_no=C2012X7R1H105K125AB), exact maker product page. The product table gives 1uF, 50 V, X7R, 0805, and production status.
13. [TDK C1608X7R1H104K080AA](https://product.tdk.com/en/search/capacitor/ceramic/mlcc/info?part_no=C1608X7R1H104K080AA), exact maker product page. This is the 100nF, 50 V, X7R, 0603 input bypass.
14. [Vishay D/CRCW e3, document 20035](https://www.vishay.com/docs/20035/dcrcwe3.pdf), 2026-04-14. See ratings on pp. 1-2, part code rules on p. 3, and 0603 land pattern on p. 11.
15. [KiCad library license](https://www.kicad.org/libraries/license/). The stock C, R, L, and Schottky graphics and the BSS138 MOSFET graphics are from the installed KiCad libraries. They use CC BY-SA 4.0 with the KiCad design exception. The local MOSFET symbol changes the part name, data link, and part properties. It keeps the pin numbers and graphics.

The maker documents have no established open hardware reuse license. Keep
maker attribution. The native layout is new; it does not copy the old carrier
page or its level-shift circuit. Whole-project native KiCad checks and exports
are complete. See `../../DESIGN.md`, Schematic checks. No physical panel test
was done.

### Selected FPC connector

J301 is the fitted **Hirose FH12-24S-0.5SH(55)**, with the local
`Locus-Display:FH12-24S-0.5SH_Compact` footprint. It keeps the stock copper
land pattern and uses a compact courtyard.
Its two mounting lands use pad MP and connect to GND. The 24 signal pins
keep the V2 panel function names. It is included in the PCB transfer data and part BOM.

The copper lands match the Hirose drawing. Use a flat 0.15 mm electropolished
stencil with 0.25 x 1.30 mm signal openings. Each opening has 0.04875 mm3
nominal paste volume, equal to the Hirose reference. The aperture gap is
0.25 mm and its area ratio is 0.699. The two mounting openings are unchanged.
The PCB and local library use a -0.0325 mm paste margin and a 0.025 ratio
on each signal pad. KiCad produces a 0.25 mm width and retains the 1.30 mm
length. Copper, mask and part position are unchanged. Do not apply the
old 0.12 mm process or automatic aperture changes. Paste transfer still
needs a first-board test. See `jlc-smt-confirmation.md`.

The former 6.0 mm depth estimate was too small for the 6.4 mm connector.
The model now reserves **18.5 x 6.8 x 2.4 mm**, at the same center and height.
The 6.8 mm depth gives 0.2 mm at each end of the nominal body.
CAD checks show no unintended intersection. The reserve clears the MCU
by 0.6658 mm, SD socket space by 0.4158 mm, and glass by 0.8 mm.
All 17 other modeled bodies keep their volume and bounds.
The case solids, PCB profile, holes, and component positions are unchanged.
These checks do not prove FPC mating, latch access, or panel fit. [16]

In the V2 drawing's FRONT VIEW, with the panel above and the tail pointing
down, exposed fingers are on the front-view face. Pin 1 is at the left and
pin 24 is at the right. The opposite BOTTOM VIEW shows the PI stiffener.
The final rear fold must put the exposed fingers against the selected
connector contacts. The drawing does not prove the face after the planned
fold, or prove the retailer's unknown revision. [3, p. 6]

| Candidate | Maker facts | Decision |
| --- | --- | --- |
| Hirose FH12-24S-0.5SH(55) | Bottom contact; 24 pins, 0.5 mm pitch, 0.3 mm FPC; 16.1 x 6.4 x 2.0 mm. | Selected with a 6.8 mm CAD depth reserve. Check the actual tail and latch before assembly. |
| JUSHUO AFC07-S24FCA-00 | Lower contact; 24 pins, 0.5 mm pitch; 0.30 +/-0.03 mm FPC; 3.0 mm minimum contact length; 6.0 mm stiffener. Width is 17.60 mm at the latch and height is 2.00 mm. | Nominal tail thickness and contact length match. The maker's section shows 6.45 mm extended depth. The recommended FPC width is 12.50 +/-0.05 mm, not the V2 12.50 +/-0.10 mm. Neither full depth nor full tail-width tolerance is approved. |
| Hirose FH34SRJ-24S-0.5SH(50) | Top and bottom contacts; 14.0 x 3.8 x 1.0 mm; 0.30 +/-0.03 mm FPC. | Body size fits, but the maker's recommended tip has 1.5 +/-0.3 mm exposed contacts and 2.5 +/-0.3 mm stiffener. V2 has 3.50 +/-0.20 mm contacts and 6.00 mm stiffener. Do not assume that longer features are permitted. |

These are maker-drawing facts, not retailer connector attributes. [16-20]
For JUSHUO, PCB component-side view with solder tails at the top and the
insertion edge at the bottom puts pin 1 at the left. Its recommended FPC
view, with exposed fingers facing the viewer and the insertion tip at the
top, puts pin 1 at the right. A 180 degree turn of the V2 front-view tail
gives that pin order, but contact-face and fold fit still need approval.
[17][18, p. 2]

The installed JUSHUO footprint is also not a qualified substitute. Its
signal lands are 0.30 x 1.30 mm, but the maker drawing gives 0.30 x 1.20 mm.
Its mounting lands are 2.00 x 3.00 mm, but the maker gives 2.20 x 3.30 mm.
Its courtyard is 18.60 x 6.90 mm. The footprint is named
`Connector_FFC-FPC:Jushuo_AFC07-S24FCA-00_1x24-1MP_P0.50_Horizontal`.
Presence in a library does not approve its fit or land pattern. [17][18]

**First-build fit check:** inspect the actual V2 terminal's
12.40-12.60 mm width range, 0.27-0.33 mm thickness, 3.30-3.70 mm exposed
contacts, and 6.00 mm stiffener against the connector drawing.
Check pin 1 and bottom-contact mating after the rear fold. Lift the glass
for latch service. The maker product page does not give open-actuator depth
or entry height. Its separate catalog request returned HTTP 403.
Do not derive these missing dimensions from the 6.4 mm closed body value.
The connector choice is retained. Physical mating is not tested.
The 48 x 70 mm case is not enlarged.

16. [Hirose FH12-24S-0.5SH(55), exact product page](https://www.hirose.com/en/product/p/CL0586-0521-0-55). Detailed Specifications gives the 16.1 x 6.4 x 2.0 mm envelope, bottom contacts, and 0.3 mm FPC.
17. [JUSHUO AFC07 manufacturer drawing](https://datasheet.lcsc.com/datasheet/pdf/234a2ea6fb642990c9e9d4be320879ff.pdf?productCode=C262567), rev A, 2011-09-16, maker document hosted by LCSC. See the 24-pin dimensional row, section A-A, ordering key, and recommended FPC geometry.
18. [JUSHUO AFC07-S**FCA-00 approval package](https://file1.huaqiu.com/web3/M00/68/C0/wKgZPGpGTsaAAwnRADeHTKhP3nk441.pdf), maker document hosted by Huaqiang. The drawing is on PDF p. 2. See mechanical specification 4.2.1 on PDF p. 5.
19. [Hirose FH34SRJ-24S-0.5SH(50), exact product page](https://www.hirose.com/en/product/p/CL0580-1255-6-50).
20. [Hirose FH34 maker catalog, March 2025](https://datasheet.lcsc.com/datasheet/pdf/e67503ea6682e06a9f36ba78ec11707c.pdf?productCode=C27322232), maker document hosted by LCSC. See pp. 4, 6, 8-9. The [official catalog link](https://www.hirose.com/product/download/?distributor=mouser&lang=en&num=FH34SRJ-24S-0.5SH%2899%29&type=catalogue) returned HTTP 403.
21. [Vishay Si1304BDL, document 73480](https://www.vishay.com/docs/73480/si1304bd.pdf), rev D, 2011-10-10. Historical reference part only. It is not fitted. Its pin map and ratings were read with the termination notice in source 9.

### Source archive limits for this integration

The existing maker files and `sources.json` were not changed. The new
`derived-v2-reference-circuit-p9.png` has 312145 bytes and SHA256
`5df45e88e070f33cbfddd3a9ab602398c3a7e45097f5628e09d1584551a534f8`.
It was made with Poppler `pdftoppm`, page 9 only, PNG, 180 dpi.

The new online maker documents above were read for this integration.
The user approved the exact SSD1681 PDF download. Its SHA256 is
`1dc0896b036a32f4d492ebbd7bd2747cb5db0085b58bc347765d2bb612e30f5a`.
The new [integration source record](../reference/display-154/integration-sources.json)
records its URL and revision. Other new PDF and HTML copies are not archived.
Their download approval remains separate. No denied download was routed
through another tool. Direct TDK product-page and characterization-PDF requests
returned HTTP 403; primary indexed product tables supplied the rated part data.
No DC-bias plot from those PDFs was claimed as an inspected result.
