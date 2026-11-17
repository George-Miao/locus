# Connector 3D model sources

Research date: 2026-11-11.
Fitted USB part updated: 2026-11-12.
Scope: source assets for J100 and J501. Applied model settings, measurements
and case checks are in [3d-integration.md](3d-integration.md).

## Result

| Fitted part | Saved asset in `../kicad/Locus.3dshapes/` | Status |
| --- | --- | --- |
| J501, Molex 1051620001 / 105162-0001 | `1051620001.step` | Exact part-number model from a mirror of the original Molex STEP. Placement and measurements are in the integration report. |
| J100, GCT USB4105-GF-A | `USB4105GFA-package.step` | The saved STEP identifies the fitted GCT family. It remains nominal package CAD, not a maximum-size or physical-fit result. |

The 2026-11-12 [J100 selection](j100-replacement.md) replaces BSC C52 with GCT USB4105-GF-A. The model asset is unchanged. Do not substitute a different USB variant or SparkFun's newer 13-land microSD socket.

## File identity

The downloaded contents are unchanged. Only the local filenames differ from their source filenames.

| Local asset | SHA256 | Units and format |
| --- | --- | --- |
| `1051620001.step` | `dc3abf10854f962546a07c570d9a8d78fb898e83cbcfd8a5eb0724def389ad8a` | Millimetres, declared by `SI_UNIT(.MILLI.,.METRE.)`; STEP `CONFIG_CONTROL_DESIGN` / AP203 |
| `USB4105GFA-package.step` | `780935726665f7b9880051331314480dfe474b1f5d4b00887469e7fe69d7b949` | Millimetres, declared by `SI_UNIT(.MILLI.,.METRE.)`; STEP `AUTOMOTIVE_DESIGN` / AP214 |

These hashes identify source assets, not a geometry or physical-fit approval.

## J501 - exact Molex 1051620001 source

### Provenance and revision

- Downloaded from the pinned `volium/3DModels` tree at `66adce5cc415342b244f1115d46b169166cd02b9`, file `Molex_1051620001_original.stp`. [M1]
- The importing commit is `d018d29073f6ab9cbdfad99ddacdb5a63e69961a`, dated 2017-10-25. Its author, Rodrigo Torres, explicitly records the original source as `http://www.molex.com/pdm_docs/stp/105162-0001_stp.zip` and describes a 1.45 mm microSD header with detect pin, DigiKey WM14405CT-ND. This is stronger provenance than the filename alone. [M2]
- The original STEP header says `FILE_NAME('1051620001','2015-10-27T',...)`, produced by Pro/ENGINEER build 2011490. Its product entity also says `1051620001`. Its product-definition formation is `2`, `LAST_VERSION`; that is STEP metadata, not proof of a controlled drawing revision. [M1]
- The mirror also contains re-exported `.step` and `.wrl` variants. The saved asset is the `_original.stp` source, not those derivatives. [M3]
- The direct Molex product page and original maker ZIP request timed out during this review. The mirror file remains accessible. No account or download agreement was used. [M2, M4]

### Maker drawing and identity checks

The maker drawing is **SD-105162-001, revision D, 2012-02-23**, two sheets. Both sheets of the distributor-hosted copy were read as images. Its order-code table explicitly lists `105162-0001` with 0.76 micrometre minimum gold on the mating contact area. [M5]

The drawing supports the selected 15-land form:

- Eight signal contacts at 1.10 mm pitch, one separate pin 9 DET and six shell lands.
- Four side shell lands plus two long rear shell lands, not the newer four-shell-land pattern.
- Nominal body/shell dimensions 11.30 x 6.45 x 1.45 mm.
- Nominal overall length including signal tails 7.60 mm. This is not the shell length.
- No PCB locating holes. This is a friction push-in/pull-out socket, not a push-push ejector.

This agrees with the selected-part evidence in `nina-b306.md`.
It does not prove the part fitted to every old SparkFun CONN-13500 board.
The Locus model measurements are in the integration report. [M5, L1]

The reviewed drawing copy had SHA256 `2ea1724f2162b8ca1e302dcb0043995969b90ad226f774f06ac0058bd5990f5e`. It was inspected from a temporary download and was not added to `pcb/reference/`.

### Origin and placement data

No manufacturer-defined KiCad origin was found. The original source coordinate system is retained in the local asset.

An independent KiCad footprint by Kevin Xu uses scale `(1,1,1)`, X rotation
`-90` degrees and offset `(0.1,0.6,0.2)` mm. These are not Locus settings.
Its signal pad 1 is at `(3.66,3.57)` mm. The Locus pad is at `(3.55,3.85)` mm.
Use the measured settings in the integration report. The article reports
a successful soldered footprint in 2020, not a Locus assembly test. [M6, L1]

