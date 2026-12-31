# Radio and GNSS antenna 3D source models

Current record: 2026-11-12, after the MAX-F10S and chip-antenna cutover.
U201 uses an unchanged official generic MAX STEP. U401 retains its unchanged
official NINA package STEP. AE201 uses a generated nominal envelope, not a
maker detailed model. These models do not replace maximum package reserves.

## Result and identity limits

| Fitted part | Local asset | Source status |
| --- | --- | --- |
| U201, u-blox MAX-F10S-00B, type MAX-F10S-00B-00 | [MAX-form-factor.step](../kicad/Locus.3dshapes/MAX-form-factor.step) | Official generic MAX form-factor model. Not exact MAX-F10S internal geometry or a tolerance-certified model. [M1-M3] |
| AE201, KYOCERA AVX 9002137 | [GNSS-chip-antenna.step](../kicad/Locus.3dshapes/GNSS-chip-antenna.step) | Generated nominal 1.0 x 0.55 x 0.4 mm envelope. Not maker detailed CAD. [A1, A2] |
| U401, u-blox NINA-B306-00B, type NINA-B306-00B-00 | [NINA-B306.step](../kicad/Locus.3dshapes/NINA-B306.step) | Official u-blox shared package model. The maker explicitly lists NINA-B306, NINA-B316, and NINA-B406 as applicable to this file. The internal assembly label is NINA-B316. This is a maker-approved package mapping, not a claim that B306 and B316 firmware or all internal details are identical. No suffix-specific -00B-00 model was established. [N1-N3] |

The source models are not conservative case reserves. Keep the selected
electrical part numbers unchanged. A shared model does not authorize a
different module variant.

## Saved bytes

| Asset | SHA256 |
| --- | --- |
| `pcb/kicad/Locus.3dshapes/MAX-form-factor.step` | `074308b12374f4428b1bbdd4792458c487a0f1fcfc15b11215622c47c57ebf6c` |
| `pcb/kicad/Locus.3dshapes/GNSS-chip-antenna.step` | `ed1a989a98f46c74d9d7079a63119913151ccce3d56e03f0e41efe5ccabe8ec6` |
| `pcb/kicad/Locus.3dshapes/NINA-B306.step` | `312dcd552ca6eba299b468b5b6a078d13a3af1dcbc8535686cf47be81b92c1d5` |

These are SHA256 hashes of the local files. The NINA download is 1050884
bytes; its source Git blob ID is `5b815ed24200dec0cee007cade2b92b34a046d5e`.
A Git blob ID is not a SHA256 file hash. [N2]

## MAX form-factor source record

- Original path: `POS/MAX (STEP-AP214).STEP` in the official
  `u-blox/3D-Step-Models-Library`. [M1]
- File commit: `a482490183a2fbbc19ec977647f943f5bda3b65a`,
  dated 2017-01-16. [M2]
- Imported geometry: 32 solids, 539 faces, 9.7 x 10.1 x 2.466 mm.
- KiCad local model offset: (0.152369921, -0.056136287, 0.5) mm;
  no model rotation and unit scale. The footprint itself is rotated +90 deg.
- The rotated maximum receiver reserve is 11.3 x 9.8 x 2.7 mm,
  plus a separate 0.1 mm solder allowance. The case roof gap is 1.3 mm.
  Do not scale the generic model to fill this reserve.

The file is official generic MAX package geometry, not a MAX-F10S internal
BOM model. Its date does not establish MAX-F10S-specific mechanical detail.
The maker repository grants reuse under its custom permissive terms;
keep u-blox attribution and the source/license link. The model is supplied
as-is, without a fitness warranty. These terms do not cover separate maker
PDFs. [M3]

## 9002137 antenna envelope

The local model comes from `../../model/src/antenna_body.py`. It is a
nominal 1.0 x 0.55 x 0.4 mm envelope with a 0.1 mm Z offset for solder,
not a downloaded detailed maker model. The separate maximum reserve is
1.1 x 0.62 x 0.5 mm, plus 0.1 mm solder. [A1]

