# Locus change log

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

See [the generated ERC report](hardware/reports/erc.json) for the electrical invariants and unsuppressed source warnings, and [DESIGN.md](DESIGN.md) for the analysis and source references. The BOM is [hardware/BOM.csv](hardware/BOM.csv).

No PCB routing, fabrication sign-off, flashing or physical hardware test was performed. Antenna location/matching, crystal startup, power transients, effective capacitance, off-state leakage, NTC coupling, protection recovery, reverse-cell hot insertion, MOSFET SOA, thermal behavior and fuse coordination remain release gates. The tool permission layer blocked rendering the MOSFET SOA graphs; current and energy bounds are not a substitute for that qualification.