### License and reuse limits

No LICENSE or README file is present in the pinned `volium/3DModels` tree. The original STEP does not contain an explicit reuse license in its header or product metadata. The source commit identifies Molex, but does not grant a new license. [M1-M3]

The controlled Molex drawing states that its information is proprietary to Molex and must not be used without written permission. Public download access and a public GitHub mirror do not establish an open redistribution grant. Treat the model as maker-supplied/proprietary source data with reuse and redistribution rights unconfirmed. Do not relicense it as part of the Locus hardware or claim that the unrelated Kevin Xu footprint's MIT license covers it. [M5, M6]

## J100 - fitted GCT USB4105-GF-A family

### Exact fitted part and drawing

The fitted part is now **GCT USB4105-GF-A**, JLC C3020560. Its controlled drawing is revision B4, 2023-12-18. The former BSC C52 identity and source search below are history, not the current BOM. See [j100-replacement.md](j100-replacement.md) for the applied footprint and process.

The GCT nominal body is 8.94 x 7.35 x 3.31 mm. The drawing-based maximum is 9.09 x 7.50 x 3.46 mm. The case source reserves 9.14 x 7.60 x 3.46 mm. Keep this maximum-size check separate from the nominal model. [U7]

### Saved model source chain

The pinned SparkFun KiCad library at `ff1d7db03ac0d7e084147b5361e0cf5aeb1f6c40` provides an explicit source chain:

1. Symbol `USB_C_Receptacle` has `PROD_ID=CONN-14122` and footprint `SparkFun-Connector:USB-C_16`. [U3]
2. That footprint links `3dmodels/Connector.3dshapes/USB-C_16.step`. [U4]
3. The linked STEP header names `USB4105GFA.STEP`, created 2023-11-10T05:56:27 by SolidWorks 2021 / SwSTEP 2.0. Product entities also say `USB4105GFA`. [U5]
4. The current path was introduced by a file move in commit `31f2dfa22b1ea8583a9022f14a3e8b5ef01f6495`, dated 2025-10-17. This date is not the geometry creation date. [U6]

The file identifies the fitted GCT family, not BSC C52. Its local name remains `USB4105GFA-package.step`; the source geometry is unchanged.

### Known differences and use limits

GCT drawing USB4105 revision B4, dated 2023-12-18, specifies an LCP housing, 8.94 x 7.35 mm plan dimensions and a nominal 3.31 mm profile. Its blank stake-length suffix means 0.95 mm, with 0.60 and 1.20 mm variants also listed. These are GCT values, not BSC specifications. In particular, GCT's nominal 3.31 mm profile differs from C52's nominal 3.21 mm profile, and the stake lengths are not exactly the same. [U7]

Use the controlled GCT drawing for slot, rating, material and process limits.
Do not derive those limits from nominal CAD. The separate maximum-size
space is kept. The model is not scaled or reshaped. Physical fit and
shell-solder strength are not proved by this model.

### Origin and placement data

The upstream SparkFun footprint uses scale `(1,1,1)`, X rotation `-90` degrees
and offset `(0,-5.13,0)` mm. The measured Locus settings are different.
See the integration report for the applied offset and hole checks. [U4]

### License and attribution

SparkFun releases its KiCad library under **CC BY 4.0**, explicitly allowing commercial use. Attribute SparkFun Electronics, link the source and license, and identify any changes. For this saved asset the geometry is unchanged and the local filename is changed. The README requests notification when a product using their footprint is sold; no email or other contact was sent. [U8]

The STEP identifies GCT but has no explicit model licence in its header. The separate GCT drawing is marked confidential/copyright GCT and forbids copying or disclosure without written consent. The SparkFun repository licence is the published distribution basis for this asset; it is not proof that all third-party model rights are cleared. Do not label the GCT drawing itself CC BY or claim a verified maker redistribution grant. [U5, U7, U8]

### Earlier C52 exact-model search

- The SparkFun COM-15111 product page exposes datasheet and dimensional-drawing links, not a C52 STEP download. [U1]
- The old `sparkfun/3D_Models` recursive tree at `53d298c3b8202cf8fce9ab61885855720c84c012` had no path matching C52, A40-00119, COM-15111, CONN-14122 or USB-C. This is a bounded tree search, not proof that no exact model exists anywhere. [U9]
- Exact C52 searches returned the controlled drawing and catalogue listings, but no verified public exact C52 STEP asset.
- Bestcreate's related maker page names `U06-CF2C5R-009`, says LCP and names A40-00119-A52-12 in its metadata. It links `20241231204151_50292.stp` under a dated 2024-12-31 URL. This does not establish C52 identity or a model revision. [U10]
- The local download attempt for that Bestcreate candidate was blocked by the active tool safety classifier before transfer. It was not retried through a different tool or route, and no safety settings were changed. The independent SparkFun package and Molex source downloads succeeded. Bestcreate's model was not saved or inspected; its SHA256, units and origin are unknown.

