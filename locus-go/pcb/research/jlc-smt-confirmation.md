# JLCPCB SMT part confirmation

Initial check: 2026-11-11 UTC. GNSS cutover and public supplier checks: 2026-11-12 UTC.

## Result

The native design now uses MAX-F10S-00B and a separate 9002137 chip antenna.
The test BOM has 91 fitted placements, 47 unique JLC codes and 47 grouped
rows. There are 89 front placements and two rear placements. The earlier
83-part and 87-part reports are historical. R301 uses C2086340.
J100 is the only rear SMT part. J101 is through-hole.
All six new GNSS part identities have public supplier records. C205 now selects
the stocked same-series C161316 part, not the low-stock C88885 candidate.
The numbered-pad comparison below supports the placement corrections.
This is a prototype sourcing and CAD check, not volume-production approval.
Stock is not reserved. No delivery date or physical test result is claimed.
See the [five-board stock check](jlc-availability-20261213.md) for current
codes, assembly losses and purchase limits.

No parts were ordered, no files were uploaded and no supplier was contacted.
Supplier checks used public records, not browser UI. No supplier reply was needed.

This report updates `../build/jlc-smt-bom-check-20261110.md`. The older report remains a dated record. New stock readings below replace its older readings for the same part. A missing search result is not proof that a part is unavailable.

The earlier public-record and maker-check sections retain dated audit evidence.
The selected-parts, GNSS alignment and current process sections control the BOM.
Old candidate labels and rejected part codes are not current purchase instructions.

## Historical findings - 2026-11-11, before the GNSS cutover

- U201 previously used DAN-F10N-00B / type DAN-F10N-00B-00, with exact-MPN
  external supply. MAX-F10S replaces it. Do not purchase DAN for this design.
- U401: select NINA-B306-00B / type NINA-B306-00B-00, JLC C6127317.
  Its public record reports 58 parts and permits purchase. The blocked C18202982 is not selected.
- J501: select Molex 1051620001 / C3177046. The maker drawing supports the 15-land pin map.
  Its public record reports 3,155 parts. The distributor marks it NRND.
- C301 and C303-C310: select Samsung CL21B105KBFNNNE / C28323.
  C302 uses Yageo CC0603KRX7R9BB104 / C14663. The unproved TDK alias is no longer needed.
- The initial 22 generic passive groups included C203 / C107047 and C401 / C1705.
  C203 is now 100 nF / C14663, and R201 is removed. C401 is unchanged.
  Maker rating, temperature and DC-bias checks are in `power-integration.md`.

## Evidence method

The public `getComponentDetail` route returns JSON. A valid reading must contain `code=200`, the requested JLC code and the maker part number. The report preserves `stockCount` and `canPresaleNumber` as separate fields. Neither field is a reservation or a guaranteed assembly quantity. The required feeder loss and order quantity still need an order-specific check.

The older public search route returned zero results even for BQ24074RGTR, whose category page showed stock. Those zero-result responses were rejected as proof of absence. No account-only API access was requested. Wurth text returned by an alternate reader after a failed direct PDF request was excluded from the confirmed evidence.

The NINA product page has a hidden unavailable paragraph. The raw HTML and CSS
show that it is hidden. This corrects the old maker lifecycle claim.
JLC's purchase block applies to C18202982, not the selected C6127317.

## Historical public part records - 2026-11-11

These are separate JSON fields, not a reserved quantity.
The JSON file records each source and date. Later selections below replace rejected candidates.

### Parts already named in the design

| Refs | Part being checked | JLC code | stockCount | canPresaleNumber | Identity result |
| --- | --- | --- | ---: | ---: | --- |
| C101-C103 | `CL31B106KAHNNNE` | [C14860](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C14860) | 1,051,978 | 1,005,333 | Exact public identity |
| C105,C106 | `CL32B226KPJNNNE` | [C16196565](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C16196565) | Unknown | Unknown | No JLC assembly supply code proved |
| C301,C303-C310 | `C2012X7R1H105KT000N` | [C76645](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C76645) | 8,012 | 7,973 | Unproved alias; not selected |
| C302 | `C1608X7R1H104K080AA` | [C72453](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C72453) | 0 | 0 | Exact old identity; not selected |
| D301-D303 | `MBR0530T1G` | [C82046](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C82046) | 212,814 | 206,737 | Exact public identity |
| F100 | `1206L050YR` | [C163512](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C163512) | 10,476 | 10,271 | Exact public identity |
| J100 | `CONN-14122 / BSC C52` | [C21928559](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C21928559) | Unknown | Unknown | Exact BSC order code selected below |
| J101 | `S2B-PH-K(LF)(SN)` | [C265016](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C265016) | 1,917 | 1,503 | Finish suffix confirmed |
| J301 | `FH12-24S-0.5SH(55)` | [C202112](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C202112) | 3,343 | 3,154 | Exact public identity |
| J501 | `CONN-13500` | Not established | Unknown | Unknown | Replaced by exact Molex selection below |
| L100 | `74438334015` | Not established | Unknown | Unknown | Exact customer-supplied part selected |
| L301 | `LPS4018-473MRC` | [C5189599](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C5189599) | 2,036 | 2,005 | Exact public identity |
| Q100 | `AO3400A` | [C20917](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C20917) | 944,102 | 785,964 | Exact public identity |
| Q301 | `SI1308EDL-T1-GE3` | [C469327](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C469327) | 40,373 | 39,699 | Exact public identity |
| R301 | `CRCW06032R20FKEA` | [C844352](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C844352) | 1,718 | 1,595 | Exact public identity |
| R302,R303 | `CRCW060310K0FKEA` | [C844918](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C844918) | 1,089,596 | 947,875 | Exact public identity |
| R304 | `CRCW0603100KFKEA` | [C844916](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C844916) | 1,031,335 | 1,022,013 | Exact public identity |
| U100 | `BQ24074RGTR` | [C54313](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C54313) | 4,742 | 4,503 | Exact public identity |
| U101 | `USBLC6-2SC6` | [C7519](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C7519) | 27,872 | 26,467 | Exact public identity |
| U102 | `TPS63031DSKR` | [C15516](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C15516) | 9,185 | 9,011 | Exact public identity |
| U103 | `TPS22917DBVR` | [C2681320](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C2681320) | 1,555 | 621 | Exact public identity |
| U104 | `MAX17048G+T10` | [C2682616](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C2682616) | 21,630 | 21,322 | Exact public identity |
| U201, historical | `DAN-F10N` | [C48533589](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C48533589) | 0 | 0 | Removed; not a current purchase code |
| U401 | `NINA-B306-00B-00` | [C18202982](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C18202982) | 0 | 0 | Old blocked code; not selected |

### Initial order-code checks for generic parts

These 22 groups describe the pre-cutover design. C203 and R201 no longer use
the listed parts. Stock values are first-check readings, not reservations.

