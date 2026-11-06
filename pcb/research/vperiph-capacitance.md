# VPERIPH output capacitance and regulator fit at 3.0 V

## Result

The complete nameplate sum of the capacitors actually connected from VPERIPH to GND is **97.7 µF**:

\[
(2 \times 10) + 47 + 22 + 2.2 + 4.7 + 1 + (8 \times 0.1) = 97.7\ \text{µF}.
\]

Manufacturer characteristic data support a **25 °C representative subtotal of 60.4083 µF**, before adding C44:

\[
C_{\mathrm{VPERIPH,25°C}} = 60.4083\ \text{µF} + C_{44,\mathrm{eff}}(3.0\ \text{V}).
\]

C44's exact part number is absent from Murata's current product database and its SimSurfing characteristic request returns `The specified partnumber not exist.` Its 3.0 V effective value is therefore unresolved; no similar part was substituted. Consequently, **there is no defensible exact complete effective total or production minimum/maximum from the available manufacturer data**. The 60.4083 µF figure is a sum of manufacturer representative curves, not a guaranteed bound. It is inside the TPS628502's 200 µF maximum recommended effective output capacitance, but physical validation remains necessary.

## Rail accounting

Inspection of `pcb/src/power.circuit.tsx` and `pcb/src/io.circuit.tsx` gives this VPERIPH-to-GND set:

- C71 and C75
- C32, C33, and C84
- C41, C44, C45, and C80
- C81, C82, C83, C42, C43, and C86

That is **15 physical capacitors**: seven individually listed parts plus eight 100 nF parts. In particular, C46, C87, C88, and C89 are on V3V3, while C70 is on the TPS628502 input side; none belongs in VPERIPH output capacitance.

The eight directly connected 100 nF parts are **C33, C41, C42, C80, C81, C82, C83, and C86**. C71 and C75 are the two local regulator output capacitors; they are not the whole output network.

## Per-part evidence and calculation

All curve values below are the manufacturers' representative/model data at 25 °C. “Interpolated” means linear interpolation only between the two manufacturer-returned samples bracketing exactly 3.000 V; the source points are shown so the result is reproducible. No value was read by eye from a plot.

| References | Qty. | Exact MPN | Manufacturer rating | Manufacturer curve conditions | Effective at 3.0 V, each | Rail contribution | Evidence status |
|---|---:|---|---|---|---:|---:|---|
| C71, C75 | 2 | Samsung CL21A106KAYNNNE | 10 µF, ±10%, 25 V, X5R, 0805; X5R range −55…85 °C | 25 °C, 1 kHz, 1 Vrms | **8.05748 µF** | **16.11495 µF** | Samsung returned 8.153784 µF at 2.9368 V and 7.986654 µF at 3.046475 V; interpolated to 3.000 V. [Samsung product][samsung-product], [component library][samsung-library], and [graph endpoint][samsung-graph]. |
| C43 | 1 | Murata GRM31CR60J476KE19L | 47 µF, ±10%, 6.3 V, X5R, 1206; −55…85 °C | 25 °C, 120 Hz, 0.5 Vrms | **29.55040 µF** | **29.55040 µF** | SimSurfing returned 29.604470 µF at 2.9925 V and 29.377393 µF at 3.0240 V; interpolated. [Product][m47-product], [curve response][m47-curve]. |
| C45 | 1 | Murata GRM188R60J226MEA0D | 22 µF, ±20%, 6.3 V, X5R, 0603; −55…85 °C | 25 °C, 120 Hz, 0.1 Vrms | **8.45879 µF** | **8.45879 µF** | SimSurfing returned 8.479648 µF at 2.9925 V and 8.392060 µF at 3.0240 V; interpolated. [Product][m22-product], [reference sheet][m22-sheet], [curve response][m22-curve]. |
| C44 | 1 | Murata GRM155R61A225KE95D | Design-listed 2.2 µF, 10 V, 0402 (`K` tolerance code, `R6` temperature code) | No current exact-part curve | **Unresolved** | **Unresolved** | Murata's exact product URL returns “page … could not be found,” the part is absent from the current SimSurfing catalog archive, and the exact characteristic request returns `The specified partnumber not exist.` [Exact product lookup][m2u-product], [failed curve response][m2u-curve]. |
| C32 | 1 | Murata GRM31CR71H475KA12L | 4.7 µF, ±10%, 50 V, X7R, 1206; −55…125 °C | 25 °C, 1 kHz, 0.05 Vrms | **4.49919 µF** | **4.49919 µF** | Exact 3.000 V sample returned by SimSurfing. [Product][m47x-product], [curve response][m47x-curve]. |
| C84 | 1 | Murata GRM31CR72A105KA01L | 1 µF, ±10%, 100 V, X7R, 1206; −55…125 °C | 25 °C, 1 kHz, 1 Vrms | **1.01568 µF** | **1.01568 µF** | Exact 3.000 V sample returned by SimSurfing. [Product][m1-product], [curve response][m1-curve]. |
| C33, C41, C42, C80, C81, C82, C83, C86 | 8 | Murata GRM155R71H104KE14D | 0.1 µF, ±10%, 50 V, X7R, 0402; −55…125 °C | 25 °C, 1 kHz, 0.5 Vrms | **0.0961533 µF** | **0.769226 µF** | Exact 3.000 V sample returned by SimSurfing, multiplied by eight. [Product][m100n-product], [curve response][m100n-curve]. |
| **Total** | **15** | — | **97.7 µF nominal** | Mixed maker-specified AC measurement conditions | — | **60.4083 µF + unresolved C44** | Representative/model subtotal only; not a guaranteed bound. |

