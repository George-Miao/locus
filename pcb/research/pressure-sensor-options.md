# Pressure sensor replacement for U7

## Result

Use **STMicroelectronics LPS25HBTR** for the Locus bare PCB trial. Connect both supply pins to the existing 3.3 V rail. Use the existing I2C bus and 4.7 kohm pull-ups. Connect SA0 to GND for the **7-bit address 0x5c**. Leave the INT_DRDY output unconnected. Do not connect it to GND. ST lists this exact order code as Active and In stock in its own eStore. [S1, S3]

The package has separate contacts and pressure openings on its outer face. It does not need the BMP581 shared mask opening under the pressure port. ST gives per-land solder-mask rules in TN1198. However, a direct centered copy of those rules gives only a 0.045 mm mask web at each corner. The trial layout below moves the land centers outward. It gives separate openings with a nominal minimum mask web of 0.100 mm. **The land-center change is an engineering choice for this trial, not an ST-qualified land pattern. Supplier approval is still absent.** [S1, S2, D1]

This note selects a part and gives the source and routed-board interface. It does not approve production, place an order, reserve stock, or prove pressure performance in the enclosure. No firmware driver is needed for this bare PCB trial. The parent owns source changes, routed-board changes, mechanical changes, and checks.

## Evidence and document versions

All electrical and package facts below come from manufacturer-authored documents. Distributor pages are used only as document mirrors or procurement evidence. Page references use the page numbers printed in the documents.

| ID | Primary document or first-party page | Version and useful locations |
| --- | --- | --- |
| S1 | ST, LPS25HB datasheet, [official PDF][st-data]; [accessible copy of the ST PDF][st-data-mirror] | **DocID027112 Rev 4**, August 2016; revision date **16-Aug-2016**, Table 26, p49. Figure 2, bottom-view numbering, p7; Table 2, pin functions, p8; Tables 3-5, performance and supplies, pp9-10; Figure 12, top-view electrical connections, p22; soldering information, p23; I2C and address, pp24-25; Figure 22 and Table 24, package dimensions, p46; Figure 24, tape orientation, p47. |
| S2 | ST, TN1198, Surface mount guidelines for MEMS sensors in HLGA packages, [official document][st-tn]; [accessible copy of the ST PDF][st-tn-mirror] | **DocID027255 Rev 1**, **05-Dec-2014**, 10 pages. No traces or vias below the sensor, p3; Figure 1 and land/mask formulas, pp4-5; stencil rules, p6; process rules, p7; MSL3 qualification, p8. S1 p23 directs the reader to TN1198. |
| S3 | [ST eStore, LPS25HBTR][st-buy] | First-party purchase page observed during this research. It says **Active**, **In stock**, and gives unit-quantity price bands and tape-and-reel packing. It also warns of shipping delays. No inventory quantity or delivery commitment is supplied. |
| T1 | TE Connectivity, MS5611-01BA03 datasheet, [official document delivery][te-data]; [accessible copy of the TE PDF][te-data-mirror] | **06/2017**, 22 pages; accessible file name **ENG_DS_MS5611-01BA03_B3.pdf**. The printed document does not show a separate revision number. Supplies, p3; pressure errors, p4; interface select, p6; I2C address select, p7; Figure 17, application circuit, p14; pin table and Figure 18, package outline, p15; recommended bottom-side PCB layout, p16; assembly and decoupling, p17; exact order code, p22. |
| T2 | [TE product page, MS561101BA03-50][te-buy] | First-party page says **Active**. Its direct purchase table says **Out of Stock**, minimum order 3,600 and multiple 3,600. This establishes the exact orderable part, but not immediate direct availability. |

The original PDFs available to the integration owner are `/tmp/locus-lps25hb-rev4.pdf` and `/tmp/locus-tn1198-rev1.pdf`. These are temporary research copies, not new repository deliverables. ST's official PDF URLs timed out during direct reads. The accessible copies retain the ST document IDs, revisions, and figures listed above. ST also hosts a [technical-support discussion][st-support] that distinguishes the package contact drawing from a recommended PCB land pattern. Do not use the package pad dimensions as the finished PCB land dimensions. [S1, S2]

