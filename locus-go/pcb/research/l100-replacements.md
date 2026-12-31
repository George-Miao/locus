# L100 replacement selection

## Decision

Applied on 2026-11-12: **Murata DFE252012F-1R5M=P2**,
**JLCPCB C909806**, for L100. This shielded 1.5 uH, +/-20% part has a
smaller body, the same 1.2 mm maximum height and lower maximum DCR than
the former Wurth 74438334015. It uses new Murata lands and copper
restrictions, not the former footprint. [M1-M3]

The exact JLC public detail response was retrieved at
**2026-11-12 11:26:36 UTC**. It returned `code=200`,
`componentCode=C909806`, and `componentModelEn=DFE252012F-1R5M=P2`.
`stockCount` was **5168** and `canPresaleNumber` was **4410**. These are
separate fields, not quantities to add together. [J1]

The schematic, PCB, BOM, footprint, short L1/L2 routes and fitted model
are updated. Circuit connections and upstream files are unchanged.
U201 remains DAN-F10N-00B, type DAN-F10N-00B-00. The board remains
44.2 x 66.2 x 1.6 mm. No account or order action was taken. [R1]

## Electrical basis and limits

| Property | Selected Murata part | Former Wurth basis |
| --- | --- | --- |
| Inductance | 1.5 uH +/-20%, measured at 1 MHz | 1.5 uH +/-20%, measured at 100 kHz and 10 mA |
| DCR | 48 milliohm typical, 58 milliohm maximum, reference ambient 20 C | 80 milliohm typical, 96 milliohm maximum, at 20 C |
| Published saturation criterion | 3.8 A rated at 30% inductance decrease; 4.3 A typical in the series table | 3.9 A typical at 10% decrease; 7.1 A typical at 30% decrease |
| Published thermal criterion | 2.7 A rated at 40 C temperature rise; 3.2 A typical, reference ambient 20 C | 3.3 A at 40 K rise on the stated large IEC Class C test copper |
| Component temperature | -40 to +125 C, including self-heating | -40 to +125 C |
| Construction | Flat wire, magnetic iron powder/metal alloy, magnetically shielded | Shielded MAPI part |

Murata's series table labels the current columns `Max. (Typ.)`; the
product sheet calls the 3.8 A and 2.7 A values rated currents. The
allowable DC current is the smaller of the inductance-drop and
self-heating limits. The 3.8 A number is **not a 10%-drop rating**, and
neither current rating is a measured result on the Locus PCB. [M1-M3, R2]

The selected part meets the requested 1.3 A selection basis:

- The stated 30%-drop current is 3.8 / 1.3 = **2.92 times** the basis,
  with 2.5 A numerical headroom at that drop criterion.
- The exact-part maker L-current plot, at 20 C, was inspected. It shows
  roughly 1.45 uH at zero current and about 1.4 uH at 1.3 A.
  **[INFERENCE]** The plotted decrease at 1.3 A is only a few percent,
  and the plotted 10%-drop crossing is roughly 2 A. These are visual
  estimates from a typical curve, not a guaranteed 10%-drop specification
  or a hot-temperature limit. The plot is for DFE252012F-1R5M, not a
  neighboring inductance value. [M2, page 3]
- The thermal rating is 2.7 / 1.3 = **2.08 times** the basis. The maker's
  typical thermal curve is below 10 C rise near 1.3 A. That curve does
  not establish the temperature rise inside this case or on its smaller
  solder lands. [M1; M2, page 4]
- Maximum room-temperature DCR falls by **39.6%**. At 1.3 A, `I^2 * R`
  gives **0.0980 W**, versus 0.1622 W for 96 milliohm. These are DC copper
  loss calculations only. They exclude core loss, AC winding loss and
  the increase of resistance when hot. Lower DCR alone is not proof of
  improved converter efficiency. [M1, R2]

### Relation to TPS63031

TI uses 1.5 uH in its example and asks for low DCR. Its inductor-selection
section requires the peak current to be calculated at minimum boost
input voltage, then recommends a saturation current 20% above that
calculated peak. The datasheet's 1.3 A maximum switch-current entry is
an **average switch current limit**, specified at VIN = VINA = 3.6 V and
TA = 25 C. It is not a universal peak-current clamp. [T1, sections 7.5
and 9.2.2.2]

