# GNSS Logger MAX

A battery-powered GNSS logger design with Rust firmware and a tscircuit schematic.

The target hardware uses an nRF52840 MCU, a u-blox DAN-F10N receiver, microSD storage, and a Good Display GDEY0213B74 e-paper panel. The host tool can monitor a receiver over serial and recover records from a binary log file.

## Current state

This repository is a development design, not a manufacturing release.

- The schematic selects the GDEY0213B74 panel and its 24-pin interface and bias circuit.
- PCB routing is disabled. The PCB snapshot is an older placement view, not a routed or approved board.
- Host tests pass, and the embedded release target builds with the locked dependencies.
- The firmware display driver still describes Waveshare V4 behavior. Compatibility with GDEY0213B74 has not been verified on hardware.
- Watchdog timing, shutdown behavior, charging configuration, RF layout, and physical operation need further validation. See [DESIGN.md](DESIGN.md) for known limits.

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

The shell provides Rust with the `thumbv7em-none-eabihf` target, Cargo tools, probe-rs, Node.js, pnpm, Bun, tscircuit, and serial tools. If you use direnv, review `.envrc` before running `direnv allow`.

The Nix `tsci` wrapper and the hardware project's CLI have separate versions. Use `pnpm exec tsci` inside `hardware/` for project commands. The pnpm lockfile fixes the resolved dependencies even though the manifest uses `latest` for tscircuit.

## Host tool

Run these commands from `firmware/`, inside the development shell:

```sh
cargo test --locked
cargo run --locked --bin gnss-host -- --help
```

Monitor a receiver, with a port name that matches your system:

```sh
cargo run --locked --bin gnss-host -- /dev/ttyACM0 38400
```

Serial mode sends a RAM-only receiver configuration. It selects 5 Hz UBX-NAV-PVT output and disables NMEA output. It waits for an acknowledgement; it is not a passive serial monitor.

Recover records from a copied microSD log:

```sh
cargo run --locked --bin gnss-host -- --file GNSSLOG.BIN
```

The decoder validates record checksums, skips corrupt or incomplete bytes, and reports the number of recovered records.

## Embedded firmware

From `firmware/`, inside the development shell:

```sh
cargo build --locked --release --target thumbv7em-none-eabihf \
  --no-default-features --features embedded --bin embed
```

This is the full form of the local `cargo embed` alias. The alias builds firmware; it does not flash a board. Its name also conflicts with an installed probe-rs subcommand, so the full command avoids that ambiguity.

The embedded build uses the current Embassy configuration, interrupt, and task-spawn APIs, with the Cortex-M single-core critical-section implementation. A successful build does not establish safe operation on hardware; the known runtime risks in [DESIGN.md](DESIGN.md) remain.

`firmware/memory.x` uses flash from address zero, with 1 MiB of flash and 256 KiB of RAM. It does not reserve a SoftDevice or USB bootloader region. Do not flash it onto a board whose installed bootloader must be preserved without first changing and checking the memory layout.

## Schematic workflow

From `hardware/`, inside the development shell:

```sh
pnpm install --frozen-lockfile
pnpm run typecheck
pnpm exec tsci check netlist src/index.circuit.tsx
pnpm exec tsci snapshot src/index.circuit.tsx --schematic-only --update
```

Open `hardware/src/__snapshots__/index.circuit-schematic.snap.svg` from the repository root to inspect the result. Change TSX source, not the generated SVG.

Do not run a full PCB build or enable autorouting during schematic work. Netlist checks and a readable schematic do not prove physical pin mapping, RF performance, electrical safety, or manufacturability.

## Validation status

Checks run during documentation preparation:

| Check                              | Result                                            |
| ---------------------------------- | ------------------------------------------------- |
| Host Rust tests                    | 24 library tests and 1 host-tool test passed      |
| Hardware TypeScript check          | Passed                                            |
| Native-system Nix flake evaluation | Passed                                            |
| Embedded release build             | Passed; two existing unused-`mut` warnings remain |

The panel update also passed a schematic netlist check with zero reported errors and warnings. All 24 panel pins and the boost control nodes were checked against the generated netlist. No physical hardware test or full PCB build is implied by these results.