| Refs | Part being checked | JLC code | stockCount | canPresaleNumber | Identity result |
| --- | --- | --- | ---: | ---: | --- |
| C100,C107,C110 | `0603B105K100NT` | [C167338](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C167338) | 18,872 | 17,640 | Proposed nominal match |
| C104,C109 | `CC0603KRX7R9BB104` | [C14663](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C14663) | 36,275,869 | 25,921,979 | Proposed nominal match |
| C108 | `TCC0603COG102J500CT` | [C376765](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C376765) | 100,483 | 98,017 | Proposed nominal match |
| C201 | `CL10A106KP8NNNC` | [C19702](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C19702) | 9,555,405 | 7,112,548 | Proposed nominal match |
| C202 | `CC0603KRX7R9BB104` | [C14663](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C14663) | 36,275,869 | 25,921,979 | Proposed nominal match |
| C203, historical | `CC0603JRNPO9BN330` | [C107047](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C107047) | 4,977,116 | 4,945,623 | Removed 33 pF part; now C14663 / 100 nF |
| C401 | `CL10A475KP8NNNC` | [C1705](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C1705) | 1,105,269 | 968,506 | Proposed nominal match |
| C402,C403,C407,C502 | `CC0603KRX7R9BB104` | [C14663](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C14663) | 36,275,869 | 25,921,979 | Proposed nominal match |
| C404,C405 | `TCC0603COG102J500CT` | [C376765](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C376765) | 100,483 | 98,017 | Proposed nominal match |
| C406 | `0603B105K100NT` | [C167338](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C167338) | 18,872 | 17,640 | Proposed nominal match |
| C501 | `CL10A106KP8NNNC` | [C19702](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C19702) | 9,555,405 | 7,112,548 | Proposed nominal match |
| FB401 | `BLM15PX121SN1D` | [C88970](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C88970) | 10,007 | 4,151 | Proposed nominal match |
| R100 | `0603WAF0000T5E` | [C21189](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C21189) | 18,235,447 | 15,863,608 | Proposed nominal match |
| R101,R102 | `0603WAF5101T5E` | [C23186](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C23186) | 19,889,429 | 18,520,335 | Proposed nominal match |
| R103 | `0603WAF6491T5E` | [C23088](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C23088) | 9,961 | 6,731 | Proposed nominal match |
| R104 | `0603WAF4421T5E` | [C23043](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C23043) | 17,165 | 16,949 | Proposed nominal match |
| R105 | `0603WAF6812T5E` | [C25976](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C25976) | 29,697 | 22,589 | Proposed nominal match |
| R106,R201,R402,R501-R506 | `0603WAF1002T5E` | [C25804](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C25804) | 45,006,481 | 34,570,966 | Proposed nominal match |
| R107-R112,R116 | `0603WAF1003T5E` | [C25803](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C25803) | 15,453,338 | 13,089,780 | Proposed nominal match |
| R113 | `0603WAF1001T5E` | [C21190](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C21190) | 26,612,864 | 19,970,642 | Proposed nominal match |
| R114,R115 | `0603WAF2201T5E` | [C4190](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C4190) | 4,860,260 | 4,151,153 | Proposed nominal match |
| R401 | `0603WAF330JT5E` | [C23140](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C23140) | 3,525,183 | 2,921,704 | Proposed nominal match |

## Module checks

### Historical U201 - DAN, before 2026-11-12 cutover

The old maker mapping was DAN-F10N-00B / type DAN-F10N-00B-00, with EXT SPG 6.00. The generic C48533589 record did not prove that suffix. These findings do not apply to the current MAX-F10S selection and are not purchase instructions.

The old DAN PCN UBXDOC-304424225-21037, dated 2026-10-30, introduced DAN-F10N-01B with SPG 7.01. It gave a 2027-01-31 last-time-buy date and 2027-04-30 estimated last shipment date for -00B. That audit did not approve -01B as a substitute. Neither DAN variant is fitted now.

### U401

NINA-B306-00B-00 has a 10.00 x 15.00 x 2.23 mm nominal body. Its maximum body is 10.20 x 15.20 x 2.63 mm, before solder allowance and the specified depanel residuals. The JLC description's 11.6 mm length is wrong for this module. Its package field correctly says 10 x 15 mm.

The -00B module includes its 32.768 kHz crystal. The -01B module does not. The maker specifies the internal RC clock for -01B, with +/-500 ppm offset. Do not substitute it without a firmware review.

The current UBX-17052099 R15 data sheet lists both NINA-B306 types as Mass Production. Its page 2 and revision history have different dates. Use the document number and revision. JLC's statement that C18202982 is no longer made requires a supplier reply; it is not accepted here as proof of maker EOL.

## Connector checks

### J101

JST confirms that (LF)(SN) means lead-free with a pure tin finish. It does not change the selected S2B-PH-K mounting geometry. C265016 identifies the exact finished part. Do not add the separate -S colour suffix.

| Check | Maker | Native |
| --- | --- | --- |
| Hole pitch | 2.00 +/-0.05 mm | 2.00 mm |
| Hole diameter | 0.70 to 0.80 mm | 0.75 mm |
| Body width and depth | 5.90 x 7.60 mm | 5.90 x 7.60 mm F.Fab |
| Board thickness | 0.8 to 1.6 mm | 1.6 mm |

The local pads are 1.20 x 1.75 mm. Their nominal copper margins are 0.225 and 0.500 mm. JLC's record specifies THT and manual soldering. The finish suffix does not permit reflow of this through-hole header. Battery-plug polarity and the actual cable remain separate checks.

### J100

The published chain CONN-14122 to SparkFun COM-15111 to BSC A40-00119-C52-12 is confirmed. It does not identify every historic SparkFun production lot. More importantly, the native footprint is not an exact match to the current linked drawing.

| Feature | Maker drawing | Native footprint |
| --- | --- | --- |
| Front mounting slots | 0.60 x 1.40 mm | 0.60 x 1.22 mm |
| Front mounting copper length | 1.80 mm | 1.60 mm |
| SMD land length | 1.15 mm | 1.00 mm |
| Outer ground-pad centre span | 6.40 mm | 6.45 mm |
| VBUS-pad centre span | 4.80 mm | 4.90 mm |
| Locator row to front slot row | 3.68 mm | 3.65 mm |
| Recommended board thickness | 0.8 mm | 1.6 mm |

The front slot length is outside the drawing's +/-0.05 mm recommendation. The signal pitch, narrow land width, locator-hole size and spans, mounting-row spans and rear slots match. The complete numeric comparison is in the JSON report.

This rejects an exact drawing match. It does not prove that assembly is impossible. A controlled connector drawing, a suitable footprint and a sample fit check are required before release. Do not change the whole board to 0.8 mm on this evidence alone.

LCSC C21928559 names SparkFun COM-15111, but JLC returns no identified record for that code. JLC supply remains unknown, not zero. SparkFun's current page says in stock without a quantity.

