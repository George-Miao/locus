# Locus PCB BOM and JLCPCB availability

Checked on 2026-11-11 UTC. Assigned-code records were retrieved from 2026-11-11T19:13:48.930194Z to 2026-11-11T19:14:06.189229Z. Each row below has its exact retrieval time; all are UTC.

This is a dated snapshot of the former BOM. On 2026-11-12, the selected
[C105/C106](c105-c106-replacements.md), [J100](j100-replacement.md) and
[L100](l100-replacements.md) replacements were applied. The current BOM has
82 JLC-coded placements and 39 assigned codes. U201 is unchanged and is the
only part without an assigned assembly code. Use the current BOM exports
and replacement reports for the new parts; the old rows and hashes below
remain as evidence of the earlier check.

## Result

- The fitted PCB BOM has **83 placements and 40 unique MPN groups**.
- **36 assigned JLC codes cover 78 placements**: 90% of unique MPNs and 94.0% of placements. All 36 returned `code=200`, the requested component code, and the exact BOM MPN allowing letter-case differences only. All 36 have positive `stockCount`.
- **Four unassigned MPNs cover five placements**. They are not proven available for assembly from JLC stock. See the supply-gap findings below.
- The smallest assigned-code stock is **NINA-B306-00B / C6127317: 58**, with `canPresaleNumber=51`. **TPS22917DBVR / C2681320** has `stockCount=874` but `canPresaleNumber=0`. These fields are separate and must not be added or treated as interchangeable.
- None of the 36 assigned records supplies a purchase-block reason: each returns `isBuyComponent="1"`, `componentStatus="yes"` and `noBuyReason=null`. This is the observed public response, not an account-specific purchase approval.
- **Stock is not reserved. This is not a complete assembly quote, an order acceptance, or a guaranteed build quantity.** No parts were changed, ordered or uploaded; no supplier was contacted and no account or native design was changed.

## BOM basis and scope

Source: `../build/locus-bom.csv`, checked against the current native PCB by the parent task at 2026-11-11T19:11:59.750427Z. Its 45 exported rows reduce to 40 unique MPN/code groups. `../build/locus-jlc-bom.csv` has 42 rows, the same 40 MPN/code groups and the same 83 placements. A repeated MPN split across footprint-style rows is not a different part.

- PCB SHA-256: `8bff7b7b4b724e82f3a20e8e489ffe9172c72988d8ef937a6130696463755d10`.
- Full BOM CSV SHA-256: `3356eaed2ab22b5ee8b495c311dbcc655ea579525a7a7aa4e3da625ed6867d11`.
- Excluded native footprints: H1, H2, H3, J401, TP101, TP102, TP201, TP202, TP203, TP204, TP205, TP206.
- Battery, bare e-paper panel, microSD card and case hardware are outside this fitted PCB BOM.
- Existing `jlc-smt-confirmation.md` is historical context. Its stock numbers are not used as current supply evidence. This report does not repeat the electrical, RF or mechanical fit audit.

## Evidence method and limits

The assigned-code sources are JLCPCB's public first-party `getComponentDetail` JSON responses, linked individually below. `../build/jlc-availability-20261111.json` stores all 36 complete parsed responses, identity checks, exact URLs and UTC retrieval times, plus the four supply-gap records. Some formatted reads were truncated; those seven records were recovered using raw JSON reads of the same URL and their attempt history is retained. There are no unresolved assigned-code retrieval failures.

`stockCount` and `canPresaleNumber` are recorded verbatim and separately. An undocumented flag is not assigned a new meaning. Null is not silently converted to false. A missing or inaccessible record is unknown, not unavailable. This public snapshot does not check account allocation, destination restrictions, future stock, delivery time or acceptance of a particular assembly order.

Among the 36 assigned codes, `componentLibraryType` is `base` for 11 MPNs / 43 placements and `expand` for 25 MPNs / 35 placements. The API reports `SMT` / `smtWeld` for 35 assigned groups and `THT` / `manualWeld` for J101 only. These are catalog fields, not a fresh process approval for this PCB.

## Full per-board BOM

The code link is the exact JSON source. `base` and `expand` are literal API values. Unassigned rows link to their supply-gap evidence below; no candidate code is silently assigned to the BOM. Dates are 2026-11-11 unless the full timestamp says otherwise.

