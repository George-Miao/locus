# JLCPCB FR-4 check

Check date: 2026-11-10.

## Result

The corrected board passes the saved JLCPCB FR-4 checks. Native KiCad reports
0 DRC faults, 0 open connections, 0 schematic parity faults and 0 ERC faults.

The design basis is JLC04161H-3313, four-layer FR-4, nominal 1.6 mm,
1 oz outer copper, 0.5 oz inner copper, green mask and ENIG.

This is a local file check, not a JLCPCB review or order approval.
No files were uploaded. The original audit remains below as a failure record.
The applied corrections and remaining release checks follow that record.

## Original audit basis

- Board: `pcb/kicad/locus.kicad_pcb`.
- Nominal size: 44.2 x 66.2 mm; four copper layers; nominal thickness 1.6 mm.
- Comparison option: FR-4, 1 oz outer copper, 0.5 oz inner copper, green mask. These are check assumptions, not saved order choices.
- ENIG is the preferred finish for this layout. HASL needs a separate review of the USB slot rings and fine-pitch pads.
- The board has no saved material, dielectric stack or surface finish. USB impedance is not established.
- The native check used the saved copper fills. It did not refill or save the audit board. A refill under the new hole rule would change the copper that is under test.

The source PCB SHA-256 was `2ca0a7e7febefba225b2437dc8f050b83a21988a0662bf2ccdf1c1f08494f795`.

The source project SHA-256 was `5388cdf90dad5fad537038b895532254266a058a15c1bc8d80ae0bda2787f1be`.

Both hashes were unchanged after the check. The main audit PCB is an exact copy of the source PCB.

## Original audit measurements

All dimensions are in mm unless stated otherwise. A pass here applies only to the stated feature and option.

| Feature | Saved board | JLCPCB rule | Result |
| --- | --- | --- | --- |
| Track width | Minimum 0.10 | Four-layer 1 oz minimum 0.09 | Pass [S1, S2] |
| Different-net copper clearance | Native check passes the saved 0.10 minimum | Track spacing 0.09; pad-to-track 0.10 | Pass [S1] |
| Different-net SMD pad gap | Minimum 0.175 | Minimum 0.15 | Pass [S1] |
| Smallest electrical SMD pad axis | 0.25 | Minimum pad 0.25 x 0.25 | Pass [S1] |
| Via hole and copper diameter | 142 at 0.20/0.50; 17 at 0.30/0.60 | Minimum 0.15/0.25; preferred hole 0.20 | Pass [S1] |
| Via radial copper ring | 0.15 | Diameter difference at least 0.10; 0.15 preferred | Pass [S1] |
| Smallest NPTH | 0.65 | Minimum 0.50 | Pass [S1] |
| Via hole edge gap | Minimum 0.40052 | Via hole spacing 0.20 | Pass on an edge-gap basis [S1] |
| Other hole edge gaps | Via-NPTH 0.473109; via-PTH 0.494035; pad-hole pairs at least 0.60 | Pad hole spacing 0.45 | Pass against 0.45; no separate mixed-hole rule was found [S1] |
| Outer PTH hole to a different-net track | Minimum 0.370 | Minimum 0.28; 0.35 preferred | Pass [S1] |
| Inner PTH hole to different-net copper | Six cases at 0.250499 | Minimum 0.30 | Fail at J100 [S1] |
| Copper to board edge | Native check passes the saved 0.50 minimum | Routed edge 0.20; safety guide recommends 0.30 | Pass [S1, S10] |
| USB plated slot width | 0.60 | Order guide minimum 0.50 | Pass against the order guide [S3] |
| USB slot length/width | 2.03 and 2.83 | At least 2.0; 2.5 preferred | Minimum passes; short slots miss the recommendation [S3, S4] |
| Component PTH ring | J101: 0.225; J100: 0.19 and 0.20 | Four-layer 1 oz: minimum 0.15; 0.20 preferred | Generic minimum passes; 0.19 misses the recommendation [S1] |
| Mask opening to other-net trace | 109 pad-to-track pairs below 0.09; worst about 0.0001 | At least 0.09 | Fail [S1] |
| Mask web between pad openings | 50 pairs below 0.10; minimum 0.048 | Standard green mask bridge 0.10 | Fail [S1, S5] |
| Same-net parallel track gap | 0.10 and 0.20 | Minimum 0.25 | Fail [S1] |
| Visible silk line width | 218 shapes at 0.12; 5 at 0.10 | Standard stroke width 0.15 | Print/CAM risk [S3, S6] |
| Finished thickness | Nominal 1.6 | 1.44-1.76 for nominal 1.6 | Supported; case fit at the tolerance limits is not checked [S1] |
| Layer stack, material and USB impedance | Not set | Use a selected stack and its actual copper/dielectric values | Not approved [S8, S9] |