### J501

SparkFun history confirms the old CONN-13500 / MICROSD_TINY mapping. It does not supply the complete maker order code. A footprint name containing Molex is not sufficient procurement evidence.

The newer CONN-20948 / Common footprint has a different pad pattern. It is not a drop-in substitute. Its signal pins 3-4 and 4-5 are not at the old uniform pitch. A translation that aligns most signal pins still leaves pin 4 displaced. The detect and shield pads also differ.

| Check | Old native socket | New library socket |
| --- | --- | --- |
| Physical land count | 15 | 13 |
| Pin 3-4 pitch | 1.10 mm | 0.75 mm |
| Pin 4-5 pitch | 1.10 mm | 1.45 mm |
| Shield land count | 6 | 4 |
| Pin 4 error after row alignment | 0 | 0.35 mm |

Molex marks 1050270001 Obsolete. JLC C586224 identifies that exact part and reports no stock. This is not an approved J501 replacement. The full old part number, controlled drawing, maximum mounted height and card-detect switch states still require SparkFun or supplier evidence.

### J301

The compact copper pattern matches Hirose FH12-24S-0.5SH(55): 24 positions, 0.50 mm pitch, bottom contact and 0.30 mm cable thickness. The checked copper dimensions are 0.30 x 1.30 mm signal pads, 11.50 mm signal-row span, 1.80 x 2.20 mm mounting pads, 17.10 mm outer mounting span and 13.50 mm inner gap.

The current signal paste openings are 0.25 x 1.30 mm, with a 0.15 mm stencil. This matches Hirose's nominal stencil dimensions and its 0.25 +/-0.03 mm width. Copper, mask and mounting-pad paste are unchanged. The native pad settings use a -0.0325 mm paste margin and a 0.025 ratio. KiCad applies these to each dimension and produces the required width without changing the length. The compact courtyard, cable access and actual panel mating still need separate checks.

## Named passive checks

### C105 and C106

Samsung confirms the full order code CL32B226KPJNNNE. It is 22 uF, 10 V, X7R, +/-10%, in 1210. The E suffix is normal embossed tape on a 7-inch reel. Its maximum height is 2.70 mm.

LCSC C16196565 names that exact part. The JLC query for that code returned an error and no part record. This means unknown JLC supply, not zero stock. JLC must provide an assembly code and supply date for the exact part.

The existing 20 uF effective pair target is unchanged. At the 3.5 V check point, the saved typical bias calculation gives about 30.07 uF for the pair after the stated tolerance and temperature factors. A typical curve is not a guaranteed lot minimum. Do not replace these capacitors with smaller ones on nominal capacitance alone.

### C301 and C303-C310

The selected TDK order code is C2012X7R1H105K125AB. C76645 names C2012X7R1H105KT000N, an internal item description. TDK's documents distinguish those two numbering systems. The retrieved records do not establish the exact mapping.

Both entries agree on 1 uF, 50 V, X7R, +/-10% and the 0805 size class. That is not enough. TDK also uses the same KT**** pattern for K085AC, which has a different height and reel quantity. The JLC reference image shows KT000N and a 2,000-piece reel, but not K125AB. The image does not identify current stock.

JLC must supply the exact TDK cross-reference or delivery specification. It must confirm the K125AB height of 1.25 +/-0.20 mm and the standard termination. C76645 stock does not close this identity question. Display capacitor DC-bias and rail-ripple checks remain open.

### C302

C72453 exactly identifies C1608X7R1H104K080AA, but reports zero stock. A replenishment date was not supplied. No replacement was selected.

### L100

No exact JLC assembly code was established for Wurth 74438334015. The public filtered category exposed only part of its results. It cannot prove catalogue absence. JLC must confirm the exact part, assembly code, available quantity and lead time. A nearby order code or equal inductance is not an approved substitute.

### L301

The maker confirms LPS4018-473MRC. R specifies matte tin over nickel over silver. C specifies a 7-inch machine-ready reel with 1,000 parts. Reject JLC's DCR value of 65 milliohm. The maker specifies 0.65 ohm maximum at 25 C, which is 650 milliohm.

| Maker current definition | Value |
| --- | --- |
| Isat at 10% inductance drop | 0.51 A |
| Isat at 20% inductance drop | 0.55 A |
| Isat at 30% inductance drop | 0.56 A |
| Irms for 20 C rise | 0.45 A |
| Irms for 40 C rise | 0.68 A |

The Irms values are reference temperature-rise data, not absolute maximum ratings. The 560 mA and 680 mA catalogue values use the last Isat and Irms conditions in this table. Do not use them as low-drop or low-temperature-rise limits.

The native land outline matches all eight dimensions checked against the maker image: 4.40, 3.89, 2.66, 1.50, 2.79, 1.15, 0.775 and 3.28 mm. The maximum overall body from that drawing is 4.106 x 4.106 x 1.93 mm, including its termination allowance. This is not a case-clearance or operating-current approval.

### F100

The maker-authored sheet maps 1206L050 to order code 1206L050YR. Y means 4,000 pieces and R means tape and reel. The part has a 0.50 A hold current, 1.00 A trip current and 6 V maximum rating. It is not the /15 or /24 variant. The directly accessible attached sheet is dated 2017-03-22; a new current maker specification was not obtained. JLC identifies the exact order code and reports stock.

## Historical passive candidate limits - 2026-11-11

The audit covered 22 generic BOM groups and 45 fitted parts before the cutover.
Nominal ratings alone do not prove circuit, thermal or lifetime performance.

- C201 and C501 use CL10A106KP8NNNC: 10 uF, 10 V, X5R, 10%.
  The selected tolerance is inside the former 20% limit.
- C104: the proposed 100 nF, 10% part is below the stated 220 nF control-bypass limit. Its higher voltage rating does not change that nominal check.
- C108, C404 and C405: the proposed C0G part is 1 nF, 50 V, 5%. This meets the stated 5% or 10% limits.
- Historical C203 used C107047, 33 pF, 50 V, C0G, 5%, 0603. That DAN bypass part is removed. Current C203 is 100 nF / C14663 for MAX V_IO.
- C401 uses C1705, not the old NRND C19666. It meets the native 10 V requirement.
- Class II capacitor estimates now use the maker's typical DC-bias data.
  See `power-integration.md`. These estimates do not include a guaranteed aging margin.
- UNI-ROYAL 0603WAF resistors: 1%, 0.1 W through 70 C, with temperature derating above 70 C. R100 is a jumper with less than 50 milliohm resistance, 1 A rated current and 2 A overload current; it is not a 1% precision zero-ohm resistor.
- FB401: the Murata sheet specifies 120 ohm at 100 MHz, +/-25%, 55 milliohm maximum initial DCR, 2 A at 85 C and 1.1 A at 125 C. The generic native entry does not state a current, DCR or impedance-curve limit. USB surge, heating and EMI checks remain open.

