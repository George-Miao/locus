# Locus PCB - JLCPCB availability for five boards

Public records checked on 2026-12-13 UTC. Quantities are pieces.

## Result

**The five-board pilot with R301 / C2086340 has no public stock shortfall.**
It needs 455 placements: 450 SMT and five through-hole. For all 47 pilot
codes, `stockCount` covers the fitted quantity. It also clears two separate
screens: the listed minimum assembly quantity, and the fitted quantity plus
listed attrition. This is not a guaranteed build quantity or a reservation.

The original R301 / C844352 has only 12 pieces. Five fit on the boards, but
12 is below both 20 minimum and 15 including listed loss. Do not use the
original and pilot rows together. J101 is now the lowest stock at 20.
J100, J101 and U101 have zero `canPresaleNumber`. AE201 needs a maker and
order eligibility check. Resolve these points before committing to assembly.

## Source and method

The starting [native PCB](../kicad/locus.kicad_pcb) at `fd048f7` had
SHA-256 `1790003f1f140ad715c867ea9ea176e09f377feb2ea0b304733cc6714e9d4d34`
and used R301 / C844352. The pilot table applies one explicit change to that
source: R301 / C2086340 instead of C844352. The hash identifies the input,
not a revised board. The exported pilot PCB has SHA-256
`4f0a0505dae0cc941bd756fc7ef5137c83bdcf9b325d349808839fdbac84ee65`.
All 91 fitted references, order codes and JLC codes match this table.
Use the [current assembly record](../build/assembly-decisions.json) to
check the files as a set. Do not use the old position file for J101.

Read the footprint fields directly, not the old exports. Of 106 footprints,
exclude H1-H3, J401, TP101-TP102 and TP201-TP206 (`exclude_from_bom`),
and C206-C208 (`dnp`). That leaves 89 front SMT, J100 rear SMT and J101
rear through-hole per board. Group by LCSC code and full MPN, not text case
or maker abbreviation. R404 shares C21190 with R113. SW401, D401 and R403
are the three new code groups relative to the earlier 87-part board.
The panel, card, battery, external thermistor and case hardware are outside
this fitted-board count.

