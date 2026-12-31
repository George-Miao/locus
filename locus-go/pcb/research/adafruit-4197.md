# Adafruit 4197 display input

Research date: 2026-11-05.

## Result

Use the bare Good Display GDEY0213B74 panel for the case model. Do not use the complete Adafruit breakout as the custom PCB outline. Keep display, MCU, and microSD in that left-to-right order.

The current panel drawing is available. It is saved as [GDEY0213B74.pdf](../reference/adafruit-4197/GDEY0213B74.pdf). The official download still has specification revision 1.0, dated 2021-03-17. The live maker download page lists a file issue date of 2025-11-26. That issue date is not a new mechanical revision. [3]

The linked Adafruit native files are Eagle XML, not KiCad files. They are the latest 2.13 inch EYESPI files in the guide-linked repository. They are not an exact GDEY0213B74 source set. The old panel artwork and some electrical details remain in them. Do not label them as a verified current-panel design. [1][2][4]

No maker procurement BOM is present in the current linked repository tree or guide download list. A 31-record [schematic-derived BOM](../reference/adafruit-4197/schematic-derived-bom.csv) is saved. It is not a maker procurement BOM. [2][4]

## Exact saved sources

All reference files are under `pcb/reference/adafruit-4197/`. [sources.json](../reference/adafruit-4197/sources.json) gives the exact source URL, revision, license statement, byte count, and SHA256 for each source file. It also lists the derived extracts and their input files.

| File | Status |
| --- | --- |
| `Adafruit 2.13in Tri-Color eInk with EYESPI.sch` | Exact upstream native schematic. |
| `Adafruit 2.13in Tri-Color eInk with EYESPI.brd` | Exact upstream native board. Libraries are embedded. |
| `upstream-README.md` | Exact upstream attribution and license statement. |
| `upstream-tree.json` | Exact repository tree response. It has no BOM or `license.txt`. |
| `upstream-schematic-history.json` | Exact maker repository history response. |
| `GDEY0213B74.pdf` | Current official Good Display download. This is the controlling panel source. |
| `GDEY0213B74-seeedsourced.pdf` | Older maker-hosted copy of the same Good Display revision. It is not the controlling source. |
| `SSD1680_Datasheet.pdf` | Solomon Systech product preview, revision 0.14, June 2019. Exact guide-linked PDF. |
| `adafruit-4197-product.html` | Exact product-page response. |
| `adafruit-guide-downloads.md` | Exact maker guide download response. |
| `good-display-specification-page.html` | Exact official panel download-page response. |
| `schematic-derived-bom.csv` | Part records from the native schematic and board. |
| `schematic-derived-circuit.json` | Native part and net extraction. Not a custom electrical design. |
| `derived-mechanical-drawing.png` | Readable raster of official panel PDF page 7. |
| `derived-panel-reference-circuit.png` | Readable raster of official panel PDF page 29. |

The repository snapshot is `bb19790ef2cb5c1c291311f99104a12b05fa0cad`, dated 2024-02-07. The schematic file's last listed change is `0a7707fe9fb1ce9b9fb0f74cb2b1ad2eebef7f2f`, dated 2023-02-21. Both dates precede the product's 2024-08-30 panel change. [1][4]

### License

The upstream README says Creative Commons Attribution, Share-Alike. It does not state a license version. It refers to `license.txt`, but that file is absent from the complete saved source tree. Do not replace this statement with an assumed CC BY-SA 3.0 or 4.0 license. Keep the complete upstream README with redistributed source. The public-domain notice inside a library does not replace the board license. [4]

The Good Display PDF has no stated open reuse license. The SSD1680 PDF retains the Solomon Systech copyright. Public download access does not make these PDFs open hardware source.

## Current product and source match

The product page states these changes: [1]

- 2024-08-30: GDEY0213B74 replaces the discontinued panel. It uses SSD1680 and needs a 16-pixel memory offset.
- 2023-12-28: EYESPI is added. The board size, pinout, and function stay the same.
- 2021-05-09: SSD1680 replaces SSD1675.

