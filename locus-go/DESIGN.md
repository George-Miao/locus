# Locus design

## Current target

The compact case body target is **47.4 x 69.8 mm**.
MAX-F10S and a KYOCERA AVX 9002137 chip antenna replace DAN-F10N.
The front is flat. There is no GNSS opening or raised cover.

Use the 1.54 inch, 200 x 200, three-colour display from the
[Kuriosity listing](https://kuriosity.sg/products/e-ink-display-module-1-54-three-colours-200x200).
Use its bare panel and put the support circuit on the custom PCB. Do not stack
the complete 48 x 33 mm carrier board inside a 48 mm wide case.

The project has a case model, a six-page native KiCad schematic and a routed
PCB. The fitted 3D model clears the reserved card and removal spaces. Physical
build tests are not done. This is not an assembly or production release.

## Size and layout

| Item | Size, mm |
| --- | --- |
| Main case body, excluding button | 47.4 x 69.8 x 16.1 |
| Total height limit | 16.1 |
| PCB | 44.2 x 66.2 x 1.6 |
| Outer corner radius | 6.0 |
| Side walls / end walls | 1.4 / 1.6 |
| Nominal PCB edge to inner wall | 0.20 per side |
| MAX-F10S maximum body reserve, after rotation | 11.3 x 9.8 x 2.7 |
| Antenna maximum body reserve | 1.1 x 0.62 x 0.5 |
| Battery body space | 35.0 x 52.0 x 6.2 |

The PCB center is the X/Y origin. Positive Y points to the top. Z starts at the
rear outside face and increases toward the front.

- Front top edge: 9002137 antenna at X=-0.6, Y=32.3.
- Front upper area: MAX-F10S at X=3.7, Y=13.5.
- Front lower area: the portrait display, with its cable end toward GNSS.
- Below the display on the PCB front: NINA-B306 at X=-8, Y=-18.7.
- Below the display: SD socket body space at X=7, Y=-14.8; card at X=7, Y=-20.
- PCB rear: the larger battery at X=0, Y=1.25.
- PCB rear, bottom left: the battery plug faces +X. Pin 1 is at X=-13.5, Y=-28.4.
- Bottom edge, right of center: USB-C below the PCB.

The old display/MCU/SD row cannot fit across this width. The MCU and SD are now
below the glass on the PCB front. The card stays inside the case. Remove the
front case for card service and pull the card toward -Y. Do not add an outside slot.

There are three trial case fixings. PCB boss clearances are 3.6 mm in diameter,
at (-18.5,30), (18.5,30), and (-18.5,-30.5) mm. Rear screw paths are 1.8 mm in diameter.
Front blind pilots are 1.2 mm in diameter and 4.0 mm deep. The lower clamp is
beside the glass. The pilot size is a print trial, not a proved thread fit.
Screw fit, strength, and the small board-edge web need a physical check.

## Case finish

The front and rear outside edges have matching bevels. A stepped lap joint
aligns the halves before the screws are tightened. It stays below the PCB.
The PCB profile, lower component positions, battery space and main case size
are unchanged. The former GNSS opening is closed.

| Feature | Size, mm |
| --- | --- |
| Outside edge bevel | 0.8 |
| Display opening bevel | 0.4 |
| Lap wall | 0.8 |
| Lap side and end clearance | 0.2 |
| Outside seam Z range | 7.4 to 7.6 |
| Rear lip overlap below the shoulder | 0.8 |
| USB opening corner radius | 0.6 |

The joint clearance needs a fit-test print. The rear lip ramp is below the
outer shoulder, within the thicker rear wall. The USB upper corner curves
are above the rear joint. The opening stays 12.4 x 4.6 mm, with no outer flare.

The rear has three 90 degree screw seats. The reference is ISO 7046,
M1.6 x 12 mm, with a 0.35 mm pitch. The head geometry and rear clearance holes
come from `bd-warehouse` 0.4.0. Each head has 0.2 mm extra recess depth.
The 1.8 mm rear bores and all three fixing positions are unchanged.
The pilots have no modeled threads. Check the actual screw and printed material.


## GNSS and chip antenna

U201 is MAX-F10S-00B. AE201 is KYOCERA AVX 9002137, with the maker's
9002137-06 L1/L2/L5/L6 copper radiator. The -05 L1-only pattern is not used.
The receiver reserve includes its maximum body and tabs, with 0.1 mm solder
allowance. It has 1.3 mm clearance below the roof. The fitted STEP is an
official generic MAX model, not exact MAX-F10S internal geometry.

The antenna needs its printed radiator, ground geometry, matching parts and
copper void. It is not a chip that works on an arbitrary two-pad footprint.
The reference board is 90 x 40 mm. The Locus board is smaller and the rear
battery reserve overlaps the antenna void projection by 4.25 mm.
The initial matching values and this battery position need an assembled RF
test. A valid case solid does not prove antenna performance.

See [the current GNSS circuit and antenna rules](pcb/research/max-f10s-antenna.md).

## Display and cable

The retail page links Waveshare Module (B), but it does not establish the stocked
panel V1/V2. Carrier Rev2.1 is not a panel revision. The present model uses the V2
mechanical drawing, with space for a thicker panel:

- Glass space: 32.00 x 37.52 x 1.20 mm, with the cable at +Y.
- Glass center: X=0, Y=-14.3 mm.
- V2 active area: 27.00 mm square, offset Y=-2.76 mm from the glass center.
- Front aperture: 26.00 mm throat and 26.80 mm mouth at X=0, Y=-17.06. Check the actual panel revision.
- Glass back: 3.2 mm above the PCB front to clear the MCU and cable connector.
- The support spaces are not approved pads or a verified glass clamp.

The tail points toward GNSS. The model uses a rear fold to keep it clear of that
module. It uses an **assumed 1.1 mm radius**, a 14.0 mm root-width space, and a
6.5 mm stiffener space. The maker gives a bend zone but no numeric radius.
The new GNSS parts clear the modeled fold. Check the actual panel, bond
clearance, tip entry and fold. No intersection is not proof of physical fit.

The fitted connector is Hirose FH12-24S-0.5SH(55), bottom contact, with a nominal
16.1 x 6.4 x 2.0 mm body. Its reserve is now 18.5 x 6.8 x 2.4 mm at X=0,
Y=-6.684 mm. It clears the MCU, SD space, glass, and both case halves without
moving them. The contact face, entry height, open latch, and actual FPC
tolerances still need a fit test. The FPC enters the connector space on purpose.
The assembly STEP has this planned overlap. It is not a mass model or proof of mating.

## Larger battery

The old Jauch pack is removed. It cannot fit this case.

The new size basis is the protected **LiPol LP543450 1000 mAh pack with JST PHR-2**,
to maker drawing FD_3255_70. Its maximum body is 34.5 x 51 x 5.7 mm, including
the protection circuit and tape, but not wires or plug. The model uses that
complete-pack limit, not a bare cell size from the model code.

The 35 x 52 x 6.2 mm body reserve includes an assumed growth and assembly
allowance. The maker gives no cycle-growth size. Do not compress the pouch.
This larger reserve adds 0.7 mm to case thickness. The lead end points toward -Y.

J101 and the plug have a 10.4 x 6.6 x 5.4 mm space at the bottom.
Install the pack with the lead exit at positive X. Route the insulated leads
through the notch and between the USB shell and rear floor. Keep excess
wire beside the pack, not under it. Check the 47 to 53 mm leads, bend radius,
shell insulation, plug fit and polarity on a sample. Do not compress the pouch.

| Stack feature | Z range, mm |
| --- | --- |
| Rear floor | 0.0 to 1.6 |
| Rear insulation space | 1.6 to 1.8 |
| Battery body reserve | 1.8 to 8.0 |
| Free space above reserve | 8.0 to 8.5 |
| PCB-side insulation space | 8.5 to 8.8 |
| PCB | 8.8 to 10.4 |
| Display back | 13.6 |
| Display space front | 14.8 |
| Main case front | 16.1 |
| MAX-F10S maximum top | 13.2 |

The capacity basis is 1000 mAh. No runtime or charging performance is claimed.
The circuit uses BQ24074 at about 201 mA nominal charge current, with charge
disabled at reset. The actual pack limits and external cell NTC still need
qualification. The complete power budget is not measured.

## PCB and source inputs

Keep native design source in `pcb/kicad/`, mechanical source in `model/src/`,
source research in `pcb/research/`, and later Rust work in `firmware/`.
Do not add TypeScript or a circuit generator.

- [MAX-F10S circuit, chip antenna and RF limits](pcb/research/max-f10s-antenna.md).
- [NINA-B306 source circuits](pcb/research/nina-b306.md).
- [Current 1.54 inch display sources](pcb/research/display-154.md).
- [Power circuit and selected supply parts](pcb/research/power-integration.md).
- [MCU, SWD and internal SD pin map](pcb/research/schematic-pin-map.md).
- [JLCPCB FR-4 rules, corrections and limits](pcb/research/jlcpcb-fr4.md).
- [Current 1000 mAh battery size basis](pcb/research/battery-larger.md).
- [Fitted PCB 3D models, sources and fit results](pcb/research/3d-integration.md).
- [Previous 500 mAh battery research](pcb/research/battery-500.md), historical only.
- [Earlier Adafruit 4197 research](pcb/research/adafruit-4197.md), historical only.

The native board is 44.2 x 66.2 mm. It has four copper layers, a nominal
1.6 mm thickness, 103 schematic parts and three boss holes.
The NINA antenna copper keepout is 8.0 x 3.75 mm on all four copper layers.
The board profile and the three boss holes stay fixed.

J501's native footprint anchor is X=7, Y=-15.1 mm in the case frame.
Its detailed model replaces the old socket estimate. R303, R501-R506, C501,
C502, R101 and R102 are on the PCB front. The capacitor positions must
clear the glass ledges, the FPC and the full card removal space.
There are 89 fitted front parts and two rear parts: J100 and J101.
The back silkscreen has a 35 x 52 mm outline and the word `BATTERY`.
Only six large parts have printed names: `MAX-F10S`, `NINA-B306`,
`FH12-24S`, `microSD`, `USB-C` and `JST-PH`. Small parts have no printed
names or outline marks. Reference numbers and values stay in KiCad and the
parts list. The printed names are 1 mm high, with a 0.15 mm stroke.
The front silkscreen has the [Locus logo](../asset/logo.svg) with `By Pop` and `v1.0` below it.
The group is centered across the PCB, 3 mm below the top edge.

The native display circuit targets the SSD1681 V2 panel. It uses the V2 pin
table and the SSD1681 maker circuit, not the old carrier pin map. Confirm the
actual panel revision before connection. The parts list is not an order release.

## Native schematic

Open `pcb/kicad/locus.kicad_pro` in KiCad. The root is `locus.kicad_sch`.
All five local symbol libraries and six local footprint libraries are in the
project tables. `Locus-FR4` holds local KiCad footprint copies with the
FR-4 pad and mask rules. Small-part silkscreen is removed from both the
PCB and its project libraries. The new GNSS footprints include the receiver
lands, the antenna copper pattern and three tuning positions without paste.
No circuit generator is used.

| Sheet | Native file | Circuit |
| --- | --- | --- |
| Root | `locus.kicad_sch` | Sheet connections and power rules |
| Power and USB | `power.kicad_sch` | USB-C, BQ24074, TPS63031, TPS22917 and MAX17048 |
| MCU and SWD | `mcu.kicad_sch` | NINA-B306, USB filter, reset and TC2030 pads |
| GNSS | `gnss.kicad_sch` | MAX-F10S, 9002137 antenna, matching circuit, bypass and service pads |
| Display | `display.kicad_sch` | Fitted FH12 connector and SSD1681 V2 support circuit |
| Internal microSD | `storage.kicad_sch` | CONN-13500 source socket, switched pull-ups and bypass |

The MCU uses always-on `3V3`. GNSS, display and SD use `3V3_PERIPH`.
The display and SD have separate SPI buses. Keep their MCU pins high-Z,
with no pull-up, during reset and before peripheral power turns off.
Use SWD for the first module flash. Preserve the module UICR production data.

SW401 is an Alps Alpine SKRTLAE010 side switch. Its normally open contact
pulls P0.29 low. Press the right wall when facing the display. The case
forms the button and pusher. There is no separate cap or front button slot.
D401 stays on the front. Drive P1.12 low to light the green LED. See the
[control pin map](pcb/research/schematic-pin-map.md#case-button-and-status-led).

Charge is off at reset. A real external Semitec 103AT-2 NTC must be bonded to
the cell. The nominal thermistor limits do not enforce the pack's 45 C
upper charge limit. Do not use a fixed TS bypass. Keep charging off until
the complete system enforces the pack limits and passes a thermal test.

The case reserves the large parts, not every new circuit part. The selected
1210 output capacitors can be 2.7 mm high. Check all new parts, NTC attachment,
FPC entry and battery wires during PCB placement and physical assembly.

### Schematic checks

Native KiCad 10.0.8 checks the complete project. No pin types, rule limits or
ERC exclusions were changed to hide a fault.

| Check | Result |
| --- | --- |
| Electrical rules, all severities | 0 violations |
| Physical pad nets | 389 numbered pads match the native XML netlist |
| PCB and schematic | 0 connection differences |
| Page layout | All six schematic pages reviewed |

These checks compare the saved circuit and board. They do not test a powered
board. The MAX pin map and paste lands follow the current maker drawings.

Generated files are in `pcb/build/`:

- [Complete schematic PDF](pcb/build/locus-schematic.pdf).
- [PCB parts list](pcb/build/locus-bom.csv).
- [Native XML netlist](pcb/build/locus.net.xml).
- [Electrical check report](pcb/build/erc.json).

Run the native checks and exports from `locus-go/` in the Nix shell:

```sh
mkdir -p pcb/build
env -u LD_LIBRARY_PATH kicad-cli sch erc --format json --severity-all --exit-code-violations -o pcb/build/erc.json pcb/kicad/locus.kicad_sch
env -u LD_LIBRARY_PATH kicad-cli sch export pdf -o pcb/build/locus-schematic.pdf pcb/kicad/locus.kicad_sch
env -u LD_LIBRARY_PATH kicad-cli sch export netlist --format kicadxml -o pcb/build/locus.net.xml pcb/kicad/locus.kicad_sch
env -u LD_LIBRARY_PATH kicad-cli sch export bom -o pcb/build/locus-bom.csv --fields 'Reference,Value,Footprint,Manufacturer,MPN,LCSC,${QUANTITY},${DNP}' --labels 'Refs,Value,Footprint,Manufacturer,MPN,LCSC,Qty,DNP' --group-by 'Value,Footprint,Manufacturer,MPN,LCSC' --exclude-dnp pcb/kicad/locus.kicad_sch
```

## Native PCB

The PCB is routed. Native KiCad checks with all severity levels report:

- 0 design rule faults.
- 0 open connections.
- 0 differences between PCB and schematic connections.

F.Cu, In2.Cu and B.Cu carry signals and ground copper. In1.Cu is the ground
plane. A fixed 1.2 mm ground strip on In2.Cu is below the long rear USB pair.
The NINA antenna keepout remains clear on every copper layer.

The fabrication basis is JLC04161H-3313: four-layer FR-4, nominal 1.6 mm,
1 oz outer copper, 0.5 oz inner copper, green mask and ENIG. The saved stack
uses the published layer values. This is a design basis, not a measured stack.
For the black test boards, use the [JLC order for self-assembly](#jlc-order-for-self-assembly).

The minimum track and copper clearance are 0.10 mm. There are 224 vias with
0.50 mm copper and 0.20 mm holes, and 24 vias with 0.60 mm copper and
0.30 mm holes. The mask covers both sides of each via. The smallest gap
from a via hole to a mask opening is 0.05 mm. JLCPCB excludes
[ink plugging](https://jlcpcb.com/help/article/pcb-via-covering) within
0.35 mm of a pad. This limit is for ink plugging, not for mask coverage.

The saved rules require 0.09 mm mask-to-copper clearance, 0.30 mm inner
PTH-hole clearance, 0.30 mm copper-to-board-edge clearance and 0.15 mm silk width.
The local mask check at the changed USB and SD connectors found a minimum
0.135896 mm web. The earlier whole-board mask result is a dated record.
See the FR-4 notes for the rule set and USB land changes.

The rear USB pair remains 0.20 mm wide with a 0.20 mm gap. Its uncoated
impedance estimate is 86.45 ohms. Mask, nearby copper and the finite ground
strip are not in that model. No USB impedance tolerance or physical test is claimed.

J401 front contacts have a 0.508 mm clearance rule to other nets' tracks,
vias and pours. No front track may cross the center of the probe pattern.
The reset trace approaches pad 3 from the outside. Use the TC2030-CTX-NL
cable. J401 has three guide holes but no holes for retaining legs.

The GNSS supply route has about 42 milliohm of copper resistance at 20 C
with the assumed via plating. Check the complete path including the switch
against the 0.2 ohm limit. See the power notes. The RF feed
is 0.17 mm wide over In1 ground. Its first-order estimate is 50.736 ohm,
without mask or nearby copper. See the GNSS design note for its limits.

The SMD position file has 90 fitted parts. The full position file adds
through-hole J101, for 91 fitted parts. Both exclude programming pads,
test points, mounting holes and the three DNP tuning capacitors.
All native position rows match the saved board.

All 91 fitted parts have a maker, full order code and JLC code. The JLC BOM
has 47 unique part codes. C105/C106, J100 and L100 keep their previously
selected replacements. U201 now uses MAX-F10S-00B / C30005563; AE201 uses
9002137 / C28347681. C205 uses GJM1555C1H2R0BB01D / C161316.
R301 uses Vishay CRCW06032R20FKEAHP / C2086340. Keep the 0.10 W design
limit. See the [five-board stock check](pcb/research/jlc-availability-20261213.md).
Stock is not reserved.

Use the supplier origins for J100, J301, J501 and SW401. For J101 use the
midpoint of its two holes and **90 degrees on the bottom** in the JLC CPL.
Do not copy the KiCad angle for this part. In the rear view the opening
faces USB-C, pin 1 is next to `+`, and the corner hole is clear.
Keep U401's corrected angle.
U201's supplier package needs a +180 degree correction, giving 270 degrees
in the CPL. AE201's shared supplier package does not prove its unique
feeder orientation. Do not replace this CPL with the native position CSV.

C105/C106 keep their lands and positions. J100 uses a GCT-specific
project footprint with the existing hole-clearance and manual-solder rules.
L100 uses Murata lands and F.Cu copper restrictions, with short L1/L2 route
changes. Native all-severity ERC and DRC pass. No pin type, rule limit or
exclusion was changed to hide a fault. See the three replacement reports
in `pcb/research/`.

### JLC order for self-assembly

Order five **bare boards** from [嘉立创](https://pcb.jlc.com/newOrder/#/pcb/pcbPlaceOrder?plateType=1&stencilLayer=4&pcbNumber=5).
Assemble one board first. Order the stencil and parts separately.
Upload only [locus-gerbers.zip](pcb/build/locus-gerbers.zip) for the PCB.
Do not upload the test batch archive, BOM or placement file (CPL).
The 70 mm minimum applies to the Standard PCBA carrier, not to this order.

| Order field | Selection |
| --- | --- |
| 板材 / 层数 / 板厚 | FR-4, 4层, 1.6 mm. Prefer TG155 if available. |
| 尺寸 / 款数 / 数量 | 4.42 x 6.62 cm (44.2 x 66.2 mm), 1款, 5片 |
| 出货方式 / 成型 | 单片出货, 普锣, 不加工程边, 不拼板 |
| 阻焊颜色 / 字符颜色 | 黑色 / 白色 |
| 外层铜厚 / 内层铜厚 | 1 oz / 0.5 oz |
| 指定层压结构 / 阻抗管控 | 是, **`JLC04161H-3313`** / 无要求 |
| 最小线宽 / 线距 / 过孔孔径 | 0.10 mm / 0.10 mm / 0.20 mm |
| 表面处理 | **OSP** |
| 过孔工艺 | **过孔塞树脂+电镀盖帽** |
| 测试方式 / 确认生产稿 | 飞针全测 / 需要 |
| 客编 / 加急 | 去除客编 / 不加急 |
| SMT贴片 / 随单钢网 | 不需要 / 不需要 |

Keep the specified stack even without paid impedance control. If the quote
does not permit OSP with this stack, black mask and capped vias, stop and
review the quote. Do not substitute HASL or a different stack.
Keep [OSP boards](https://www.jlc.com/portal/q33i63041.html) sealed until
the parts and tools are ready. Solder both sides promptly after opening.

- **Vias:** Specify resin fill and copper caps for the 0.20 and 0.30 mm
  vias only. Keep both sides masked. Do not fill connector holes, plated
  slots or mounting holes.
- **Lower-cost option:** Use [过孔盖油](https://www.jlc.com/portal/server_guide_15544.html)
  on both sides only if JLC confirms mask coverage at the 0.05 mm gaps.
  Otherwise keep the resin fill and caps. Do not select 过孔塞油 or 过孔开窗.
  The production file shows intended coverage. It cannot prove that the
  mask will stay intact during reflow. Solder can flow into an exposed via.
- **Production file:** Check the outline, three mounting holes and layer
  order (`F.Cu`, `In1.Cu`, `In2.Cu`, `B.Cu`). Check the mask between pads
  at J100 and J301. Keep the antenna copper pattern and copper void unchanged.

#### Stencil and parts

Order [SMT钢片（不带框）](https://www.jlc-gw.com/steelmeshOrder/#/steelmesh/placeOrder?steelmeshType=steelSheet)
with the same Gerber ZIP. Select `激光切割`, `电解抛光` and `按原稿开孔`.
Use one flat 0.15 mm sheet with the two patterns in separate areas
(`正反面合开`), or one sheet per side. Use `locus-F_Paste.gtp` and
`locus-B_Paste.gbp`, not the mask layers. Specify **no automatic aperture
changes** in the order remarks.

The 18 MAX T-shaped openings keep the maker pattern. U104 now has eight
0.29 x 0.69 mm pin openings with 0.03 mm corner chamfers. J301 now has
0.25 x 1.30 mm signal openings. Copper, mask and part positions are unchanged.
All 363 joined paste openings pass the nominal area-ratio check. The minimum
is 0.662 at U102, against a 0.66 limit. This small margin needs a first-print
check; the calculation does not prove paste transfer or solder joints.

Use [locus-jlc-bom.csv](pcb/build/locus-jlc-bom.csv) for [立创商城](https://www.szlcsc.com/).
Look up `JLCPCB Part #` (商品编号) and check `Comment` (厂家型号).
Multiply `Quantity` by the number of boards to assemble, not the number
of bare boards. Allow spares for 0402 and 0603 parts. Leave C206, C207
and C208 empty. The V2 SSD1681 panel, microSD card, battery and external
103AT-2 sensor are not in this BOM.

#### Assembly sequence

Use SAC305 no-clean paste, a stencil squeegee, fine tweezers, magnification,
a temperature-controlled reflow oven, a thermocouple and a soldering iron.
Measure the first reflow profile. Target 235 to 240 C. Do not exceed 245 C.
Follow the [time and moisture limits](pcb/research/jlc-smt-confirmation.md#stencil-and-reflow).

1. Reflow the 12 rear SMT contacts of J100 first. Keep paste out of the slots.
2. Support J100. Reflow the 89 front parts last. Keep MAX-F10S and NINA-B306
   upright for their only reflow cycle.
3. Solder the four J100 shell legs by hand from the rear. Then solder J101
   by hand. Point its opening toward USB-C and align pin 1 with `+`.

Keep the battery disconnected and charging disabled for the first USB test.

### Factory assembly only

Select JLCPCB-added rails and fiducials for Standard PCBA. The product
outline stays 44.2 x 66.2 mm. The Gerbers contain one product board, not
the carrier. Select removal of the rails before delivery.
See `pcb/research/jlc-smt-confirmation.md` and
`pcb/build/locus-assembly-notes.txt` for the process and carrier requirements.

### PCB files and checks

Generated PCB review files:

- [Layer PDF](pcb/build/locus-pcb.pdf).
- [Front view](pcb/build/locus-pcb-front.svg).
- [Rear view](pcb/build/locus-pcb-rear.svg).
- [Inner signal and ground view](pcb/build/locus-pcb-inner2.svg).
- [PCB footprint list, including non-fitted items](pcb/build/locus-pcb-parts.csv).
- [Native board check report](pcb/build/drc.json).
- [Gerber, plated drill and non-plated drill files](pcb/build/gerbers/).
- [Earlier FR-4 geometry evidence](pcb/build/fr4-fix-20261110/measurements.json).
- [SMD position check file](pcb/build/locus-smd-pos.csv).
- [All fitted-part positions, including J101](pcb/build/locus-all-pos.csv).
- [Placement export check evidence](pcb/build/assembly-placement-check.json).
- [Selected JLC BOM](pcb/build/locus-jlc-bom.csv).
- [JLC placement file](pcb/build/locus-jlc-cpl.csv).
- [Fabrication ZIP](pcb/build/locus-gerbers.zip).
- [Current assembly decision checks](pcb/build/assembly-decisions.json).
- [Complete stencil check](pcb/build/stencil-check.json).
- [Front paste view](pcb/build/locus-stencil-front.svg) and [rear paste view](pcb/build/locus-stencil-rear.svg).
- [Assembly order notes](pcb/build/locus-assembly-notes.txt).

Run the complete board check from `locus-go/`:

```sh
env -u LD_LIBRARY_PATH kicad-cli pcb drc --refill-zones --save-board --schematic-parity --severity-all --exit-code-violations --format json -o pcb/build/drc.json pcb/kicad/locus.kicad_pcb
```

For a paste-only or placement-type-only change, omit `--save-board`
to keep the saved copper fills unchanged.

Use the same export for fabrication, placement and assembly checks.
Exact parts still need to be obtained. Panel/FPC fit, USB shell strength,
pack limits, RF spacing, power operation and the first reflow need physical tests.
The selected V2 display pin map is required. Do not fit a V1 panel.
Clean circuit and board checks do not prove product performance or safety.

## Fitted 3D model

All 91 fitted parts have model links. The full native export is
`pcb/build/locus-3d.step`. `model/src/build.py` imports it into the case.
The two silkscreen layers are separate display surfaces. They are shown in
the web preview, but are not solids in the case fit or print checks.
The PCB outline and mounting holes are unchanged. The front case is now flat.

The eight local models cover MAX, the antenna, NINA-B306, the Molex socket,
GCT USB, Coilcraft L301, Murata L100 and SW401. MAX is a generic maker model.
L100 uses a generic KiCad 2520 model; U100 and U104 use generic package models.
The USB body reserve stays 9.14 x 7.60 x 3.46 mm.
Keep maximum-size spaces separate from nominal models. Source and reuse
limits are in `pcb/research/3d-integration.md`. Some model reuse rights
are not cleared.

The rendered assembly and case height limit are both 16.1 mm.
Nominal model geometry is not a tolerance check.

The card and removal space checks have no conflicts. The loaded card seat
is still an assumption. Do not use the old 3 mm socket estimate or the old
allowance for parts below the card.

## Limits and verification

The model checks physical part intersections, battery body reserve, the SD card
service sweep, and the battery lead space. It reports RF spacing separately.

This layout does not meet the NINA 10 mm case/metal rule. The GNSS antenna
also differs from its reference board and has a 4.25 mm battery-reserve
projection overlap. The MCU and SD positions below the glass are a package
fit, not an RF result. Test both radios with the actual board and case.

Both case halves and both print poses pass the solid and mesh gates.
The case STEP files pass the written-file and reimport gate.
The populated PCB and case assembly STEP files reload with valid B-reps.
Their combined mesh gate fails, so they are not single printable solids.
Use the separate case STL files for print trials.

The detailed PCB clears both case halves, the glass, its supports, the battery,
the reserved SD card and its removal space. Separate fitted parts do not
intersect. The lead space is not a model of wire stiffness or a check of
the bend radius. Check the route with an unpowered sample.
See `model/build/checks.json`.

The native PCB substrate is 1.4942 mm thick in the current STEP export.
It is centred inside the nominal 1.6 mm PCB space without scaling.
The published stack values total 1.59468 mm, with mask above the copper.
Check finished-board thickness and tolerances before physical assembly.

Print files put the front outside face down and the rear floor down, with Z=0
at the bed. The source checks wall samples on the actual trimmed faces and
requires at least 0.80 mm of plastic. It uses `augura.wall_thickness_at` to
measure the complete solid interval. It rejects samples in openings.

The former rear ramp measured 0.7826 mm. The source guard rejected that case
before the geometry change. The current front and rear valid samples reach
the 0.80 mm target. A 10% reduction of the lap wall is also rejected.

The raw print report still has two false wall warnings:

- Front: the 0.50 mm reading starts at (-11.2,0,14.5), in air below the glass
  pocket. Plastic starts at Z=15.0 and ends at Z=16.1, so that wall is 1.10 mm.
- Rear: the reported 0.80 mm is below the exact 0.8 comparison only because
  of a numerical error smaller than 0.000001 mm.

The print check found a 0.045 mm step at the USB opening in the front
print pose. This is not a wall thickness. Check that the slicer keeps the
USB clearance. The front has 4.8 and 2.1 mm spans near the side key.
The rear has two 4.3 mm spans at the joint. Check the supports and remove
all material from the moving key and the joint. Measure the key gap on
each sample. Use the limits in [the model notes](model/README.md).
No case was printed or assembled.

Generated STEP, STL, views, source hashes, and check reports are in `model/build/`.
`assembly.step` is the fitted case assembly. `pcb.step` is the populated PCB.
Both stay in assembly position, as do `front.step` and `rear.step`.
`front.stl` and `rear.stl` use the print poses.

`rough-case.stl`, `rough-front.stl`, and `rough-rear.stl` keep the case before
these finish changes. Do not overwrite this fit-test set during refinement.
`rough-build.py` keeps its exact MCP source. `rough-print.json` records its
source hash and plate layout.
Use each set as a matched pair. Do not mix rough and refined halves.
