# Locus

A battery-powered GNSS logger design with Rust firmware, a tscircuit schematic, and local build123d mechanical CAD.

The circuit source uses an nRF52840 MCU, a u-blox DAN-F10N receiver, microSD storage, and a Good Display GDEY0213B74 e-paper panel. The host tool can monitor a receiver over serial and recover records from a binary log file.

## Current state

This repository is a development design, not a manufacturing release.

- The schematic selects the GDEY0213B74 panel and its 24-pin interface and bias circuit.
- PCB routing is disabled. The PCB snapshot is an older placement view, not a routed or approved board.
- Host tests pass, and the embedded release target builds with the locked dependencies.
- The firmware display driver still describes Waveshare V4 behavior. Compatibility with GDEY0213B74 has not been verified on hardware.
- Watchdog timing, shutdown behavior, charging configuration, RF layout, and physical operation need further validation. See [DESIGN.md](DESIGN.md) for known limits.
- The battery design uses a bare Molicel P45B, onboard PCM protection, and a separate cell-mounted NTC return. Charging remains disabled until assembly validation; the staged 100 mA profile is not a commissioned full-cycle charger.
- The local mechanical model uses the requested GDEY037T03 display and protected Jauch LP735977JH pouch, with the screen above the PCB and the battery below it. This mechanical revision has not been applied to the electrical source or firmware.

Generated deliverables: [BOM](pcb/BOM.csv), [ERC report](pcb/reports/erc.json), and [change log](CHANGELOG.md). See [DESIGN.md](DESIGN.md) for the protection, leakage, capacitor-bias, RF and manufacturing release gates.

## Repository layout

| Path                        | Purpose                                                                  |
| --------------------------- | ------------------------------------------------------------------------ |
| `firmware/`                 | Shared Rust library, serial host tool, and embedded tasks                |
| `pcb/src/`                  | Board, power, MCU, I/O, and part definitions                             |
| `pcb/imports/`              | Imported symbols, footprints, and CAD assets                             |
| `pcb/src/__snapshots__/`    | Schematic and placement review images                                    |
| `model/`                    | Parametric build123d model, locked Python environment, and local exports |
| `flake.nix`, `flake.lock`   | Development shell and locked Nix inputs                                  |
| `.agents/skills/tscircuit/` | Local tscircuit workflow references                                      |
| [AGENTS.md](AGENTS.md)      | Instructions for coding agents                                           |
| [DESIGN.md](DESIGN.md)      | Product, hardware, and software design                                   |

## Development environment

Install Nix with flakes enabled. From the repository root:

```sh
nix develop
```

Nix provides Rust, Node.js, pnpm, Python 3.14, uv and ty. Install circuit dependencies with `pnpm install --frozen-lockfile` inside `pcb/`. This installs the project's only tscircuit CLI, pinned to `0.0.2464` in `pcb/package.json`. Use `pnpm exec tsci` or the package scripts to run that installation. Nix does not install or download another copy.

## Mechanical model

Build and check the model from the repository root:

```sh
nix develop -c uv run --locked --project model python model/src/build.py
```

Type-check the model with `nix develop -c uv run --locked --project model ty check model/src`.

`model/pyproject.toml` and `model/uv.lock` pin build123d and its dependencies. The flake supplies Python and the native runtime libraries. No Onshape account, CAD service, or API allocation is needed. The first uv run installs the locked dependencies into the ignored `model/.venv/`.

Edit stack dimensions in `model/src/dimensions.py`. Geometry is split between `enclosure.py`, `battery.py`, `display.py`, and `electronics.py`; `assembly.py` joins them and `checks.py` validates them. The build exports:

- `model/build/locus.step` and `locus.glb`: complete assembly.
- `model/build/{front,rear}.{step,stl}`: printable parts.
- `model/build/assembly.png`, `open.png`, and `section-*.png`: local CAD previews.
- `model/build/checks.json`: dimensions, checks, source references, and qualification limits.

See [DESIGN.md](DESIGN.md) for the selected stack, enclosure retention, port placement, and qualification limits.

Use `--check-only` for geometry checks without exports, or `--no-images` to omit PNG generation. On this Linux host, build123d 0.11.1 emits nonfatal fontconfig diagnostics because its font manager forces the host configuration; STEP, STL, glTF, and PNG export still work.

### Live local viewer

```sh
nix develop -c pnpm --dir model install --frozen-lockfile
nix develop -c uv run --locked --project model python model/src/viewer.py
```

Open <http://127.0.0.1:8765>. Drag to orbit, use the wheel to zoom, and use the part checkboxes to inspect the stack. Saving Python files in `model/src/` triggers a checked, GLB-only rebuild. The browser reloads only after atomic publication and keeps the last valid model if a build fails. STEP, STL, and PNG export remain separate.

Three.js is pinned locally in `model/pnpm-lock.yaml`; no CDN or external viewer service is used. The server binds only to loopback. Stop it with Ctrl-C. Build errors are also saved in the ignored `model/build/viewer-build.log`.

## Firmware

From `firmware/`, inside the development shell:

```sh
cargo build --locked \
  --release \
  --no-default-features \
  --target thumbv7em-none-eabihf \
  --features embedded \
  --bin embed
```

This is the full form of the local `cargo embed` alias. The alias builds firmware; it does not flash a board. Its name also conflicts with an installed probe-rs subcommand, so the full command avoids that ambiguity.

`firmware/memory.x` uses flash from address zero, with 1 MiB of flash and 256 KiB of RAM.

## Hardware

From `pcb/`, inside the development shell:

```sh
pnpm install --frozen-lockfile
pnpm run typecheck
pnpm exec tsci check netlist src/index.circuit.tsx
pnpm run artifacts
```

Open `pcb/src/__snapshots__/index.circuit-schematic.snap.svg` from the repository root to inspect the result.

`pnpm run artifacts` uses the same pinned tscircuit package to regenerate the schematic SVG, `BOM.csv`, `dist/src/index/circuit.json`, and `reports/erc.json`. It explicitly disables PCB generation. The BOM combines live source-component data with reviewed manufacturer and offboard-assembly metadata in `pcb/bom-metadata.json`. A zero-error ERC result is not a physical safety or manufacturing approval.

In the dev viewer, select `dist/src/index/circuit.json` and the **Schematic** tab. Run `pnpm run artifacts` after source changes, then reload the viewer. The viewer and SVG use the same generated circuit data.