| References | Manufacturer | Exact MPN | Qty/board | Assigned JLC code / evidence | stockCount | canPresaleNumber | Library / process | Retrieved UTC |
| --- | --- | --- | ---: | --- | ---: | ---: | --- | --- |
| C100, C107, C110, C406 | FH (Guangdong Fenghua Advanced Tech) | `0603B105K100NT` | 4 | [C167338](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C167338) | 18,772 | 17,540 | expand / SMT | 2026-11-11T19:14:06.007569Z |
| C101, C102, C103 | Samsung Electro-Mechanics | `CL31B106KAHNNNE` | 3 | [C14860](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C14860) | 1,051,199 | 1,004,554 | expand / SMT | 2026-11-11T19:13:48.981719Z |
| C104, C109, C202, C402, C403, C407, C502, C302 | YAGEO | `CC0603KRX7R9BB104` | 8 | [C14663](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C14663) | 37,553,723 | 27,200,507 | base / SMT | 2026-11-11T19:13:48.930194Z |
| C105, C106 | Samsung Electro-Mechanics | `CL32B226KPJNNNE` | 2 | Unassigned; [search](https://jlcpcb.com/parts/componentSearch?searchTxt=CL32B226KPJNNNE) | Unknown | Unknown | Not established | 2026-11-11T19:14:22.858918Z |
| C108, C404, C405 | CCTC | `TCC0603COG102J500CT` | 3 | [C376765](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C376765) | 99,373 | 96,907 | expand / SMT | 2026-11-11T19:13:48.979026Z |
| C201, C501 | Samsung Electro-Mechanics | `CL10A106KP8NNNC` | 2 | [C19702](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C19702) | 9,439,046 | 6,996,187 | base / SMT | 2026-11-11T19:13:49.224343Z |
| C203 | YAGEO | `CC0603JRNPO9BN330` | 1 | [C107047](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C107047) | 4,966,166 | 4,934,673 | expand / SMT | 2026-11-11T19:13:49.263989Z |
| C301, C304, C305, C306, C307, C308, C309, C310, C303 | Samsung Electro-Mechanics | `CL21B105KBFNNNE` | 9 | [C28323](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C28323) | 3,850,631 | 2,906,867 | base / SMT | 2026-11-11T19:13:49.182641Z |
| C401 | Samsung Electro-Mechanics | `CL10A475KP8NNNC` | 1 | [C1705](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C1705) | 796,002 | 659,289 | expand / SMT | 2026-11-11T19:13:49.183465Z |
| D301, D302, D303 | onsemi | `MBR0530T1G` | 3 | [C82046](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C82046) | 208,619 | 202,542 | expand / SMT | 2026-11-11T19:13:49.658688Z |
| F100 | Littelfuse | `1206L050YR` | 1 | [C163512](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C163512) | 10,392 | 10,187 | expand / SMT | 2026-11-11T19:14:05.999978Z |
| FB401 | Murata Electronics | `BLM15PX121SN1D` | 1 | [C88970](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C88970) | 145,255 | 139,399 | expand / SMT | 2026-11-11T19:13:49.579675Z |
| J100 | BSC Electronics Co., Ltd. | `A40-00119-C52-12` | 1 | Unassigned; [search](https://jlcpcb.com/parts/componentSearch?searchTxt=A40-00119-C52-12) | Unknown | Unknown | Not established | 2026-11-11T19:14:22.814015Z |
| J101 | JST | `S2B-PH-K(LF)(SN)` | 1 | [C265016](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C265016) | 1,920 | 1,506 | expand / THT | 2026-11-11T19:14:05.887121Z |
| J301 | Hirose | `FH12-24S-0.5SH(55)` | 1 | [C202112](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C202112) | 3,328 | 3,139 | expand / SMT | 2026-11-11T19:13:49.552829Z |
| J501 | Molex | `1051620001` | 1 | [C3177046](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C3177046) | 3,155 | 3,094 | expand / SMT | 2026-11-11T19:13:49.717191Z |
| L100 | Wurth Elektronik | `74438334015` | 1 | Unassigned; [search](https://jlcpcb.com/parts/componentSearch?searchTxt=74438334015) | Unknown | Unknown | Not established | 2026-11-11T19:14:23.181495Z |
| L301 | Coilcraft | `LPS4018-473MRC` | 1 | [C5189599](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C5189599) | 2,036 | 2,005 | expand / SMT | 2026-11-11T19:13:49.717812Z |
| Q100 | Alpha & Omega Semiconductor | `AO3400A` | 1 | [C20917](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C20917) | 928,022 | 769,890 | base / SMT | 2026-11-11T19:14:06.058702Z |
| Q301 | Vishay | `Si1308EDL-T1-GE3` | 1 | [C469327](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C469327) | 40,318 | 39,644 | expand / SMT | 2026-11-11T19:14:06.066876Z |
| R100 | UNI-ROYAL(Uniroyal Elec) | `0603WAF0000T5E` | 1 | [C21189](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C21189) | 18,031,698 | 15,659,852 | base / SMT | 2026-11-11T19:13:49.880727Z |
| R101, R102 | UNI-ROYAL(Uniroyal Elec) | `0603WAF5101T5E` | 2 | [C23186](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C23186) | 19,792,351 | 18,423,267 | base / SMT | 2026-11-11T19:13:50.032343Z |
| R103 | UNI-ROYAL(Uniroyal Elec) | `0603WAF6491T5E` | 1 | [C23088](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C23088) | 9,321 | 6,091 | expand / SMT | 2026-11-11T19:13:50.055023Z |
| R104 | UNI-ROYAL(Uniroyal Elec) | `0603WAF4421T5E` | 1 | [C23043](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C23043) | 17,075 | 16,859 | expand / SMT | 2026-11-11T19:13:50.047584Z |
| R105 | UNI-ROYAL(Uniroyal Elec) | `0603WAF6812T5E` | 1 | [C25976](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C25976) | 29,637 | 22,529 | expand / SMT | 2026-11-11T19:13:50.140418Z |
| R106, R201, R402, R501, R502, R503, R504, R505, R506 | UNI-ROYAL(Uniroyal Elec) | `0603WAF1002T5E` | 9 | [C25804](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C25804) | 43,730,709 | 33,295,098 | base / SMT | 2026-11-11T19:13:50.213147Z |
| R107, R108, R109, R110, R111, R112, R116 | UNI-ROYAL(Uniroyal Elec) | `0603WAF1003T5E` | 7 | [C25803](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C25803) | 15,260,947 | 12,897,294 | base / SMT | 2026-11-11T19:13:50.216522Z |
| R113 | UNI-ROYAL(Uniroyal Elec) | `0603WAF1001T5E` | 1 | [C21190](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C21190) | 26,007,483 | 19,365,231 | base / SMT | 2026-11-11T19:13:50.220265Z |
| R114, R115 | UNI-ROYAL(Uniroyal Elec) | `0603WAF2201T5E` | 2 | [C4190](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C4190) | 4,823,337 | 4,114,230 | base / SMT | 2026-11-11T19:13:50.437542Z |
| R301 | Vishay | `CRCW06032R20FKEA` | 1 | [C844352](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C844352) | 1,718 | 1,595 | expand / SMT | 2026-11-11T19:13:50.380019Z |
| R302, R303 | Vishay | `CRCW060310K0FKEA` | 2 | [C844918](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C844918) | 1,074,267 | 932,546 | expand / SMT | 2026-11-11T19:13:50.380571Z |
| R304 | Vishay | `CRCW0603100KFKEA` | 1 | [C844916](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C844916) | 1,029,267 | 1,019,945 | expand / SMT | 2026-11-11T19:13:50.377435Z |
| R401 | UNI-ROYAL(Uniroyal Elec) | `0603WAF330JT5E` | 1 | [C23140](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C23140) | 3,451,144 | 2,847,665 | base / SMT | 2026-11-11T19:13:50.539422Z |
| U100 | Texas Instruments | `BQ24074RGTR` | 1 | [C54313](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C54313) | 4,676 | 4,437 | expand / SMT | 2026-11-11T19:13:50.540366Z |
| U101 | STMicroelectronics | `USBLC6-2SC6` | 1 | [C7519](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C7519) | 24,679 | 23,272 | expand / SMT | 2026-11-11T19:13:50.536981Z |
| U102 | Texas Instruments | `TPS63031DSKR` | 1 | [C15516](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C15516) | 8,227 | 8,053 | expand / SMT | 2026-11-11T19:14:06.189229Z |
| U103 | Texas Instruments | `TPS22917DBVR` | 1 | [C2681320](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C2681320) | 874 | 0 | expand / SMT | 2026-11-11T19:13:50.730680Z |
| U104 | Analog Devices | `MAX17048G+T10` | 1 | [C2682616](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C2682616) | 21,508 | 21,198 | expand / SMT | 2026-11-11T19:14:06.169267Z |
| U201 | u-blox | `DAN-F10N-00B` | 1 | Unassigned; [search](https://jlcpcb.com/parts/componentSearch?searchTxt=DAN-F10N-00B) | Unknown | Unknown | Not established | 2026-11-11T19:14:23.125804Z |
| U401 | u-blox | `NINA-B306-00B` | 1 | [C6127317](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C6127317) | 58 | 51 | expand / SMT | 2026-11-11T19:13:50.828909Z |

## Supply limits in the assigned catalog

For this report, "low stock" means fewer than 1,000 per-board quantities using `floor(stockCount / quantity_per_board)`, before losses or minimums. It is an attention threshold, not a manufacturer shortage status.

- U401, NINA-B306-00B / C6127317: 58 stock and 51 `canPresaleNumber`, one per board. This is the lowest assigned-code stock count per board. A simple stock-only calculation gives 58 board-equivalents for the assigned subset, **not 58 complete boards available to order**. The four unassigned parts and all order constraints remain unresolved.
- U103, TPS22917DBVR / C2681320: 874 stock, zero `canPresaleNumber`, one per board. The same response has `isBuyComponent="1"`, `noBuyReason=null`, `minPurchaseNum=25`, `preMinPurchaseNum=25`, `leastNumber=5`, `leastPatchNumber=5`, and `lossNumber=0`. The zero field does not prove the part is wholly unavailable or blocked; nor does positive stock prove a purchase will succeed.
- Next lowest stock-only board-equivalents are R301 / CRCW06032R20FKEA: 1,718; J101 / S2B-PH-K(LF)(SN): 1,920; L301 / LPS4018-473MRC: 2,036; J501 / 1051620001: 3,155; J301 / FH12-24S-0.5SH(55): 3,328.

All assigned responses also return `manufacturerBlackFlag=null`, `catalogBlackFlag=null`, `allowPostFlag=true`, `needAuditFlag=false`, `assemblyComponentFlag=false`, and `componentPresaleType=null`. These literal values are preserved without assuming undocumented semantics.

### Quantity, loss and assembly fields

These are raw API fields, not a calculation of how many parts to buy. No formula for combining them is assumed. All assigned responses have `minPresaleNumber=0` and `largeUsageLossRatio=null`. `assemblyModeBatch` equals `assemblyMode` for every assigned code. `encapsulationNumber`, prices and all other returned fields are retained in the JSON snapshot.

| Code | assemblyMode | leastNumber | leastPatchNumber | lossNumber | minPurchaseNum | preMinPurchaseNum |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| [C167338](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C167338) | smtWeld | 20 | 20 | 10 | 1 | 1368 |
| [C14860](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C14860) | smtWeld | 15 | 15 | 8 | 1 | 64 |
| [C14663](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C14663) | smtWeld | 20 | 20 | 15 | 1 | 1962 |
| [C376765](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C376765) | smtWeld | 20 | 20 | 10 | 1 | 1368 |
| [C19702](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C19702) | smtWeld | 20 | 20 | 10 | 1 | 510 |
| [C107047](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C107047) | smtWeld | 20 | 20 | 10 | 1 | 1920 |
| [C28323](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C28323) | smtWeld | 20 | 20 | 10 | 1 | 438 |
| [C1705](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C1705) | smtWeld | 20 | 20 | 10 | 1 | 921 |
| [C82046](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C82046) | smtWeld | 5 | 5 | 2 | 1 | 182 |
| [C163512](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C163512) | smtWeld | 5 | 5 | 4 | 1 | 147 |
| [C88970](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C88970) | smtWeld | 20 | 20 | 14 | 1 | 525 |
| [C265016](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C265016) | manualWeld | 2 | 2 | 1 | 1 | 167 |
| [C202112](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C202112) | smtWeld | 1 | 0 | 0 | 1 | 20 |
| [C3177046](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C3177046) | smtWeld | 1 | 0 | 0 | 1 | 12 |
| [C5189599](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C5189599) | smtWeld | 1 | 0 | 0 | 1 | 8 |
| [C20917](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C20917) | smtWeld | 5 | 5 | 4 | 1 | 143 |
| [C469327](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C469327) | smtWeld | 5 | 5 | 2 | 1 | 35 |
| [C21189](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C21189) | smtWeld | 20 | 20 | 10 | 1 | 5000 |
| [C23186](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C23186) | smtWeld | 20 | 20 | 10 | 1 | 5000 |
| [C23088](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C23088) | smtWeld | 20 | 20 | 10 | 1 | 1770 |
| [C23043](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C23043) | smtWeld | 20 | 20 | 10 | 1 | 5000 |
| [C25976](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C25976) | smtWeld | 20 | 20 | 10 | 1 | 5000 |
| [C25804](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C25804) | smtWeld | 20 | 20 | 10 | 1 | 5000 |
| [C25803](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C25803) | smtWeld | 20 | 20 | 10 | 1 | 3923 |
| [C21190](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C21190) | smtWeld | 20 | 20 | 10 | 1 | 5000 |
| [C4190](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C4190) | smtWeld | 20 | 20 | 10 | 1 | 5000 |
| [C844352](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C844352) | smtWeld | 20 | 20 | 10 | 1 | 765 |
| [C844918](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C844918) | smtWeld | 20 | 20 | 10 | 1 | 3008 |
| [C844916](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C844916) | smtWeld | 20 | 20 | 10 | 1 | 3223 |
| [C23140](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C23140) | smtWeld | 20 | 20 | 10 | 1 | 4749 |
| [C54313](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C54313) | smtWeld | 1 | 0 | 0 | 1 | 5 |
| [C7519](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C7519) | smtWeld | 5 | 5 | 2 | 1 | 76 |
| [C15516](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C15516) | smtWeld | 1 | 0 | 0 | 1 | 8 |
| [C2681320](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C2681320) | smtWeld | 5 | 5 | 0 | 25 | 25 |
| [C2682616](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C2682616) | smtWeld | 1 | 0 | 0 | 1 | 5 |
| [C6127317](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C6127317) | smtWeld | 1 | 0 | 0 | 1 | 1 |

## Four unresolved exact-part supply gaps

These five placements remain on their existing exact-part sourcing routes. No candidate below is assigned to the BOM. Unknown means no current exact-MPN JLC assembly stock or acceptance was established, not zero supply or proven unavailability.

- C105, C106 - Samsung CL32B226KPJNNNE: candidate C16196565 returned application `code=400`, `data=null`, and `Parameter exception.` The exact public search showed zero results. Keep the existing exact customer-supply route.
- J100 - BSC A40-00119-C52-12: candidate C21928559 (SparkFun COM-15111 route) returned application `code=400`, `data=null`, and `Parameter exception.` Exact BSC and COM-15111 public searches showed zero results. Keep exact customer supply and the existing manual shell solder requirement; the BSC identity must still match.
- L100 - Wurth 74438334015: exact and shortened searches showed zero results. No exact JLC code was established. Keep exact customer supply.
- U201 - u-blox DAN-F10N-00B, required type DAN-F10N-00B-00: exact suffix/type searches showed zero results. Keep the existing exact-MPN Global Sourcing or customer-supply route. C48533589 identifies only generic DAN-F10N, with a mailing-only internal name, stock 0, `canPresaleNumber=0`, `isBuyComponent="1"` and no block reason. C9900222476 identifies JLCPCB Assembly's generic UBLOX-DAN-F10N, also mailing-only, stock 0, `canPresaleNumber=0`, `isBuyComponent="0"` and `noBuyReason="This product is no longer manufactured."` **That block is for the rejected generic candidate only, not for the selected -00B part.** Neither code validates the exact selected MPN and type.

Zero-result HTML searches are not proof of catalog absence. The failed detail records received HTTP 200 but failed the application-level success criterion. The exact parts' quantities remain null in the JSON, rather than inheriting quantities or block flags from rejected candidates.

### Fresh gap evidence

| Exact BOM MPN | Public source / query | Retrieval UTC | Observed result |
| --- | --- | --- | --- |
| CL32B226KPJNNNE | [Search: CL32B226KPJNNNE](https://jlcpcb.com/parts/componentSearch?searchTxt=CL32B226KPJNNNE) | 2026-11-11T19:14:22.858918Z | Returned HTML: 0 results; absence not proved |
| CL32B226KPJNNNE | [Candidate C16196565](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C16196565) | 2026-11-11T19:14:22.771869Z | Application code 400; data null; Parameter exception. |
| A40-00119-C52-12 | [Search: A40-00119-C52-12](https://jlcpcb.com/parts/componentSearch?searchTxt=A40-00119-C52-12) | 2026-11-11T19:14:22.814015Z | Returned HTML: 0 results; absence not proved |
| A40-00119-C52-12 | [Search: COM-15111](https://jlcpcb.com/parts/componentSearch?searchTxt=COM-15111) | 2026-11-11T19:14:23.263728Z | Returned HTML: 0 results; absence not proved |
| A40-00119-C52-12 | [Candidate C21928559](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C21928559) | 2026-11-11T19:14:22.762965Z | Application code 400; data null; Parameter exception. |
| 74438334015 | [Search: 74438334015](https://jlcpcb.com/parts/componentSearch?searchTxt=74438334015) | 2026-11-11T19:14:23.181495Z | Returned HTML: 0 results; absence not proved |
| 74438334015 | [Search: 74438334](https://jlcpcb.com/parts/componentSearch?searchTxt=74438334) | 2026-11-11T19:14:23.301423Z | Returned HTML: 0 results; absence not proved |
| DAN-F10N-00B | [Search: DAN-F10N-00B](https://jlcpcb.com/parts/componentSearch?searchTxt=DAN-F10N-00B) | 2026-11-11T19:14:23.125804Z | Returned HTML: 0 results; absence not proved |
| DAN-F10N-00B | [Search: DAN-F10N-00B-00](https://jlcpcb.com/parts/componentSearch?searchTxt=DAN-F10N-00B-00) | 2026-11-11T19:14:23.046340Z | Returned HTML: 0 results; absence not proved |
| DAN-F10N-00B | [Candidate C48533589](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C48533589) | 2026-11-11T19:14:23.352699Z | Application code 200; generic MPN does not match exact BOM MPN |
| DAN-F10N-00B | [Candidate C9900222476](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C9900222476) | 2026-11-11T19:15:06.901308Z | Application code 200; generic MPN does not match exact BOM MPN |

### DAN-F10N-00B lifecycle limit

The freshly retrieved official u-blox [PCN UBXDOC-304424225-21037](https://content.u-blox.com/sites/default/files/documents/DAN-F10N-00B-SPG701_PCN_UBXDOC-304424225-21037.pdf) (dated 2026-10-30; retrieved 2026-11-11T19:14:23.106617Z) gives a last-time-buy date of **2027-01-31** and an estimated last shipment date of **2027-04-30** for DAN-F10N-00B. The notice introduces DAN-F10N-01B, but no substitution is made or approved here. This is a lifecycle notice, not evidence of current inventory or acceptance of a new order.

## External sourcing limit

JLCPCB's [Global Sourcing rules](https://jlcpcb.com/help/article/how-to-use-jlcpcb-global-sourcing-parts-service) (updated 2026-09-09; retrieved 2026-11-11T19:14:43.810422Z) require the parts to reach its warehouse before assembly use and require minimum and extra process quantities. Parts can be rejected after review. The [overseas consignment rules](https://jlcpcb.com/help/article/how-to-consign-parts-to-jlcpcb) (updated 2026-09-09; retrieved 2026-11-11T19:14:44.943319Z) require the current intake and customs process. These pages establish a process, not stock, lead time or acceptance of the exact unassigned parts. No account-only sourcing request was made.