The edge-gap interpretation for drilled-hole spacing is conservative. The capability text does not define a separate mixed-hole or hole-to-slot rule. The hole measurements include rounded slots, not only round drills.

Do not select 2 oz copper for the present layout. Official pages give different four-layer 2 oz limits: 0.15/0.15, 0.16/0.16, and 0.16/0.20 for track width/space. The 0.10 tracks fail all of them. The component PTH rings also fall below the listed 2 oz value of 0.254. [S1, S2, S4]

## Original faults

### Mask openings

The board-wide mask expansion is zero, but local footprint values override it:

- U401, NINA: +0.1016 per pad.
- J501, microSD: +0.1016 per pad.
- J100, USB: +0.0635 on its electrical pad openings.

The 109 direct pad-to-track failures use the published 0.09 opening-to-trace rule. There are also 21 measured pad-to-via cases below that value. The source wording says traces; the via cases are kept separate from the direct trace count.

Two USB webs are 0.048. Seven other USB webs are 0.073. Two USB mask gaps next to NPTH openings are about 0.0951. The smallest NINA web is 0.0968. A passing copper pad gap does not make these drawn mask webs pass.

There are also explicit mask polygons: nine in U104 and four in J100. A separate test copy with zero pad margins on U401, J501 and J100 still had 57 mask findings, all involving these drawn polygons. A change to the global mask default alone is not sufficient. The pad margins and drawn mask shapes both need a review.

JLCPCB permits 1:1 pad-to-mask openings after its June 2025 LDI upgrade. It does not promise to reduce all custom expanded openings. Its mask guide permits removal of thin dams to make a common opening. Do not rely on CAM to preserve the present thin webs. [S1, S5, S7]

### Inner copper at J100

The failed 0.250499 gaps are:

- SHLD1 to GND on In1.Cu and In2.Cu.
- SHLD2 to GND on In1.Cu and In2.Cu.
- SHLD5 to GND on In1.Cu.
- SHLD8 to GND on In1.Cu.

Increase these clearances to at least 0.30, then refill the zones and check all connections. The two SHLD5/SHLD8 gaps on In2.Cu are already about 0.3405.

### Same-net copper gaps

Two separate parallel runs on `/3V3_PERIPH`, F.Cu, have narrow unfilled gaps:

| Position | Gap | Parallel run length |
| --- | --- | --- |
| X 103.30, Y 91.42415 | 0.10 | 1.0517 |
| X 98.50, Y 110.61 | 0.20 | 0.952 |

The scan checked parallel runs with at least 0.25 overlap. It excluded gaps already filled by same-net tracks, pads or zones at the measured point. These are not different-net electrical clearance faults. Join the same-net copper or increase the open gap to at least 0.25, while keeping all other clearances. [S1]

### USB slots and finish

SHLD5 and SHLD8 have 0.60 x 1.22 holes in 1.00 x 1.60 pads. Their smallest ring is 0.19. SHLD1 and SHLD2 have 0.20 rings.