The selected part has substantial headroom above the project's 1.3 A
basis, including above 1.56 A if a 20% margin is applied to a 1.3 A peak
assumption. This does not turn that assumption into an actual load
calculation. TI gives, in boost mode:

`D = (VOUT - VIN) / VOUT`

`IPEAK = IOUT / (efficiency * (1 - D)) + VIN * D / (2 * f * L)`

The final input-voltage/load envelope and hot inductor current waveform
have not been measured. Keep that existing whole-system qualification
limit explicit. The 20 C curve and lower DCR support this selection;
there is no claim that it preserves the incumbent's much higher
3.9 A typical **10%-drop** capability. The published frequency curve
is also well below resonance around the TPS63031's 2.2-2.6 MHz oscillator
range, but it is not a core-loss model. [M2, T1, R1-R2]

## Exact mechanical and land-pattern comparison

Dimensions below are in mm, in a footprint-local coordinate system with
the terminals along X and the body centered at (0, 0). Rotation and
board-side mirroring must be applied when using the pattern. The native
library was read directly; no package-name match was used as proof. [R3]

| Feature | Former native MAPI-3012 | Murata DFE252012F recommendation |
| --- | --- | --- |
| Body X | 3.0 +/-0.2 | 2.5 +/-0.2 |
| Body Y | 3.0 +/-0.2 | 2.0 +/-0.2 |
| Maximum height | 1.2 | 1.2 |
| Maximum body rectangle | 3.2 x 3.2 | 2.7 x 2.2 |
| Terminal wrap length along X | Not needed for this comparison | 0.6 +/-0.2 |
| Each copper land, X x Y | 1.3 x 3.4 | 0.8 x 2.0 |
| Land centers, X | -1.05 and +1.05 | -1.00 and +1.00 |
| Inner copper gap | 0.8 | 1.2 |
| Overall land span, X x Y | 3.4 x 3.4 | 2.8 x 2.0 |

Murata dimensions were read from the maker's drawing, not reconstructed
from a distributor's `1008` package label. The maker gives 2.8 mm overall
land span, 1.2 mm gap and 2.0 mm width; each land is therefore
`(2.8 - 1.2) / 2 = 0.8 mm`. [M1; M3, printed page 139]

Applied footprint changes:

1. Replaced the MAPI lands with two 0.8 x 2.0 mm lands at X = +/-1.00,
   Y = 0. The left land spans X = -1.40 to -0.60 and the right land
   spans X = +0.60 to +1.40; both span Y = -1.00 to +1.00. The old
   pattern has 0.2 mm more copper inward on each side and 0.7 mm more
   copper at each Y end. Do not retain it and call it maker-approved.
2. Updated mask, paste and fabrication geometry for the 2.5 x 2.0 x 1.2 mm
   part. The maker gives no separate numerical stencil reduction or mask
   expansion. The pad-defined mask and paste use the copper dimensions.
   The conservative 3.9 mm courtyard remains. The short L1/L2 traces now
   enter through the outer pad edges at their existing 0.30 mm width.
   The circuit connections and other routes remain unchanged. [R3; M1]
3. Applied the Murata mounting restriction, not just the old Wurth strip.
   Murata says its metal-alloy core has low insulation resistance and:
   **"Do not make any through holes and copper pattern under the coil.
   except a copper pattern to the electrode."** It also says other
   components must not contact this part. [M3, printed page 136]

For the replacement layout, keep unrelated mounting-layer copper out
of the full maximum-body rectangle X = -1.35 to +1.35,
Y = -1.10 to +1.10, except the terminal lands and their direct electrode
connections. Keep through-vias out of this whole rectangle. The central
copper-free region must cover at least X = -0.60 to +0.60 and
Y = -1.10 to +1.10. The former strip was too narrow for the new land gap.
The applied footprint has four F.Cu rule areas: a 1.2 x 3.4 mm central
strip, a 2.7 x 2.2 mm body area, and two edge strips beyond the Y ends
of the lands. The central and edge strips forbid tracks. All four
areas forbid vias and pours. The body area allows direct electrode
traces. Native DRC passed with these rules and the new routes. [R3; M3]

**[INFERENCE]** The low-insulation-resistance warning is a mounting-surface
contact rule. The cited catalog does not explicitly prescribe removal
of buried or opposite-side planes, so this note does not invent an
all-layer copper cutout. It also does not treat solder mask over an
unrelated mounting-layer trace as a substitute for the stated no-copper
rule. The smaller body and unchanged maximum height do not need a larger
case or PCB. They do not prove a reflow or thermal result. [M1-M3]

