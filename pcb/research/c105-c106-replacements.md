# C105 and C106 - JLCPCB replacement selection

## Decision

Applied on 2026-11-12: **Samsung Electro-Mechanics CL32B226KAJNNNE,
JLCPCB C309062**, for C105 and C106. These are the TPS63031 output
capacitors on 3V3. The schematic, PCB fields and BOM use the new part.
Lands, positions, circuit connections and upstream files are unchanged.
U201 remains DAN-F10N-00B, type DAN-F10N-00B-00.

| Reference | Selected full MPN | JLC code | Selected ratings |
| --- | --- | --- | --- |
| C105 | CL32B226KAJNNNE | C309062 | 22 uF, 25 V, X7R, +/-10%, 1210 |
| C106 | CL32B226KAJNNNE | C309062 | 22 uF, 25 V, X7R, +/-10%, 1210 |

The exact maker curve gives an estimated **30.68656 uF for the pair at
3.5 V**, after the existing tolerance and temperature factors. This is
10.68656 uF, or 53.43%, above the 20 uF project target. The maximum part
height remains **2.70 mm**. No substitution-driven native footprint,
position, board-size or case-height change is needed. The board remains
44.2 x 66.2 x 1.6 mm. The footprint assessment below distinguishes physical
compatibility from the maker's preferred land pattern. [S1-S4, S8-S10]

## Current JLC supply evidence

The public JLC detail endpoint returned HTTP 200 and JSON `code=200` for
both candidates. Each returned `componentCode` and complete
`componentModelEn` matched the requested code and MPN exactly. These are
JLC assembly records, not an inference from an LCSC retail listing.
Both report `componentStatus="yes"`, `assemblyMode="smtWeld"`,
`assemblyModeBatch="smtWeld"`, `assemblyProcess="SMT"` and
`componentLibraryType="expand"`. [S1, S2]

| Public response field | Selected C309062 | Alternative C55530 |
| --- | ---: | ---: |
| Full MPN | CL32B226KAJNNNE | CL32B226KOJNNNE |
| Retrieved, UTC | 2026-11-12T11:18:55.196255Z | 2026-11-12T11:18:55.375151Z |
| `stockCount` | 132711 | 21536 |
| `overseasStockCount` | 132711 | 21536 |
| `canPresaleNumber` | 101204 | 15463 |
| `isBuyComponent` | `"1"` | `"1"` |
| `noBuyReason` | `null` | `null` |
| `minPurchaseNum` | 1 | 1 |
| `minPresaleNumber` | 0 | 0 |
| `preMinPurchaseNum` | 56 | 89 |
| `leastNumber` | 5 | 5 |
| `leastPatchNumber` | 5 | 5 |
| `encapsulationNumber` | 1000 | 1000 |
| `lossNumber` | 2 | 2 |

Keep these fields separate. In particular, do not add presale to stock,
and do not add overseas stock to stock. The API exposes several purchase,
presale and assembly-minimum fields; none is a promise that a particular
account can order one assembled board. A 1000-piece reel quantity is not
the same as the returned minimum purchase quantity. No stock was reserved,
no account was inspected, and no order was placed.

## Candidates and electrical calculation

Two credible stocked candidates were checked against their own exact
Samsung curves and complete maker order codes, rather than selecting on
22 uF and 1210 alone. [S1-S7]

| Candidate | Voltage | Typical DeltaC at 3.5 V | Estimated uF each | Estimated uF pair | Decision |
| --- | ---: | ---: | ---: | ---: | --- |
| CL32B226KAJNNNE / C309062 | 25 V | -8.833750% | 15.343280 | 30.686560 | Select: more public stock and more capacitance margin, with no package growth |
| CL32B226KOJNNNE / C55530 | 16 V | -10.67150558% | 15.033986 | 30.067971 | Valid alternative, but lower stock and slightly lower calculated margin |

Both have X7R dielectric, -55 to +125 C operating range, +/-15% temperature
capacitance change and +/-10% initial capacitance tolerance. Samsung lists
both as mass-production normal two-terminal parts. Their maker pages
explicitly list the full E-suffix order codes. The E suffix means normal
embossed tape on a 7-inch reel; the exact specification sheets state
1000 pieces. The electrical curve uses the maker's base MPN, without this
packaging suffix. This is a documented mapping, not an assumed alias.
[S3-S7]

The required calculation is:

