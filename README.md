# Locus

A battery-powered GNSS logger design with Rust firmware and a tscircuit schematic.

The target hardware uses an nRF52840 MCU, a u-blox DAN-F10N receiver, microSD storage, and a Good Display GDEY0213B74 e-paper panel. The host tool can monitor a receiver over serial and recover records from a binary log file.

## Current state

This repository is a development design, not a manufacturing release.

- The schematic selects the GDEY0213B74 panel and its 24-pin interface and bias circuit.
- PCB routing is disabled. The PCB snapshot is an older placement view, not a routed or approved board.
- Host tests pass, and the embedded release target builds with the locked dependencies.
- The firmware display driver still describes Waveshare V4 behavior. Compatibility with GDEY0213B74 has not been verified on hardware.
- Watchdog timing, shutdown behavior, charging configuration, RF layout, and physical operation need further validation. See [DESIGN.md](DESIGN.md) for known limits.
- The battery design uses a bare Molicel P45B, onboard PCM protection, and a separate cell-mounted NTC return. Charging remains disabled until assembly validation; the staged 100 mA profile is not a commissioned full-cycle charger.

Generated deliverables: [BOM](hardware/BOM.csv), [ERC report](hardware/reports/erc.json), and [change log](CHANGELOG.md). See [DESIGN.md](DESIGN.md) for the protection, leakage, capacitor-bias, RF and manufacturing release gates.

## Repository layout

| Path                          | Purpose                                                   |
| ----------------------------- | --------------------------------------------------------- |
| `firmware/`                   | Shared Rust library, serial host tool, and embedded tasks |
| `hardware/src/`               | Board, power, MCU, I/O, and part definitions              |
| `hardware/imports/`           | Imported symbols, footprints, and CAD assets              |
| `hardware/src/__snapshots__/` | Schematic and placement review images                     |
| `flake.nix`, `flake.lock`     | Development shell and locked Nix inputs                   |
| `.agents/skills/tscircuit/`   | Local tscircuit workflow references                       |
| [AGENTS.md](AGENTS.md)        | Instructions for coding agents                            |
| [DESIGN.md](DESIGN.md)        | Product, hardware, and software design                    |

## Development environment

Install Nix with flakes enabled. From the repository root:

```sh
nix develop
```

Nix provides the Rust and JavaScript toolchains. Install hardware dependencies with `pnpm install --frozen-lockfile` inside `hardware/`. This installs the project's only tscircuit CLI, pinned to `0.0.2464` in `hardware/package.json`. Use `pnpm exec tsci` or the package scripts to run that installation. Nix does not install or download another copy.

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

From `hardware/`, inside the development shell:

```sh
pnpm install --frozen-lockfile
pnpm run typecheck
pnpm exec tsci check netlist src/index.circuit.tsx
pnpm run artifacts
```

Open `hardware/src/__snapshots__/index.circuit-schematic.snap.svg` from the repository root to inspect the result.

`pnpm run artifacts` uses the same pinned tscircuit package to regenerate the schematic SVG, `BOM.csv`, `dist/src/index/circuit.json`, and `reports/erc.json`. It explicitly disables PCB generation. The BOM combines live source-component data with reviewed manufacturer and offboard-assembly metadata in `hardware/bom-metadata.json`. A zero-error ERC result is not a physical safety or manufacturing approval.

In the dev viewer, select `dist/src/index/circuit.json` and the **Schematic** tab. Run `pnpm run artifacts` after source changes, then reload the viewer. The viewer and SVG use the same generated circuit data.