## Exact order suffix and JLC supply fields

Keep the full order code **DFE252012F-1R5M=P2**. Murata identifies `=P2`
as embossed tape on a 180 mm reel, 3000 pieces per standard reel. The
catalog lists 8.0 +/-0.2 mm tape and 4.0 +/-0.1 mm feed pitch. A 3000-piece
factory reel is not the same thing as JLC's minimum assembly quantity.
Do not replace `F` with `PD`, or omit `=P2`. [M1-M3]

The JLC response retained the following fields separately. Values are
raw API values, not combined or normalized into a new MOQ: [J1]

| JLC field | Value |
| --- | --- |
| `stockCount` | 5168 |
| `overseasStockCount` | 5168 |
| `canPresaleNumber` | 4410 |
| `isBuyComponent` | `"1"` |
| `noBuyReason` | `null` |
| `minPurchaseNum` | 1 |
| `preMinPurchaseNum` | 103 |
| `minPresaleNumber` | 0 |
| `leastNumber` | 5 |
| `leastPatchNumber` | 5 |
| `encapsulationNumber` | 3000 |
| `lossNumber` | 2 |
| `componentLibraryType` | `expand` |
| `componentStatus` | `yes` |
| `assemblyComponentFlag` | `false` |
| `assemblyMode`, `assemblyModeBatch` | `smtWeld`, `smtWeld` |
| `assemblyProcess` | `SMT` |
| `needAuditFlag` | `false` |

The positive stock and purchase fields come from JLC itself, not merely
an LCSC retail identity. The separate `assemblyComponentFlag=false`
field is preserved without redefining it. This public response is not
stock reservation, account-specific order approval, or a quotation for
an assembly batch. No account action was taken. [J1]

## Alternatives considered

All JLC identities below passed the same `code=200`, exact component-code
and exact full-MPN comparison. Retrievals were at 2026-11-12
11:26:36 UTC; precise times and minimum-order fields are in the evidence
JSON. [J1-J4]

| Exact part | JLC code; stock / presale | Assessment |
| --- | --- | --- |
| Murata DFE252012F-1R5M=P2 | C909806; 5168 / 4410 | Selected: 58 milliohm max, 3.8 A at 30% drop, smaller body, 1.2 mm max height, full land and typical curve evidence. |
| Coilcraft XFL3012-152MEC | C3911624; 11 / 11 | Credible but much less stock. 72 milliohm max; 1.3 / 1.8 / 2.2 A at 10 / 20 / 30% drop, at 25 C. Thermal current 1.6 / 2.2 A at 20 / 40 C rise. Its 1.3 mm maximum mounted height adds 0.1 mm. Lands are 1.0 x 2.90 mm on 2.03 mm centers, also not the native pattern. Its 10%-drop rating has no numerical margin over 1.3 A. [C1-C3] |
| TDK VLS201612CX-1R5M-1 | C7413148; 0 / 0 | Credible 2.0 +/-0.2 x 1.6 +/-0.2 x 1.2 mm max shielded ferrite part. Maker gives 89 milliohm max, 1.62 A rated at 30% drop and 1.90 A at 40 C rise; 105 C maximum component temperature. Not presently stocked in the checked JLC response. No claim that 1.62 A is a 10%-drop rating. [D1] |
| Murata DFE252012PD-1R5M=P2 | C1333787; 0 / 0 | Separate MPN, not an interchangeable suffix. Rejected on the public zero-stock result; not fully qualified here. |

For the Coilcraft alternative, `E` is the lead-free tin-silver-copper
termination and `C` is a 7-inch machine-ready reel. Coilcraft specifies
2000 parts per full C reel; JLC's `encapsulationNumber` was 3000. The
mismatch is retained in the raw evidence and is not used to redefine
Coilcraft's order code. It does not affect the selected Murata part,
whose maker and JLC reel counts agree. [C1-C2, J2]

## Evidence and actual remaining limits

The companion file is `pcb/build/l100-replacements.json`. It contains
bounded raw JLC fields, exact request URLs, UTC retrieval times, source
hashes where available, document dates, maker excerpts and clearly
separated calculations/visual estimates. Manufacturer-authored sheets
served by distributor mirrors are identified as such. The older curve
sheet is not mislabeled as a new revision.