## Comparison of two serious choices

| Item | LPS25HBTR - selected | MS561101BA03-50 - alternative |
| --- | --- | --- |
| Manufacturer | STMicroelectronics | TE Connectivity / Measurement Specialties |
| Package | HLGA-10L, nominal 2.5 x 2.5 mm; body maximum 2.6 x 2.6 mm; 0.76 mm typical and 0.8 mm maximum height. Contacts 0.30 x 0.45 mm, with +/-0.05 mm size tolerance. [S1, Figure 22 and Table 24, p46] | Eight-contact package, nominal 5.0 x 3.0 x 1.0 mm. Metal cap with pressure opening on the outer face. [T1, p1 and Figure 18, p15] |
| Supply | VDD 1.7-3.6 V. Vdd_IO 1.7 V to VDD + 0.1 V. Both can use 3.3 V. [S1, Table 4, p10] | VDD 1.8-3.6 V. Uses the same supply for its digital interface. 3.3 V is in range. [T1, pp3, 5] |
| I2C selection | CS high, tied to Vdd_IO. SA0 low selects 0x5c; high selects 0x5d. [S1, pp22, 24-25] | PS high selects I2C. CSB selects the address and must not float. Its complement is the least significant address bit: CSB low selects 0x77; CSB high selects 0x76. [T1, pp6-7, 12] |
| Decoupling | At least the local 100 nF VDD capacitor shown in Figure 12. An additional 4.7 uF on VDD is optional. [S1, p22] | Local 100 nF ceramic capacitor from VDD to GND, as near the VDD pin as possible. [T1, pp3, 17] |
| Pressure range | 260-1260 hPa. Typical relative accuracy +/-0.1 hPa at 25 C and 800-1100 hPa. Typical RMS noise 0.03 hPa without filtering, 0.01 hPa with filtering. These typical specifications are not guaranteed limits. [S1, Table 3 and notes, pp9-10] | 10-1200 mbar extended range; 450-1100 mbar full-accuracy range. No-autozero total error at 25 C and 700-1100 mbar is +/-1.5 mbar. RMS resolution at OSR4096 is typically 0.012 mbar. [T1, p4] |
| PCB and mask evidence | S1 refers to S2, which gives separate NSMD openings, explicit land/mask size formulas, a surface-copper keepout, and stencil rules. The selected outward offsets are not manufacturer-qualified. [S1 p23; S2 pp3-6; D1] | Manufacturer supplies a bottom-side PCB layout with a central reserved area and says not to route tracks between pads. All contacts must be soldered. The sheet points to AN808 for soldering issues; it does not give a complete mask/stencil process in the cited layout page. [T1, pp16-17] |
| Pressure-port installation | Outer package face points away from the PCB. With U7 on B.Cu, this face points toward the pack, not through the PCB. Keep the air path open. [S1, description p1 and Figure 22 p46; D2] | Outer cap face also points away from the PCB. Keep its pressure opening free of particles. Use no-clean paste; the manufacturer warns that cleaning can damage the sensor. [T1, Figure 18 p15 and p17] |
| Procurement evidence | Exact order code in S1 Table 1, p1; ST direct purchase page says Active and In stock. No stock reservation made. [S3] | Exact order code **MS561101BA03-50**, tape and reel, in T1 p22. TE's direct page says Active but Out of Stock. Supplier search results reported stock, but direct supplier product reads returned HTTP 403; no live supplier quantity is treated as verified here. [T2] |
| Reason for choice | Small size, same supply and bus, first-party stock evidence, and a clear manufacturer mask/stencil basis. | Electrically suitable and less compact. It needs a larger placement and routing change. Direct stock and complete mask/stencil approval were not established. |

The TE part remains a serious electrical alternative, but it is not a drop-in footprint. In particular, its pin 1 is VDD and its clock pin is 8. Do not use a guessed eight-pad pressure-sensor pin map. Its p15 table gives pin 1 VDD, pin 2 PS, pin 3 GND, pin 4 CSB, pin 5 an internal connection, pin 6 SDO, pin 7 SDI/SDA, and pin 8 SCLK. Keep pin 5 out of the external circuit and leave SDO unused in I2C mode. The package drawing distinguishes top and bottom contact views. A top-view CAD layout must mirror the bottom contact view. [T1, pp6-7, 15]

