# Locus change log

## Local mechanical CAD

- Moved the circuit project to `pcb/` and updated repository path references without changing the schematic, lockfile, or routing policy.
- Added a flake-provisioned Python/uv environment and a locked build123d model in `model/`.
- Replaced the remote CAD workflow with local STEP, STL, glTF, PNG, and validation-report generation.
- Reworked the local enclosure retention and fastening.
- Shortened the PCB so its north edge is 70 mm beyond the screen north edge. Reduced the GNSS copper reserve to 70 x 62.695 mm and moved the DAN-F10N to a requested 0.5 mm rear-case gap. Removed the antenna dome and raised rear floor, leaving a uniform rounded case.
- Moved USB-C and microSD openings together on the right side. The MCU, PMIC, and switch references remain in the underside bay. Recorded the remaining connector, electrical-layout, compact antenna-gap, FDM-fit, battery, and RF qualification limits. The existing circuit and firmware still use their earlier display and battery selections.
- Added a 1.2 mm front-shell bridge above the north-facing display FPC so the cable is not exposed through the screen opening. The bridge keeps 0.1 mm clearance above the maximum display envelope, and the uniform case thickness is now 18.5 mm.

## Compact schematic layout

- Reorganized the eleven functional sections into three columns.
- Reduced the sheet from 485 x 570 mm to 485 x 380 mm without reducing symbol or label sizes.
- Put test points in a short row and arranged the bias capacitors in two rows.
- Derived frame boundaries from sheet dimensions and added automatic checks for loose or overlapping separators.
- Preserved the complete connectivity graph and the BOM without changes.
- Fixed the export path: `pnpm run artifacts` now updates `dist/src/index/circuit.json`, the file used by the dev viewer, instead of a separate copy in `reports/`.

## Electrical revision - 2026-09-07

- Verified both regulator paths in the source netlist. They were already connected; repaired the L2/L20 symbol leads and rail labels instead of rewiring valid nodes.
- Selected nRF52840-QIAA-F-R. Preserved SCL on H2/P0.27 with R18 and made N24 explicitly NC. Updated the F-variant reference notes.
- Kept VPERIPH at 3.0 V with R70 = 52.3 kohm, 1%. Preserved BUCK1's 0-ohm disable strap and BUCK2's 330-kohm 3.3 V selection.
- Added a BQ29737/AO3400A PCM for the selected bare Molicel P45B, a fault-limiting resistor, a filtered-supply reverse-cell clamp, and a four-wire battery/NTC connection. Specified an insulated cell-mounted Eaton 10-kohm, B25/50 = 3380 K thermistor. Require nPM1300 revision 2 QEAA-D00. Charging remains disabled pending assembly validation.
- Selected the panel-reference Si1308EDL-T1-GE3 and physical G1/S2/D3 mapping. Corrected the MBR0530T1G physical K1/A2 mapping. Specified the bottom-contact FPC connector and pin-1 orientation. Preserved C40 = 4.7 uF and documented typical capacitor DC-bias loss; selected 100 V X7R 1-uF reservoirs.
- Implemented acknowledged producer stop, SD queue drain and checked closure, completed display activity/sleep, explicit no-pull return inputs, and fault retention before peripheral rail-off. Removed automatic Ship entry. Fixed watchdog starvation and display BUSY/reset timing handling. Added the real R105 PMIC warning pull-up.
- Completed source-based BOM generation with manufacturer, MPN, footprint, ratings, and offboard assembly metadata. Updated antenna/crystal land patterns and exact 32.768 kHz display. Preserved RF tuning options and documented that the current antenna location is not the required board corner.
- Added `pnpm run artifacts` to regenerate the schematic, BOM, circuit JSON and ERC report with PCB generation disabled. The explicit schematic frame was expanded vertically for the protection circuit; PCB dimensions remain unchanged.
- Added U35 dual-supply MISO translation and power-off isolation. The card side remains at 3.0 V; the MCU/J7 side remains at 3.3 V. Added separate bypass capacitors and an output bias resistor. MCU pin assignments and firmware are unchanged by this addition.

## Verification and limits

| Check                         | Result                                                                                                      |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------- |
| Hardware TypeScript           | Passed                                                                                                      |
| Built-in netlist check        | 0 errors, 0 warnings                                                                                        |
| Project electrical invariants | All 55 passed                                                                                               |
| Source-model advisories       | Retained in the ERC report; see its current counts                                                          |
| Renderer diagnostics          | One known React `key` warning; no overlap warning in the final render                                       |
| Schematic frame               | All dividers joined and non-overlapping                                                                     |
| BOM                           | 155 rows with manufacturer, MPN and footprint; includes 6 fabricated test pads and 5 offboard assembly rows |

The source-model advisories cover generic-symbol reference conventions, unnamed traces and incomplete pin-role annotations. They were not suppressed. This is not a clean manufacturing ERC sign-off.

See [the generated ERC report](pcb/reports/erc.json) for the electrical invariants and unsuppressed source warnings, and [DESIGN.md](DESIGN.md) for the analysis and source references. The BOM is [pcb/BOM.csv](pcb/BOM.csv).