The part selection and required land/keepout changes are complete.
Native all-severity ERC and DRC passed. There are no open connections
or schematic differences. The rebuilt case fit checks also passed.
The remaining limits are the lack of a guaranteed 10%-drop or hot-current
specification and the lack of measured system current, temperature,
core loss and solder-joint results. The generic KiCad 2520 model has the
correct nominal body and maximum height; it is not exact Murata CAD.
See [3D model sources](3d-integration.md).

## Sources

- R1: `DESIGN.md`, compact case and PCB size, power budget and test limits;
  `pcb/research/power-integration.md`, TPS63031 section.
- R2: `pcb/research/power-integration.md`, "Former Wurth choice" section,
  maker revision 003.001, 2024-03-12.
- R3: The former native `L_Wuerth_MAPI-3012` supplied the baseline land
  dimensions above. The applied source is
  [`L_Murata_DFE252012F.kicad_mod`](../kicad/Locus-FR4.pretty/L_Murata_DFE252012F.kicad_mod).
- M1: [Murata DFE252012F series sheet](https://www.murata.com/~/media/webrenewal/products/inductor/chip/tokoproducts/wirewoundmetalalloychiptype/m_dfe252012f.ashx).
  Maker-hosted; no printed revision/date. PDF creation metadata is
  2016-06-06; HTTP Last-Modified is 2016-06-20. Retrieved
  2026-11-12 11:23:59 UTC. The body of the sheet identifies DFE252012F;
  its stale PDF title metadata says DFE201612C and is not used as identity.
- M2: [Murata exact-part Product Search Data Sheet, distributor mirror](https://static.chipdip.ru/lib/131/DOC043131662.pdf).
  Last updated 2021-01-26. Pages 1-2: exact suffix, body and ratings;
  page 3: 20 C L-current and frequency plots; page 4: thermal plot.
  Retrieved 2026-11-12 11:24:00 UTC.
- M3: [Murata O05E catalog, maker-authored copy hosted on TI E2E](https://e2e.ti.com/cfs-file/__key/communityserver-discussions-components-files/196/o05e.pdf).
  Dated 2019-01-25; product specifications as of August 2018.
  Printed pages 26, 136, 139 and 150 (PDF pages 28, 138, 141 and 152):
  ratings, metal-alloy copper restriction, lands and tape.
  Retrieved 2026-11-12 11:26:49 UTC.
- T1: [TI TPS63030/TPS63031 datasheet](https://www.ti.com/lit/ds/symlink/tps63031.pdf),
  SLVS696D, revised April 2020, sections 7.5 and 9.2.2.2.
  Retrieved 2026-11-12 11:26:47 UTC. A newer HTTP file timestamp is not
  treated as a newer electrical-specification revision.
- C1: [Coilcraft XFL3012 sheet](https://www.coilcraft.com/getmedia/f76a3c9b-4fff-4397-8028-ef8e043eb200/xfl3012.pdf),
  Document 747-1 revised 2026-03-10; electrical page 747-2 and following
  pages show revision 2025-03-10. Retrieved 2026-11-12 11:28:25 UTC.
- C2: [Coilcraft XFL3012-152 exact product page](https://www.coilcraft.com/en-us/products/power/shielded-inductors/molded-inductor/xfl/xfl3012/xfl3012-152/),
  undated live page, reader retrieval 2026-11-12 11:27:01 UTC.
- C3: [Coilcraft physical drawing](https://www.coilcraft.com/getattachment/02b6f684-78f7-41d5-8676-8d7ea7ead2c6/xfl3012d-(1).gif),
  undated drawing; retrieved 2026-11-12 11:26:47 UTC.
- D1: [TDK VLS201612CX-1 sheet, JLC-linked maker-authored copy](https://wmsc.lcsc.com/wmsc/upload/file/pdf/v2/lcsc/2404241401_TDK-VLS201612CX-1R5M-1_C7413148.pdf),
  dated 2018-07-09. Readable conversion retrieved 2026-11-12
  11:27:05 UTC; the direct byte route did not supply a usable PDF.
- J1: [JLC exact C909806 detail](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C909806).
- J2: [JLC exact C3911624 detail](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C3911624).
- J3: [JLC exact C7413148 detail](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C7413148).
- J4: [JLC exact C1333787 detail](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C1333787).
  All JLC detail retrievals: 2026-11-12 11:26:36 UTC. Full precision is
  retained in the JSON. Availability can change after that snapshot.