TE's maximum soldering temperature is 250 C for 40 seconds maximum. It is not safe to apply another part's reflow limit to it. TE also states that the pressure offset needs time to recover after reflow. These are assembly differences, not reasons to add a firmware task to the present bare PCB trial. [T1, pp3-4, 17]

## Selected electrical interface

Use this physical pin map in both the TSX part and the routed KiCad footprint. The pin names are the physical functions; an unused output is not a reserved pin. [S1, Figure 2 p7 and Table 2 p8]

| Physical pin | Function | Trial connection |
| --- | --- | --- |
| 1 | Vdd_IO | Existing 3.3 V rail |
| 2 | SCL/SPC | Existing I2C SCL |
| 3 | Reserved | GND, as required by ST |
| 4 | SDA/SDI/SDO | Existing I2C SDA |
| 5 | SDO/SA0 | GND, for address 0x5c |
| 6 | CS | 3.3 V / Vdd_IO, to enable I2C |
| 7 | INT_DRDY | Leave unconnected; keep the physical name INT_DRDY |
| 8 | GND | GND |
| 9 | GND | GND |
| 10 | VDD | Existing 3.3 V rail |

Keep C88 and C89 as the existing 100 nF, 3.3 V-to-GND capacitors. Put the VDD capacitor next to pin 10. The second capacitor can serve Vdd_IO at pin 1. ST requires the local VDD capacitor, not a new 4.7 uF capacitor for every application. Both supply and ground sets must be present together. Connect CS to the same Vdd_IO rail, not to a separate logic rail. [S1, p22]

Retain the shared 4.7 kohm pull-ups to 3.3 V. ST requires pull-ups to Vdd_IO and supports standard and 400 kHz fast I2C. This establishes voltage and protocol compatibility; it does not prove the whole board's bus capacitance or rise time. The address change is from the former BMP581 address to 0x5c. Do not retain the BMP581 register map or claim firmware sampling support. A later powered trial can read WHO_AM_I register 0x0f, whose value is 0xbd, but no such trial was performed in this research. [S1, pp24-25, 34]

## Contact numbering and orientation

S1 Figure 2 on p7 is a **bottom view**. In its drawn orientation, the rows are:

```text
           1   2
        10       3
         9       4
         8       5
           7   6
```

The mechanical bottom view in Figure 22 is rotated 90 degrees relative to this logical drawing. Figure 12 is a top-view circuit drawing in another drawn orientation. Use the pin-1 marker and the contact numbers to join the drawings; do not copy one drawing's angle into the other. The 0.6 mm pitch, 0.92 mm radial contact-center offset, and 0.30 x 0.45 mm contact sizes come from the numeric mechanical drawing, not from pixel measurement. [S1, Figures 2, 12, 22]

The following table uses one explicit **top-view, +X right, +Y up** convention. The origin is the package center. It is the source footprint convention before rotation or backside placement. The selected trial land centers use the same numbering and tangential locations as the package contacts, with a 0.125 mm outward radial shift. Dimensions are in mm. [S1, Figures 2 and 22; D1]

| Pin | Package contact center X,Y | Selected PCB land center X,Y | Land size X x Y |
| --- | --- | --- | --- |
| 1 | +0.300, +0.920 | +0.300, +1.045 | 0.400 x 0.550 |
| 2 | -0.300, +0.920 | -0.300, +1.045 | 0.400 x 0.550 |
| 3 | -0.920, +0.600 | -1.045, +0.600 | 0.550 x 0.400 |
| 4 | -0.920, 0.000 | -1.045, 0.000 | 0.550 x 0.400 |
| 5 | -0.920, -0.600 | -1.045, -0.600 | 0.550 x 0.400 |
| 6 | -0.300, -0.920 | -0.300, -1.045 | 0.400 x 0.550 |
| 7 | +0.300, -0.920 | +0.300, -1.045 | 0.400 x 0.550 |
| 8 | +0.920, -0.600 | +1.045, -0.600 | 0.550 x 0.400 |
| 9 | +0.920, 0.000 | +1.045, 0.000 | 0.550 x 0.400 |
| 10 | +0.920, +0.600 | +1.045, +0.600 | 0.550 x 0.400 |