Following the [evidence method](jlc-smt-confirmation.md#evidence-method),
read one public JLCPCB `getComponentDetail` record per code. Each link below
is the actual query. All pilot records and the original R301 returned HTTP
200, JSON `code=200` and the requested `componentCode`. `componentModelEn`
matches the MPN exactly for 46 pilot codes. For Q301 only, JLC prints
`SI1308EDL-T1-GE3` instead of `Si1308EDL-T1-GE3`. No suffix was dropped.
A missing or invalid reading would be unknown, not zero. There are no
missing quantity readings. A missing brand is not a maker confirmation.

All 47 pilot records and the old R301 returned `isBuyComponent="1"`,
`componentStatus="yes"`, `noBuyReason=null`, `allowPostFlag=true`,
`needAuditFlag=false` and `catalogBlackFlag=null`. None reported a purchase
block in these fields. `manufacturerBlackFlag` is null except for AE201.
Null does not mean false. All have `componentSource="shop"`. The pilot has
13 `base` codes (46 placements per board) and 34 `expand` (45). J101 alone
is `THT / manualWeld`; the rest are `SMT / smtWeld`. These are catalog
labels, not process approval. No order, login, supplier contact or design
upload was made for this check.

## What the numbers mean

- [JLC's parts sourcing instructions](https://jlcpcb.com/help/article/pcba-parts-sourcing-instruction)
  distinguish public assembly stock from parts ordered ahead for a private
  library. Compare the five-board need with `stockCount`. Do not add
  `canPresaleNumber` or `overseasStockCount` to it. R105 even has more in
  the presale field than in stock. A zero presale count alone does **not**
  establish a public assembly block. JLC does not promise allocation from
  either field. [Preorder minimums](https://jlcpcb.com/help/article/how-to-build-your-own-parts-library-in-jlcpcb)
  are not a required number of placements.
- [JLC's component detail template](https://cart.jlcpcb.com/client/template/placeOrder/component/componentDetails.html)
  labels `leastNumber` as minimum assembly quantity and `lossNumber` as
  attrition. [Assembly FAQ 2, items 4-7](https://jlcpcb.com/help/article/pcb-assembly-faqs-part-2)
  explains minimum charges and production loss. For 18 pilot codes the
  five-board demand is below `leastNumber`. The two stock screens above
  are comparisons, not a pricing or feeder-loss formula. Recheck the live
  quantity, loss and fee for each code. Do not assume unused parts ship.
- [Private stock rules](https://jlcpcb.com/help/article/how-to-use-my-own-parts-for-pcb-assembly-order):
  for the same part, public stock can supplement a preorder. Customer
  [consignment](https://jlcpcb.com/help/article/how-to-consign-parts-to-jlcpcb)
  can combine with [Global Sourcing](https://jlcpcb.com/help/article/how-to-use-jlcpcb-global-sourcing-parts-service),
  not with public stock or preorder. Do not plan to consign only the gap
  against public stock. Private parts must clear intake and reach the
  warehouse. [Matching rules](https://jlcpcb.com/help/article/component-matching-guidelines-for-pcba-orders)
  require explicit selection. Stop at any unexpected shortfall or unchecked
  line. An unselected position can ship empty.

## Pilot codes

`1` and `5` are fitted quantities for one and five boards, before losses.
`Min / loss` = `leastNumber / lossNumber`. `leastPatchNumber` equals
`leastNumber` except that minimum 1 has patch value 0. `Buy / pre` =
`minPurchaseNum / preMinPurchaseNum`, not a placement requirement. Brand
and class are literal JLC fields. Query times are UTC on the date above.

| References | JLC brand | MPN | JLC source | 1 | 5 | stockCount | canPresaleNumber | Min / loss | Buy / pre | Class | UTC |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | --- | --- |
| AE201 | -- | `9002137` | [C28347681](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C28347681) | 1 | 5 | 141 | 138 | 2 / 0 | 1 / 5 | expand | 05:32:25 |
| C100, C107, C110, C406 | FH (Guangdong Fenghua Advanced Tech) | `0603B105K100NT` | [C167338](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C167338) | 4 | 20 | 10,544 | 10,369 | 20 / 10 | 1 / 1736 | expand | 05:32:25 |
| C101, C102, C103 | Samsung Electro-Mechanics | `CL31B106KAHNNNE` | [C14860](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C14860) | 3 | 15 | 1,325,344 | 1,276,957 | 15 / 8 | 1 / 113 | expand | 05:32:25 |
| C104, C109, C202, C203, C302, C402, C403, C407, C502 | YAGEO | `CC0603KRX7R9BB104` | [C14663](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C14663) | 9 | 45 | 37,501,482 | 19,607,577 | 20 / 15 | 1 / 2314 | base | 05:32:25 |
| C105, C106 | Samsung Electro-Mechanics | `CL32B226KAJNNNE` | [C309062](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C309062) | 2 | 10 | 164,741 | 134,153 | 5 / 2 | 1 / 79 | expand | 05:32:26 |
| C108, C404, C405 | CCTC | `TCC0603COG102J500CT` | [C376765](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C376765) | 3 | 15 | 60,696 | 55,701 | 20 / 10 | 1 / 1842 | expand | 05:32:26 |
| C201, C501 | Samsung Electro-Mechanics | `CL10A106KP8NNNC` | [C19702](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C19702) | 2 | 10 | 10,260,501 | 7,835,516 | 20 / 10 | 1 / 1368 | base | 05:32:26 |
| C204 | Murata Electronics | `GJM1555C1HR50WB01D` | [C76912](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C76912) | 1 | 5 | 84,074 | 76,415 | 5 / 8 | 1 / 354 | expand | 05:32:26 |
| C205 | Murata Electronics | `GJM1555C1H2R0BB01D` | [C161316](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C161316) | 1 | 5 | 230,675 | 229,446 | 20 / 8 | 1 / 396 | expand | 05:32:26 |
| C301, C303, C304, C305, C306, C307, C308, C309, C310 | Samsung Electro-Mechanics | `CL21B105KBFNNNE` | [C28323](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C28323) | 9 | 45 | 4,558,267 | 3,619,090 | 20 / 10 | 1 / 547 | base | 05:32:26 |
| C401 | Samsung Electro-Mechanics | `CL10A475KP8NNNC` | [C1705](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C1705) | 1 | 5 | 2,196,433 | 2,090,557 | 20 / 10 | 1 / 1612 | expand | 05:32:26 |
| D301, D302, D303 | onsemi | `MBR0530T1G` | [C82046](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C82046) | 3 | 15 | 112,791 | 111,632 | 5 / 2 | 1 / 198 | expand | 05:32:26 |
| D401 | Lite-On | `LTST-C190KGKT` | [C125094](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C125094) | 1 | 5 | 33,531 | 25,230 | 20 / 12 | 1 / 684 | expand | 05:32:26 |
| F100 | Littelfuse | `1206L050YR` | [C163512](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C163512) | 1 | 5 | 13,744 | 13,639 | 5 / 4 | 1 / 158 | expand | 05:32:26 |
| FB401 | Murata Electronics | `BLM15PX121SN1D` | [C88970](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C88970) | 1 | 5 | 31,937 | 18,066 | 20 / 14 | 1 / 547 | expand | 05:32:26 |
| J100 | Global Connector Technology | `USB4105-GF-A` | [C3020560](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C3020560) | 1 | 5 | 790 | 0 | 1 / 0 | 8 / 8 | expand | 05:32:26 |
| J101 | JST | `S2B-PH-K(LF)(SN)` | [C265016](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C265016) | 1 | 5 | 20 | 0 | 2 / 1 | 167 / 167 | expand | 05:32:27 |
| J301 | HRS(Hirose) | `FH12-24S-0.5SH(55)` | [C202112](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C202112) | 1 | 5 | 2,680 | 2,551 | 1 / 0 | 1 / 13 | expand | 05:32:26 |
| J501 | MOLEX | `1051620001` | [C3177046](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C3177046) | 1 | 5 | 2,935 | 2,889 | 1 / 0 | 1 / 15 | expand | 05:32:27 |
| L100 | Murata Electronics | `DFE252012F-1R5M=P2` | [C909806](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C909806) | 1 | 5 | 7,541 | 7,470 | 5 / 2 | 1 / 99 | expand | 05:32:27 |
| L201 | Murata Electronics | `LQW15AN8N2G80D` | [C307610](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C307610) | 1 | 5 | 7,294 | 7,248 | 5 / 2 | 1 / 109 | expand | 05:32:27 |
| L301 | Coilcraft | `LPS4018-473MRC` | [C5189599](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C5189599) | 1 | 5 | 1,383 | 1,362 | 1 / 0 | 1 / 12 | expand | 05:32:27 |
| Q100 | Alpha & Omega Semicon | `AO3400A` | [C20917](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C20917) | 1 | 5 | 1,412,501 | 1,249,666 | 5 / 4 | 1 / 146 | base | 05:32:27 |
| Q301 | Vishay Intertech | `Si1308EDL-T1-GE3` | [C469327](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C469327) | 1 | 5 | 21,893 | 21,058 | 5 / 2 | 1 / 38 | expand | 05:32:27 |
| R100 | UNI-ROYAL(Uniroyal Elec) | `0603WAF0000T5E` | [C21189](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C21189) | 1 | 5 | 13,256,214 | 10,947,728 | 20 / 10 | 1 / 5000 | base | 05:32:27 |
| R101, R102 | UNI-ROYAL(Uniroyal Elec) | `0603WAF5101T5E` | [C23186](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C23186) | 2 | 10 | 14,057,547 | 12,701,511 | 20 / 10 | 1 / 5000 | base | 05:32:27 |
| R103 | UNI-ROYAL(Uniroyal Elec) | `0603WAF6491T5E` | [C23088](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C23088) | 1 | 5 | 5,865 | 1,917 | 20 / 10 | 1 / 1671 | expand | 05:32:27 |
| R104 | UNI-ROYAL(Uniroyal Elec) | `0603WAF4421T5E` | [C23043](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C23043) | 1 | 5 | 18,760 | 18,580 | 20 / 10 | 1 / 5000 | expand | 05:32:27 |
| R105 | UNI-ROYAL(Uniroyal Elec) | `0603WAF6812T5E` | [C25976](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C25976) | 1 | 5 | 3,551 | 6,408 | 20 / 10 | 1 / 5000 | expand | 05:32:27 |
| R106, R402, R501, R502, R503, R504, R505, R506 | UNI-ROYAL(Uniroyal Elec) | `0603WAF1002T5E` | [C25804](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C25804) | 8 | 40 | 45,756,851 | 35,448,949 | 20 / 10 | 1 / 5000 | base | 05:32:27 |
| R107, R108, R109, R110, R111, R112, R116 | UNI-ROYAL(Uniroyal Elec) | `0603WAF1003T5E` | [C25803](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C25803) | 7 | 35 | 18,274,745 | 15,968,066 | 20 / 10 | 1 / 5000 | base | 05:32:27 |
| R113, R404 | UNI-ROYAL(Uniroyal Elec) | `0603WAF1001T5E` | [C21190](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C21190) | 2 | 10 | 35,032,876 | 28,556,459 | 20 / 10 | 1 / 5000 | base | 05:32:28 |
| R114, R115 | UNI-ROYAL(Uniroyal Elec) | `0603WAF2201T5E` | [C4190](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C4190) | 2 | 10 | 4,684,213 | 4,021,517 | 20 / 10 | 1 / 5000 | base | 05:32:28 |
| R202 | UNI-ROYAL(Uniroyal Elec) | `0402WGF0000TCE` | [C17168](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C17168) | 1 | 5 | 14,862,638 | 12,676,139 | 20 / 10 | 1 / 10000 | base | 05:32:28 |
| R301 | Vishay Intertech | `CRCW06032R20FKEAHP` | [C2086340](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C2086340) | 1 | 5 | 21,786 | 19,635 | 5 / 4 | 1 / 115 | expand | 05:35:01 |
| R302, R303 | Vishay Intertech | `CRCW060310K0FKEA` | [C844918](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C844918) | 2 | 10 | 346,671 | 231,702 | 20 / 10 | 1 / 3008 | expand | 05:32:28 |
| R304 | Vishay Intertech | `CRCW0603100KFKEA` | [C844916](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C844916) | 1 | 5 | 969,861 | 962,947 | 20 / 10 | 1 / 3471 | expand | 05:32:28 |
| R401 | UNI-ROYAL(Uniroyal Elec) | `0603WAF330JT5E` | [C23140](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C23140) | 1 | 5 | 3,862,909 | 3,201,649 | 20 / 10 | 1 / 5000 | base | 05:32:28 |
| R403 | UNI-ROYAL(Uniroyal Elec) | `0603WAF2701T5E` | [C13167](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C13167) | 1 | 5 | 1,094,191 | 959,426 | 20 / 10 | 1 / 5000 | base | 05:32:28 |
| SW401 | ALPSALPINE | `SKRTLAE010` | [C110293](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C110293) | 1 | 5 | 51,020 | 50,141 | 5 / 3 | 1 / 78 | expand | 05:32:28 |
| U100 | Texas Instruments | `BQ24074RGTR` | [C54313](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C54313) | 1 | 5 | 6,176 | 5,969 | 1 / 0 | 1 / 5 | expand | 05:32:28 |
| U101 | STMicroelectronics | `USBLC6-2SC6` | [C7519](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C7519) | 1 | 5 | 2,505 | 0 | 5 / 2 | 71 / 71 | expand | 05:32:28 |
| U102 | Texas Instruments | `TPS63031DSKR` | [C15516](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C15516) | 1 | 5 | 15,944 | 15,794 | 1 / 0 | 1 / 12 | expand | 05:32:28 |
| U103 | Texas Instruments | `TPS22917DBVR` | [C2681320](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C2681320) | 1 | 5 | 27,437 | 23,584 | 5 / 0 | 1 / 25 | expand | 05:32:28 |
| U104 | Analog Devices Inc./Maxim Integrated | `MAX17048G+T10` | [C2682616](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C2682616) | 1 | 5 | 42,941 | 42,175 | 1 / 0 | 1 / 5 | expand | 05:32:28 |
| U201 | U-BLOX | `MAX-F10S-00B` | [C30005563](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C30005563) | 1 | 5 | 284 | 280 | 1 / 0 | 1 / 1 | expand | 05:32:20 |
| U401 | U-BLOX | `NINA-B306-00B` | [C6127317](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C6127317) | 1 | 5 | 133 | 126 | 1 / 0 | 1 / 1 | expand | 05:32:28 |

## Original R301 shortage and pilot choice

At 05:32:28 UTC, [C844352](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C844352)
was Vishay `CRCW06032R20FKEA`. It had `stockCount=12`, `canPresaleNumber=0`,
`leastNumber=20`, `leastPatchNumber=20`, `lossNumber=10` and both purchase
minimum fields at 765. It missed the two stock screens by 8 and 3 pieces
respectively. [LCSC](https://www.lcsc.com/product-detail/chip-resistor-surface-mount_vishay-intertech-crcw06032r20fkea_C844352.html)
showed out of stock. No second stocked JLC code for that exact MPN was
established. The [exact search](https://jlcpcb.com/parts/componentSearch?searchTxt=CRCW06032R20FKEA)
returned no rows even for the known part, so it cannot establish absence.

Pilot R301 is a **different MPN**, Vishay `CRCW06032R20FKEAHP` /
[C2086340](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C2086340).
Stock is 21,786 versus 5 fitted, 5 minimum and 4 listed loss. [LCSC](https://www.lcsc.com/product-detail/C2086340.html)
also listed this exact HP part. Keep the
[display sense resistor](display-154.md#boost-topology-and-selected-parts)
at **no more than 0.10 W** and derate for temperature. At 2.2 ohm +1%
that is about 0.212 A RMS before derating, not a continuous 0.5 A rating.
Measure peak, duty cycle and temperature on the actual board.

- [Vishay 20035](https://www.vishay.com/docs/20035/dcrcwe3.pdf), pp. 1-3,
  5 and 11, and [Vishay 20043](https://www.vishay.com/docs/20043/crcwhpe3.pdf),
  pp. 1-3, 5-6 and 9: both are lead-free 0603, 2.2 ohm, 1%, 100 ppm/K,
  75 V. Original standard power at 70 C is 0.10 W; HP is rated 0.33 W at
  70 C subject to film temperature. Do not raise the board limit.
- The HP 0603 load curves are higher at each decade from 1 us to 100 s.
  Approximate published single / repeated pulse values at 1 ms are 2.6 / 1 W
  for standard and 10 / 7.5 W for HP. These are graph readings, not measured
  waveforms. The curves require the maker's voltage and average-load limits.
  They use each series' 8,000-hour drift criterion. HP allows 4% at rating,
  versus 2% for standard operation of the original. This is not a claim of
  identical long-term stability.
- Both maker reflow patterns specify 0.75 x 1.00 mm lands and a 0.75 mm gap.
  The native lands are 0.80 x 0.95 mm with a 0.85 mm gap, not identical to
  the recommendation. HP maximum length / height are 1.70 / 0.55 mm versus
  1.65 / 0.50 mm. Check first-article joints and fit. The supplier library
  entries for [C844352](https://easyeda.com/api/products/C844352/components?version=6.4.19.5)
  and [C2086340](https://easyeda.com/api/products/C2086340/components?version=6.4.19.5)
  use the same centered R0603 package and pad order. No new origin or angle
  correction is indicated. Source: [JLCEDA](https://lceda.cn/) / [EasyEDA Official Library](https://easyeda.com/).
- Do not shorten the MPN to the commodity `CRCW06032R20FKEAC` /
  [C4170315](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C4170315).
  [Vishay 28773](https://www.vishay.com/docs/28773/crcwce3.pdf) gives a
  short overload test, not the same repeated-pulse evidence.

## Remaining supply risks

- **J101**: only 20 in stock, zero presale and purchase fields of 167.
  Stock covers 5 plus 1 listed loss. Verify selection for manual soldering.
  If needed, [LCSC C265016](https://www.lcsc.com/product-detail/wire-to-board-connector_jst-s2b-ph-k-lf-sn_C265016.html)
  listed 20 of the exact `S2B-PH-K(LF)(SN)`. Do not silently add `-S`.
- **J100 and U101**: zero presale despite 790 and 2,505 stock respectively.
  J100 has `specialComponentFee=0.03`; check the quote and keep the shell
  legs hand soldered. [LCSC J100](https://www.lcsc.com/product-detail/usb-connectors_global-connector-technology-usb4105-gf-a_C3020560.html)
  showed out of stock. [DigiKey GCT cut tape](https://www.digikey.com/en/products/detail/gct/USB4105-GF-A/11198441)
  lists `2073-USB4105-GF-ACT-ND`. [LCSC U101](https://www.lcsc.com/product-detail/esd-and-surge-protection-tvs-esd_stmicroelectronics-usblc6-2sc6_C7519.html)
  listed 1,515 of the ST part. Do not count distributor stock as JLC inventory.
- **AE201**: [JLC](https://jlcpcb.com/partdetail/C28347681) gives the MPN
  but brand `--`. Its JSON says `manufacturerBlackFlag=true` and the
  `matchedPartDetail` text starts with `Kyocera AVX`. The flag's effect on
  this order is unknown. [LCSC](https://www.lcsc.com/product-detail/C28347681.html)
  and [EasyEDA](https://easyeda.com/api/products/C28347681/components?version=6.4.19.5)
  both map C28347681 to Kyocera AVX 9002137. Confirm the actual maker, lot,
  selection and [black-side-up orientation](https://datasheets.kyocera-avx.com/9002137.pdf). Do not
  infer a different MPN from the shared package name.
- **U401 and U201**: 133 and 284 in stock. Keep the `-00B` order codes and
  check types [NINA-B306-00B-00](https://content.u-blox.com/sites/default/files/NINA-B3_DataSheet_UBX-17052099.pdf)
  and [MAX-F10S-00B-00](https://content.u-blox.com/sites/default/files/documents/MAX-F10S_DataSheet_UBXDOC-963802114-12732.pdf) on receipt.
  Both records say MSL 4. U401 alone has `xrayFlag=true`. D401 is MSL 3.
  Check handling and any inspection charge. See the [assembly limits](jlc-smt-confirmation.md#stencil-and-reflow).
- **J501**: [DigiKey](https://www.digikey.com/en/products/detail/molex/1051620001/6133304)
  labels `1051620001` Not For New Designs. This is a continuity risk, not
  evidence of a JLC shortage or a maker end-of-life notice.
- **L301**: the JLC description says 65 milliohm. [Coilcraft](https://www.coilcraft.com/en-us/products/power/shielded-inductors/ferrite-drum/lps/lps4018/lps4018-473/)
  specifies 0.65 ohm maximum at 25 C, or 650 milliohm. Match the full MPN;
  do not source a substitute using the catalog resistance.

If an exact line cannot be allocated, hold assembly or arrange separate
supply and controlled local fitting before power-up. Only omit a placement
from supplier assembly if it is explicitly assigned for local completion.
For a build that retains the original R301, [DigiKey](https://www.digikey.com/en/products/detail/vishay-dale/CRCW06032R20FKEA/1961573)
lists cut tape `541-2.20HHCT-ND` and [element14](https://sg.element14.com/vishay/crcw06032r20fkea/res-2r2-1-0-1w-0603-thick-film/dp/2616751)
lists `2616751` in multiples of 10. These are not pilot BOM lines.
DigiKey and element14 references are from indexed distributor pages, not
live allocation checks. Recheck stock, order increments and delivery before
using any fallback. The [local JSON snapshot](../build/test-batch-stock.json)
keeps the per-code fields and the original R301 separately.