The generic four-layer 1 oz PTH minimum is 0.15, but official HASL slot advice differs between pages. One page gives a 0.30 absolute minimum. Another gives 0.20 and recommends more than 0.30. Both name immersion gold as an alternative. The 0.19 rings are below both HASL values. No exact separate ENIG slot-ring minimum was found. Use ENIG as the design basis and obtain JLCPCB acceptance of the small slot geometry before release. [S1, S4, S11, S12]

The slot-width sources also differ: the capability cell lists 0.35 for multilayer boards, the order guide requires 0.50, and one blog states a 0.65 tool limit. This check uses the specific 0.50 order rule. It does not hide the source conflict.

### Silkscreen

There is no visible silk text. There are 223 graphic strokes below the standard 0.15 width. The special 0.10 high-precision option is stated for characters, not for every graphic shape.

A 0.15 KiCad silk-clearance check also reports one 0.10 gap between U102 and L100 marks and six J101 edge gaps of 0.13. The six edge warnings come from applying the same KiCad clearance at the board edge; the retrieved JLCPCB text does not state a separate 0.15 silk-to-edge limit. Keep them as local print-margin warnings, not as six extra supplier rule failures.

## Original native check evidence

The native audit reports:

- 199 solder-mask findings.
- 6 plated-hole clearance errors.
- 7 silk warnings.
- 0 open connections.

The 223 thin silk strokes, 50 thin mask-web pairs, and two same-net gaps are separate geometry results. They are not added to the native DRC count.

The earlier zero-fault board check used local rules. Those rules allowed zero mask-to-copper clearance and 0.25 hole-to-copper clearance. They did not prove JLCPCB compliance.

Evidence is in `pcb/build/jlcpcb-fr4-20261110/`:

- `drc.json`: native audit of the saved board copper.
- `measurements.json`: dimensions, counts, positions and item IDs.
- `locus.kicad_dru`: added checks for inner PTH holes, PTH rings, SMD pads and outer PTH hole-to-track clearance.
- `locus.kicad_pro`: copied project, with 0.09 mask-to-copper and 0.15 silk checks.
- `zero-mask-margin-check/`: separate mask-only test; not a fixed board for production.

Reproduce the original native audit from the repo root:

```sh
nix develop --no-write-lock-file --command env -u LD_LIBRARY_PATH kicad-cli pcb drc --severity-all --format json --output pcb/build/jlcpcb-fr4-20261110/drc.json pcb/build/jlcpcb-fr4-20261110/locus.kicad_pcb
```

Do not add `--refill-zones` when checking the original saved fills. Use a separate copy for a refill test after a rule change.

## Earlier FR-4 corrections

This section records the first FR-4 change. The current assembly changes
below replace its USB geometry and process assumptions. The corrected source
is in `pcb/kicad/`. The original audit files are not manufacturing files.

- U401 and J501 now use zero mask expansion.
- All 20 named J100 pads now use zero mask expansion. The four separate
  mask polygons are removed. The existing plated pads supply the openings.
  The two NPTH mask margins remain 0.127 mm.
- U104 now has nine pad-owned mask openings at 1:1 copper size.
  Its nine separate mask polygons are removed. All ten custom paste
  polygons remain. Pad-generated paste is not enabled.
- The six USB inner-hole gaps are corrected by a zone refill under the
  new 0.30 mm rule. The two larger In2.Cu gaps remain 0.3405 mm.
- Two 0.30 mm copper tracks fill the two same-net gaps across their full
  parallel lengths. No original track is moved or narrowed.
- Silk strokes are at least 0.15 mm. The JST edge marks are shorter.
  The SOT-23-6 and WSON pin marks have more clearance.
- `Locus-FR4.pretty` contains 17 copies of the installed KiCad footprints.
  Both PCB and schematic use the new IDs for all 85 affected instances.
  Five existing local footprint files also contain the mask or silk changes.