The published assembled product envelope is 61.5 x 39.3 x 5.3 mm. That includes a breakout, panel, connectors, and parts. It is not the bare glass size or the custom PCB size. [1]

The native EYESPI design still uses `EINK_24PIN`, device `_213IN`, and package `EINK_213IN_104X212`. Its nominal glass outline is 29.2 x 59.2 mm. Its dashed display outline is 22.92 x 47.76 mm, not the current 23.7046 x 48.55 mm active area. The symbol text still says 104 x 212. Use the current panel PDF for the bezel and aperture. [3][4]

The product's linked C13256-007/ZJY122250-0213BAAMFGN PDF is an older part. It is not used for the case dimensions in this note. [1]

## Bare panel dimensions and keepouts

The dimensions below come from the current official PDF, pages 6 and 7. A readable copy of page 7 is saved. The drawing gives +/-0.2 mm for unspecified tolerances. All units below are mm. [3]

| Item | Nominal or explicit tolerance | Upper limit |
| --- | --- | --- |
| Glass/body, long axis | 59.20 +/-0.20 | 59.40 |
| Glass/body, short axis | 29.20 +/-0.20 | 29.40 |
| Module thickness | 1.00 +/-0.10 | 1.10 |
| Active area, long x short | 48.55 x 23.7046 | 48.75 x 23.9046 under the general tolerance |
| Viewing area, long x short | 49.35 x 24.50 | 49.55 x 24.70 under the general tolerance |
| Border outline, long x short | 50.15 x 25.30 | 50.35 x 25.50 under the general tolerance |
| Straight FPC reach from glass edge to tip | 14.30 +/-0.30 | 14.60 |
| FPC terminal-strip width | 12.50, general tolerance | 12.70 |
| Exposed contact length | 3.66 +/-0.30 | 3.96 |
| Tip thickness, with stiffener | 0.30 +/-0.03 | 0.33 |
| Stiffener length | 6.00 +/-0.50 | 6.50 |
| Contact pitch | 0.50 | Do not apply the general tolerance as a connector pitch choice. |
| Outer contact-center span | 0.50 x 23 = 11.50 | 24 contacts. |
| Contact width | 0.25 | Drawing value. |
| Terminal near-side offset along the short axis | 8.15 +/-0.30 | 8.45 from the glass edge shown in the drawing. |

The active area is not centered on the long glass axis. These are nominal offsets derived from the dimension chains on page 7: [3]

- At the FPC end, glass edge to active area is 7.95.
- At the opposite end, glass edge to active area is 2.70.
- At the short-axis sides, glass edge to active area is about 2.75. The residual at the other side is 2.7454 because the active width has more decimal places than the inset dimensions.
- The long-axis far-side chain is 0.45 + 1.45 + 0.40 + 0.40 = 2.70.
- The near-side long margin is 59.20 - 48.55 - 2.70 = 7.95.
- The short-axis chain is 0.50 + 1.45 + 0.40 + 0.40 = 2.75.

For front-view portrait with the FPC at the bottom, put the active area about 2.70 below the top edge and about 2.75 from the side edge. It ends 7.95 above the bottom glass edge. These are nominal placement values, not a full tolerance stack.

### FPC and support space

The tail exits a short edge. The terminal-strip dimensions do not fully define the root flare or the hatched side tab. Those features are shown, but not fully dimensioned. Do not call 12.70 the maximum width of the complete FPC assembly. A conservative rough reserve can use the full 29.40 glass width through the 14.60 straight-tail region. A smaller root reserve needs a supplier drawing or a measured sample. [3]

Nominal glass plus straight tail is 73.50 long. The independent upper limits give 74.00. A straight tail below the portrait panel is suitable for the present rough layout. It does not need an assumed fold.