The supported subtotal arithmetic is:

\[
2(8.0574757) + 29.5504044 + 8.4587939 + 4.4991884 + 1.0156848 +
8(0.0961533021) = 60.4082494\ \text{µF}.
\]

Using C44's 2.2 µF nameplate value as though it were its 3.0 V effective value would produce 62.6083 µF, but that is **not** a supported effective-capacitance result and is not used here.

## Tolerance and temperature limitations

- The Samsung and current Murata product data provide the nominal capacitance tolerances shown in the table. Those tolerances apply under each maker's specified capacitance test conditions; neither maker states that the returned typical DC-bias curve can be multiplied by the nameplate tolerance to obtain guaranteed biased minimum and maximum values. This note therefore does not present such a multiplication as a bound.
- X5R and X7R class/range data are included only where the exact maker record supports them. Manufacturer reference sheets specify temperature characteristics separately from the DC-bias characteristic. The interaction of temperature, DC bias, lot spread, aging, and AC ripple is not bounded by simply adding or multiplying the separate percentages.
- The Murata values use each exact part's SimSurfing default AC measurement level, which varies by part. Samsung uses 1 kHz/1 Vrms for C71. The values therefore describe the manufacturers' stated characteristic conditions, not one common small-signal test condition.
- Both vendors describe these curves as representative/design-reference data rather than warranted production limits. The calculated subtotal must not be called a worst-case minimum, maximum, or proof of compliance.
- C44 remains an explicit data hole. An archived official sheet or direct Murata application-engineering response for **GRM155R61A225KE95D** is required before a complete maker-supported 3.0 V value can be calculated. A curve for a nearby MPN is not interchangeable.
- At switching frequencies, the regulator sees the frequency-dependent impedance of the distributed capacitors, traces, vias, loads, ESR, and ESL rather than an ideal lumped sum. That does not justify deleting downstream capacitors from the audit: all listed parts are on the same rail and contribute at lower frequencies. Any claim that routing isolates enough capacitance requires measured or modeled impedance/loop evidence.

## Regulator comparison and selection

The former TI TPS62840 datasheet, SLVSEC6D, specifies 3-40 µF effective output capacitance and 1.51-2.9 µH effective inductance. The resolved 52.3508 µF subtotal of the former 87.7 µF nominal network exceeded that device's output-capacitance range.

U20 is now **TPS628502DRLR**. TI TPS62850x datasheet **SLUSEC8C Rev C, June 2025** specifies:

- Figure 5-1 and Table 5-1, page 3: DRL top-view pin map for VIN, EN, MODE/SYNC, COMP/FSET, FB, PG, SW, and GND.
- Table 6-3, page 4: 2.7-6 V input, adjustable 0.6-5.5 V output, 0.32-1.2 uH effective inductance, 8-200 uF effective output capacitance, and 5 uF minimum effective input capacitance.
- Table 8-1, page 12: grounded COMP/FSET selects compensation setting 1, spread-spectrum clocking off, fixed 2.25 MHz, and 10 uF minimum effective output capacitance for 1 V <= VOUT < 3.3 V.
- Section 8.3.3, page 12: grounded MODE/SYNC permits automatic PWM/PFM operation.
- Section 8.4.7, page 14 and the device table: controlled startup with the TPS628502 internal 1 ms soft-start selection after the enable delay.
- DRL0008A, page 37: 0.67 x 0.30 mm lands on 0.50 mm row pitch and 1.48 mm column-center spacing.

The expected 3.4-3.6 V firmware thresholds, 4.2 V pack source, and 5 V USB source are within the 2.7-6 V regulator input range. Hardware must keep VSYS at or below 6 V. TI states that Table 8-1 minimum capacitance is local to the output and that distributed capacitance can require a lower compensation setting. Grounded COMP/FSET is that lower setting.