The board outline, mounting holes, part positions, pad copper, drill sizes,
pad numbers, nets and paste shapes are unchanged. There are 1009 track
segments, 159 vias, 92 electrical parts and three board-only mounting holes.

| Corrected feature | Measured value | Saved limit |
| --- | --- | --- |
| Minimum mask web | 0.158588 mm | 0.10 mm |
| Minimum inner USB plated-hole gap | 0.300499 mm | 0.30 mm |
| Minimum visible silk stroke | 0.15 mm | 0.15 mm |
| Unfilled gaps at the two failed same-net runs | 0 | No gap below 0.25 mm |

### Saved checks

`locus.kicad_pro` sets 0.09 mm mask-to-copper clearance, 0.15 mm silk
clearance, 0.15 mm text stroke and 0.15 mm via annular width.
The board keeps the 0.10 mm track and copper limits, 0.20 mm via drill
minimum and 0.50 mm routed-edge clearance.

`locus.kicad_dru` adds these checks:

- Inner PTH hole to copper: 0.30 mm.
- Outer PTH hole to a different-net track: 0.28 mm.
- PTH annular width: 0.15 mm.
- Different-net SMD pad gap: 0.15 mm.
- Hole edge spacing when a component pad is involved: 0.45 mm.
- Silk graphic width: at least 0.15 mm, checked by a native assertion.

No check severity or exclusion was changed to hide a fault.
A separate negative check reduced one silk line to 0.10 mm.
The native assertion reported that line as an error. The temporary
board copy was removed after the check.

The final DRC checks the saved copper without a refill. Thus, its result
does not depend on an unrecorded zone change. Same-net gap coverage and
mask webs were measured separately; they are not added to the DRC count.

### Selected stack and USB estimate

The native board stores these JLC04161H-3313 values [S8, S9]:

| Layer | Thickness, mm | Relative permittivity |
| --- | --- | --- |
| Front green mask above copper | 0.01524 | 3.8 |
| F.Cu | 0.0350 | - |
| 3313 prepreg | 0.0994 | 4.1 |
| In1.Cu | 0.0152 | - |
| FR-4 core | 1.2650 | 4.6 |
| In2.Cu | 0.0152 | - |
| 3313 prepreg | 0.0994 | 4.1 |
| B.Cu | 0.0350 | - |
| Rear green mask above copper | 0.01524 | 3.8 |

The nominal board property remains 1.6 mm. The published copper and
dielectric sum is 1.56420 mm. With the above-copper mask values, it is
1.59468 mm. No layer was changed to force an exact 1.60000 mm sum.
ENIG and white silk are saved in the board stack.

The rear USB pair has 0.20 mm track width and 0.20 mm edge gap.
Its reference is the fixed 1.20 mm GND strip on In2.Cu, not In1.Cu.
With h = 0.0994 mm, t = 0.035 mm and Er = 4.1, the uncoated
Hammerstad-Jensen estimate with the TI coupling approximation gives
86.45 ohms differential. This model assumes an infinite ground plane
and rectangular copper. It excludes mask, finite strip width, nearby
copper, pads, vias and the end routes. It is not a verified 90 ohm result.
No USB route change was justified by that estimate alone. [S15, S16]

The named stack lists 0.035 mm outer copper. Other JLCPCB guides use
0.04064 mm. The same estimate with that thickness gives 85.75 ohms.
Resolve the finished copper, etch shape and mask values with JLCPCB.
The case still needs a fit check across the supplier's thickness range.

### Files and source notice

- `pcb/build/drc.json` and `erc.json`: final native source checks.
- `pcb/build/fr4-fix-20261110/measurements.json`: geometry, source hashes,
  footprint source paths, unchanged features and the two copper joins.
- `pcb/build/fr4-fix-20261110/silk-rule-negative-check.json`: assertion proof.
- `pcb/build/gerbers/`: four copper layers, masks, silk, paste, edge,
  separate PTH/NPTH drill files, drill maps and drill report.