The PDF gives no minimum bend radius, repeated-bend rating, or exact rear fold envelope. Do not assign a verified bend radius. Do not crease the tail or bend at the glass bond or stiffener. No numeric connector service space is published.

The maker says not to press the EPD panel and not to touch the IC bond area. It gives no flange, clip, or pocket design. A compliant rear or edge support is an integration choice, not a maker-approved clamp. Keep hard loads away from the active face, tail bond, and IC area. Add assembly clearance to the 59.40 x 29.40 x 1.10 body limit. [3, pages 26 and 37]

### Connector gap

The official panel reference circuit calls P1 only `FPC24PIN(0.5mm)`. The Adafruit EINK1 record also has no connector manufacturer part number. Neither source gives installed height, slot-entry height, insertion depth, latch clearance, or an approved exact mating part. [3][4]

The Adafruit package has 24 signal lands at 0.50 pitch. Each signal land is 0.275 x 1.25. The two support lands are 2.0 x 3.0 after rotation. The extracted total copper envelope is 17.11 x 4.585. This is a land pattern, not a connector body keepout.

X1 is the separate 18-pin EYESPI socket. It is not the panel's 24-pin connector. Do not use its bottom-contact label or its supplier code as the panel connector specification. A custom PCB needs an explicit panel connector choice before its exact Z fit or contact entry can be fixed.

## Display bias circuit

The SSD1680 controller is on the panel. It has booster and regulator control. The host PCB still needs external power parts. The Adafruit circuit uses a switched inductor, a MOSFET, three Schottky diodes, and capacitors to supply the panel bias rails. [3][4][5]

### Parts in the published Adafruit source

| Source references | Quantity | Source value | Source package |
| --- | --- | --- | --- |
| C5, C15, C20, C21 | 4 | 10uF/16V | 0805 |
| C1, C2, C3, C4, C6, C16, C22, C23, C24 | 9 | 1uF/25V | 0603 |
| R1, R2, R3, R5, R6 | 5 | 100K | 0603 |
| R4 | 1 | 0.47 ohm | 0603 |
| D1, D2, D3 | 3 | MBR0540 | SOD-123 |
| L1 | 1 | 10uH | `INDUCTOR_4X4MM_NR401` |
| Q5 | 1 | IRLML0100 | SOT23-3 |
| U1 | 1 | 74LVC245 | TSSOP20 |
| U2 | 1 | AP2127K-3.3 | SOT23-5 |
| U4 | 1 | 23K640-I/SN | SOIC8, 150 mil |
| EINK1 | 1 source record | EINK_24PIN_213IN | Combined old panel/socket package |
| X1 | 1 | EYE_SPI_DISPLAY_FLIP | 18-pin EYESPI socket |
| X2 | 1 | MICROSD | microSD socket |
| JP2 | 1 source record | HEADER-1X13 | Breakout header |

This is a source inventory, not a purchase list. Mounts, fiducials, supply symbols, and artwork are excluded. Capacitor dielectric, tolerance, full MPN, and supplier are generally not given. Q5's value is `IRLML0100`, but its deviceset name is `IRLML2060TRPBF`. Do not treat the deviceset name as a confirmed substitute. U1 also has a generic `74LCX245` deviceset name but a `74LVC245` value. [4]

The largest bias placement is the L1 4 x 4 package artwork. The diode lands are also long. These are exact land-pattern extents from the saved XML, not maximum body dimensions: [4]

| Part or package | Copper extent, x x y |
| --- | --- |
| L1, NR401 package | 4.00 x 3.70; package artwork is 4.00 x 4.00 |
| Each D1-D3, SOD-123 | 5.10 x 1.40 |
| Q5, SOT23-3 | 2.70 x 3.00 |
| Each 0805 capacitor | 3.14 x 1.50 |
| Each 0603 part | 2.775 x 1.00 |

The native files do not give L1's full MPN or height. Do not infer an NR4012 or NR4018 height from `NR401`. The reference does not set a safe maximum height for the complete bias area. Keep a local power-part zone beside the panel connector. Do not use the entire 61.5 x 39.3 breakout as that zone.

