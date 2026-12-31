# J100 - JLCPCB replacement selection

## Decision

Applied on 2026-11-12: **Global Connector Technology USB4105-GF-A,
JLCPCB C3020560**. The schematic, PCB and BOM use the new part and
`Locus-Power:USB-C-GCT-USB4105-GF-A`. U201 remains DAN-F10N-00B,
type DAN-F10N-00B-00. Circuit connections and upstream files are unchanged.

The GCT part has a current exact-MPN JLC record, an active maker listing,
a controlled drawing and an installed native KiCad footprint. Its shell
slot centers and locating holes match the corrected project footprint.
The saved USB package model already identifies this GCT family. These are
better grounds for this choice than a generic 16-pin connector listing.
Do not copy the stock footprint without the local FR-4 corrections below.
[S1-S5, S7]

## Current supply

The two candidate records below returned JSON `code=200`, the requested
component code and the exact complete MPN. Both return
`isBuyComponent="1"`, `componentStatus="yes"`, `noBuyReason=null`,
`componentLibraryType="expand"`, and `assemblyProcess="SMT"`. [S1, S2]

| Item | Selected GCT | HRO alternative |
| --- | --- | --- |
| MPN | USB4105-GF-A | TYPE-C-31-M-12 |
| JLC code | C3020560 | C165948 |
| `stockCount` | 17536 | 277014 |
| `canPresaleNumber` | 15881 | 263794 |
| `minPurchaseNum` | 1 | 1 |
| `preMinPurchaseNum` | 9 | 49 |
| `leastPatchNumber` | 0 | 2 |

Exact request times and full responses are in
[`../build/j100-replacement.json`](../build/j100-replacement.json).
The records were read on 2026-11-12 UTC. Keep stock, presale, minimum
purchase and assembly quantities separate. No stock is reserved. These
public records do not establish account allocation or an accepted order.

HRO has more stock, but its installed footprint has longer signal lands,
a different signal-row position, different wide-land X positions and
shorter front shell slots. The GCT part is closer to the current board
and has a matching saved package model. Stock alone does not make HRO a
better replacement. [S2, S4-S7]

## Maker identity and ratings

The GCT drawing is USB4105, revision B4, dated 2023-12-18. The order key
maps `GF` to gold flash, `A` to tape and reel, and the absent final stake
suffix to a 0.95 mm shell stake. Do not substitute a `-060` or `-120`
version without recording the different stake length. [S3]

- USB Type-C receptacle for USB 2.0, top mount, horizontal entry.
- 16 mating contacts, with shared power/ground tails forming 12 SMT lands.
  JLC lists 12P; use the maker contact map, not this catalog count, for wiring.
- 5 A combined VBUS rating, 48 V DC rating, and 20,000 mating cycles.
  These ratings do not change the circuit's permitted USB input current.
- LCP UL 94V-0 housing, copper-alloy contacts and stainless-steel shell.
- Operating temperature: -40 to +85 C.
- Maker product page: solder peak 255 to 260 C maximum, 5 seconds. This is
  a component limit, not a new board reflow profile. [S3, S4]

## Electrical interface

The replacement supports both USB2 plug orientations. Keep both separate
CC pull-downs, both D+ contacts, both D- contacts, the unused SBU contacts
and the existing shield-to-ground path. The current native net map was
read from the saved PCB. [S3, S5]

| Current project pad | GCT mating contacts | Function |
| --- | --- | --- |
| GND | A1, B12 | Ground |
| GND2 | A12, B1 | Ground |
| VBUS1 | A4, B9 | Raw connector input, before F100 |
| VBUS2 | A9, B4 | Raw connector input, before F100 |
| A5 | A5 | CC1 |
| B5 | B5 | CC2 |
| A6, B6 | A6, B6 | D+ |
| A7, B7 | A7, B7 | D- |
| A8, B8 | A8, B8 | SBU1 and SBU2, not connected |
| SHLD1 through SHLD8 | Shell | Existing shield net through R100 |

The installed GCT footprint uses the USB contact numbers and `SH` for its
shell pads. The project uses grouped names and duplicate shell pad names.
Map these names when making the project footprint; a direct footprint-ID
swap would not preserve the current schematic pad interface.

## Native footprint comparison

At selection, the installed GCT pattern was compared with the former
`Locus-Power:USB-C-16P-4LAYER-ISOLATED`. Aligning their locating holes
requires a +4.02 mm Y shift in the component-side local frame.
J100's board position did not move. [S3, S5, S6]

