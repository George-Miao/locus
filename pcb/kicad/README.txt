Locus archived KiCad PCB workspace

This directory retains earlier manual work. It is not the current trial candidate.
The current saved candidate is pcb/routed/locus.kicad_pcb. Its validation limits
are in DESIGN.md. The notes below describe this older workspace only.
U5 and its MCU support cluster are placed at source-backed coordinates.
Mechanically fixed parts, U5, and unreferenced holes/fiducials remain locked.
Existing routed copper is intentional work in progress and must not be discarded by regeneration.
In1 has the source-derived GND plane and In2 has the source-derived V3V3 plane.
The local B.Cu GND zone and all manual routes are preserved in this workspace.
The generated placement template remains at pcb/build/kicad-placement/locus.kicad_pcb.
There is no editable KiCad schematic because the pinned tscircuit exporter does not produce a complete one.
U5 has 11 connected inner-pad B.Cu-to-In2.Cu blind microvias among 22
Nordic QIAA reference sites. Its 16 thermal through vias use 0.305 mm drills.
All 62 blind microvias span adjacent B.Cu and In2.Cu layers; MCU_RESET now
uses a 0.305/0.61 mm through via outside U5. DRC has zero unconnected items.
The U7 mask opening is 2.24 mm. Bosch body, mask, and placement limits still
need assembly review. Its exposed pads use one shared mask opening.
The local tscircuit.pretty library has 74 masters for 151 board instances.
J1 is Molex 217179-0003 with 12 combined SMT signal lands, four SMT shell
lands and no locating holes. The project copper-edge limit is 0.30 mm.
Refilled DRC reports zero unconnected items. The last run had 186 findings:
141 U7 shared-mask reports and 45 footprint-library representation warnings.
Another run on the same saved board found 135 U7 mask reports and 45 warnings.
An audit of all 106 pads in the 45 warned instances found equal physical
rectangular pad sizes and copper/paste/mask layers. Only C42 has reversed
pad positions relative to its master; it is a nonpolar ceramic capacitor.
The board still needs JLC custom HDI stackup and Type VII via-in-pad process approval,
U7 mask and placement approval, and a physical USB plug and case fit check.
The Molex connector requires a 1.60 +/- 0.05 mm PCB. Do not order this board.
Do not replace this routed board with a source-generated placement export.
