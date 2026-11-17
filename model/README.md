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

The current case is 48 x 70 x 16.1 mm with a flat front and no DAN opening.
The display, MCU, SD socket and connectors keep their positions. Eleven
small rear parts moved to the front. C302 and C303 also moved on the front.
The native PCB import has 87 fitted models: 85 front and two rear. It uses
seven local assets and 80 standard-library model links.

The source checks part intersections, battery reserve, SD service space,
battery lead space, and sampled case walls. `build/checks.json` records
complete, passing fitted-part and reserved-space checks. The MAX-F10S reserve
is 11.3 x 9.8 x 2.7 mm after rotation, plus 0.1 mm solder, with 1.3 mm roof
clearance. Its official generic MAX model is not exact MAX-F10S internal CAD.
The antenna model is a nominal 1.0 x 0.55 x 0.4 mm envelope, not maker CAD;
its maximum reserve is 1.1 x 0.62 x 0.5 mm, plus 0.1 mm solder.

Case wall samples must lie on the actual trimmed faces. The source uses
`augura.wall_thickness_at` and rejects a sampled plastic wall below 0.80 mm.
The current minima are 0.80 mm within CAD numeric tolerance: 157 valid front
samples and 218 valid rear samples. The separate print reports still warn:
front has a 0.5 mm feature, a 0.5 mm thin-wall estimate and a 0.3 mm bridge;
rear warns about 0.80 mm rounding. A thin-wall estimate at an opening does
not by itself establish plastic thickness. See `build/front_print-check.txt`,
`build/rear_print-check.txt` and `../DESIGN.md`.

Mechanical fit does not establish RF performance. The battery reserve
projection overlaps the antenna copper void by 4.25 mm; the battery body
projection overlaps it by 3.75 mm. NINA still fails its 10 mm spacing target:
the nearest display distance is 0.47 mm and the battery distance is 3.0 mm.
Test radio performance with the battery and case fitted.

Check and save each case part with `bank_candidate`. Export `front_print`
and `rear_print` as STL files. The front outside face and the rear floor face
the bed, with their lowest Z at zero. The `front_case` and `rear_case` objects
stay in the assembly position.

Use `render_view` with an explicit object list. The session also has print
objects and display graphics, so do not export every named object as one part.
The `assembly` object is the package view. The FPC space enters the display
connector space, and the battery lead space enters the battery connector space.
These are planned space overlaps, not proof of mating.

Current outputs are `build/front.step`, `build/rear.step`, `build/front.stl`,
`build/rear.stl`, `build/pcb.step`, `build/assembly.step`, and
`build/preview.glb`, plus the regenerated static views. Both case STEP files
pass the written-and-reimported gates. Both print STL exports completed
without validity warnings; the separate printability warnings above remain.
The PCB and whole-assembly STEP exports each retain one aggregate mesh
non-manifold edge. They are view/fit assemblies, not strict-gate-clean or
single printable solids. Neither the whole assembly nor this prototype is
production approved.

See `../DESIGN.md` for sizes, source limits, print warnings, and open part choices.
The native PCB is `../pcb/kicad/locus.kicad_pcb`. Routing and native design-rule
checks pass. The fitted model clears the reserved card and battery spaces.
The small battery lead gap still needs a physical check. Do not order the board.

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