### Differences from the current panel reference

The current Good Display reference circuit is on PDF page 29. It gives a generic component list, not an Adafruit procurement BOM. [3]

| Item | Adafruit common source | GDEY0213B74 reference |
| --- | --- | --- |
| Inductor | 10uH, NR401 footprint | 47uH, 500mA; refers to NR3015 |
| Current sense at RESE | 0.47 ohm | 2.2 ohm |
| MOSFET | IRLML0100 value | Si1308EDL |
| Gate pulldown | Not in the extracted GDR net | 1M ohm |
| Diodes | MBR0540 | MBR0530; >=30V, >=500mA, forward voltage <=430mV |
| Pump and input capacitors | 10uF/16V source parts | 4.7uF/25V in the panel drawing |
| Panel pin 4 | VGL/NC with C6, 1uF, to ground | NC; keep open |

The pin 4 difference is explicit. The panel pin table says not to connect NC pins to other NC pins. Do not copy the old C6 connection to the new custom PCB. Pins 1 and 4 must stay open. [3, page 8]

These value differences do not prove that the shipped Adafruit board fails. Adafruit states that it ships this panel. They do show that the published board is not an exact copy of the current panel reference circuit. Resolve the bias values against the intended panel lot before a production electrical design. This research step does not select a new bias circuit.

The custom board must combine the required circuits. It must not stack the complete breakout. SRAM, level shifting, the regulator, headers, and EYESPI are separate functions in the reference. The reference does not require that all of them be copied when the custom MCU can supply the same functions. A later circuit design must make those decisions.

## Portrait and landscape in the required row

Keep the row order unchanged: display at left, MCU in the middle, microSD at right. Keep the microSD slot inside the case.

| Orientation | Maximum glass width x height | Nominal active width x height | Straight tail |
| --- | --- | --- | --- |
| Portrait, tail down | 29.40 x 59.40 | 23.7046 x 48.55 | Adds up to 14.60 below the glass. |
| Landscape | 59.40 x 29.40 | 48.55 x 23.7046 | Exits a left or right short edge. It needs side space or a separately approved fold. |

At a gross width of 65.0, portrait leaves 35.6 for the MCU, SD, gaps, bezel, and walls. Landscape leaves only 5.6 before those items. A straight landscape tail increases the glass-plus-tail width limit to 74.0 before the MCU or SD. A tail on the right can also enter the MCU column. Do not assume that landscape text rotation alone solves this mechanical limit.

Portrait is therefore the useful rough placement for the requested compact row. The case can remain near the long 2.13 inch panel dimension while the bare panel uses the left column. This is a packaging result, not a change to the required layout.

## Source links

[1] [Adafruit product 4197](https://www.adafruit.com/product/4197).

[2] [Adafruit guide downloads](https://learn.adafruit.com/adafruit-2-13-eink-display-breakouts-and-featherwings/downloads).

[3] [Good Display official GDEY0213B74 specification page](https://www.good-display.com/companyfile/635.html) and [exact current maker PDF](https://v4.cecdn.yun300.cn/100001_1909185148/GDEY0213B74.pdf). The page's download resolver is `https://www.good-display.com/comp/xcompanyFile/downloadNew.do?appId=24&fid=809&id=635`.

[4] [Adafruit hardware at the saved commit](https://github.com/adafruit/Adafruit-E-Paper-Display-Breakout-PCBs/tree/bb19790ef2cb5c1c291311f99104a12b05fa0cad). See the exact saved files, tree, and history responses.

[5] [Solomon Systech SSD1680 PDF published in the maker guide](https://cdn-learn.adafruit.com/assets/assets/000/097/631/original/SSD1680_Datasheet.pdf?1607625960).

Work in this step was limited to source downloads, document inspection, image extraction, BOM extraction, and native circuit extraction. No build, lint, test, formatter, or electrical validation was run.