```text
Cestimate = Cnominal * (1 + typical_DeltaC_percent / 100) * 0.90 * 0.85

Selected part, each:
22 uF * (1 - 8.83375 / 100) * 0.90 * 0.85 = 15.343279875 uF

Selected pair:
2 * 15.343279875 uF = 30.68655975 uF
Margin = 30.68655975 - 20 = 10.68655975 uF = 53.4328% of the target
```

For comparison, the former 10 V CL32B226KPJNNNE pair was estimated at
30.07 uF in the power note. The selection keeps the same 44 uF nominal
pair, not a larger nominal output network. At the 3.5 V check point the
selected 25 V part is at 14% of its voltage rating, leaving 21.5 V of
nominal DC rating headroom; this is not a surge or ripple qualification.
3.5 V covers the TPS63031 power-save output upper limit of 3.498 V used by
the existing design. [S3, S4, S9]

The maker's public chart response was retrieved at
2026-11-12T11:17:25.421046Z. Its exact `DeltaC` samples include 3.5 V, so
no interpolation was needed. For the selected part, the adjacent samples
are -8.07824% at 3.4 V and -9.59776% at 3.6 V. The response identifies
`dsDcFre=120` and `dsDcSign=0.5`; the exact specification independently
states a 120 Hz +/-20%, 0.5 +/-0.1 Vrms capacitance test. Do not copy the
1 kHz / 1 V condition from other Samsung parts into this selection. [S4, S7]

The chart request uses `graphType="DCBias"`, `simulationType="CHAR"`, and
`paramList` containing each exact base `partsName`, `vdc="0"`,
`degC="25"`; `modelTypeList=["Precise"]` was included. It uses the normal
public page session token, with no login. The requested 0 V is the chart
setup parameter; the returned series spans applied DC voltage, including
the actual 3.5 V calculation point. [S7]

**Limit:** this calculation meets the project target on its specified
source-based estimate method. It is not a guaranteed 20 uF production-lot
minimum. The DC-bias curve is typical, and multiplying by 0.90 and 0.85
does not turn it into a guaranteed combined bias/temperature corner.
Aging, actual AC signal dependence, ripple self-heating and loaded-board
transients are not included. Samsung's manual describes these effects
but gives no exact combined minimum for this part. No physical measurement
was performed. These are the actual remaining limits, not a missing
supplier-approval or order-code question. [S3, S4, S7, S9]

## Package and existing footprint

The exact Samsung reference sheets give the same dimensions and
termination construction for the selected 25 V part, the 16 V alternative
and the original 10 V part. [S4, S6, S8]

| Maker dimension or construction | All three exact parts |
| --- | --- |
| Body length L | 3.20 +/-0.30 mm; maximum 3.50 mm |
| Body width W | 2.50 +/-0.20 mm; maximum 2.70 mm |
| Body thickness T | 2.50 +/-0.20 mm; maximum 2.70 mm |
| End termination wrap BW | 0.60 +/-0.30 mm |
| Inner electrode | Ni |
| Termination | Cu |
| Plating | Ni barrier / 100% Sn, lead-free |

The native library footprint is
`Locus-FR4:C_1210_3225Metric`. The actual C105 and C106 footprint blocks in
`pcb/kicad/locus.kicad_pcb` were also read; their lands match the library:

- Two round-rectangle lands, each 1.15 x 2.70 mm.
- Land centers at local X = -1.475 and +1.475 mm: 2.95 mm center spacing.
- Inner gap 1.80 mm; outer copper span 4.10 mm.
- Copper, mask and paste use those same pad shapes.
- Nominal fabrication body 3.20 x 2.50 mm; courtyard 4.60 x 3.20 mm.
- C105 is at board coordinates (112.5, 87), rotated 90 degrees;
  C106 is at (112.5, 92), rotated 90 degrees. Both are on F.Cu, with
  pad 1 on /3V3 and pad 2 on GND. [S10]

For a centered part, the local positive land spans X = 0.90 to 2.05 mm.
The largest body end is at X = 1.75 mm, so it retains 0.30 mm toe copper.
The minimum 0.30 mm termination wrap remains over copper for the stated
body-length range. The 2.70 mm land width equals the maximum body width;
it does not provide extra side copper at that maximum. The maximum
3.50 x 2.70 mm body remains inside the existing 4.60 x 3.20 mm courtyard.
These are geometric comparisons, not placement-tolerance or solder-joint
test results. [S4, S10]