The electrical layout uses the maker's 9002137-06 L1/L2/L5/L6 reference,
not the -05 L1-only version. The front copper radiator is separate PCB
geometry copied from the reference Gerber; it is not represented by the
chip body envelope. The reference board is 90 x 40 mm, unlike Locus.
The battery reserve projection overlaps the inner/rear copper void by
4.25 mm; the battery body projection overlaps it by 3.75 mm.
This is an RF prototype limit, not approved antenna performance. [A1, A2, L1]

The former DAN model and footprint are not current design inputs.
The frozen `model/build/rough-*` outputs retain the old DAN-based design.

## NINA-B306 source record

- Original path: `SHO/NINA-B3x6-B4x6.STEP` in the official `u-blox/3D-Step-Models-Library`. [N1]
- Pinned library revision: `ac8778fbdcb8faa7d722bc52877f9d17d557a330`, dated 2026-09-10. [N2]
- The current model filename last changed in commit `926244bfa92c33ae0a3278c8c7981a42565fc5c3`, dated 2020-07-29. The commit renamed the NINA-B3x6 model to include B4x6. [N4]
- STEP header: `C:/svn/NINA-B3/HW/Mechanical Design/NINA-B3x6_mechanical_model.stp`, exported `2019-02-14T13:34:32`, `Spatial InterOp 3D`. [N1]
- Internal `PRODUCT` records include `NINA-B316`, `15.0x10.0 PCB`, and crystal assemblies. The maker's applicability table explicitly includes NINA-B306, so the shared model is preferable to an unverified third-party suffix-named asset. It is still a shared package model, not a full-type internal BOM model. [N1, N3]

### Units and origin evidence

The source uses **metres**, not millimetres. For example:

- `#1784` is `CONVERSION_BASED_UNIT('METRE',#3849)` with `LENGTH_UNIT`.
- `#3849` is `LENGTH_MEASURE_WITH_UNIT(LENGTH_MEASURE(1.0),#6142)`.
- `#6142` is `SI_UNIT($,.METRE.)` with `LENGTH_UNIT`.

The other length-unit contexts follow the same metre convention. A STEP-aware importer should honor that unit chain; do not add a manual factor of 1000 after a correct import. Check the imported dimensions against the drawing instead. [N1]

The file contains nested assembly placements. For example, `#1814` references the point `#3900 = (-0.0161909678515913, 0.0428910197750068, 0.00930724982767200)` in source metres, with +Z normal and +X reference direction. This is an internal assembly placement, not the final module origin or a ready-to-use footprint offset. No final seating-plane or pin-1 transform is asserted here. Parent measurement and alignment remain required. [N1]

### Package limits and differences

Use the NINA-B3x6 drawing in R15 section 5.3, not the B3x2 drawing. It specifies 10.0 x 15.0 x 2.23 mm nominal, with width and length tolerance +0.20/-0.10 mm and height tolerance +0.40/-0.20 mm. The maximum bare body is therefore 10.2 x 15.2 x 2.63 mm before the marked depanel remnants. Each marked remnant is 0.10 mm nominal and 0.35 mm maximum. [N5]

The Locus reserve is 10.9 x 15.9 x 2.63 mm, with a separate solder allowance.
The imported model measures 10 x 15 x 2.280 mm after rotation.
All 71 model pad centres match the native footprint positions.
Do not scale the source model to the reserve. See
[3d-integration.md](3d-integration.md) for the placement and fit checks. [N1, N5, L1]

The shared model date and internal B316 label do not justify changing the fitted B306-00B module. In particular, the maker sheet says B306-01B omits the 32.768 kHz crystal. No such electrical substitution was made. [N5]

### Reuse terms

Copyright (C) u-blox. The official library README states that u-blox reserves all rights, then grants the right to use, copy, modify, and distribute the deliverable for any purpose without fee. It supplies the model as-is, without express or implied warranty, including merchantability or fitness for a particular purpose. If a user gives u-blox feedback or a contribution, u-blox receives the same use, copy, modify, and distribute rights to that contribution. These are the maker's custom permissive terms, not an MIT or Creative Commons declaration. [N3]

