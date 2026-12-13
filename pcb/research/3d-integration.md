# Fitted PCB 3D model

## Result

Current record: SW401, D401 and the side-facing J101 at the bottom.
The [plug space](battery-larger.md#plug-and-lead-space-for-the-test-boards)
includes the mated PHR-2. Older positions and lead gaps below do not apply.
The board has 106 footprints and 91 fitted 3D models: eight local STEP assets
and 83 KiCad library model instances. Three parts are DNP. The remaining
footprints are not fitted modeled parts.

The full model-link report is `../build/3d-models.json`.
R202 intentionally uses a resistor model on the board; its shared
`Match_0402` library footprint uses a capacitor model for C204/C205.
On 2026-11-12, the earlier C105/C106, J100 and L100 changes selected JLC parts.
L100 has new lands, short switch-node routes and a generic 2520 model.
J100 has a GCT-specific footprint. The current layout keeps the USB, NINA,
display, SD and battery positions. Eleven small parts moved from the rear
to the front. C302 and C303 also moved on the front.
Native all-severity ERC reports zero violations. Native DRC with schematic
parity and zone refill reports zero violations, zero open connections and
zero parity issues. All 389 numbered pads match the XML netlist.

The full PCB STEP is `../build/locus-3d.step`, freshly exported from native
KiCad with DNP excluded. The case source imports this file.
It keeps the two flat silkscreen layers separate from the 91 fitted models.
The ink is shown in the web preview, not used as a solid in fit checks.
The current case has a flat front with no DAN opening. Frozen `rough-*`
files retain the old DAN-based design and were not changed.

## Model sources and limits

| Reference | Model used | Limit |
| --- | --- | --- |
| U201 | Official u-blox generic MAX form factor | Not exact MAX-F10S internal geometry. Keep the rotated 11.3 x 9.8 x 2.7 mm maximum reserve, plus 0.1 mm solder. |
| AE201 | Generated 9002137 nominal envelope | 1.0 x 0.55 x 0.4 mm, not maker detailed CAD. Keep the 1.1 x 0.62 x 0.5 mm maximum reserve, plus 0.1 mm solder. |
| U401 | u-blox NINA-B3x6/B4x6 | Maker lists B306 as a supported package. Keep the 10.9 x 15.9 x 2.63 mm space and solder allowance. |
| J501 | Molex 1051620001 | Exact part-number model from a mirror of the maker file. Card seating and model reuse rights are not approved. |
| J100 | GCT USB4105GFA package from SparkFun | Matches the selected USB4105-GF-A family. Keep the separate 9.09 x 7.50 x 3.46 mm maximum body size; nominal CAD does not prove tolerance or solder fit. |
| L301 | Coilcraft LPS4018 | Maker family model. Its nominal size is not the 4.106 x 4.106 x 1.93 mm maximum from the drawing. |
| L100 | KiCad L_1008_2520Metric, saved as L_Murata_DFE252012F.step | Generic 2.5 x 2.0 x 1.2 mm body, not exact Murata CAD. The footprint rules use the 2.7 x 2.2 mm maximum body. |
| U100 | KiCad WQFN-16, 3 x 3 mm, EP 1.6 x 1.6 mm | Replaces a broken VQFN model link. Generic package, not an exact BQ24074 model. Its 0.8 mm height is not a maximum-part-height check. |
| U104 | KiCad DFN-8, 2 x 2 mm, EP 0.6 x 1.2 mm | Generic package, not the exact MAX17048 T822+3 package. The fitted footprint and MPN are unchanged. |
| U101 | KiCad SOT-23-6 | Generic package for USBLC6-2SC6. |
| U102 | KiCad WSON-10, 2.5 x 2.5 mm | Generic package for TPS63031DSKR. |
| U103 | KiCad SOT-23-6 | Generic package for TPS22917DBVR. |

The installed package is `kicad-packages3d-52b42dcd8b`.
The board uses `${KICAD10_3DMODEL_DIR}` for its library models and
`${KIPRJMOD}/Locus.3dshapes/` for the eight local files.

The U100 and U104 model headers state CC BY-SA 4.0 with the KiCad
electronic-design exception. This does not cover the separate maker assets.
The DFN file header names EP 0.7 x 1.3 mm, although its installed filename
names EP 0.6 x 1.2 mm. It remains a generic view, not an exposed-pad check.

Source revisions, hashes and reuse terms for the radio and connector models
are in [3d-radio-models.md](3d-radio-models.md) and
[3d-connector-models.md](3d-connector-models.md).

### Coilcraft source

- [Maker LPS4018 page](https://www.coilcraft.com/en-us/products/power/shielded-inductors/ferrite-drum/lps/lps4018/).
- [Maker 3D download page](https://www.coilcraft.com/en-us/products/threedpopupcontent/?nodeGuid=321ba692-4f54-45a4-bacc-8ab9f2f9da7d).
- [STEP source](https://www.coilcraft.com/getmedia/e9025165-b48b-4bc5-a581-a154cb0dddf7/LPS4018.STEP).
- Local file: `../kicad/Locus.3dshapes/LPS4018.step`.
- Saved file SHA256: `01b75c90beb8d78d4b44470686f913630266b933a4c8aacc2f249b4cd9bc6c81`.
- Header: SolidWorks 2023, exported 2025-09-22, millimetres.
- Source STEP text was saved without a geometry change. Line endings are not a claim of byte identity with the HTTP download.
- No explicit redistribution licence was established. Keep the maker source and do not treat public download access as a new licence.

### L100 generic model source

- Source: `Inductor_SMD.3dshapes/L_1008_2520Metric.stpZ` in
  `kicad-packages3d-52b42dcd8b`.
- Local file: `../kicad/Locus.3dshapes/L_Murata_DFE252012F.step`.
- The STEP is an unchanged copy of the decompressed source, with its colors
  and licence header kept. Copyright 2020, kicadStepUp.
- Licence: CC BY-SA 4.0 with the KiCad electronic-design exception.
- SHA256: `60f2d0818b2707271a28655e15f2053313a8c0f00b27fc6b582ad9e179399ac5`.
- Measured size: 2.5 x 2.0 x 1.2 mm. One valid solid; volume 5.5118 mm3.
  It matches the nominal X/Y size and maximum height, not all Murata tolerances.


No combined STEP redistribution approval is claimed. In particular, the Molex
and Coilcraft reuse terms are not cleared. No model or design was published.

## Placement checks

All scale values are 1. The table uses KiCad model offsets and rotations.
Offsets are in millimetres. Rotations are in degrees. KiCad applies the
footprint position, rotation and board side after these local settings.

| Reference | Offset X, Y, Z | Rotation X, Y, Z |
| --- | --- | --- |
| U201 | 0.152369921, -0.056136287, 0.5 | 0, 0, 0 |
| AE201 | 0, 0, 0.1 | 0, 0, 0 |
| U401 | 13.60062988, -8.382667094, 3.325095652 | 0, 0, -90 |
| J501 | 0, 0.3, 0.265 | -90, 0, 0 |
| J100 | 0, -5.095, 0 | -90, 0, 0 |
| L301 | 0, 0, 0 | -90, 0, 0 |
| L100 | 0, 0, 0 | 0, 0, 0 |
| U100 | 0, 0, 0 | 0, 0, 0 |
| U104 | 0, 0, 0 | 0, 0, -90 |

- MAX source size: 9.7 x 10.1 x 2.466 mm, with 32 solids and 539 faces. U201 is at (103.7, 86.5) mm with footprint rotation +90 deg; the model itself has no local rotation.
- The nominal antenna envelope is at AE201, (99.4, 67.7) mm, with footprint rotation 0 deg. Its source is `../../model/src/antenna_body.py`.
- NINA measured size: 10 x 15 x 2.280 mm after rotation. All 71 model pad centres match the native footprint pad positions to less than 0.000001 mm. The source uses metres; both CAD importers convert the units. Do not add another scale factor.
- Molex physical solid: 11.3 x 7.6 x 1.45 mm, including signal tails. Its separate 2D reference geometry is not body size. All eight signal contact centres match the native lands. Shell feet fit inside the larger solder lands.
- USB locating pins and front shell stakes match the native hole centers. Rear stake centers differ by 0.05 mm in X and remain inside the slots. The model belongs to the fitted GCT family, but does not prove the maker's maximum dimensions or the manual shell-solder process.
- Coilcraft measured size: 3.98 x 3.98 x 1.80 mm after rotation. The contact faces are on the correct two sides.

## Case position and fit

KiCad exports about the 100 x 100 mm board origin. X and Y then match the case
frame. The exported substrate is 1.4942 mm thick. It is centred within the
nominal 1.6 mm PCB space with a Z shift of 8.8529 mm. No geometry is scaled.
Outer copper, solder mask, assembly standoff and finished-board tolerances
must not be inferred from substrate thickness alone.

The substrate and exported copper fit inside the nominal PCB space, including
the three mounting holes. The fitted parts have no measured intersection
with either case half, the glass, its supports, the battery body or its
reserved space. No intersection was found between separate fitted parts.
The FPC, battery lead and card contact interfaces are excluded from collision
failure because they are mating spaces, not independent rigid bodies.

The current assembly is 48 x 70 x 16.1 mm. The receiver and chip antenna
are inside the flat front case; the display stays centered.
The MAX maximum reserve has 1.3 mm roof clearance.

Mechanical fit is not RF approval. The antenna uses the maker's
9002137-06 L1/L2/L5/L6 copper reference, not the -05 L1-only reference.
The 90 x 40 mm reference board differs from Locus. The battery reserve
projection overlaps the antenna inner/rear copper void by 4.25 mm, and
the battery body projection overlaps it by 3.75 mm. NINA's 10 mm spacing
target still fails: the display distance is 0.47 mm and the battery
distance is 3.0 mm. Test radios with the battery and case fitted.

### SD card space correction

The old 3 mm socket estimate is replaced by the selected 1.7 mm height space.
The socket body-space centre is (7, -14.8) mm. The native footprint anchor is
(7, -15.1) mm. The card-space centre remains (7, -20) mm.

The card is a conservative 11.2 x 15.3 x 1.2 mm block. Its lower face is
assumed to be 0.2 mm above the nominal PCB front. The loaded seat is not
verified. The socket model's inner roof is only 1.33 mm above its local
seating plane. The former 1.2 mm allowance for parts below the card must not
be used as a clearance approval.

The earlier SD layout correction moved eleven parts to the back. The
MAX-F10S layout now has space for them on the front, outside the card path:
R303, R501-R506, C501, C502, R101 and R102.
C303 is on the solder-tail side of the display connector. C501 and C502 are
left of the SD service space. The full card removal space, not just the
seated card, sets the placement limit.
Only J100 and J101 remain on the back. J100 still has rear SMT contacts.

The back silkscreen marks a 35 x 52 mm rectangle. In KiCad coordinates, its
corners are (82.5, 72.75) and (117.5, 124.75) mm. It says `BATTERY`, with
no size or wire label. The text is readable from the back.

The front retains `asset/logo.svg`, with width 8.5 mm before rotation and
0.15 mm outlines on its filled shapes. The hole in the location-pin shape
stays open. The logo, `v1.0` and `By Pop` are turned 90 degrees
counterclockwise. Their positions follow the saved PCB.

The six large-part names remain visible. The front labels are `MAX-F10S`,
`NINA-B306`, `FH12-24S` and `microSD`; the back labels are `USB-C` and
`JST-PH`. MAX-F10S uses footprint user text. The other five names use
visible `Component name` fields. Reference and electrical-value fields
remain separate.

The pre-cutover silkscreen cleanup on 2026-11-12 removed small-part text and
outlines and matched graphics across the then-current 17 project footprint
files. Its unchanged-parts and unchanged-schematic statements apply only
to that historical cleanup, not to the subsequent MAX cutover.

All fitted-part and reserved-space checks pass in
`../../model/build/checks.json`. The current report has no conflicts for
the PCB, shells, display, supports, FPC reserve, card and service reserve,
battery, insulation, lead space, or fitted component pairs.
Card seating and the FPC fold are explicitly unverified. Battery lead
positions and growth allowance remain assumptions. The small lead gap
still needs a physical check. These results do not prove assembly tolerance.

## File checks

Both case STEP files pass the written-and-reimported bank gates.
`front_print` and `rear_print` exported to `../../model/build/front.stl`
and `../../model/build/rear.stl` without validity warnings.

| Case part | Volume, mm3 | Bounding box, mm | Faces | Valid wall samples |
| --- | ---: | --- | ---: | ---: |
| Front | 6377 | 48 x 70 x 8.5 | 85 | 157 |
| Rear | 8154 | 48 x 70 x 8.8 | 91 | 218 |

`checks.json` records minimum valid wall samples of
0.7999999999999959 mm front and 0.7999999999999106 mm rear: 0.80 mm within
CAD numeric tolerance. It excludes 45 off-face front samples and 26
off-face rear samples. The source wall guard remains enabled.

The separate `front_print-check.txt` warns about a 0.5 mm feature, a
0.5 mm thin-wall estimate and a 0.3 mm bridge. `rear_print-check.txt`
warns about 0.80 mm rounding. These files are in `../../model/build/`.
A thin-wall estimate alone does not prove plastic thickness at an opening.
Slicer and physical print checks remain required.

Written STEP reimport with OCP `BRepCheck_Analyzer` reports valid B-reps
for all four files. Results are in `../../model/build/step-gates.json`.

| Written STEP | Solids | Faces |
| --- | ---: | ---: |
| Front case | 1 | 85 |
| Rear case | 1 | 91 |
| PCB assembly | 718 | 9764 |
| Full assembly | 729 | 10008 |

The reimported PCB assembly is 44.2 x 67.4750001 x 9.0802001 mm.
The full assembly is 48 x 70 x 16.1000001 mm.
`../../model/build/pcb.step` and `../../model/build/assembly.step` each
retain one aggregate mesh non-manifold edge. Valid B-reps do not make
these combined assemblies strict-gate clean.

The passing source fit checks compare fitted parts and case spaces, not
every internal body in each maker model. These are view/fit assemblies,
not single printable solids or production-approved designs.
Use only the separate case STL files for case print trials.

The native tool's nested-compound volume can omit solids. The fit code sums
physical solids for each boolean result. No material-mass result is claimed.

## Regeneration

From the repo root, use the project Nix shell and native KiCad export:

```sh
nix develop --no-write-lock-file -c env -u LD_LIBRARY_PATH kicad-cli pcb export step --force --subst-models --no-dnp --no-unspecified --user-origin 100x100mm --cut-vias-in-body --include-pads --include-silkscreen -o pcb/build/locus-3d.step pcb/kicad/locus.kicad_pcb
```

The KiCad MCP route does not need `kicad-cli` on the caller's PATH.
Use the project server with these equivalent arguments:

```python
export_3d_cli(
    outputPath="pcb/build/locus-3d.step",
    format="step",
    boardPath="pcb/kicad/locus.kicad_pcb",
    force=True,
    substModels=True,
    noDnp=True,
    noUnspecified=True,
    userOrigin="100x100mm",
    cutViasInBody=True,
    includePads=True,
    includeSilkscreen=True,
)
```

Then use build123d MCP `execute_file` on `model/src/build.py`, with
`result_name="result"`. Run these checks through MCP `execute`:

```python
check_pcb_fit(['pcb_space', 'rear_case', 'front_case'])
check_pcb_fit([name for name in fit_targets if name not in ('rear_case', 'front_case')]
              + ['pcb_part_pairs'])
print(save_json('locus-case-checks', report))
assert report['native_pcb']['fit_checks_complete']
assert report['native_pcb']['fit_pass']
export_preview()
```

Copy the returned JSON file to `model/build/checks.json`, including any failed
fit result. Export `pcb_assembly` to
`model/build/pcb.step` and `assembly` to `model/build/assembly.step`.
These physical STEP files do not include the separate ink surfaces.
Use `front_case` and `rear_case` for case STEP files. Use `front_print` and
`rear_print` for the separate STL files. Never export all session objects
with `*`: that would also include duplicate print poses and view objects.

The current `../../model/build/preview.glb` keeps detailed parts and a
separate `pcb_silkscreen` control for the two printed layers, with 83 faces.
The front-side move regenerated the GLB and static render files.

Historical preview audit, 2026-11-12 before the MAX cutover: the web view
showed the logo and component names on the green board. The PCB and
schematic editor views were checked with niri captures, then closed.
On 2026-11-13, the existing clean PCB view was reloaded through the native
KiCad API, without mouse or keyboard input. Its live count is 1286 tracks,
217 vias and zero open connections. Niri captures show the updated PCB
and the rear 3D view with only J100 and J101. Both views remain open.
The schematic was not edited. No new browser check is claimed.