The two local C71/C75 capacitors have a 16.1150 uF representative combined value at 3.0 V and 25 C. The complete resolved representative subtotal is 60.4083 uF before C44. Both figures are inside the selected compensation range under those representative conditions. They are not guaranteed production limits.

L20 is **Murata DFE252012PD-R47M=P2**, which TI lists for TPS628501/502 at 2.25 MHz. Murata page 1 specifies 0.47 uH +/-20%, 27 mohm maximum DCR, 5.2 A at 30% inductance loss, 4.0 A at 40 C rise, -40 to 125 C operation, and a 2.5 x 2.0 x 1.2 mm package. Its recommended pattern is 2.8 mm overall with a 1.2 mm inner gap and 2.0 mm pad height, which gives two 0.8 x 2.0 mm pads on 2.0 mm centers. The current footprint matches that pattern. The current limits are manufacturer test criteria, not a guarantee of assembled thermal margin.

C70 is 10 uF nominal. R70/R75 set 3.01385 V nominal. Their 1% resistor tolerance gives 2.966-3.063 V; adding the datasheet's +/-1% feedback accuracy gives 2.936-3.093 V under its stated regulation conditions. C74 is the 10 pF feedforward capacitor used by TI's typical application.

## Safe design conclusion

The TPS628502 selection resolves the former TPS62840 40 µF conflict at the source level. Do not treat the representative curve sum as production proof. C44 remains unresolved, the local effective minimum is not guaranteed, and distributed impedance, layout, load transients, temperature and lot spread remain unmeasured.

Before release, verify the assembled rail across input voltage, startup, load steps, operating modes, temperature and component lots. Confirm at least 10 µF effective local output capacitance, no more than 200 µF effective total capacitance, acceptable ripple and transient response, and adequate loop or impedance margin with GNSS, SD and display loads attached.

## Primary manufacturer sources and query details

### Samsung Electro-Mechanics

- [CL21A106KAYNNN product page][samsung-product] (the page lists CL21A106KAYNNNE as a valid package-coded orderable part and gives 10 µF, ±10%, 25 Vdc, X5R −55…85 °C, 0805).
- [Samsung MLCC component library entry][samsung-library].
- [Samsung graph-data endpoint][samsung-graph]. The official UI issued this exact POST body for the curve used above:

```json
{"graphType":"DCBias","simulationType":"CHAR","paramList":[{"partsName":"CL21A106KAYNNN","vdc":"0","degC":"25"}],"modelTypeList":["P"]}
```

The response identifies `DCBias`, 25 °C, 1 kHz, AC 1 Vrms and supplies the capacitance samples quoted above.

### Murata

- Exact Murata product pages are linked from each table row.
- [Current SimSurfing MLCC catalog archive][murata-catalog] supplies exact-part nominal, tolerance, dielectric, temperature-range, status, and default measurement-condition fields.
- The `ds.murata.com/simserve/characteristics` URLs below are the exact manufacturer responses used for the DC-bias values. Each requests `c_dcbias_capacitance` at 25 °C and the exact part's maker-listed AC test level. The final packaging letter is omitted because SimSurfing keys characteristics by the electrical base MPN.
- C44's exact failed query is retained as evidence of the unresolved data rather than silently replacing the part.

[samsung-product]: https://product.samsungsem.com/mlcc/CL21A106KAYNNN.do
[samsung-library]: https://weblib.samsungsem.com/mlcc/mlcc-ec.do?partNumber=CL21A106KAYNNN
[samsung-graph]: https://weblib.samsungsem.com/graph/mlccEcMakeGraphJson.do

[m47-product]: https://www.murata.com/en-us/products/productdetail?partno=GRM31CR60J476KE19L
[m22-product]: https://www.murata.com/en-us/products/productdetail?partno=GRM188R60J226MEA0D
[m22-sheet]: https://pim.murata.com/asset/pim4/ceramicCapacitorSMD/GRM188R60J226MEA0-01A-EN_PDF_CERAMICCAPACITORSMD
[m2u-product]: https://pim.murata.com/en-global/pim/details/?partNum=GRM155R61A225KE95D
[m47x-product]: https://www.murata.com/en-us/products/productdetail?partno=GRM31CR71H475KA12L
[m1-product]: https://www.murata.com/en-us/products/productdetail?partno=GRM31CR72A105KA01L
[m100n-product]: https://www.murata.com/en-us/products/productdetail?partno=GRM155R71H104KE14D
[murata-catalog]: https://ds.murata.com/simsurfing_data/data/mlcc.zip