Keep the u-blox attribution and source/license link with this asset. Only the local filename was changed. The model's permissive library terms do not change the separate copying and disclosure terms of the u-blox PDFs. [N3, N5]

## Search coverage and remaining limits

- The official MAX file is a generic form-factor model. No exact MAX-F10S
  internal geometry or tolerance-certified model is claimed.
- The antenna asset is only a nominal envelope. It does not validate the
  radiator, ground void, matching values, or battery interaction.
- A SnapMagic page is indexed for the exact NINA-B306-00B-00 type, but it says
  the 3D preview is unavailable. The official shared model remains the
  stronger package-mapping source and needs no account. [N6]
- CAD placement, current exports and fit checks are recorded in
  [3d-integration.md](3d-integration.md).
- Models and fit checks do not establish RF clearance, physical assembly
  tolerance, solder stand-off, printability, or production approval. [L1]

## Sources

### MAX and antenna

- **M1:** [Official generic MAX STEP](https://raw.githubusercontent.com/u-blox/3D-Step-Models-Library/master/POS/MAX%20(STEP-AP214).STEP).
- **M2:** [MAX file revision](https://github.com/u-blox/3D-Step-Models-Library/commit/a482490183a2fbbc19ec977647f943f5bda3b65a).
- **M3:** [u-blox model repository and reuse notice](https://github.com/u-blox/3D-Step-Models-Library).
- **A1:** [KYOCERA AVX 9002137 datasheet, TDS-ANT-0105 Rev 1, 2024-08-21](https://datasheets.kyocera-avx.com/9002137.pdf).
- **A2:** [9002137-06 reference Gerbers](https://www.kyocera-avx.com/download/antennas/GERBER/9002137-06_GERBERS.zip).

### NINA

- **N1:** [Exact downloaded STEP](https://raw.githubusercontent.com/u-blox/3D-Step-Models-Library/ac8778fbdcb8faa7d722bc52877f9d17d557a330/SHO/NINA-B3x6-B4x6.STEP).
- **N2:** [Pinned complete u-blox tree](https://api.github.com/repos/u-blox/3D-Step-Models-Library/git/trees/ac8778fbdcb8faa7d722bc52877f9d17d557a330?recursive=1); [snapshot date](https://api.github.com/repos/u-blox/3D-Step-Models-Library/commits/ac8778fbdcb8faa7d722bc52877f9d17d557a330).
- **N3:** [Maker applicability table and license notice](https://raw.githubusercontent.com/u-blox/3D-Step-Models-Library/ac8778fbdcb8faa7d722bc52877f9d17d557a330/SHO/README.md); [root license notice](https://raw.githubusercontent.com/u-blox/3D-Step-Models-Library/ac8778fbdcb8faa7d722bc52877f9d17d557a330/README.md).
- **N4:** [Shared-model filename revision](https://github.com/u-blox/3D-Step-Models-Library/commit/926244bfa92c33ae0a3278c8c7981a42565fc5c3).
- **N5:** [u-blox NINA-B3 data sheet, UBX-17052099 R15](https://content.u-blox.com/sites/default/files/NINA-B3_DataSheet_UBX-17052099.pdf), pages 2, 37, 43-44; [existing local copy](../reference/nina-b306/NINA-B3_DataSheet_UBX-17052099.pdf). Page 2 dates R15 to 2025-06-03; the existing source note records a conflicting revision-history date, so use document number and revision to identify it.
- **N6:** [Exact-type SnapMagic listing, not used](https://www.snapeda.com/parts/NINA-B306-00B-00/U-Blox%20America%20Inc./view-part/).

### Existing project limits

- **L1:** [Locus design](../../DESIGN.md), [MAX and antenna rules](max-f10s-antenna.md), [NINA source rules](nina-b306.md), and [current mechanical checks](../../model/build/checks.json). The NINA reserve remains 10.9 x 15.9 x 2.63 mm with a separate solder allowance. Reserves are limits, not instructions to resize source models.