For a KiCad top-view footprint with +Y down, negate Y once. Backside placement then uses KiCad's normal layer and mirror transform. Do not apply another manual left-right mirror to the numbered lands. The board underside view is not the source top view.

**The separate package pin-1 indicator is not contact 1.** Do not give that indicator a solder land or connect it to a net. Contact 1 remains connected to Vdd_IO. ST explicitly says to leave the indicator unconnected. [S1, p23; S2, p4]

## Manufacturer assembly rules and chosen trial pattern

ST's rules are:

- No vias or traces below the sensor footprint. Define a same-side surface-metal keepout below the body. The contact lands and their required exits are the intentional footprint exception. Use symmetric pad connections; wide supply traces are not needed. Keep screw mounting holes more than 2 mm from the sensor. [S2, pp3-4]
- For package-contact spacing greater than 0.200 mm, add 0.100 mm to both PCB land dimensions. The LPS25HB contacts are 0.300 x 0.450 mm, so this gives 0.400 x 0.550 mm lands. [S1, p46; S2, p4]
- Open the mask outside each land. Add a further 0.100 mm to each opening dimension. This is **0.050 mm expansion on each side**, not 0.100 mm per side. Top/bottom openings are 0.500 x 0.650 mm; side openings are 0.650 x 0.500 mm. There is no common whole-body mask aperture. [S2, Figure 1 pp4-5]
- Use a stainless-steel stencil, 90-150 um thick. Signal-pad apertures must be 70%-90% of the PCB land area. Align stencil and PCB within 25 um. Keep final paste volume within 20% among the lands. Rounded corners and trapezoidal aperture walls are optional. [S2, pp3, 6-7]
- Use a board-specific reflow process. The recommended ramp-down slope must not exceed 3 C/s in magnitude. Do not allow solder reflow on the package sides, which have metal traces. HLGA qualification is in MSL3 condition. [S2, pp7-8]

### D1 - Exact geometry and land-center choice

TN1198 specifies land sizes but does **not** specify a numeric LPS25HB land-center offset. The LPS25HB Figure 22 shows package contacts, not a qualified PCB land pattern.

If the enlarged lands are centered on the package contacts at radial offset 0.920 mm:

- The straight-row mask web is 0.600 - 0.500 = **0.100 mm**.
- At a corner, the top opening and its neighboring side opening overlap in Y. Their X edge gap is 0.920 - 0.300 - 0.650/2 - 0.500/2 = **0.045 mm**.
- The radial copper edge is 0.920 + 0.550/2 = **1.195 mm**, inside the maximum body edge at 1.300 mm. A normal route starting there can run under the body.

For this trial, use the parent's chosen outward radial centers of **1.045 mm**, with unchanged 0.300/0.600 mm tangential positions:

- Straight-row mask web remains **0.100 mm**.
- Corner mask web becomes 1.045 - 0.300 - 0.650/2 - 0.500/2 = **0.170 mm**.
- Radial copper edge is 1.045 + 0.550/2 = **1.320 mm**, outside the maximum body edge by 0.020 mm.
- Nominal radial contact-to-land overlap is (0.920 + 0.450/2) - (1.045 - 0.550/2) = **0.375 mm** of the 0.450 mm contact length. This is nominal overlap, not a tolerance-qualified assembly yield claim.

These are dimensional calculations from S1 and S2. They are not measurements of a manufactured board and are not ST approval of the shifted centers. Retain the explicit trial status until the assembly supplier accepts the land offset, component tolerances, placement tolerance, mask registration, and solder process.

Use **80% paste area**, which is inside ST's 70%-90% range. A centered rectangular aperture with both dimensions scaled by sqrt(0.8) is about 0.3578 x 0.4919 mm for each top/bottom land and 0.4919 x 0.3578 mm for each side land. These dimensions are calculated, not copied from a manufacturer stencil drawing. Supplier stencil thickness and aperture release remain unapproved. Solder contact 7 like the other contacts, but leave its copper electrically isolated.