| Feature | Former project pattern | GCT pattern after alignment |
| --- | --- | --- |
| Locating holes | X +/-2.89, Y 1.415; diameter 0.65 mm | Same |
| Rear shell slots | X +/-4.32, Y 0.915; 0.60 x 1.70 mm | Same |
| Front shell slots | X +/-4.32, Y 5.095; 0.60 x 1.40 mm | Same |
| Eight narrow lands | 0.30 x 1.15 mm; Y 0.350 | 0.30 x 1.15 mm; Y 0.340 |
| Four wide lands | 0.60 x 1.055 mm; Y 0.3025 | 0.60 x 1.15 mm; Y 0.340 |

All dimensions are mm. The eight narrow lands differ by 0.010 mm in Y.
The four project wide lands are 0.095 mm shorter than the GCT recommended
lands. Their shortened ends preserve clearance to the locating holes.
The shell slots were already corrected before this replacement.
Their positions and sizes remain unchanged.

**The stock GCT footprint is not ready to use unchanged.** The board's
native hole-to-copper rule is 0.25 mm. For its A1 land and the adjacent
0.65 mm locating hole, the stock rounded-land geometry gives about
0.1944 mm clearance. This calculation includes the land's 0.15 mm corner
radius. The stock footprint also puts paste on its shell slots, while the
project uses manual shell solder with no shell stencil apertures. [S5, S6]

The applied GCT-specific project footprint keeps all 20 logical pad
names, the local hole clearance, mask rules and no-shell-paste process.
The eight narrow lands use Y = 0.340 mm. The four wide lands remain
shortened; they are not an exact maker pattern. GND and GND2 keep their
existing direct zone connections. The symbol is now `USB_C_GCT_USB4105`.
Its pin types and wiring, J100's position and USB routes are unchanged.

## Size and case limits

The drawing gives a nominal body of 8.94 x 7.35 x 3.31 mm. Its general
X.XX tolerance is +/-0.15 mm, so the drawing-based maximum box is
9.09 x 7.50 x 3.46 mm. The case source now reserves 9.14 x 7.60 x 3.46 mm.
Only the reserved height increased by 0.15 mm. The opening center and
outer case size remain unchanged. [S3, S8]

The current USB opening is 12.4 mm wide and 4.6 mm high, with 0.6 mm corner
radii. Its center is 1.655 mm behind the PCB mounting plane. At the same
mounting plane, the GCT maximum-height box leaves 0.495 mm to the far
opening edge. Its half-width is inside the opening's straight-sided span.
The rebuilt model passed the reserved-part and fitted-PCB intersection
checks. These checks do not prove physical connector fit or plug-load
strength. No larger outer case was needed. [S3, S8]

The 0.95 +/-0.15 mm stakes do not extend through the 1.6 mm PCB. Keep the
existing mounting-side manual shell solder process after reflow. This
choice does not establish plug-load strength or solder fill. The GCT
drawing does not impose the BSC drawing's 0.8 mm PCB recommendation, but
it also does not prove a particular 1.6 mm assembly process. [S3, S5]

## Evidence and sources

The saved board SHA-256 at selection was
`8bff7b7b4b724e82f3a20e8e489ffe9172c72988d8ef937a6130696463755d10`.
After application, native all-severity ERC and DRC passed with no faults,
no open connections and no schematic differences. The case fit checks
also passed. No solder or powered-board test was performed.

- S1: [JLC C3020560 detail](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C3020560), exact USB4105-GF-A record.
- S2: [JLC C165948 detail](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C165948), exact TYPE-C-31-M-12 record.
- S3: [GCT USB4105 controlled drawing](https://gct.co/files/drawings/usb4105.pdf), B4, 2023-12-18. The text and drawing page were read. The saved PDF hash is in the evidence JSON.
- S4: [GCT USB4105 maker page](https://gct.co/connector/usb4105), active status, materials, ratings, order options and solder-temperature limit. The separate full product-specification PDF could not be read; no extra claim is based on it.
- S5: [Current power circuit and process](power-integration.md), [applied GCT footprint](../kicad/Locus-Power.pretty/USB-C-GCT-USB4105-GF-A.kicad_mod), and [native board](../kicad/locus.kicad_pcb). The table above retains the former-pattern comparison; the applied footprint uses the changes stated below it.
- S6: Installed `Connector_USB:USB_C_Receptacle_GCT_USB4105-xx-A_16P_TopMnt_Horizontal`, KiCad footprint source revision `25a0b01dd7`. Exact installed path and measured differences are in the evidence JSON.
- S7: [Saved connector model source](3d-connector-models.md); [HRO maker drawing served by LCSC](https://datasheet.lcsc.com/datasheet/pdf/9e56b777c022540fcce7c7f67825f55e.pdf?productCode=C165948), revision A, 2020-12-08; installed `Connector_USB:USB_C_Receptacle_HRO_TYPE-C-31-M-12` from the same KiCad revision.
- S8: [Case source](../../model/src/build.py), with the new maximum USB height reserve, rebuilt through build123d MCP on 2026-11-12.
