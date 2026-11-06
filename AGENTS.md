# Locus agent instructions

## Scope and layout

- The project and product name is Locus. Do not add a MAX suffix.
- Enter the development shell with `nix develop` from the repository root. `.envrc` also uses this flake through direnv.
- `firmware/` is the Rust 2024 Cargo crate. `src/lib.rs` is an allocation-free `no_std` library; `src/bin/host.rs` is the serial host tool; `src/bin/embed.rs` starts the Embassy nRF52840 firmware in `src/firmware/`.
- `pcb/` is the pnpm tscircuit project. `src/index.circuit.tsx` assembles `power.circuit.tsx`, `mcu.circuit.tsx`, and `io.circuit.tsx`. `src/parts.tsx` and `imports/` define parts and physical footprints.
- `model/src/` is the local build123d mechanical source, split into small geometry and check modules. Run `nix develop -c uv run --locked --project model python model/src/build.py` from the root. The live viewer is `model/src/viewer.py`; install its pinned assets with `pnpm --dir model install --frozen-lockfile`. Keep generated files in ignored `model/build/`. Edit Python source, not exported STEP/STL files. No Onshape calls are needed or authorized for this workflow.
- Preserve the mechanical layout in `DESIGN.md`: the screen sits directly on the front-mounted PCB; four corner case screws pass through PCB holes; the rear pocket retains the protected pouch; the rear case provides the compliant button; and the FPC stays below its cover. Keep the cycled pouch envelope, insulation, compact port placement, 0.5 mm DAN-F10N rear gap, and reduced GNSS reserve. The electrical circuit and firmware do not yet match this mechanical selection.
- Read neighboring code and the applicable local skill before editing. Hardware guidance is in `.agents/skills/tscircuit/SKILL.md`; its generic PCB workflow is overridden by the schematic-only policy below.
- Follow existing Rust modules, bounded buffers, explicit errors, and typed state transitions. Keep host-only dependencies behind `host` and hardware dependencies behind `embedded`. Do not change the reserved `defmt-*` features in `firmware/Cargo.toml`.
- Keep TSX circuits split by function, with existing schematic sections, stable component references, and explicit net connectivity. Use brief technical English and ASCII hyphens in documentation.
- Keep component grouping in `schSectionName`. `SchematicFrame` in `pcb/src/index.circuit.tsx` owns all section headings and divider lines, with bounds derived from the sheet dimensions. Power, MCU and IO schematic coordinates are board-local. Do not mix this frame with automatic `<schematicsection />` borders. `pnpm run artifacts` rejects unjoined or overlapping dividers; also inspect the whole sheet after layout changes.

## Electrical source of truth

- Edit circuit TSX and part definitions, not generated SVGs or circuit JSON, to change connectivity. Documentation describes intent; rendered diagrams are derived views, not proof of electrical correctness.
- Verify electrical changes against the exact manufacturer's datasheet and reference circuit, including package variant and document revision. Record the source and relevant pin/table/page in the change explanation or nearby invariant comment. Distributor listings and imported symbols are not sufficient evidence.
- Check the complete mapping from physical pad number through symbol label and net to MCU GPIO and firmware peripheral direction. Preserve exposed pads, multiple ground lands, connector contact orientation, reserved pins, and intentional no-connects. Never renumber physical pads just to improve a schematic.
- Keep `firmware/src/pins.rs`, actual Embassy pin construction in `firmware/src/firmware/mod.rs`, and hardware MCU nets consistent. `GNSS_RX` names the receiver input and is the MCU TX output; `GNSS_TX` is the reverse.
- Preserve power-domain boundaries: nPM1300 BUCK2 supplies V3V3; TPS62840 supplies switched 3.0 V VPERIPH from VSYS. BUCK1 has no output stage and must remain disabled. Maintain safe startup states, powered-off signal isolation, reverse-battery protection, USB protection, and flush/sleep-before-power-off ordering.
- The existing electrical source uses bare Molicel INR-21700-P45B. Preserve the PCM, raw `CELL_NEG` isolation, four-wire cell/NTC connector, and insulated TH1 return to system GND until an explicit electrical migration replaces them. Charging remains disabled until the assembled cell, NTC, protection recovery and valid charge/safety-timer profile are validated. Do not bypass voltage checks or protection to make a check pass.
- The existing electrical source uses GDEY0213B74. Verify its FPC mapping, bias circuit, controller commands, and timing against that panel's documentation. The current firmware display module describes a Waveshare V4 driver; matching dimensions do not establish panel compatibility. The local mechanical model's GDEY037T03 is a separate, not-yet-integrated selection.

