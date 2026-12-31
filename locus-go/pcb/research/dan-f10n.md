# DAN-F10N reference inputs

This is a historical record. DAN-F10N is no longer fitted. The sourcing
and stencil decisions below do not apply to the current MAX-F10S board.
Use [the current GNSS design](max-f10s-antenna.md) and
[current assembly process](jlc-smt-confirmation.md).

## Scope and source record

This note covers SparkFun GPS-28435. It is an input to a custom PCB and case. It is not a complete electrical design. It does not require the SparkFun board to be installed.

- [Maker product page](https://www.sparkfun.com/sparkfun-dualband-l1-l5-gnss-breakout-dan-f10n.html).
- [Pinned maker source](https://github.com/sparkfun/SparkFun_GNSS_DAN-F10N/tree/850ae4e4f6d49cda84fd2505fa41cba8318b526f).
- Commit: `850ae4e4f6d49cda84fd2505fa41cba8318b526f`, dated 2026-09-18.
- Hardware title: `v10`, dated `2025-02-28`.
- Retrieval date: 2026-11-05.
- [Source URLs, revisions, licenses, byte counts, and SHA256 values](../reference/dan-f10n/sources.json).

The reference directory contains exact upstream bytes. The native ZIP is also kept intact. Its three native members are extracted in `maker-zip/`. The pinned GitHub files are in `upstream/Hardware/`.

| Input | Local copy | Upstream source |
| --- | --- | --- |
| Maker native ZIP | [ZIP](../reference/dan-f10n/SparkFun_GNSS_DAN-F10N_KiCad_Files.zip) | [SparkFun CDN](https://cdn.sparkfun.com/assets/7/f/9/5/0/SparkFun_GNSS_DAN-F10N_KiCad_Files.zip) |
| Maker schematic | [PDF](../reference/dan-f10n/SparkFun_GNSS_DAN-F10N_Schematic.pdf) | [SparkFun CDN](https://cdn.sparkfun.com/assets/d/3/1/4/2/SparkFun_GNSS_DAN-F10N_Schematic.pdf) |
| Native schematic | [KiCad schematic](../reference/dan-f10n/upstream/Hardware/SparkFun_GNSS_DAN-F10N.kicad_sch) | Pinned maker source above |
| Native PCB | [KiCad PCB](../reference/dan-f10n/upstream/Hardware/SparkFun_GNSS_DAN-F10N.kicad_pcb) | Pinned maker source above |
| Native project | [KiCad project](../reference/dan-f10n/upstream/Hardware/SparkFun_GNSS_DAN-F10N.kicad_pro) | Pinned maker source above |
| Hardware license | [Exact license](../reference/dan-f10n/upstream/LICENSE.md) | [Pinned license](https://github.com/sparkfun/SparkFun_GNSS_DAN-F10N/blob/850ae4e4f6d49cda84fd2505fa41cba8318b526f/LICENSE.md) |
| Module data sheet | [R04 PDF](../reference/dan-f10n/DAN-F10N_DataSheet_UBXDOC-963802114-13074.pdf) | [u-blox](https://content.u-blox.com/sites/default/files/documents/DAN-F10N_DataSheet_UBXDOC-963802114-13074.pdf) |
| Module integration manual | [R02 PDF](../reference/dan-f10n/DAN-F10N_IntegrationManual_UBXDOC-963802114-13252.pdf) | [u-blox](https://content.u-blox.com/sites/default/files/documents/DAN-F10N_IntegrationManual_UBXDOC-963802114-13252.pdf) |
| Board dimensions | [Maker PDF](../reference/dan-f10n/upstream/docs/assets/board_files/dimensions.pdf) | Pinned maker source above |
| Maker circuit guide | [Exact guide source](../reference/dan-f10n/upstream/docs/hardware_overview.md) | [Published guide](https://docs.sparkfun.com/SparkFun_GNSS_DAN-F10N/hardware_overview/) |

The ZIP and pinned GitHub schematic and PCB are not byte-identical. This remains true after newline normalization. The ZIP uses `DAN-F10N:DAN-F10N` for the U6 footprint. GitHub uses `SparkFun-GNSS:u-blox_DAN-F10N`. Both have the same board edge coordinates and U6 position. The project files are byte-identical. Do not mix source sets without a KiCad review.

## License and BOM status

SparkFun declares its hardware under **CC BY-SA 4.0**. Its code uses MIT. The hardware is not MIT. Keep attribution, the license link, and a change notice with a derived PCB. Share hardware changes under the same license. See the [maker license](../reference/dan-f10n/upstream/LICENSE.md) and [license text](https://creativecommons.org/licenses/by-sa/4.0/legalcode).

The u-blox PDFs have a separate copyright notice. They are `C1-Public`, not CC BY-SA. Page 2 states the document use terms. Do not apply SparkFun's hardware license to these PDFs.

**No standalone maker procurement BOM was found.** The search covered:

- The product documentation and [maker resource list](../reference/dan-f10n/upstream/docs/resources.md).
- The [complete pinned repository tree](../reference/dan-f10n/upstream-tree.json).
- All three members of the native ZIP.
- The [GitHub releases list](../reference/dan-f10n/upstream-releases.json), which was empty at retrieval.

A [schematic-derived symbol inventory](../reference/dan-f10n/schematic-derived-parts.csv) is supplied. It has 52 non-power symbol rows. It is **not a maker procurement BOM**. It includes jumpers, holes, fiducials, and graphics. The schematic marks some of these as `in_bom`. The `PROD_ID` fields are SparkFun internal IDs. They do not give complete manufacturer ordering codes for all parts. Do not use the row count as a purchase quantity.

### Current order and supply check

Checked on 2026-11-11. The selected order code is `DAN-F10N-00B`; its full type number is `DAN-F10N-00B-00`. The [maker change notice UBXDOC-304424225-21037](https://content.u-blox.com/sites/default/files/documents/DAN-F10N-00B-SPG701_PCN_UBXDOC-304424225-21037.pdf), dated 2026-10-30, gives a last-time-buy date of 2027-01-31 and an estimated last shipment date of 2027-04-30.

The new `DAN-F10N-01B` uses SPG 7.01 firmware. The maker states that the electrical and physical design is unchanged, but the firmware functions change. The protection-level function is removed. Do not substitute the new order code without a firmware review.

JLC C48533589 names only `DAN-F10N`. Its public record does not confirm the selected suffix or a supply lead time. See `jlc-smt-confirmation.md` for the stock record and supplier questions. No source file or selected part was changed by this check.

The later [engineering decision](#later-engineering-decision---u201-type-and-assembly-supply) replaces the open supply questions as a design decision. The dated observations above are preserved.

## Package and case dimensions

Use the [u-blox data sheet, section 6, page 17](../reference/dan-f10n/DAN-F10N_DataSheet_UBXDOC-963802114-13074.pdf#page=17). This is R04, dated 27-Jun-2025. Figure 4 and Table 20 give the following limits.

| Item | Nominal | Maximum | Use |
| --- | --- | --- | --- |
| Module body, A | 20.0 x 20.0 mm | 20.2 x 20.2 mm | Do not use the nominal size as a hard case limit. |
| Module height, B | 11.6 mm | 12.40 mm | Measured over the complete module. |
| Residual side tab, K | 0.25 mm | 0.50 mm per side | Figure 4 shows tabs on two opposite sides. |
| Tab-inclusive envelope | Derived | 21.2 x 20.2 x 12.4 mm | `A + 2K` on the tabbed axis. Rotate the envelope with the module. |
| Conservative square body reserve | Derived | 21.2 x 21.2 mm | This also allows either in-plane orientation. |
| Module mass | 17.5 g | 18.5 g | Module only. |

The often quoted `20 x 20 x 8 mm` is the patch antenna size. It is not the full module height. See the [data sheet overview, page 4](../reference/dan-f10n/DAN-F10N_DataSheet_UBXDOC-963802114-13074.pdf#page=4).

The [integration manual, section 4.3, page 53](../reference/dan-f10n/DAN-F10N_IntegrationManual_UBXDOC-963802114-13252.pdf#page=53) requires at least **5 mm between the antenna and an enclosure or plastic cover**. Thus `12.4 + 5 = 17.4 mm` is a conservative minimum distance from the PCB mounting face to the inner front cover. Add solder stand-off, assembly tolerance, and the cover wall. PCB thickness and rear-side parts are additional. Keep the side walls clear of the antenna as well.

The 5 mm air space does not prove that every plastic, coating, or insert is RF-safe. Test the final closed case.

## RF ground, keepout, and placement

Use the [integration manual, sections 4.3 to 4.5, pages 53-57](../reference/dan-f10n/DAN-F10N_IntegrationManual_UBXDOC-963802114-13252.pdf#page=53). This is R02, dated 18-Jun-2025.

| Constraint | Primary-source requirement or recommendation |
| --- | --- |
| Preferred ground | A solid 70 x 70 mm ground plane or larger. Put the module in its middle. |
| Small-ground warning | A ground plane smaller than 40 x 40 mm significantly reduces performance. A smaller plane is not a guaranteed working minimum. |
| Component spacing | Keep components at least 10 mm from the antenna. Section 4.5 says not to place anything within 10 mm of each module edge. |
| Under the module | No signal trace below the module. Keep a solid ground reference. Tie ground regions with ground vias. |
| Signal layer changes | The layout text gives at least 20 mm from the module edge when a signal changes from the top layer to other layers. Review this routing rule with the complete board layout. |
| Ground continuity | Holes, traces, and gaps can change the antenna pattern. Board area alone is not sufficient. |
| Other radios | Increase antenna separation as much as possible. Keep Wi-Fi and Bluetooth noise away from GNSS. |
| Heat | Keep heat sources and rapid temperature changes away from the module and its TCXO. |
| Human body | Put the ground plane between the body and the antenna. Body tissue can detune the antenna and reduce efficiency. |

[Data sheet section 1.6, page 7](../reference/dan-f10n/DAN-F10N_DataSheet_UBXDOC-963802114-13074.pdf#page=7) also states that the application PCB is part of the antenna. Gain and efficiency can fall on a smaller ground plane.

For rough placement, a `41.2 x 41.2 mm` square reserve is conservative. It uses the `21.2 mm` square envelope and a `10 mm` margin on each side. This is a component spacing reserve. It is **not a copper keepout**. Ground copper is required in this region. The manual does not state a 40 mm minimum PCB specification with a performance guarantee.

### What the compact Locus board can meet

[INFERENCE] A roughly 65 mm wide case can contain a 40 mm wide ground region. The custom PCB must still provide its full depth and continuity. The PCB, not the outer case, must supply that ground area.

[INFERENCE] A board inside that case cannot provide the preferred 70 x 70 mm square ground plane. More board length does not make a narrow ground plane equal to the tested square plane. Do not claim the published antenna gain for that layout.

[INFERENCE] A centered module needs at least about 20 mm from its center to each edge of a 40 mm square ground region. It needs 35 mm for the preferred 70 mm square. The front-top requirement can refer to the top zone of the product. It must not force the module against the PCB top edge. An edge-mounted module conflicts with the preferred centered layout.

[INFERENCE] The display, FPC, MCU, microSD socket, and metal inserts must stay outside the planned GNSS component reserve. The front head can provide the 17.4 mm cover distance without adding that depth to the full body. Put the rear battery below this head region. These are rough placement constraints, not measured RF results.

The compact plan can meet the body envelope, cover distance, and 10 mm spacing. It can reserve at least a 40 mm square ground region. It cannot meet the 70 mm square preferred plane at this width. A closed-case RF measurement remains necessary.

## What the native SparkFun PCB provides

The [native PCB](../reference/dan-f10n/upstream/Hardware/SparkFun_GNSS_DAN-F10N.kicad_pcb) is a four-layer, 1.6 mm board. Its `Edge.Cuts` rectangle runs from `(135.255, 76.835)` to `(175.895, 117.475)` mm. The exact outline is **40.64 x 40.64 mm**.

U6 is at `(155.575, 97.155)` mm on `B.Cu`. It is centered on the board. The support circuits are on `F.Cu`. This is a useful circuit reference. It does not prove that a new crowded layout has equivalent RF performance.

The U6 courtyard is only **20.5 x 20.5 mm**, from local coordinates `-10.25` to `10.25` mm. It is not the 10 mm RF spacing rule. It is also smaller than the tab-inclusive maximum on the tabbed axis. Do not use this courtyard as the case envelope or the RF reserve.

The source PCB has no 10 mm component-exclusion zone around U6. Its explicit small `F.Cu` copper keepout is near the U.FL connector. That zone is not a GNSS antenna keepout.

The [schematic PDF](../reference/dan-f10n/SparkFun_GNSS_DAN-F10N_Schematic.pdf) gives USB and RF impedance notes. The PDF notes use a 0.2104 mm outer-to-inner dielectric. The PCB stackup record uses 0.1 mm outer prepreg. Do not copy the trace widths as validated impedance values for a new stackup. This source discrepancy needs a layout and fabrication review.

The native PCB also refers to external SparkFun 3D model paths. Those paths are not embedded models. Use the u-blox maximum dimensions for the case reserve.

## Circuits to assess for a custom PCB

The [maker schematic](../reference/dan-f10n/SparkFun_GNSS_DAN-F10N_Schematic.pdf) has seven circuit groups. The [maker guide](../reference/dan-f10n/upstream/docs/hardware_overview.md) explains the USB bridge, headers, LEDs, and jumpers.

DAN-F10N has **UART only**, not native USB. See [data sheet section 5, page 16](../reference/dan-f10n/DAN-F10N_DataSheet_UBXDOC-963802114-13074.pdf#page=16). The SparkFun USB path uses a CH340C bridge. If NINA provides the product USB port, its firmware can pass GNSS data and commands over UART. That host path must also support required receiver configuration and firmware update work.

The items below are candidates only. **No omission choice is made here.**

| Circuit | Source parts | Condition for omission or replacement |
| --- | --- | --- |
| Dedicated GNSS USB-UART bridge | U4 CH340C, C10, JP9, JP10, R3 | NINA is the only host for the GNSS UART and provides all required USB access. R3 is the bridge-side contention resistor. It is not a required part of every UART link. |
| Dedicated GNSS USB receptacle | J1, U1 USB ESD array, R1 and R2 CC resistors, F1, JP7 shield jumper | There is only one product USB port, on the NINA side. The shared USB port still needs its own correct CC, ESD, shield, and power design. Do not remove those functions from the product. |
| Breakout input and local LDO | D2, D3, JP11, U3 RT9080-3.3, R12, C7, C14, C15, C16, C17 | A shared rail supplies the required clean voltage and startup current. Preserve necessary local module bypass capacitors. Do not discard all capacitors merely because the LDO is removed. |
| External UART and control headers | J2 BlueSMiRF header and J5 PTH header | Internal PCB traces connect these signals. Keep useful reset, safeboot, and test access in another form. |
| Power and PPS lights | D1, R4, JP2; D6, R5, JP3 | The product does not need these local lights. This is a separate power and diagnostic choice. It is not a result of using NINA USB. |
| Separate backup cell | BT1 ML414H, D5, R7, C9 | A separate decision covers backup time and power. A suitable always-on backup supply can replace this circuit. USB sharing alone is not a reason to remove it. |
| External active antenna option | J4 U.FL, D4, L1, R6, C1, C2, JP1 | The design uses only the integrated patch. Keep the internal antenna selected. This is an RF feature choice, not a USB choice. |

Do not remove the module ground pads or ground plane to save space. Reserved module pads must remain unconnected as specified by u-blox. Leave unused controls in their specified states. See the [pin table in the integration manual, pages 8-9](../reference/dan-f10n/DAN-F10N_IntegrationManual_UBXDOC-963802114-13252.pdf#page=8).

## Electrical limits that affect integration

- VCC operating range: **2.7 to 3.6 V**. V_BCKP operating range: **1.65 to 3.6 V**. A normal Li-ion cell must not connect directly to either pin. See [data sheet page 13](../reference/dan-f10n/DAN-F10N_DataSheet_UBXDOC-963802114-13074.pdf#page=13).
- The supply must deliver up to **100 mA at startup**. Typical default acquisition and tracking currents at 3.0 V are 26 mA and 21 mA. See [data sheet page 14](../reference/dan-f10n/DAN-F10N_DataSheet_UBXDOC-963802114-13074.pdf#page=14).
- Do not add more than **0.2 ohm series resistance** in VCC. Leave V_BCKP open if hardware backup is not used. See [integration manual page 50](../reference/dan-f10n/DAN-F10N_IntegrationManual_UBXDOC-963802114-13252.pdf#page=50).
- Do not drive I/O when the module is in hardware backup with VCC at 0 V. See [data sheet page 12](../reference/dan-f10n/DAN-F10N_DataSheet_UBXDOC-963802114-13074.pdf#page=12). Shared MCU and GNSS power control must account for this limit.
- Keep a host path for GNSS firmware updates. See [integration manual section 3.14, page 49](../reference/dan-f10n/DAN-F10N_IntegrationManual_UBXDOC-963802114-13252.pdf#page=49).

## Work limit

The schematic, native design, license, source hashes, package limits, and RF constraints were inspected. The symbol inventory was extracted from the pinned schematic. No custom electrical design was completed. No build, lint, tests, or formatter was run.

## Locus native GNSS circuit - 2026-11-06

This section records the custom GNSS sheet. It changes the earlier circuit
choices in this note. It does not change the saved reference files, the case,
the PCB outline, the fixed part positions, or the holes.

### Native files and source

- [GNSS sheet](../kicad/gnss.kicad_sch), with U201, C201-C203, R201, and TP201-TP206.
- [Module symbol](../kicad/Locus-GNSS.kicad_sym), `Locus-GNSS:DAN-F10N`.
- [Module footprint](../kicad/Locus-GNSS.pretty/DAN-F10N.kicad_mod),
  `Locus-GNSS:DAN-F10N`.

The circuit uses the pinned SparkFun v10 schematic, not the ZIP variant.
The source is commit `850ae4e4f6d49cda84fd2505fa41cba8318b526f`,
dated 2026-09-18. The source sheet is dated 2025-02-28. C201-C203 keep the
10 uF, 100 nF, and 33 pF values of maker C15-C17 on the 3.3 V rail.
The custom sheet keeps these capacitors at the module supply. It does not use
the maker input regulator or its input capacitor. See the
[native source schematic](../reference/dan-f10n/upstream/Hardware/SparkFun_GNSS_DAN-F10N.kicad_sch)
and [source PDF](../reference/dan-f10n/SparkFun_GNSS_DAN-F10N_Schematic.pdf).

The module pin numbers use the [data sheet R04, pages 10-11](../reference/dan-f10n/DAN-F10N_DataSheet_UBXDOC-963802114-13074.pdf#page=10)
and the [integration manual R02, pages 8-9](../reference/dan-f10n/DAN-F10N_IntegrationManual_UBXDOC-963802114-13252.pdf#page=8).
The ordering code is `DAN-F10N-00B`; see data sheet page 21.
The new symbol has a larger body, visible reserved pins, and a power-output
type on VCC_RF. The ground pins share one endpoint, as in the maker symbol.
Their electrical type remains power input. No ERC exclusion is added.

SparkFun Electronics is the source hardware author. This derived hardware
uses [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/).
The sheet and custom libraries keep source, license, and change notices.
The u-blox document terms remain separate.

### Pin and net contract

Directions in this table are relative to the GNSS sheet.

| Sheet port or local net | Direction | Module pad | Connection |
| --- | --- | --- | --- |
| `3V3_PERIPH` | Power input | 52, 53 | Switched 3.3 V supply and C201-C203. |
| `GND` | Power input | Ground pads listed below | Common ground and the antenna ground plane. |
| `GNSS_RX` | Input | 9, RXD | MCU UART TX; TP204. |
| `GNSS_TX` | Output | 10, TXD | MCU UART RX; TP205. |
| `GNSS_PPS` | Output | 20, TIMEPULSE | MCU input with no startup pull-down; TP203. |
| `GNSS_RESET_N` | Input | 16, RESET_N | MCU open-drain output; TP201. |
| `GNSS_SAFEBOOT_N` | Local only | 18, SAFEBOOT_N | R201, 10 kohm, to `3V3_PERIPH`; TP202. |
| `GND` | Local antenna selection | 32, ANT_CTRL | Hard ground selects the integrated antenna. |

The module ground pads are 1-8, 13-15, 19, 21-23, 26-30, 33, 35, 37-38,
40-44, 47-51, 54, and 56. The maker assigns number 57 to all 44 inner ground
lands. All these lands connect to `GND`. TP206 is a ground test pad.
The module has 56 edge pads; 57 is the maker ground-land group, not an extra
signal pin in the u-blox pin table.

The sheet marks each unused pad with a no-connect symbol: V_BCKP 55,
EXTINT 17, VCC_RF 31, EXT_RF_IN 34, LNA_EN 39, and reserved pads 11, 12,
24, 25, 36, 45, and 46.

### Selected circuit and changes

Only the integrated patch antenna is used. `ANT_OFF` is a maker net name,
not a module pin name. It connects to module ANT_CTRL pad 32. A low level
selects the integrated antenna; a high level selects the external antenna.
The custom circuit connects pad 32 directly to ground. It has no antenna
selection jumper, U.FL connector, RF feed inductor, RF ESD diode, or active
antenna supply. EXT_RF_IN pad 34 stays open. VCC_RF pad 31 and LNA_EN pad 39
stay open. See the data sheet pin table and
[manual section 4.4.2, page 55](../reference/dan-f10n/DAN-F10N_IntegrationManual_UBXDOC-963802114-13252.pdf#page=55).

V_BCKP pad 55 stays open. The manual permits this when hardware backup is
not used. No LiPo, separate backup cell, or charge path connects to it.
Time and orbit data in battery-backed RAM do not survive loss of VCC.
The host can use the manual's save-on-shutdown procedure when required.
See [manual pages 48-50](../reference/dan-f10n/DAN-F10N_IntegrationManual_UBXDOC-963802114-13252.pdf#page=48).

The circuit has no USB bridge, GNSS USB connector, header, LED, local LDO,
or input diode. The MCU UART path replaces the maker USB-UART path.
The host must support GNSS configuration and firmware updates. TP204 and
TP205 also give direct UART access when the MCU UART pins are released.
Service equipment must use 3.3 V logic and must not drive the module when
`3V3_PERIPH` is off.

RESET_N has the module's internal pull-up. The custom sheet adds no reset
capacitor and no pull-up to an always-on rail. Hold RESET_N low for at least
1 ms to reset the module. Use open-drain control. See the
[maker guide](../reference/dan-f10n/upstream/docs/hardware_overview.md)
and data sheet pages 10 and 14.

R201 is a Locus addition. It pulls SAFEBOOT_N up to the switched rail.
It does not connect SAFEBOOT_N to the MCU. TP202 gives recovery access.
Hold this pad low before startup to select safeboot. The maker guide and
data sheet page 11 state that SAFEBOOT_N and TIMEPULSE share an internal
1 kohm resistor. Thus the MCU PPS input and service probes must not pull
either signal low at startup. R201 is not copied from a maker pull-up.

### Power and layout constraints

The parent supply must hold VCC between 2.7 and 3.6 V and supply up to
100 mA at startup. Keep the complete VCC path resistance, including the
gate and routing, at or below 0.2 ohm. Check the VCC ramp limits in the
data sheet, page 13. C201 is 10 uF, 10 V, X5R, 20%; C202 is 100 nF, 16 V,
X7R, 10%; C203 is 33 pF, 50 V, C0G, 5%. All use a real 0603 footprint.
The selected production capacitor must keep adequate effective capacitance
at 3.3 V. The listed values and ratings are circuit requirements, not a
complete procurement BOM.

Before the supply gate turns off, firmware must set all MCU GNSS pins to
high impedance and remove all pull-ups. The reset output must also be
released. Do not feed the switched module through a signal pin.
Apply this rule during MCU startup, reset, service, and firmware update,
not only during normal sleep. The sheet contains no always-on I/O pull-up.
See the [data sheet, page 12](../reference/dan-f10n/DAN-F10N_DataSheet_UBXDOC-963802114-13074.pdf#page=12).

The footprint comes from U6 in the pinned
[maker PCB](../reference/dan-f10n/upstream/Hardware/SparkFun_GNSS_DAN-F10N.kicad_pcb).
It is a front-side library copy of that back-side placement. Local Y
coordinates and pad angles are reflected, and B layers become F layers.
Pad numbers, copper sizes, positions, and paste reductions are kept.
The copy removes board nets, source instance paths, UUIDs, and the unavailable
SparkFun 3D model path. There is no replacement 3D model.
The 56 edge lands and 44 inner ground lands remain. The inner lands all
use pad number 57, as in the maker source.

The 20.5 mm maker courtyard is kept. It is not the 21.2 mm maximum
tab-inclusive case envelope and is not an RF spacing rule. The maker paste
reductions also remain process inputs, not an approved stencil design.
Compare them with the [manual footprint and paste drawings, pages 58-59](../reference/dan-f10n/DAN-F10N_IntegrationManual_UBXDOC-963802114-13252.pdf#page=58)
before manufacture.

Keep the ground plane below the module solid. Connect every ground land
and tie ground regions with vias. Do not route signals below the module.
The fixed compact layout still does not meet the preferred 70 x 70 mm
ground-plane and all 10 mm component-spacing guidance. The 20 mm signal
layer-change rule also needs a routing review. No case, hole, or fixed
placement change is made by this sheet. RF performance needs a board and
case test.

### Integration and check limit

The sheet has six hierarchical ports and no global signal label.
The project instance path is
`/a036590f-0783-4f11-8f36-130595fd7e73/220b71de-fbac-4cd3-b3b4-1a1c1637080b`.
The parent must register `Locus-GNSS.kicad_sym` and `Locus-GNSS.pretty`
in the project library tables.

The native sheet and libraries use the source files above. Whole-project
KiCad load, netlist, page review and ERC are complete. See `../../DESIGN.md`,
Schematic checks. No physical GNSS or RF result is claimed.

## Later engineering decision - U201 type and assembly supply

Keep U201 as `DAN-F10N-00B`. Do not change its native Value, MPN, symbol,
footprint, pads, circuit, position or case space. The exact required type is
`DAN-F10N-00B-00`, with the documented EXT SPG 6.00 baseline. This is a
selected part, not a request for the supplier to choose a variant.

### Exact identity and variant choice

| Field | Decision | Confidence |
| --- | --- | --- |
| Maker ordering code and native MPN | `DAN-F10N-00B` | High |
| Required full type number | `DAN-F10N-00B-00` | High |
| Firmware baseline | EXT SPG 6.00; no SPG 7.01 substitution in this build | High |
| JLC public code | `C48533589`, retained only as a consignment reference, not proof of an exact purchasable variant | Medium for the route; low for exact inventory identity |
| Preferred supply method | Exact-MPN distributor procurement through JLC Global Sourcing into the private parts library | Medium; no private quote or warehouse allocation exists |
| Fallback supply method | Customer-supplied exact parts through JLC's published consignment process | Medium; shipment and material acceptance remain order-specific |

The [maker initial-production notice UBXDOC-304424225-20037](https://content.u-blox.com/sites/default/files/documents/DAN-F10N-IP_IN_UBXDOC-304424225-20037.pdf)
maps the ordering code to that full type and firmware. Unlike a shortened
`DAN-F10N` catalogue entry, `DAN-F10N-00B` is the complete maker order code.
The native Value and MPN already use it, so no naming correction is needed.

The [SPG 7.01 PCN](https://content.u-blox.com/sites/default/files/documents/DAN-F10N-00B-SPG701_PCN_UBXDOC-304424225-21037.pdf)
establishes hardware compatibility of `DAN-F10N-01B`, but not identical
runtime behaviour. It adds position and power-saving changes and removes
protection level. There is no implemented Locus host firmware to establish
that those changes meet the application requirements. The PCN puts samples
and initial production at the end of November 2026. This review found no
better verified stocked route for -01B. Do not change the selected type
merely because the older part has a stock gap.

Keep the maker's 2027-01-31 last-time-buy limit in the supply plan. Its
2027-04-30 last shipment date is an estimate, not a delivery promise. The
PCN permits updating an old module to SPG 7.01; that is a later firmware
choice, not a reason to change this BOM or claim software compatibility now.

### Public supply evidence and chosen route

- The [JLC C48533589 detail record](https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C48533589)
  returns the model `DAN-F10N`, `stockCount=0`, `canPresaleNumber=0`,
  `isBuyComponent=1` and `allowPostFlag=true`. Its internal name says
  mailing only. Those fields support a consignment route, not an exact
  suffix, reserved quantity or delivery date. Do not use its generic name
  or nominal purchase flag to authorize substitution.
- [DigiKey UK](https://www.digikey.co.uk/en/products/detail/u-blox/DAN-F10N-00B/26742036)
  identifies the exact maker order code and distributor code
  `672-DAN-F10N-00B-ND`, supplied as bulk. The direct page read reports zero
  in stock, 103 past due against 2026-11-06, and 47 expected on 2026-12-22.
  It also lists a 20-week standard lead time. These conflicting timing
  fields are supply estimates, not a commitment. They must not be turned
  into an assembly date.
- Select exact-MPN procurement through [JLC Global Sourcing](https://jlcpcb.com/help/article/how-to-use-jlcpcb-global-sourcing-parts-service).
  Use `DAN-F10N-00B` and the full type above, not the shortened C48533589
  name. JLC publishes distributor sourcing and private inventory storage,
  but the exact private quote was not checked without signing in. Parts
  become usable for assembly only after arrival at the JLC warehouse.
- If that sourcing channel cannot obtain the exact part, use distributor
  supply followed by [customer consignment](https://jlcpcb.com/help/article/how-to-consign-parts-to-jlcpcb).
  JLC publishes a Mainland China route and a separate overseas route via
  its assigned Hong Kong address. The overseas route requires shipment
  review, customs data and charges before dispatch. This review selects
  the route but does not claim an accepted shipment.
- The [consignment terms](https://jlcpcb.com/help/article/consignment-part-terms-conditions)
  accept loose parts with extra handling and require assembly attrition.
  They also exclude some materials, including items in the ECCN catalogue.
  The public `allowPostFlag` is therefore not unconditional acceptance.
  Use genuine, traceable modules in suitable ESD and moisture packaging.
- [JLC preorder](https://jlcpcb.com/help/article/how-to-build-your-own-parts-library-in-jlcpcb)
  is a published option for non-stock extended parts, but it does not
  resolve C48533589's missing suffix. Do not treat a generic preorder as
  supply of the selected type.

The module supply decision is closed: keep the exact old type and use the
published distributor/private-library route. The bounded residual risk is
availability of enough exact parts, including attrition, before the
last-time-buy limit and completion of the selected JLC intake process.
No exact JLC-stocked DAN source or guaranteed delivery date was established.
This is a supply condition, not an electrical defect or a reason to alter
the PCB. Do not promise a build date until the exact inventory exists.

### Package and process limits retained

The selected part keeps the 20 x 20 mm nominal module body, 56 edge pads,
and the existing 44 inner ground lands grouped as pad 57 in the local
footprint. The full maximum case envelope remains the one recorded above.
Keep RXD 9, TXD 10, RESET_N 16, SAFEBOOT_N 18, TIMEPULSE 20, ANT_CTRL 32,
and VCC 52/53 unchanged. No land or pin change follows from this decision.

The [integration manual R02, pages 58-59 and 61-63](https://content.u-blox.com/sites/default/files/documents/DAN-F10N_IntegrationManual_UBXDOC-963802114-13252.pdf#page=58)
recommends a 0.130 mm stencil, with paste geometry adapted to the process.
It requires alignment to the copper pins, not the module edge.
Place DAN for one final upright reflow. The selected shared stencil is
0.12 mm; see `jlc-smt-confirmation.md` for the calculation and reflow limits.
The existing DAN paste pattern is unchanged.

The exact order code, type and sourcing fields are now applied in the native
schematic and PCB. ERC and DRC pass. The current assembly report records the
exports and pin/net checks. No account was used, supplier contacted, part ordered
or file uploaded. No reference or case file was changed. Physical tests are not done.