## Selected parts and process

### Supply choices

| Refs | Applied maker order code | Applied source |
| --- | --- | --- |
| U401 | u-blox NINA-B306-00B; type NINA-B306-00B-00 | JLC C6127317 |
| J501 | Molex 1051620001 | JLC C3177046; 15-land friction socket |
| C301,C303-C310 | Samsung CL21B105KBFNNNE | JLC C28323 |
| C302 | Yageo CC0603KRX7R9BB104 | JLC C14663 |
| C105,C106 | Samsung CL32B226KAJNNNE | JLC C309062; existing 1210 lands |
| L100 | Murata DFE252012F-1R5M=P2 | JLC C909806; new Murata lands and copper restrictions |
| J100 | GCT USB4105-GF-A | JLC C3020560; GCT project footprint, manual shell solder |
| U201 | u-blox MAX-F10S-00B; type MAX-F10S-00B-00, ROM SPG 6.00 | JLC C30005563; 18-pad MAX footprint |
| AE201 | KYOCERA AVX 9002137 | JLC C28347681; -06 L1/L2/L5/L6 reference radiator |
| C201 | Samsung CL10A106KP8NNNC | JLC C19702; retained 10 uF bulk |
| C202,C203 | Yageo CC0603KRX7R9BB104 | JLC C14663; 100 nF, 50 V, X7R, 10%, 0603 |
| C204 | Murata GJM1555C1HR50WB01D | JLC C76912; 0.5 pF, 50 V, C0G, +/-0.05 pF, 0402 |
| C205 | Murata GJM1555C1H2R0BB01D | JLC C161316; 2 pF, 50 V, high-Q C0G, +/-0.1 pF, 0402 |
| L201 | Murata LQW15AN8N2G80D | JLC C307610; RF wirewound 8.2 nH, +/-2%, 0402 |
| R202 | UNI-ROYAL 0402WGF0000TCE | JLC C17168; 0 ohm, 0402 |
| C206,C207,C208 | DNP tuning positions | No purchase MPN/code; exclude from fitted BOM and CPL |

U201 has an exact observed JLC code. The old blank-code DAN consignment route
is no longer selected. The current [JLC BOM](../build/locus-jlc-bom.csv) has
91 fitted placements; its regenerated grouping controls procurement.
The [capacitor](c105-c106-replacements.md), [USB](j100-replacement.md) and
[inductor](l100-replacements.md) reports contain the unchanged exact-part evidence.

Current GNSS pin maps, matching and layout limits are in `max-f10s-antenna.md`.
The -06 matching values are starting values, not tuned Locus results.
Mount the antenna black side up. The maker's drawing assigns no terminal numbers;
native pin 1 is the left RF land and pin 2 is the right GND land.
The selected NINA type retains its 32.768 kHz crystal. Its pin map is unchanged.
The old `dan-f10n.md` report is historical, not the current receiver circuit.
The selected SD socket is not the newer 13-land CONN-20948 / 1050270001.

### Current GNSS public records - 2026-11-12

Each JLC response below had `code=200`, the requested component code and the
exact listed MPN. `stockCount` and `canPresaleNumber` remain distinct.
All returned `isBuyComponent=1` and `assemblyProcess=SMT`.
These are public readings, not reserved inventory or an order acceptance.

| Ref | Exact MPN | JLC public record | stockCount | canPresaleNumber | Identity or supply limit |
| --- | --- | --- | ---: | ---: | --- |
| U201 | MAX-F10S-00B | [C30005563](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C30005563) | 203 | 198 | U-BLOX; MSL 4 |
| AE201 | 9002137 | [C28347681](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C28347681) | 141 | 135 | JLC brand field is `--`; EasyEDA names Kyocera AVX and maker sheet confirms the order code |
| C204 | GJM1555C1HR50WB01D | [C76912](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C76912) | 126,342 | 115,108 | Murata Electronics, 0402 |
| C205, selected | GJM1555C1H2R0BB01D | [C161316](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C161316) | 250,304 | 248,867 | Murata Electronics, 0402; same high-Q series, +/-0.1 pF |
| C205, superseded candidate | GJM1555C1H2R0WB01D | [C88885](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C88885) | 3 | 0 | Exact identity, but no presale quantity; not the selected purchase code |
| L201 | LQW15AN8N2G80D | [C307610](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C307610) | 9,056 | 8,987 | Murata Electronics, 0402 |
| R202 | 0402WGF0000TCE | [C17168](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C17168) | 15,968,779 | 13,815,352 | UNI-ROYAL, 0402 |