## Checks and working directories

Run only checks relevant to the change, inside the development shell. These commands are available paths, not a requirement to run every check for every edit.

| Working directory | Command                                                          | Purpose                                                                       |
| ----------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Repository root   | `nix develop`                                                    | Enter the provisioned Rust, Node.js, and pnpm environment                     |
| `firmware/`       | `cargo test --lib --locked`                                      | Host-executed library tests with default host features                        |
| `firmware/`       | `cargo check --bin locus-host`                                   | Check the default host utility                                                |
| `firmware/`       | `cargo check --lib --no-default-features`                        | Check the shared library without host or embedded features                    |
| `firmware/`       | `cargo embed --locked`                                           | Release-build the embedded binary using the existing Cargo alias              |
| `pcb/`            | `pnpm install --frozen-lockfile`                                 | Install locked project dependencies when needed                               |
| `pcb/`            | `pnpm run typecheck`                                             | Check TypeScript without emitting output                                      |
| `pcb/`            | `pnpm exec tsci check netlist src/index.circuit.tsx`             | Partially build and check connectivity                                        |
| `pcb/`            | `pnpm exec tsci check schematic-placement src/index.circuit.tsx` | Check schematic placement after netlist checks                                |
| `pcb/`            | `pnpm run artifacts`                                             | Regenerate schematic, BOM, circuit JSON and ERC report without PCB generation |

`cargo embed` is the alias in `firmware/.cargo/config.toml`, not a flashing command. It expands to `cargo build --release --target thumbv7em-none-eabihf --no-default-features --features embedded --bin embed`. Do not use default host features or `--all-features` as a substitute for this embedded build. Running or flashing the embedded binary needs suitable hardware and explicit scope.

Without entering an interactive shell, run `nix develop -c cargo test --manifest-path firmware/Cargo.toml --locked` from the repository root, or `nix develop .. -c cargo embed --locked` from `firmware/`. Report known warnings rather than requiring unrelated warning cleanup.

The sole tscircuit CLI is a pinned project dependency in `pcb/package.json`, installed with `pnpm install --frozen-lockfile`. Run it through `pnpm exec tsci` or the package scripts inside `pcb/`. Do not add a Nix CLI wrapper, a global installation, or a `pnpm dlx` fallback. Confirm unfamiliar flags with `pnpm exec tsci --help`.

## Schematic-only default and verification limits

- PCB routing is disabled by user request. Preserve `routingDisabled` on the board.
- During schematic work, use type checking, netlist checks, schematic-placement checks, and schematic visual inspection. Do not run full `pnpm build`, `pnpm snapshot`, PCB placement/routing checks, or fabrication exports unless explicitly requested. Do not enable routing to satisfy a generic skill checklist.
- Do not hand-edit snapshots to hide errors. Update only the requested derived views with a verified schematic-only command; inspect CLI help before using export or snapshot flags.
- Report the exact checks run and unresolved failures. Passing compilation, netlist checks, or visual inspection does not prove signal integrity, RF performance, power safety, manufacturability, display compatibility, or successful operation on physical hardware.
- Distinguish implemented code from planned and unverified behavior. Neither the firmware nor the hardware is established as production-ready or physically tested by source comments or generated artifacts.

## Files and Git

- Exclude generated dependencies, builds, caches, logs, and machine-local state from commits: `firmware/target/`, `pcb/node_modules/`, `pcb/dist/`, `pcb/build/`, `pcb/.tscircuit/`, `model/build/`, `model/.venv/`, Python bytecode, `.direnv/`, and local environment files. Keep manifests, lockfiles, circuit imports, CAD source, and intentionally maintained snapshots as source-controlled project inputs or review artifacts.
- Do not publish `.omp/` configuration, OAuth settings, tokens, serial captures containing private data, or secrets. Ignore rules are not a security boundary; inspect the explicitly staged paths before committing.
- Commit only when requested. Use unsigned commits with exactly one non-empty Conventional Commit subject line, such as `docs: describe development workflow`; no body, trailers, or co-author lines. Use `git -c commit.gpgsign=false commit -m "type: summary"` from the repository root after staging only the intended files. Push or publish only with explicit authorization.