- `pcb/build/locus-schematic.pdf`, `locus.net.xml`, `locus-bom.csv` and
  `locus-pcb-parts.csv`: complete circuit and parts exports.
- `pcb/build/locus-pcb.pdf` and the front, rear and In2 SVG files:
  current board review views.

The new footprint copies come from `kicad-footprints-25a0b01dd7`.
Keep attribution to the KiCad library contributors and the CC-BY-SA 4.0
license with its library exception. The source links and change notice
are in `Locus-FR4.pretty/LICENSE`. Existing SparkFun source notices remain.
The files in `pcb/reference/` were not changed. [S14]

## Current fabrication and assembly decision

Use the selected four-layer FR-4 stack with ENIG and 0.60 mm plated slots.
The current USB slots have a 0.20 mm minimum nominal ring.
The front and rear land sizes meet the published ENIG
capability basis. Do not use the conflicting HASL advice to select HASL.
No supplier reply is needed for this design choice. [S1, S3, S4, S11, S12]

The applied J100 changes are:

- Front shell drills: 0.60 x 1.40 mm. Their copper is 1.00 x 1.80 mm.
- Rear shell drills: retained at 0.60 x 1.70 mm.
- Locators: 0.65 mm holes at local X +/-2.89 mm, Y 1.415 mm.
- Eight narrow contacts: 0.30 x 1.15 mm, centered at local Y 0.35 mm.
- Four wide GND/VBUS contacts: 0.60 x 1.055 mm, centered at local Y 0.3025 mm.
  This shortened land preserves the 0.25 mm hole-clearance rule.
  It is an FR-4 change from the full maker land length, not an exact copy.
- All eight inner-layer slot keepouts are centered on the real slots.
  Their nominal inner hole-to-pour margin is 0.31 mm.
- The global edge-clearance rule is 0.30 mm, the JLC routed-edge recommendation.
  The front shell copper clears the board edge by 0.425 mm. [S10]
- The four USB shell paste polygons are removed. Solder the shell legs by hand
  after both reflows. Keep the 1.6 mm board and the present connector location.
- The local mask check unions coincident shell openings before it measures webs.
  At J100 and J501, its minimum is 0.135896 mm, above the 0.10 mm basis.

L100 now has one front-layer no-track/no-via keepout under its restricted
0.8 x 3.4 mm strip. Copper pours are also excluded as a conservative choice.
Its L1 track goes around the strip. The maker rule does not ban other copper layers.

Use the flat 0.15 mm electropolished stencil and assembly sequence in
`jlc-smt-confirmation.md`. The current MAX board has 352 joined paste
openings. Its minimum nominal area ratio is 0.662 at U102, against 0.66.
U104's corrected pin openings stay inside the copper. J301 now uses
the Hirose 0.25 x 1.30 mm signal openings. All copper and mask are unchanged.
Use the submitted paste layers without automatic aperture changes.
Select JLCPCB-added rails and fiducials, with removal before delivery.
The Gerbers contain the unchanged 44.2 x 66.2 mm product, not a carrier.
See `../build/locus-assembly-notes.txt` for the order requirements.
Paste transfer, shell strength, board fit and electrical operation are not tested.

Native KiCad 10.0.8 ERC and DRC with all severities pass. DRC also checks zone
refill and schematic parity. There are no open connections or parity faults.
No pin type or rule exclusion was changed to obtain this result.

No order was placed. These checks do not approve the power path, battery,
radio performance or complete product.

The Gerber job does not request impedance control. The selected stack is
a design basis, not a verified impedance specification. KiCad inserts a
0.02 dielectric loss tangent as a default; this is not measured JLCPCB
material data. No tolerance is claimed for the real USB pair.

## Front-side parts update

On 2026-11-13, the eleven small rear parts moved to the front. C302 and C303
also moved on the front. The changed routes use the same FR-4 rules.
Native KiCad DRC passes after zone refill: no rule faults, open connections
or schematic differences. No rule limit or exclusion was changed.