[m47-curve]: https://ds.murata.com/simserve/characteristics?callback=nothing&ReqType=Characteristics&ReqChara=%5B%7B%22partnumber%22%3A%22GRM31CR60J476KE19%22%2C%22chara_type%22%3A%22c_dcbias_capacitance%22%2C%22parameter%22%3A%7B%22tc%22%3A%2225%22%2C%22ac%22%3A%220.5%22%7D%2C%22WorkInfo%22%3A%7B%22color%22%3A%22%23ea002a%22%2C%22supply_status%22%3A%22B%22%2C%22graph_set_y_name%22%3A%22%22%7D%7D%5D&CallBack=mycallback&WorkInfo=svgGraph1
[m22-curve]: https://ds.murata.com/simserve/characteristics?callback=nothing&ReqType=Characteristics&ReqChara=%5B%7B%22partnumber%22%3A%22GRM188R60J226MEA0%22%2C%22chara_type%22%3A%22c_dcbias_capacitance%22%2C%22parameter%22%3A%7B%22tc%22%3A%2225%22%2C%22ac%22%3A%220.1%22%7D%2C%22WorkInfo%22%3A%7B%22color%22%3A%22%23ea002a%22%2C%22supply_status%22%3A%22B%22%2C%22graph_set_y_name%22%3A%22%22%7D%7D%5D&CallBack=mycallback&WorkInfo=svgGraph1
[m2u-curve]: https://ds.murata.com/simserve/characteristics?callback=nothing&ReqType=Characteristics&ReqChara=%5B%7B%22partnumber%22%3A%22GRM155R61A225KE95%22%2C%22chara_type%22%3A%22c_dcbias_capacitance%22%2C%22parameter%22%3A%7B%22tc%22%3A%2225%22%2C%22ac%22%3A%220.5%22%7D%2C%22WorkInfo%22%3A%7B%22color%22%3A%22%23ea002a%22%2C%22supply_status%22%3A%22B%22%2C%22graph_set_y_name%22%3A%22%22%7D%7D%5D&CallBack=mycallback&WorkInfo=svgGraph1
[m47x-curve]: https://ds.murata.com/simserve/characteristics?callback=nothing&ReqType=Characteristics&ReqChara=%5B%7B%22partnumber%22%3A%22GRM31CR71H475KA12%22%2C%22chara_type%22%3A%22c_dcbias_capacitance%22%2C%22parameter%22%3A%7B%22tc%22%3A%2225%22%2C%22ac%22%3A%220.05%22%7D%2C%22WorkInfo%22%3A%7B%22color%22%3A%22%23ea002a%22%2C%22supply_status%22%3A%22B%22%2C%22graph_set_y_name%22%3A%22%22%7D%7D%5D&CallBack=mycallback&WorkInfo=svgGraph1
[m1-curve]: https://ds.murata.com/simserve/characteristics?callback=nothing&ReqType=Characteristics&ReqChara=%5B%7B%22partnumber%22%3A%22GRM31CR72A105KA01%22%2C%22chara_type%22%3A%22c_dcbias_capacitance%22%2C%22parameter%22%3A%7B%22tc%22%3A%2225%22%2C%22ac%22%3A%221%22%7D%2C%22WorkInfo%22%3A%7B%22color%22%3A%22%23ea002a%22%2C%22supply_status%22%3A%22B%22%2C%22graph_set_y_name%22%3A%22%22%7D%7D%5D&CallBack=mycallback&WorkInfo=svgGraph1
[m100n-curve]: https://ds.murata.com/simserve/characteristics?callback=nothing&ReqType=Characteristics&ReqChara=%5B%7B%22partnumber%22%3A%22GRM155R71H104KE14%22%2C%22chara_type%22%3A%22c_dcbias_capacitance%22%2C%22parameter%22%3A%7B%22tc%22%3A%2225%22%2C%22ac%22%3A%220.5%22%7D%2C%22WorkInfo%22%3A%7B%22color%22%3A%22%23ea002a%22%2C%22supply_status%22%3A%22B%22%2C%22graph_set_y_name%22%3A%22%22%7D%7D%5D&CallBack=mycallback&WorkInfo=svgGraph1

[ti-datasheet]: https://www.ti.com/lit/ds/symlink/tps62840.pdf
[ti-roc]: https://www.ti.com/document-viewer/TPS62840/datasheet/recommended-operating-conditions-slvsdd1-rec-op-cond#SLVSDD1_rec_op_cond
[ti-new-datasheet]: https://www.ti.com/lit/ds/symlink/tps628502.pdf
[murata-inductor]: https://www.murata.com/-/media/webrenewal/products/inductor/chip/tokoproducts/wirewoundmetalalloychiptype/m_dfe252012pd.ashx?la=en