The native lands are an IPC nominal pattern, **not an exact copy of
Samsung's preferred reflow pattern**. The maker's general product manual,
page 33, lists the 3225 / +/-0.30 mm row as inner gap `a=1.69-1.81 mm`,
each land length `b=1.32-1.44 mm`, and width `c=2.74-2.86 mm`. The native
1.80 mm gap is within that range, but its 1.15 mm land length and 2.70 mm
width are smaller. Do not mistake the much larger reliability-test PCB
lands on pages 3-4 for the production reflow recommendation. [S4]

**Footprint decision:** retain the native footprint for this part
substitution. The new part has exactly the same body, termination wrap,
plating and maximum height as the old one, so it introduces no new land
or enclosure mismatch. This is a package-compatible selection, not a
claim that Samsung qualified the native lands. The existing difference
from its preferred pattern and first-board solder-process qualification
remain unchanged. No mandatory pad resize or height increase is introduced
by the replacement, and none was performed.

## Evidence and sources

Bounded raw evidence, retrieval times, exact JLC responses and the maker
curve samples are in
[`../build/c105-c106-replacements.json`](../build/c105-c106-replacements.json).
Live stock and online pages can change after retrieval. Maker documents
retain their own notices.

- S1: [JLC C309062 public detail JSON](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C309062), retrieved 2026-11-12T11:18:55.196255Z. Exact selected MPN, stock and supply fields.
- S2: [JLC C55530 public detail JSON](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C55530), retrieved 2026-11-12T11:18:55.375151Z. Exact alternative MPN, stock and supply fields.
- S3: [Samsung CL32B226KAJNNN product page](https://product.samsungsem.com/mlcc/CL32B226KAJNNN.do), page-generated time 2026-11-12 20:15:44 KST / 11:15:44 UTC, read in this session. Exact E order code, mass-production status, ratings and dimensions. The page gives no separate revision.
- S4: [Samsung CL32B226KAJNNNE exact reference specification](https://product.samsungsem.com/part/download.do?masterKey=CL32B226KAJNNN&type=specsheet), issued 2020-07-17, downloaded 2026-11-12T11:18:31.660980Z. Pages 1-2: identity, BW, material and ratings; pages 12-16: capacitance, aging, bias and self-heating limits; page 33: reflow lands. The download filename includes the retrieval date; it is not the issue date.
- S5: [Samsung CL32B226KOJNNN product page](https://product.samsungsem.com/mlcc/CL32B226KOJNNN.do), page-generated time 2026-11-12 20:15:44 KST / 11:15:44 UTC, read in this session. Exact E and F order codes and ratings; only E is evaluated here.
- S6: [Samsung CL32B226KOJNNNE exact reference specification](https://product.samsungsem.com/part/download.do?masterKey=CL32B226KOJNNN&type=specsheet), issued 2022-04-25, downloaded 2026-11-12T11:19:30.608347Z; pages 1-2.
- S7: [Samsung Component Library](https://weblib.samsungsem.com/mlcc/mlcc-ec.do?partNumber=CL32B226KAJNNN), [public graph endpoint](https://weblib.samsungsem.com/graph/mlccEcMakeGraphJson.do), [public chart request code](https://weblib.samsungsem.com/resources/js/common_chart.js?update=260428), and [chart definitions](https://weblib.samsungsem.com/resources/js/mlcc/chart_setting_mlcc_ec.js). Exact two-part chart response retrieved 2026-11-12T11:17:25.421046Z; no curve revision is supplied. Request and bounded raw response are retained in the evidence JSON.
- S8: [Samsung CL32B226KPJNNNE original-part reference specification](https://product.samsungsem.com/part/download.do?masterKey=CL32B226KPJNNN&type=specsheet), issued 2020-07-17, downloaded in the same 2026-11-12 retrieval session; precise download time is in the evidence JSON. Pages 1-2 confirm equal package, BW, plating and height.
- S9: [`DESIGN.md`](../../DESIGN.md), size and layout, and [`power-integration.md`](power-integration.md), TPS63031 and selected capacitor calculation sections. The selection kept the 20 uF project target and 3.5 V check point. These notes now record the applied part.
- S10: [`C_1210_3225Metric.kicad_mod`](../kicad/Locus-FR4.pretty/C_1210_3225Metric.kicad_mod) and [`locus.kicad_pcb`](../kicad/locus.kicad_pcb), C105/C106 blocks, read 2026-11-12. Lands, positions and nets remain unchanged; part fields are updated.