The battery outline and `BATTERY` label use 0.15 mm strokes on `B.SilkS`.
Only the six large parts have printed component names, with 1 mm text and
0.15 mm strokes. Small-part text and outline marks are removed. The PCB
and 17 project footprint files have matching graphics. The front logo
uses `asset/logo.svg`. See `3d-integration.md` for the names and model checks.
The current Gerbers, layer views and 3D preview include these marks.
Native DRC passes with all severity levels and schematic parity.
The schematic, board outline and mounting holes are unchanged. Via drilling
and thirteen part positions changed. Native ERC also reports zero violations.

The name size follows JLCPCB's standard character limits [S6].
The high-precision option allows smaller text, but it is not the current
design basis.

## Primary sources

Sources S1-S13 are official JLCPCB pages, read on the check date.
The capabilities table was read from its raw HTML because the plain-text
reader omitted the table. S14-S16 support the library notice and USB estimate.

- **S1:** [Rigid PCB capabilities](https://jlcpcb.com/capabilities/pcb-capabilities). Copper, pad, hole, mask, edge and thickness limits.
- **S2:** [Copper weight](https://jlcpcb.com/help/article/jlcpcb-copper-weight). Inner and outer copper options and track limits.
- **S3:** [Order instructions](https://jlcpcb.com/help/article/instructions-for-ordering). Slot size/shape and silk rules.
- **S4:** [Design pitfalls](https://jlcpcb.com/blog/how-to-avoid-pitfalls-in-pcb-design). Same-net gaps, slot ratio and HASL slot-ring advice.
- **S5:** [QFP design guide](https://jlcpcb.com/blog/quad-flat-package-guide). Actual mask web minimum of 0.10, separate from copper pad gap.
- **S6:** [Character design rules](https://jlcpcb.com/blog/character-design-specifications). Standard and high-precision silk options.
- **S7:** [Solder mask design](https://jlcpcb.com/blog/basic-design-of-solder-mask). LDI 1:1 openings and CAM dam removal.
- **S8:** [Standard layer structures](https://jlcpcb.com/help/article/multi-layer-pcb-standard-laminated-structures) and [stack list](https://jlcpcb.com/impedance). Four-layer stacks and copper/dielectric values.
- **S9:** [Impedance calculator guide](https://jlcpcb.com/help/article/user-guide-to-the-jlcpcb-impedance-calculator). Material, copper and reference-plane conditions.
- **S10:** [Milled-edge safety](https://jlcpcb.com/blog/how-to-avoid-damaged-traces-and-pads). Recommended 0.30 copper margin.
- **S11:** [Via and slot design](https://jlcpcb.com/blog/pcb-via-design-best-practices). HASL slot-ring and slot-tool advice.
- **S12:** [Surface finish](https://jlcpcb.com/help/article/jlcpcb-surface-finish). ENIG suitability for fine-pitch parts and HASL limits.
- **S13:** [Via covering](https://jlcpcb.com/help/article/pcb-via-covering). Tenting is not plugging. The present 0.20/0.30 via holes fit the stated tenting size range; this does not guarantee a sealed hole.
- **S14:** [KiCad library license](https://www.kicad.org/libraries/license/) and [footprint source](https://gitlab.com/kicad/libraries/kicad-footprints). CC-BY-SA 4.0 with the library exception.
- **S15:** [Qucs microstrip model](https://qucs.github.io/tech/node75.html). Hammerstad-Jensen effective width, permittivity and impedance.
- **S16:** [TI LVDS Owner's Manual](https://www.ti.com/lit/ug/snla187/snla187.pdf), section 5.1. Edge-coupled differential approximation.

The source pages disagree on standard impedance tolerance and some finished
copper values. The named stack is selected, but the finite USB ground strip
still needs measurement or a field model. A clean FR-4 check does not prove
RF performance, battery safety, physical fit or circuit operation.
