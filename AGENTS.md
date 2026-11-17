# Locus project rules

## Current design

- Read `DESIGN.md` before a size, part, case, or PCB change.
- Keep the case near 48 x 70 mm. Do not restore the 66 x 132 mm layout.
- Use MAX-F10S and the 9002137 chip antenna. Keep the front flat. Preserve the
  antenna copper pattern, matching circuit and copper void. State RF limits.
- Use the bare 1.54 inch three-colour panel. Center its active screen across the
  case. Keep the MCU and SD socket below the glass on the PCB front.
- Keep the SD inside the case. Keep the larger battery on the rear and its
  connector at the bottom. The old Jauch pack does not fit.
- Keep panel revision, FPC fold, connector fit, radio spacing, and battery growth
  assumptions explicit. A valid CAD solid is not production approval.
- Keep valid case wall samples at or above 0.8 mm. Do not treat samples in
  openings as plastic thickness. Keep the wall guard in `check_model`.

## Source and tools

- Keep Python mechanical source in `model/src/`. Use build123d through MCP.
  Run `model/src/build.py` with `execute_file`, then measure, check, and export.
- Keep generated files in `model/build/`. Use explicit object names for exports.
  The session also contains print poses and visual objects.
- Keep the `rough-` files in `model/build/` unchanged during case refinement.
  They are the frozen fit-test output and source snapshot.
- Use native KiCad source in `pcb/kicad/` for the custom circuit and PCB.
  Do not add TypeScript, tscircuit, or another circuit generator.
- Keep upstream files in `pcb/reference/` unchanged. Record source revisions and
  licenses. Put integration facts in `pcb/research/`.
- Use `firmware/` for later Rust work. Do not restore firmware from `v0` without
  a module, pin, power, display, and bootloader review.
- Enter the tool shell with `nix develop`. Use the installed KiCad libraries for
  its CLI: `env -u LD_LIBRARY_PATH kicad-cli ...`.

## Checks and Git

After a model change, check part intersections, body size, both case solids,
print poses, STEP exports, and visible views. After a PCB outline change, open or
export it with KiCad and compare its profile and holes with the case model.
Do not overwrite user electrical work from a mechanical-layout script.

After a schematic change, run native KiCad ERC with all severities. Do not
change pin types or add exclusions to hide a fault. Export the complete PDF,
XML netlist and PCB parts list to `pcb/build/`. Check part pin numbers against
the fitted footprints. Review the pages and open the actual schematic editor.
Keep circuit pin and power rules in `pcb/research/`.

Keep builds, caches, local settings, and open-window lock files out of commits.
Commit only when asked. Use one Conventional Commit subject line, with no body
or co-author line. Do not push without permission.