Use the full maximum 2.6 x 2.6 mm body area for the B.Cu surface keepout at this placement. Exclude unrelated tracks, pours, and vias from that area. Route each signal outward along its own land until it is outside the body. Do not route another net through the land region or under the pressure sensor. Do not add a thermal pad, a central copper island, an exposed pin-marker land, or a shared B.Mask opening. Preserve internal-layer routing only if it does not introduce vias or unintended surface copper in the body keepout.

## Placement, pressure path, and height

The integration owner supplied the actual U7 board-global source center **(-27.215, -35.576235)** and KiCad center **(72.785, 135.576235)**. Preserve that center for the trial unless the new body or exits need a placement change. These coordinates are project inputs, not manufacturer dimensions. The former io-block-local coordinate is not the board-global placement.

### D2 - Mechanical trial assumptions

The integration owner reports about **4.8 mm** of component-bay height below the PCB, above the pack. The LPS25HB body maximum is **0.8 mm**, not the 0.76 mm typical value. The sensor alone therefore fits the stated height allowance on paper, but that does not establish a final clearance once solder stand-off, PCB position, pack tolerance, and enclosure tolerance are included. [S1, Table 24 p46]

The package pressure openings are on the exposed outer face. With U7 on the PCB underside, those openings face the pack. They do not require a hole or an exposed-copper opening through the PCB. Do not put adhesive, foam, coating, solder flux, or the pack against the openings. Maintain an air path between the openings and the enclosure's pressure path. Package height does not prove that air path. The bare PCB trial keeps this as an untested mechanical assumption; it does not claim final assembled pressure response. [S1, description p1 and Figure 22 p46]

## Unresolved approval and scope limits

The part is manufacturer-documented and has first-party stock evidence. The electrical connection and physical contact numbering are defined. The trial CAD pattern can be implemented from the table above without preserving the BMP581 shared mask opening.

The following remain unapproved, and must not be reported as approved:

1. Assembly supplier acceptance of the 0.125 mm outward land-center shift and nominal 0.375 mm contact overlap.
2. PCB supplier capability and registration allowance for the 0.100 mm minimum isolated mask web.
3. The actual stack, surface finish, stencil thickness, paste apertures, MSL handling, reflow profile, and inspection method.
4. Pack and enclosure clearance, an open pressure path, and assembled pressure response.
5. Later firmware sampling, calibration, or performance equivalence to BMP581. The new part has different specifications and a different register interface.
6. Stock reservation, destination eligibility, lead time, price at order placement, or an actual order.

These limits do not require a new firmware API, a stock reservation, or a physical pressure test before the requested bare-board CAD trial. They do prevent a production-ready or supplier-approved claim. No build, test, routing check, export, or physical test was run for this research assignment.

## Sources

[st-data]: https://www.st.com/resource/en/datasheet/lps25hb.pdf
[st-data-mirror]: https://cdn.sparkfun.com/assets/d/f/3/1/8/LPS25HB.pdf
[st-tn]: https://www.st.com/resource/en/technical_note/dm00150328-surface-mount-guidelines-for-mems-sensors-in-hlga-packages-stmicroelectronics.pdf
[st-tn-mirror]: https://www.mouser.cn/pdfDocs/dm00150328-surface-mount-guidelines-for-mems-sensors-in-hlga-packages-stmicroelectronics.pdf
[st-buy]: https://estore.st.com/en/lps25hbtr-cpn.html
[st-support]: https://community.st.com/mems-sensors-48/lps25hbtr-recommended-land-pattern-129379
[te-data]: https://www.te.com/commerce/DocumentDelivery/DDEController?Action=srchrtrv&DocFormat=pdf&DocLang=English&DocNm=MS5611-01BA03&DocType=Data+Sheet&PartCntxt=MS561101BA03-50
[te-data-mirror]: https://media.ret.hu/datasheet/ENG_DS_MS5611-01BA03_B3.pdf
[te-buy]: https://www.te.com/en/product-MS561101BA03-50.html