The [Murata-authored C161316 sheet](https://datasheet.lcsc.com/datasheet/pdf/43b3a099e02b4c7496c97734c8c3e597.pdf?productCode=C161316),
reference GJM1555C1H2R0BB01-01 dated 2017-03-13, explicitly specifies high-Q,
2 pF, 50 V, C0G, +/-0.1 pF and a nominal 1.0 x 0.5 x 0.5 mm body.
Its D suffix is 10,000 parts on a paper reel. The circuit value and footprint
stay unchanged. Only the old +/-0.05 pF selection is relaxed to +/-0.1 pF.
This does not remove the need to tune the assembled antenna.

MAX's R03 data sheet lists mass production. Earlier source research also found
conflicting unavailable text on its maker product page, without an exact EOL
notice. Do not infer lifecycle or guaranteed replenishment from stock alone.

### Stencil and reflow

Use a **flat 0.15 mm laser-cut, electropolished stencil for each side**.
This uses the MAX-F10S maker's 150 um stencil basis. Its 36 paste rectangles
still form 18 T-shaped openings. The old whole-board 0.12 mm process is not
the current order specification.

The 2026-11-13 correction changes paste only:

- U104: eight 0.29 x 0.69 mm pin openings, with 0.03 mm corner chamfers.
  Each opening is centered on its copper pad and stays inside that pad.
  The two 0.50 x 0.64 mm thermal openings are unchanged.
- J301: 24 signal openings are now 0.25 x 1.30 mm. Each has 0.04875 mm3
  nominal paste volume, equal to the Hirose reference. The two mounting
  openings are unchanged.
- The PCB and both local footprint libraries have the same paste geometry.
  Copper, mask, routing, holes, part positions and the product outline are unchanged.

The complete pattern has 381 source shapes and **363 joined openings**:
351 front and 12 rear. Every opening has an area ratio of at least 0.66
at the nominal 0.15 mm foil thickness. The minimum is 0.662 at U102.
The minimum opening width is 0.25 mm, with an aspect ratio of 1.667.
The smallest paste web is 0.12 mm, between U102 thermal windows.
The exported Gerbers contain every expected paste shape. C206/C207/C208
have no paste.
See [the full check](../build/stencil-check.json) and
[the native paste views](../build/locus-stencil.pdf).

U102 has little margin above the nominal area-ratio limit. Cutting and
foil tolerances are not included in this pass. Inspect the first print,
especially U102, U100, U104 and J301. Measure the first reflow profile.
No physical paste-transfer result or solder-joint result is claimed.

Use the submitted F.Paste and B.Paste files **without automatic aperture
changes**. JLC normally changes openings unless the order remark says
otherwise. Do not apply a general shrink, extension or corner-rounding
rule. Keep the MAX T shapes and the split thermal openings.

Historical DAN calculations used 0.12 mm foil, 426 openings and a 0.748
minimum area ratio. The old U104 corner overprint was at most 0.0268% of
one opening area. These values do not describe the current MAX board.

Use Standard double-sided PCBA:

1. Reflow the rear J100 SMT contacts first. No small parts remain on the rear.
2. Reflow the front last, with MAX-F10S and NINA upright for one final reflow each.
3. Use SAC305 and no-clean flux. Target a 235-240 C peak; do not exceed the
   modules' 245 C limit. Use 40-60 s above 217 C, at most 3 C/s ramp and 4 C/s cooling.
   Measure the real profile on the first assembly. Do not default to a 260 C process.
   For [SW401](https://tech.alpsalpine.com/cms.media/product_spec_skrtlae010_en_1db35b7ed3.pdf),
   limit the time above 230 C to 40 seconds. Do not hand solder, dip solder
   or wash this switch.
4. Keep both MAX-F10S and NINA MSL 4 exposure within 72 h at at most 30 C and 60% RH.
   Follow the maker's dry-storage and bake rules if that exposure is exceeded.
5. Align MAX to its numbered copper pins, not the tab or body edge. Do not wash the modules.
6. Solder J100's four shell legs by hand from the mounting side after both reflows.
   Solder the through-hole J101 after reflow. Do not use thin SMT paste as shell-slot fill.

The selected peak is below the Molex socket's stated 250 C, 3 s, two-cycle limit.
The GCT USB drawing gives 0.95 +/-0.15 mm shell stakes. They do not
extend through the retained 1.6 mm PCB. Solder from the mounting side.
Slot fill and plug-load strength still need physical tests.
The former BSC drawing's 0.8 mm recommendation does not control this part.

### Assembly carrier

Select **Standard**, **Both Sides**, and
**Edge Rails/Fiducials: Added by JLCPCB**. Select **Depanel boards and edge
rail before delivery: Yes**. These are order instructions, not portal changes.

The 44.2 x 66.2 mm product is smaller than the 70 x 70 mm Standard PCBA minimum.
JLCPCB must add a routed, tabbed carrier. Keep the product outline and holes
unchanged. Do not scale the Gerbers or use V-cuts through the rounded profile.
The earlier quote used a 70.2 x 76.2 mm carrier. It is a size reference,
not a checked carrier drawing for this revision.

Rails must be at least 5 mm wide and the complete carrier must meet the
Standard PCBA size minimum. Use three or four panel fiducials: 1 mm copper
with 2 mm mask openings. Apply JLC's rail-edge clearances.
Keep tabs and rails clear of the USB body and fitted parts. Do not put tabs
at the antenna end. Keep the antenna copper void at native coordinates
X 86.4-109.4 mm, Y 66.9-77.0 mm unchanged on every copper layer.
Remove the rails and trim the tabs to the product outline before delivery.
Remove the carrier before case-fit and RF tests.

The Gerbers still contain one product board. No customer carrier file or
supplier carrier approval is claimed. Send
[the assembly notes](../build/locus-assembly-notes.txt) with the order.

### Historical native checks - 2026-11-12, before the GNSS cutover

The following 83-placement results belong to the DAN checkpoint. They are not
the current 87-placement board, export counts or final cutover verification.

- All 83 fitted schematic and PCB parts have matching maker, MPN, LCSC and source fields.
- The full BOM has 45 CSV rows and the JLC BOM has 42. Both have 83 placements and 40 unique MPNs.
- All 82 SMD rows and 83 all-part position rows match the native value, package, coordinates,
  angle and side. The PCB parts list contains all 95 footprints and the selected fields.
- All 92 symbol pin sets match their footprints. All 399 XML pin/net nodes
  match the board. The circuit connections, board outline and thickness are unchanged.
- C105/C106, J100 and L100 have new part fields. J100 and L100 have new
  footprint IDs. L100 has four F.Cu rule areas and changed L1/L2 routes.
- J100 keeps its position, corrected slots, locators, wide lands, inner-layer
  keepouts and direct ground connections. Eight narrow lands moved 0.01 mm
  within the footprint. J501 and the earlier rear-part layout are unchanged.
- The earlier connector mask check found a 0.135896 mm minimum web.
  Current DRC passes the mask rules. The full mask-web check was not repeated.
- KiCad 10.0.8 ERC and DRC pass with all severities. DRC includes zone refill and
  schematic parity: 0 faults, 0 open connections and 0 parity differences.
- The complete six-page schematic PDF, SVG pages, XML netlist, BOMs, PCB parts list,
  position files, layer views, Gerbers, drills, drill maps and drill report are current.
- All six schematic pages and both PCB sides were reviewed as file images.
  Fresh native editor views were checked with niri captures. No computer
  tool was used. Both editor processes later exited; no KiCad window remains.

The [parts and process record](../build/assembly-decisions.json) retains the
earlier selected fields and measured limits. Its 83-placement counts are
historical. The [placement record](../build/assembly-placement-check.json)
must be read with its recorded board hash and checkpoint date.
No new pin type or rule exclusion hides a fault.
No physical reflow, rail-current, USB, RF, battery or case-fit test was performed.
The native reports retain the project's existing ignored-check lists.
No check was disabled and no exclusion was added for these changes.

That checkpoint had 12 rear SMD parts: J100 and the eleven parts moved clear
of the SD card. The GNSS cutover retains those sides and positions. Keep
the rear-first reflow sequence above. See `3d-integration.md` for the
battery reserve, part positions and model limits.


## Historical native checks and limits - 2026-11-11

- The input BOM has 46 groups and 83 fitted parts.
- A fresh native KiCad board load found all 45 references in the 22 generic passive groups. Their values and 0603/0402 package families match the audit input.
- All 10 UNI-ROYAL resistor order codes decode to the native resistance values.
- The native resistor pads are 0.80 x 0.95 mm at 1.65 mm centre spacing. The native capacitor pads are 0.90 x 0.95 mm at 1.55 mm centre spacing. The FB401 pads are 0.59 x 0.64 mm at 0.97 mm centre spacing. These readings do not replace a solder-process check.
- Before the later placement-type fix, the native SMD-only position export omitted J501 and U401 because their footprint type was unspecified. J101 is through-hole.
- The public part check did not run DRC or ERC. See the later DRC result below.

Input SHA256 values for the public part check:

| File | SHA256 |
| --- | --- |
| `pcb/kicad/locus.kicad_pcb` | `1071b9ff3e24870d04d3e6a675356976eca620a79a606e14c70e74fde7f7d3ca` |
| `pcb/build/locus-bom.csv` | `dbd3ea22739f1d5c9cee0bcf9795150b30b2f5fd73f8840659d96bccb652e37e` |
| `pcb/build/locus-pcb-parts.csv` | `cd682b03f140f730a4de59019c99df5709501685a2127a4cd6b0002353fb4f4c` |

## Historical placement-type fix - before the GNSS cutover

This earlier step set U401 and J501 to SMD in the board and local libraries.
Its 83-placement counts are historical. Later part changes are recorded above.

Native KiCad exported both position files from the saved board:

| Check file | Fitted parts | Reference check |
| --- | ---: | --- |
| [SMD positions](../build/locus-smd-pos.csv) | 82 | Exact BOM reference set, except J101 |
| [All fitted-part positions](../build/locus-all-pos.csv) | 83 | Exact BOM reference set |

U401 and J501 are the only added SMD rows. All 80 rows from the earlier SMD export are unchanged. Both new files exclude the programming pads, test points and mounting holes. Each row matches the native part value, package, position, rotation and side.

Native board comparisons found no change to part positions, pad geometry, net assignments, tracks, vias or the board outline. Native library loads confirm SMD type for both corrected footprints. The existing PCB parts list remains an inventory of all 95 footprints, including non-fitted items.

KiCad 10.0.8 DRC with all severity levels, zone refill and schematic parity found no faults, no open connections and no schematic differences. Zone refill ran in memory. DRC did not save the board. ERC was not repeated because the schematic did not change.

The [placement check record](../build/assembly-placement-check.json) now
records the current part change, not only that earlier placement-type fix.
The SWIG backend does not refresh an open KiCad editor.

## JLC placement corrections

Use [the corrected JLC CPL](../build/locus-jlc-cpl.csv) for assembly.
It includes the GNSS corrections below and the front-side layout changes.
Do not replace it with the raw KiCad position file. The supplier library
uses different zero angles and placement origins.

The earlier pre-cutover preview showed the NINA antenna and FPC contact row
opposite to the native PCB. The rear USB connector also faced the wrong way.
Checks of numbered pads found more rotation errors in the small active parts.

Retain these established absolute values for the unchanged rows. X and Y
are in the CPL coordinate system, in mm. They are not extra offsets to add.

| Part | Supplier package source | X | Y | Rotation (deg) |
| --- | --- | ---: | ---: | ---: |
| J100 | [C3020560](https://easyeda.com/api/products/C3020560/components?version=6.4.19.5) | 112.000000 | -129.392360 | 0 |
| J101 | [C265016](https://easyeda.com/api/products/C265016/components?version=6.4.19.5) | 89.000000 | -131.449999 | 0 |
| J301 | [C202112](https://easyeda.com/api/products/C202112/components?version=6.4.19.5) | 100.000000 | -108.546494 | 0 |
| J501 | [C3177046](https://easyeda.com/api/products/C3177046/components?version=6.4.19.5) | 107.000000 | -115.285059 | 0 |
| Q100 | [C20917](https://easyeda.com/api/products/C20917/components?version=6.4.19.5) | 84.300000 | -95.700000 | 0 |
| Q301 | [C469327](https://easyeda.com/api/products/C469327/components?version=6.4.19.5) | 119.100000 | -102.500000 | 180 |
| U101 | [C7519](https://easyeda.com/api/products/C7519/components?version=6.4.19.5) | 118.700000 | -125.200000 | 0 |
| U103 | [C2681320](https://easyeda.com/api/products/C2681320/components?version=6.4.19.5) | 115.800000 | -97.500000 | 180 |
| U401 | [C6127317](https://easyeda.com/api/products/C6127317/components?version=6.4.19.5) | 92.000000 | -118.700000 | 0 |

At that historical checkpoint, seven rotations and four origins changed across
nine rows; the other 74 rows were unchanged within the old 83-placement BOM.
The later front-side move updates thirteen passive-part rows and retains
the other 74 rows, including these connector offsets and U401's angle.

The earlier corrected supplier pad centres were checked against native copper:
115 numbered pads and 16 additional NINA ground lands. The recorded result
put each checked centre inside the correct native pad. NINA's additional
ground lands were checked by position and GND net, not supplier numbering.
The native footprints were not replaced with supplier library footprints.

These unchanged-part corrections remain valid only while the part, footprint,
position and side stay unchanged. No new live-order preview was opened for
the MAX and antenna cutover. Check the corrected CPL before approving placement.
[JLC explains orientation marks and CPL angle differences here](https://jlcpcb.com/help/article/pcb-assembly-faqs-part-2).

### Current GNSS supplier alignment - 2026-11-12

Method: use `assembly_upload_export.supplier_package_alignment` in the prior
decision record. Read each public EasyEDA product's `packageDetail.dataStr`.
Subtract `head.x/head.y` from each numbered `PAD` centre and multiply by
0.254 mm per source unit. Match identical pad numbers using rigid rotation
and translation, not a fit to the body edge. Native footprint local X is
right and Y is down. All checked GNSS parts are on the front, so no
bottom-side X mirror is needed. CPL X is native X and CPL Y is negative
native Y. Add the listed angle correction to native rotation modulo 360.

Source attribution: **JLCEDA/EasyEDA Official Library**
([JLCEDA](https://lceda.cn/), [EasyEDA](https://easyeda.com)).
The API packages are placement evidence, not replacement PCB footprints.
The table gives zero local origin correction for every checked part.
Residuals are the maximum distance between same-number land centres after
the rigid fit; unequal pad pitches cannot be removed by translation.

| Ref | Supplier package source | Supplier package / UUID | Origin correction X,Y (mm) | Angle correction (deg) | Max centre residual (mm) |
| --- | --- | --- | --- | ---: | ---: |
| U201 | [C30005563](https://easyeda.com/api/products/C30005563/components?version=6.4.19.5) | GPS-SMD_MAX-F10S-00B / `81153505e7a148e6802fddee36a92efb` | 0, 0 | +180 | 0.049966 |
| AE201 | [C28347681](https://easyeda.com/api/products/C28347681/components?version=6.4.19.5) | ANT-SMD_L1.0-W0.6_A9001978 / `d69ee2b6e2d446139c099645bdec1de1` | 0, 0 retained | 0 retained | 0.067564 |
| C204 | [C76912](https://easyeda.com/api/products/C76912/components?version=6.4.19.5) | C0402 / `0821ed6ea50c44f4909e4be7610e4198` | 0, 0 | 0 | 0.080264 |
| C205 | [C161316](https://easyeda.com/api/products/C161316/components?version=6.4.19.5) | Same C0402 UUID as C204 and old [C88885](https://easyeda.com/api/products/C88885/components?version=6.4.19.5) | 0, 0 | 0 | 0.080264 |
| L201 | [C307610](https://easyeda.com/api/products/C307610/components?version=6.4.19.5) | IND-SMD_L1.0-W0.6 / `44ff893ac5a84521a792944467d5c569` | 0, 0 | 0 | 0.065278 |
| R202 | [C17168](https://easyeda.com/api/products/C17168/components?version=6.4.19.5) | R0402 / `fafd024f554e426eb74cf4a204aa88b0` | 0, 0 | 0 | 0.067564 |
| C202,C203 | [C14663](https://easyeda.com/api/products/C14663/components?version=6.4.19.5) | Existing C0603 / `f8151fdc728a41ebbc304e11d39e5437` | 0, 0 | 0 | 0.074976 |

Evidence and limits:

- MAX has all 18 numbered pads. Supplier pin 1 is at
  (-4.799965,-4.400042) mm relative to its origin; native pin 1 is
  (+4.75,+4.40) mm. The rows reverse together, proving a 180 deg
  zero-angle correction. The supplier row spacing is 9.599930 mm versus
  native 9.50 mm; its Y pitch agrees to source rounding. A symmetric
  0.05 mm side difference is not an origin shift. All 18 transformed
  supplier centres fall inside their correct native copper rectangles.
  Use the maker pin map and T-shaped paste, not the supplier paste pattern.
- AE201's exact product record points to a package named for A9001978.
  Its body outline is 1.00 x 0.55 mm and its two pads are centred at
  X=+/-0.432816 mm, with source pin 1 left and pin 2 right. Native chip
  lands are X=+/-0.50038 mm. Both source centres lie inside those lands.
  This supports retaining native centre and long-axis orientation only.
  The maker does not number the antenna terminals, and the shared package
  does not prove a unique 9002137 feeder/terminal orientation. No guessed
  origin shift or 180 deg correction is applied. Mount black side up.
- C204/C205 source centres are X=+/-0.420116 mm, L201 centres
  X=+/-0.433832 mm and R202 centres X=+/-0.432816 mm. All have pin 1
  left at zero angle. Native centres are +/-0.50038 mm for C204/C205/R202
  and +/-0.49911 mm for L201. All eight source centres lie within their
  same-number 0.59944 x 0.70104 mm native lands. The symmetric pitch
  differences do not justify shifting the component origin.
- C202/C203 use the existing C14663 package. Its centres are
  X=+/-0.700024 mm versus native +/-0.775 mm, with the same pin order.
  No package correction changes. Their new native positions are used below.
- These checks establish centre alignment, not equality of copper, paste,
  package tolerances, tape orientation or production pick-and-place data.
  No supplier package was copied into the board. No physical fit or reflow
  test, supplier approval or new online-preview result is claimed.

Absolute CPL values at the GNSS cutover. C202 and C203 moved on the
case-control board. Use their current native centers and angles.

| Ref | X (mm) | Y (mm) | Rotation (deg) | Side |
| --- | ---: | ---: | ---: | --- |
| U201 | 103.700000 | -86.500000 | 270 | Top |
| AE201 | 99.400000 | -67.700000 | 0 | Top |
| C204 | 92.229580 | -69.328140 | 0 | Top |
| C205 | 96.148800 | -79.724360 | 270 | Top |
| L201 | 95.349970 | -82.150060 | 0 | Top |
| R202 | 96.148800 | -86.729680 | 270 | Top |
| C202 | 100.400000 | -78.350000 | 90 | Top |
| C203 | 102.500000 | -78.350000 | 90 | Top |

The old DAN manual-fit exclusion and 21 x 21 mm local-stencil proposal are
historical and do not apply to MAX. U201 is selected for JLC SMT assembly.
C206/C207/C208 are DNP and must not appear as fitted CPL rows.

### Front-side placement update - 2026-11-13

R101, R102, R303, R501-R506, C501 and C502 now use the front side.
C302 and C303 moved on the front. These thirteen non-polar parts use their
native centres and angles. The other 74 supplier CPL rows are unchanged.
U201 keeps its +180 degree correction. J100, J101, J301 and J501 keep their
supplier origin corrections.

The BOM still has 87 fitted parts and 44 JLC groups. The full CPL has 85
top rows and two bottom rows. The SMD position file has 85 top rows and
one bottom row. Do not omit J100 to make this look like one-sided SMT.
The changed layout passes native DRC and the fitted 3D space checks.
No new supplier preview, physical fit or reflow test is claimed.

### Test board connector position

The old J101 position in the table above is obsolete. For C265016 use
**X=86.500, Y=-129.400 mm, 90 degrees, Bottom** in the JLC CPL.
Rotate the supplier pattern in the component-side view before converting
the pad positions to front-view coordinates. The origin is the midpoint
of the two holes, not the center of the housing.

Check the numbered pins, not just the two holes. Both 90 and 270 degrees
put a pin in each hole. Only 90 degrees puts pin 1 at Y=-128.400 mm
(VBAT, `+`, nearest the battery) and pin 2 at Y=-130.400 mm (GND).
The opening must face the `JST-PH` text and USB-C. At 270 degrees the
housing covers H3. Check the rear production view before hand soldering.

### Case controls

Use the cathode mark, not the LED body, to check D401. The [C125094
supplier package](https://easyeda.com/api/products/C125094/components?version=6.4.19.5)
has pad 1 on the left and pad 2 on the right at zero rotation. Its origin
is between the two pads. Use the native center and angle.

SW401 is now [C110293](https://easyeda.com/api/products/C110293/components?version=6.4.19.5).
Supplier lands 1 and 3 match native contact 1; land 2 matches contact 2.
Lands 4 and 5 match the two shell pads. Align the three contact centers,
not the extended shell lands. Apply the +0.075 mm X correction to the native
anchor: CPL X=120.225, Y=-78.800 mm and 90 degrees, top side.
Check that the plunger points toward the right wall in the supplier preview.



## Sources

Stock sources are linked in the tables and JSON. Maker sources used for each check are below. Their licenses and notices remain in force.

- **Current MAX receiver:** [MAX-F10S data sheet R03](https://content.u-blox.com/sites/default/files/documents/MAX-F10S_DataSheet_UBXDOC-963802114-12732.pdf), pp. 9 and 17; [integration manual R01](https://content.u-blox.com/sites/default/files/documents/MAX-F10S_IntegrationManual_UBXDOC-963802114-12892.pdf), pp. 67-68 for copper and 150 um T-paste, pp. 70-72 for reflow; [maker product page](https://www.u-blox.com/en/product/max-f10s-module), with the lifecycle-text caveat above.
- **Current antenna and matching:** [KYOCERA AVX 9002137 data sheet, TDS-ANT-0105 Rev 1, 2024-08-21](https://datasheets.kyocera-avx.com/9002137.pdf), pp. 3-4 for body, black-side-up orientation and -06 matching; [maker -06 Gerbers](https://www.kyocera-avx.com/download/antennas/GERBER/9002137-06_GERBERS.zip); [Murata C205 reference sheet](https://datasheet.lcsc.com/datasheet/pdf/43b3a099e02b4c7496c97734c8c3e597.pdf?productCode=C161316).
- **Historical DAN and retained NINA evidence:** [DAN data sheet](https://content.u-blox.com/sites/default/files/documents/DAN-F10N_DataSheet_UBXDOC-963802114-13074.pdf); [DAN type mapping](https://content.u-blox.com/sites/default/files/documents/DAN-F10N-IP_IN_UBXDOC-304424225-20037.pdf); [DAN PCN](https://content.u-blox.com/sites/default/files/documents/DAN-F10N-00B-SPG701_PCN_UBXDOC-304424225-21037.pdf); [NINA data sheet R15](https://content.u-blox.com/sites/default/files/NINA-B3_DataSheet_UBX-17052099.pdf); [NINA page](https://www.u-blox.com/en/product/nina-b30-series-open-cpu-0); [NINA page CSS](https://www.u-blox.com/styles.9d2d270abe7dcc371c2e.css).
- **J101 finish and fit:** [JST FAQ](https://www.jst.com/resources/faq/); [PH catalogue](https://www.jst.com/wp-content/uploads/2021/09/ePH.pdf).
- **Selected J100:** [GCT controlled drawing](https://gct.co/files/drawings/usb4105.pdf), B4, 2023-12-18; [J100 part, land and process evidence](j100-replacement.md). Earlier SparkFun/BSC source facts remain in `nina-b306.md`.
- **J501 selection:** [Molex 1051620001 drawing](https://www.molex.com/content/dam/molex/molex-dot-com/products/automated/en-us/salesdrawingpdf/105/105162/1051620001_sd.pdf); [readable maker drawing copy](https://www.ftcelectronics.ee/datasheets-c4/1051620001.pdf); [Molex thermal sheet](https://media.distrelec.com/Web/Downloads/_t/ds/105162-0001_eng_tds.pdf); [JLC C3177046](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C3177046).
- **J301 copper and stencil:** [Hirose product](https://www.hirose.com/en/product/p/CL0586-0521-0-55); [Hirose maker catalogue](https://datasheet.lcsc.com/datasheet/pdf/6e8da5fecf0f520788a618d6da1919a1.pdf?productCode=C202112).
- **Stencil process:** [JLC stencil capabilities](https://jlcpcb.com/resources/jlcpcb-stencil), including 0.15 mm foil and electropolishing; [area-ratio guide](https://jlcpcb.com/blog/stencil-aperture-design-geometry-area-ratio-tips); [default opening changes and the order-remark exception](https://jlcpcb.com/help/article/opening-process-standard-of-stencil).
- **Display capacitor selection:** [Samsung CL21B105KBFNNN](https://product.samsungsem.com/mlcc/CL21B105KBFNNN.do); [Yageo CC0603KRX7R9BB104](https://yageogroup.com/download/specsheet/CC0603KRX7R9BB104). The earlier TDK alias is not used.
- **Selected output capacitors:** [Samsung CL32B226KAJNNN](https://product.samsungsem.com/mlcc/CL32B226KAJNNN.do); [exact order code, package and curve evidence](c105-c106-replacements.md).
- **Selected L100:** [Murata DFE252012F series sheet](https://www.murata.com/~/media/webrenewal/products/inductor/chip/tokoproducts/wirewoundmetalalloychiptype/m_dfe252012f.ashx); [land and current evidence](l100-replacements.md).
- **L301 and F100:** [Coilcraft exact part](https://www.coilcraft.com/en-us/products/power/shielded-inductors/ferrite-drum/lps/lps4018/lps4018-473/); [Coilcraft drawing](https://www.coilcraft.com/getattachment/d8b3e874-fe66-42c1-bb23-7d42846deccf/lps4018d.gif?lang=en-US); [Littelfuse maker sheet, 2017](https://jlcpcb.com/api/file/downloadByFileSystemAccessId/8588909033121701888).
- **Generic passive ratings:** [Fenghua 1 uF](https://www.fhcomp.com/zh-cn/product_info/?prod_code=0603B105K100NT); [Yageo 100 nF](https://yageogroup.com/download/specsheet/CC0603KRX7R9BB104); [CCTC maker sheet](https://datasheet.lcsc.com/datasheet/pdf/71a9f8eccc4da164324d4a716182c5e3.pdf?productCode=C376765); [Samsung 10 uF](https://product.samsungsem.com/mlcc/CL10A106KP8NNN.do); [UNI-ROYAL maker sheet](https://www.uni-royal.cn/en/images/userfile/file/1753752986c56505e6d9ab55c7.pdf); [Murata maker sheet](https://datasheet.lcsc.com/datasheet/pdf/f85b01b3a1a015a5ec4a9f03876e0063.pdf?productCode=C88970).
- **Historical capacitor candidates, not the current C203:** [Yageo 33 pF](https://yageogroup.com/download/specsheet/CC0603JRNPO9BN330); [Old Samsung NRND part](https://product.samsungsem.com/mlcc/CL10A475KO8NNN.do); [Samsung current 10 V candidate](https://product.samsungsem.com/mlcc/CL10A475KP8NNN.do); [Samsung current 16 V replacement](https://product.samsungsem.com/mlcc/CL10A475KO8NQN.do).
- **Selected NINA stock:** [JLC C6127317](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C6127317).
- **External parts:** [JLC Global Sourcing](https://jlcpcb.com/help/article/how-to-use-jlcpcb-global-sourcing-parts-service); [consignment process](https://jlcpcb.com/help/article/how-to-consign-parts-to-jlcpcb). Order-specific intake and attrition rules still apply.
- **Stencil process:** [JLC detailed thickness guide](https://jlcpcb.com/blog/how-to-choose-a-solder-paste-stencil); [stencil capabilities](https://jlcpcb.com/capabilities/pcb-stencil-manufacturing).
- **Carrier process:** [Standard PCBA capabilities](https://jlcpcb.com/capabilities/pcb-assembly-capabilities); [rails and fiducials](https://jlcpcb.com/help/article/how-to-add-edge-rails-fiducials-for-pcb-assembly-order); [panel rules](https://jlcpcb.com/help/article/pcb-panelization).

## Data files

- [Assembly decision record](../build/assembly-decisions.json), including historical 83-placement data and the retained supplier-alignment method.
- [Current full BOM](../build/locus-bom.csv).
- [Current JLC BOM](../build/locus-jlc-bom.csv).
- [Current corrected JLC CPL](../build/locus-jlc-cpl.csv).
- [Earlier public confirmation records](../build/jlc-smt-confirmation-20261111.json).
- [Earlier 46-group results](../build/jlc-smt-confirmation-20261111.csv).

The earlier files are research records, not the current production BOM or CPL.
