# CAD tools

The case model uses Python and build123d. PCB design uses KiCad.
Do not use TypeScript for the new design.

## Install

Run these commands from the project root:

```sh
nix develop -c uv sync --locked --project model
nix develop -c uv run --locked --project model build123d-mcp --version
```

`pyproject.toml` sets the MCP, hardware, and wall-analysis library versions.
`uv.lock` locks all Python
package versions. The Nix flake supplies Python and the system libraries.
Do not use a global Python package install.

## MCP connections

The root `.mcp.json` starts `build123d` and `kicad` through the Nix shell.
Both servers use local standard input and output. They do not open a network port.
The build123d code sandbox stays enabled.

In OMP, reload the project servers, then check both connections:

```text
/mcp reload
/mcp test build123d
/mcp test kicad
```

### KiCad MCP

The Linux project shell uses `flakes.packages.${system}.kicad-mcp` from
[`George-Miao/flakes`](https://github.com/George-Miao/flakes).
`flake.lock` pins the source flake. Its `nixpkgs` input follows the project input.
The package supplies Node.js, Python, KiCad and the Python dependencies.
It does not use `pcb/.venv/` or install Python packages on first start.

The server uses Node.js in the Nix store. The design source stays in native
KiCad files. No TypeScript source is added to this project.
No global Nix settings or packages are changed.
The server's home, config, cache, and logs stay under `pcb/build/mcp/`.
It does not install a global KiCad plugin or launch a GUI.

The server uses SWIG to work on saved KiCad files. It does not update an open
PCB window. Do not edit the same board in the GUI and MCP at the same time.
Reload the GUI board after MCP changes.

The package smoke check started server 2.8.3 and listed 244 tools.
It loaded the current PCB and read U401 from the MCU schematic.
It rendered the MCU sheet as an 800 x 560 PNG with KiCad 10.0.8.
All eight checked design files stayed unchanged. The server stopped with exit code 0.
The renderer reported an upstream `fitz` deprecation warning. The render passed.

The package supports Linux only. The Darwin shell does not include it.
All three project shell definitions evaluate. The runtime smoke check used
`x86_64-linux`.

## Model work

Keep Python model source in `model/src/`. Keep STEP, STL, preview images,
and other generated files in `model/build/`.

Create small features. Check dimensions and clearances after each main change.
Use `measure` for dimensions and `render_view` for visual checks.
Run `validate` before `export`. Keep the Python source for each exported part.
A valid CAD solid is not proof that the physical parts will fit.

## Build the case

`model/src/build.py` is the canonical source. Run it through MCP, not as a
standalone Python program. It uses the server's geometry and check helpers.
First create `pcb/build/locus-3d.step` with the
[PCB export procedure](../pcb/research/3d-integration.md#regeneration).
This generated input is not in Git. Then run this MCP call from the project root:

```python
execute_file(path="model/src/build.py", result_name="result")
```

The flat-front shell is **47.4 × 69.8 × 16.1 mm**; including its key the maximum
width is 47.75 mm. The previous shell was 48 × 70 × 16.1 mm. Each long side
now has **1.40 mm material + 0.20 mm air** to the bare PCB edge, previously
1.60 + 0.30 mm. The ends retain 1.60 mm walls to clear the battery connector
at the lap; end air is also 0.20 mm. The native 44.2 × 66.2 mm board, screw axes, Z stack and
0.80 / 0.20 / 0.80 mm skirt/clearance/lip are unchanged. Measure the printed
cavity and the finished board edges before fitting: 0.20 mm is a **nominal**
radial allowance, not a process tolerance. The import requires 91 fitted
models (89 front, two rear); `user_switch` and `status_led` are independent
preview parts.

### Printed button and status light

Facing the display, press the **4.8 × 2.7 mm key on the right** toward −X.
It projects 0.35 mm from the otherwise plain side. Only this key and its
0.40 mm perimeter clearance are visible; there is no long cut tongue, loose
cap, sliding guide or external housing. Its inboard end drives SW401 directly
along the actuator axis. The relocated Ø2 mm switch face is centered at
X=22.20, Y=21.20, Z=12.10. The front stays flat; D401 remains visible through
the separate Ø2.10 mm hole at X=13, Y=26. These openings are not sealed.

The key and two internal 8.50 mm long × 0.85 mm thick × 1.70 mm high parallel
leaves are printed with the front. They return the key without needing the switch to push it across
the rest gap. A rigid ear on the key contacts a roof-mounted stop. A
**separate compliant Ø2 × 0.86 mm striking disk** (`button_cushion`) on the
inside face accommodates the difference between switch click and case stop.
Do not print this disk in rigid case plastic. Die-cut a flat cellular
polyurethane candidate and bond it centrally to the key before closing the
shell; the 0.86 mm assembled thickness includes any bond line. Use a
switch-compatible adhesive, without squeeze-out or outgassing at the contacts.
The CAD includes the disk in the assembly but not in the front STL.

**Acceptance with the actual screwed-together case:**

Measure the stem on each board. Its 0.10 mm tolerance is larger than the
0.04 mm gap allowance. Select the cushion and adhesive thickness for that
board. Repeat the force and travel checks with this thickness.

- The unloaded face gap must be 0.10–0.18 mm (nominal 0.14); the key must
  return to rest with no preload. Target 0.72 mm to the case stop; accept
  0.695–0.745 mm. Reject rubbing, creep or a late/missing click.
- SW401 travel is 0.10–0.40 mm. The cushion must transmit **2.73 N by
  0.10 mm compression** on a bonded coupon (maximum specified initial
  operating force plus the 30% life change). This yields a 0.68 mm latest
  click budget. The early-click stack needs up to **0.545 mm** of take-up,
  about **63% compression**, without bottoming, permanent set, shedding or
  swelling beyond Ø2.96 mm. A stock hardness or foam designation is **not**
  evidence that the disk meets these requirements. Measure the whole
  force–stroke curve and cycle the mounted disk under realistic conditions.
- Confirm the ear seats on the rigid stop, and that extra finger force is
  carried by the shell and not by the switch or its joints. Measure load
  at the seated stop as well as just before click. The maker's 30 N / 15 s
  stop-strength test is **not** a repeated operating-force rating. Do not
  release an assembly without a safe repeated-load result.
- Check centered, flat contact under center and corner presses. The manufacturer
  limits striker tilt to 3° (0.105 mm differential across Ø2 mm). The ideal
  parallel leaves translate, but this does not bound printed twist, loaded
  pad distortion or asymmetric finger force. Check actual tip tilt and ±0.20 mm
  transverse registration. See [Alps KRT-701, §§7, 9, D3–D9 and E1](https://tech.alpsalpine.com/cms.media/product_spec_skrtlae010_en_1db35b7ed3.pdf).

At maximum stroke the first-order fixed-guided leaf calculation gives about
**2.63% bending strain** and 0.039 mm lateral drift; root stress concentrations,
layer adhesion and fatigue are not covered. `build/checks.json` also records
the native gap, pressed switch-to-housing clearance, stop bearing area,
swept clearance against fitted parts and the independent LED optical path.

After `execute_file`, keep the same stdio session open. Run the fitted-part
checks before exporting. Copy the path returned by `save_json` to
`model/build/checks.json`, including failures:

```python
execute(code="check_pcb_fit(['pcb_space', 'rear_case', 'front_case'])")
execute(code="check_pcb_fit([t for t in fit_targets if t not in ('rear_case','front_case')])")
execute(code="check_pcb_fit(['pcb_part_pairs']); print(save_json('locus-case-checks', report))")
execute(code="assert report['native_pcb']['fit_checks_complete'] and report['native_pcb']['fit_pass']")
```

The MAX-F10S reserve is 11.3 x 9.8 x 2.7 mm after rotation, plus 0.1 mm
solder, with 1.3 mm roof clearance. Its official generic MAX model is not
exact MAX-F10S internal CAD. The antenna uses a nominal envelope; the
maximum reserve is 1.1 x 0.62 x 0.5 mm, plus 0.1 mm solder.

Case wall samples must lie on the actual trimmed faces. The source uses
`augura.wall_thickness_at` and rejects a sampled plastic wall below 0.80 mm.
The per-half sample counts, locations and minima are in `build/checks.json`;
sampling does not prove the entire wall. The raw printability estimates are
in `build/front_print-check.txt` and `build/rear_print-check.txt`. A ray in
an opening is not a measure of plastic thickness. Inspect the face-down front
in the slicer: the inboard leaves and key are overhangs. Use removable support
from the open cavity if required; clear the 0.40 mm key/window and leaf/wall
gaps and the stop before bonding the disk or inserting the board. Reject
fused leaves, torn roots, loss of return, or flash under the stop. There
is no support to remove from a closed guide bore.

Both case STEP files passed their individual validity gates. The trimmed-face
minimum was 0.80 mm on both halves (182 front samples, 220 rear). Do not
discard the raw print warnings: the front estimator reports a 0.50 mm
thin-wall ray, a 0.05 mm minimum vertical feature and spans of 4.8 and
2.1 mm needing support. The rear reports two 4.3 mm spans and a 0.80 mm
thin-wall warning. Inspect the sliced toolpaths before printing.

Mechanical fit does not establish RF performance. The battery reserve
projection overlaps the antenna copper void by 4.25 mm; the battery body
projection overlaps it by 3.75 mm. NINA still fails its 10 mm spacing target:
the nearest display distance is 0.47 mm and the battery distance is 3.0 mm.
Test radio performance with the battery and case fitted.

Check and save each case part with `bank_candidate`. Export `front_print`
and `rear_print` as STL files. The front outside face and the rear floor face
the bed, with their lowest Z at zero. The `front_case` and `rear_case` objects
stay in the assembly position.

For example, these are separate MCP tool calls in that same session, not
Python statements inside `execute`:

```python
validate(object_name="front_case")
bank_candidate(filename="model/build/front.step", object_name="front_case")
validate(object_name="front_print")
export(filename="model/build/front.stl", format="stl", object_name="front_print")
render_view(objects="front_case", direction="bottom", save_to="model/build/front-inside.png")
```

Repeat the first four calls for the rear. Export `pcb_assembly` and `assembly`
with `format="step"`; do not include the print poses or silkscreen faces.

Use `render_view` with an explicit object list. The session also has print
objects and display graphics, so do not export every named object as one part.
The `assembly` object is the package view. The FPC space enters the display
connector space. The J101 space includes the mated plug. The cable space
meets the plug and crosses below the USB shell. Check fit with real parts.

Use `build/front.step`, `build/rear.step`, `build/front.stl`, `build/rear.stl`,
`build/pcb.step`, `build/assembly.step` and `build/preview.glb` as the output
paths. Check the current case STEP bank results, the two print poses, and the
print reports after each regeneration. The PCB and full assembly are view/fit
assemblies; they are not single printable solids. In this regeneration their
mesh checks both flagged one non-manifold edge. This does not invalidate
either banked shell or the native solid intersection checks, and the combined
models must not be used as printable meshes.

See `../DESIGN.md` for sizes, source limits, print warnings, and open part choices.
The native PCB is `../pcb/kicad/locus.kicad_pcb`. Use the current native ERC,
DRC and fitted-part reports for the same PCB revision. The small battery lead
gap still needs a physical check. Do not order the board from this fit model.

## Frozen rough print

The first fit-test set is in `model/build/`:

- `rough-case.stl`: both halves flat on a 102 x 70 mm plate, with a 6 mm gap.
- `rough-front.stl` and `rough-rear.stl`: each half in its print position.
- `rough-build.py`: the exact MCP source for that set.
- `rough-print.json`: the source hash and plate data.

This frozen set is the old DAN-based design, saved before the lap joint,
edge bevels, flush screw seats, and MAX-F10S/chip-antenna cutover.
Do not overwrite it during case refinement. The current flat-front parts
are `front.stl` and `rear.stl`. Both versions need a fit test and a slicer check.


Use matched halves. Do not mix a rough half with a refined half.

## Web preview

Load the case source through MCP as shown above. Then call:

```python
execute(code="export_preview()")
```

Start the local web server from the project root:

```sh
nix develop --no-write-lock-file -c uv run --locked --project model python model/src/viewer.py
```

Open <http://127.0.0.1:8765>. Drag to turn the model. Use the part controls
to hide the case or other parts. Use **Fit view** to put the model in view.

After a model change, run `execute_file` and `export_preview` again through
MCP. The page loads the new GLB file and keeps the view and part selection.
The web server does not run the model source.

The `pcb_silkscreen` control shows the logo and the six large-part names.
Hide `display` to see the names below the glass. The native PCB STEP must
include both silkscreen layers. They are display surfaces, not case solids.
See the [PCB export steps](../pcb/research/3d-integration.md#regeneration).

Light reaches both board faces. CAD materials with no metal value or metal map
are shown as non-metal surfaces. Explicit metal values and maps stay unchanged.
Reload the page after a viewer code change.

The first start gets Three.js 0.179.1 from the npm registry and checks its
SHA-512 hash. The files stay in `model/build/vendor/`. The server uses Python.
It does not need Node.js or TypeScript. It listens only on `127.0.0.1`.