Source-board routing was not enabled in the 2026-09-07 revision. The separate routed candidate below has no fabrication sign-off. No flashing or physical hardware test was performed. Antenna location/matching, crystal startup, power transients, effective capacitance, off-state leakage, NTC coupling, protection recovery, reverse-cell hot insertion, MOSFET SOA, thermal behavior, and fuse coordination remain release gates. The tool permission layer blocked rendering the MOSFET SOA graphs; current and energy bounds are not a substitute for that qualification.

## Routed board candidate - 2026-09-27

- Added a separate routed KiCad board at `pcb/routed/locus.kicad_pcb`. The source board keeps routing disabled.
- Cleared the fiducial paste and copper faults, removed J1 paste for hand fitting, and put B+ and B- marks next to J2.
- Removed an In2.Cu copper sliver with a GNSS_RX detour. Widened selected battery and VSYS routes. The saved board has no open nets or reported copper faults.
- Kept the U7 shared-mask DRC reports and the power, USB, RF, board-thickness, and FPC mating checks as release gates. Rounded the FPC slot to an R0.5 mm cutter profile in the source, routed board, and model. No fabrication files were released.

## Connector route revision - 2026-09-28

- Replaced the edge-clamped J1 with the SMT GCT USB4110-GF-A. Shortened only GND lands 5 and 16 to clear the two non-plated locator holes. The routed board now has 16 J1 paste apertures; moved TP2 by 1 mm and rejoined VBUS, CC1, and USB connector pad escapes.
- Updated the mechanical USB shell and peg proxy, BOM, circuit JSON, schematic views, and design limits. The saved routed board has 251 through vias and no open nets or KiCad copper faults after refill.
- Kept the 91 U7 shared-mask reports, incomplete USB ground return, power-width and stackup limits, display FPC contact length, antenna clearance, and physical assembly approval as release gates. No fabrication files were released.

## Display FPC slot corner

- Changed the FPC through-cutout from R0.5 to R1.0 in the circuit, mechanical model, placement export, and routed board. Kept its 14.4 x 3.322 mm bounds and copper keepout.
- The model leaves about 0.081 mm nominal clearance at the flex corner. This is less than JLC's +/-0.1 mm precision-routing tolerance. The slot is not qualified for fabrication without a finished-cut and flex-fit check.

## Display FPC slot expansion

- Expanded the modeled and circuit FPC slot to 15.1 x 3.462 mm with R1.0 corners. The model now requires at least 0.3 mm nominal flex clearance.
- Updated the maintained routed Edge.Cuts outline and four-layer copper keepout. Recheck its filled copper and J5 edge clearance before fabrication; no routing or release check was run.
- Retained FH12 as the selected compatible design assumption. Physical mating and finished-cut checks remain open.

## Routed-slot readiness check

- Refilled and checked the routed board after the FPC slot expansion. A B.Cu GND track was 0.173 mm from the cut, below the 0.300 mm edge rule. Moved the track outside the slot keepout and removed the clipped J5 silkscreen segment from the source footprint and routed board.
- The new in-memory refill DRC has zero unconnected items and no copper-edge or keepout faults. It still has 86 U7 cross-net mask-bridge errors and 472 warnings, including one J7 silkscreen edge warning. The refill was not saved; no fabrication files were made.
- Keep the U7 mask and assembly process, selected stack and power limits, USB return, display mating and flex fit, antenna performance, and pack safety as release gates. This board is not ready for fabrication.

## LPS25HB bare PCB trial

- Replaced U7 BMP581 with ST LPS25HBTR in the circuit, BOM, mechanical model, export checks, and saved routed board. Kept the I2C bus and always-on 3.3 V supply. The selected address is 0x5c; pin 7 is open. Firmware is unchanged because pressure sampling is not implemented.
- Replaced the shared mask with ten separate openings and ten 80%-area paste apertures. The trial lands have a 0.125 mm radial offset and a 0.10 mm minimum nominal mask web. Removed the BMP581 process exception. Supplier approval of the shifted lands and assembly process is still absent.
- Saved the refilled copper and corrected sensor routes. All 572 lands and holes match source. DRC has zero errors, zero unconnected items, and 129 local footprint-library warnings. Moved dense component legends to fabrication layers and kept the printed battery polarity marks.
- Built and inspected the trial Gerbers, plated/non-plated drills, copper layers, masks, paste, and FPC slot. The 17-file archive is `pcb/build/locus-bare-pcb-trial.zip`. Its CRC, file bytes, and SHA-256 records passed inspection. It does not contain the unapproved KiCad job-file stack.
- The full mechanical build passed with zero unintended intersections. The sensor has 4.0 mm nominal clearance to the cycled pouch reserve. All 25 locked Rust library tests passed. Source netlist has zero errors and zero warnings; the artifact report keeps 93 warnings, and schematic placement still reports symbol and trace-layout issues.
- This is a bare PCB trial, not product assembly approval. Obtain supplier DFM acceptance before an order. Stack, finish, hole/edge and slot tolerances, sensor placement, stencil, and solder process remain open. USB, power, display, RF, pack safety, and enclosure checks still require real parts.