## Review boundary

The source search checked maker documents, source history, STEP metadata,
downloads and hashes. CAD import, placement, model attachment, board export
and fit checks are complete and recorded in the integration report.
These checks do not prove solder quality, connector strength or card fit.

## Sources

- **L1:** [Existing connector selection and dimensions](nina-b306.md), especially the 2026-11-10 J100/J501 engineering decision.
- **M1:** [Pinned original Molex model](https://raw.githubusercontent.com/volium/3DModels/66adce5cc415342b244f1115d46b169166cd02b9/Molex_1051620001_original.stp).
- **M2:** [Original-model import commit](https://github.com/volium/3DModels/commit/d018d29073f6ab9cbdfad99ddacdb5a63e69961a), 2017-10-25; recorded original [Molex ZIP URL](http://www.molex.com/pdm_docs/stp/105162-0001_stp.zip). The HTTPS form timed out during this review.
- **M3:** [Pinned mirror tree](https://api.github.com/repos/volium/3DModels/git/trees/66adce5cc415342b244f1115d46b169166cd02b9?recursive=1).
- **M4:** [Molex 1051620001 product page](https://www.molex.com/en-us/products/part-detail/1051620001).
- **M5:** [Official Molex drawing location](https://www.molex.com/content/dam/molex/molex-dot-com/products/automated/en-us/salesdrawingpdf/105/105162/1051620001_sd.pdf); [reviewed maker-drawing mirror](https://www.ftcelectronics.ee/datasheets-c4/1051620001.pdf), SD-105162-001 revision D.
- **M6:** [Kevin Xu footprint at pinned revision](https://raw.githubusercontent.com/khxu/microsd_molex_1051620001/e4d1b11d5ab739b0cf160c94a1c7654b285b2b7b/microsd_molex.pretty/microsd_molex_1051620001.kicad_mod); [article and physical-footprint report](https://www.kevinhxu.com/posts/microsd-connector-footprint/). This repo does not distribute the referenced STEP.
- **U1:** [SparkFun COM-15111](https://www.sparkfun.com/usb-female-type-c-connector.html).
- **U2:** [BSC C52 controlled drawing](https://cdn.sparkfun.com/assets/8/4/b/7/9/A40-00119-C52-12.pdf), revision A, 2015-04-16; existing local copy `../reference/nina-b306/usb-A40-00119-C52-12.pdf`, SHA256 `ca877ef45723723df2f5aa4b875ead7893e54e3b2c6da3b434729e267266e62f`.
- **U3:** [Pinned SparkFun connector symbols](https://raw.githubusercontent.com/sparkfun/SparkFun-KiCad-Libraries/ff1d7db03ac0d7e084147b5361e0cf5aeb1f6c40/symbols/SparkFun-Connector.kicad_sym).
- **U4:** [Pinned SparkFun USB-C footprint](https://raw.githubusercontent.com/sparkfun/SparkFun-KiCad-Libraries/ff1d7db03ac0d7e084147b5361e0cf5aeb1f6c40/footprints/SparkFun-Connector.pretty/USB-C_16.kicad_mod).
- **U5:** [Downloaded SparkFun USB package STEP](https://raw.githubusercontent.com/sparkfun/SparkFun-KiCad-Libraries/ff1d7db03ac0d7e084147b5361e0cf5aeb1f6c40/3dmodels/Connector.3dshapes/USB-C_16.step).
- **U6:** [SparkFun model-directory move](https://github.com/sparkfun/SparkFun-KiCad-Libraries/commit/31f2dfa22b1ea8583a9022f14a3e8b5ef01f6495), 2025-10-17.
- **U7:** [GCT USB4105 controlled drawing](https://gct.co/files/drawings/usb4105.pdf), revision B4, 2023-12-18.
- **U8:** [Pinned SparkFun README and license statement](https://raw.githubusercontent.com/sparkfun/SparkFun-KiCad-Libraries/ff1d7db03ac0d7e084147b5361e0cf5aeb1f6c40/README.md); [CC BY 4.0 license](https://creativecommons.org/licenses/by/4.0/).
- **U9:** [Old SparkFun model tree searched](https://api.github.com/repos/sparkfun/3D_Models/git/trees/53d298c3b8202cf8fce9ab61885855720c84c012?recursive=1).
- **U10:** [Bestcreate related USB-C product](https://www.bestcreate-elec.com/product/USB-C-Female-Connector.html); [linked but not downloaded STEP](https://www.bestcreate-elec.com/Uploads/file/20241231/20241231204151_50292.stp).
