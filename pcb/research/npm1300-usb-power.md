# nPM1300 USB power behavior and design gates

## Result

This note separates manufacturer-documented behavior from project decisions and bench validation.

- Keep `VBUSINILIMSTARTUP` at encoding `1` for a USB-compliant 100 mA startup and reconnect state. After CC detection settles, classify the source, write the authorized value to `VBUSINILIM0`, and trigger `TASKUPDATEILIMSW`. Re-run this policy after every cable reconnection.
- CC status does not change the nPM1300 limit automatically. Use 100 mA for no connection, an invalid dual-CC state, or `DEFAULTUSB`. Use encoding `15` for a valid 1.5 A or 3 A Type-C advertisement, which caps the input at the nPM1300 maximum of 1500 mA. This firmware has no USB enumeration service, so it never selects 500 mA from `DEFAULTUSB`.
- Configure GPIO1 as a push-pull output with both internal pulls disabled. Hold it low throughout initialization and do not drive it high until the controlled load may be enabled.
- Do not reroute nPM1300 `VBUSOUT` to nRF52840 `VBUS` with the present parts. The nPM1300 specifies `RVBUSOUT = 7.5 ohm` typical, while the nRF52840 permits at most 6 ohm total VBUS source resistance, including the cable, when VDDH is not connected to VBUS. The typical PMIC switch resistance alone exceeds the nRF maximum and has no published maximum bound.
- Keep nRF52840 VDD and VDDH on V3V3. Its USB `VBUS` pin is a separate supply for the USB PHY regulator; it does not replace the main VDD/VDDH supply.
- D20, the ST ESDA7P60-1U1M, is a transient suppressor only. It does not negotiate USB current, regulate or disconnect VBUS, block reverse voltage, or prove that nRF52840 VBUS remains inside its operating or absolute-maximum limits.

No hardware is approved by this source review alone. The validation gates below remain mandatory.

## Source revisions and citation limits

- Nordic nPM1300 Product Specification: v1.3, March 2026, per its `Revision history` page.
- Nordic nRF52840 Product Specification: v1.11, October 2024, per its `Revision history` page.
- ST ESDAxxPxxx-1U1M datasheet: DS14419 Rev 4, March 2025.

Nordic serves the current specifications as unpaginated HTML. Its legacy PDF client is decommissioned and the current PDF attachment was not accessible during this review. Nordic citations therefore name the exact HTML chapter, section, table, register, and field instead of a page number. ST publishes a stable PDF, so its page numbers are included.

## Documented nPM1300 behavior

### VBUS input-current registers

The nPM1300 Product Specification v1.3, `SYSREG - System regulator`, `VBUSIN` register map, documents base address `0x00000200` and these byte offsets:

| Register | Absolute address | Access and reset | Relevant encoding |
| --- | ---: | --- | --- |
| `TASKUPDATEILIMSW` | `0x0200` | Write-only, reset `0x00` | bit 0 `TASKUPDATEILIM`: `0` = `NOEFFECT`; `1` = `SELVBUSILIM0` |
| `VBUSINILIM0` | `0x0201` | Read/write, reset `0x01` | bits 3:0 select the host-programmed limit |
| `VBUSINILIMSTARTUP` | `0x0202` | Read/write, reset `0x01` | bits 3:0 select the startup/default limit |
| `USBCDETECTSTATUS` | `0x0205` | Read-only, reset `0x00` | bits 1:0 are `VBUSINCC1CMP`; bits 3:2 are `VBUSINCC2CMP` |
| `VBUSINSTATUS` | `0x0207` | Read-only, reset `0x00` | bit 0 VBUS present, bit 1 current limit active, bit 5 VBUSOUT active |

`VBUSINILIM0` and `VBUSINILIMSTARTUP` use the same full encoding:

| Value | Limit | Value | Limit |
| ---: | ---: | ---: | ---: |
| `0` | 500 mA (`500MA0`) | `8` | 800 mA |
| `1` | 100 mA | `9` | 900 mA |
| `2` | 200 mA | `10` | 1000 mA |
| `3` | 300 mA | `11` | 1100 mA |
| `4` | 400 mA | `12` | 1200 mA |
| `5` | 500 mA | `13` | 1300 mA |
| `6` | 600 mA | `14` | 1400 mA |
| `7` | 700 mA | `15` | 1500 mA |

Encoding `0` is a second 500 mA code, not 0 mA. Code that assumes a linear `value * 100 mA` mapping is wrong.

Writing `VBUSINILIM0` does not make it active. `TASKUPDATEILIMSW.TASKUPDATEILIM = SELVBUSILIM0 (1)` switches the active selector from `VBUSINILIMSTARTUP` to `VBUSINILIM0`. The task definition explicitly says that VBUS removal switches back to `VBUSINILIMSTARTUP`.

The documented default is 100 mA. The `SYSREG electrical specification`, Table 1, specifies `IBUS100MA` as 95 mA maximum and `IBUS500MA` as 495 mA maximum. Its footnote states that these limits include internal nPM1300 consumption and current flowing through VBUSOUT. A nominal 100 mA USB policy therefore does not make 100 mA available to the application load.

### Required startup and reconnect sequence

The project keeps the reset and reconnect limit at 100 mA, then applies a higher active limit only for a valid Type-C high-current advertisement. The deterministic initialization sequence is:

1. Hold PMIC GPIO1 low so `VPERIPH` remains disabled.
2. Write and verify `VBUSINILIMSTARTUP = 0x01` at `0x0202`.
3. Allow the hardware CC comparator to settle. Its documented `tRDDEB` is 15 ms typical. The firmware waits 20 ms, but this is a project margin rather than a guaranteed maximum.
4. Read `VBUSINSTATUS` at `0x0207`, read `USBCDETECTSTATUS` at `0x0205`, then read `VBUSINSTATUS` again. Require VBUS present in both status reads and exactly one active CC field before permitting a higher limit.
5. Select `VBUSINILIM0 = 0x01` when either presence check fails, for no connection, for `DEFAULTUSB`, or for an invalid state. Select `VBUSINILIM0 = 0x0f` only for a valid `1A5HIGHPOWER` or `3AHIGHPOWER` advertisement.
6. Read back `VBUSINILIM0`, then write `TASKUPDATEILIMSW = 0x01` at `0x0200`. The task is write-only and cannot be verified by readback.
7. Complete PMIC setup and loaded VSYS checks before driving GPIO1 high.

On cable removal, the PMIC automatically selects `VBUSINILIMSTARTUP`. On a PMIC reset, both limit registers reset to `0x01` and the task resets to no effect. On MCU-only reset, do not assume which slot an earlier firmware image selected; run the sequence again. The firmware also checks VBUS presence around the CC read and triggers the task every second, even when the detected class is unchanged. This prevents stale CC status from authorizing higher current without VBUS and recovers a same-capability disconnect and reconnect that occurs between service ticks.

Nordic's 28 January 2026 FAQ, `Hardware design`, question `What is the default USB current limit, and how can it be controlled with CC pins?`, confirms that the default is 100 mA, a startup load above 100 mA can prevent startup with a depleted battery, and only critical loads should start before software raises the limit. The higher project setting is therefore limited to a valid 1.5 A or 3 A advertisement. `DEFAULTUSB` remains at 100 mA because it does not distinguish pre-enumeration 100 mA from an authorized 500 mA state.

### CC status is not an automatic current grant

The nPM1300 performs CC detection automatically when VBUS is present. The Product Specification states that only the CC line selected by cable orientation reports the source; the other remains at 0. Comparator results are debounced by `tRDDEB`, 15 ms typical. `USBCDETECTSTATUS` encodes each two-bit comparator field as:

| Value | Field name | Meaning |
| ---: | --- | --- |
| `0` | `NOCONNECTION` | no connection |
| `1` | `DEFAULTUSB` | default USB 100/500 mA |
| `2` | `1A5HIGHPOWER` | 1.5 A advertisement |
| `3` | `3AHIGHPOWER` | 3 A advertisement |

The Nordic FAQ explicitly says CC detection does not automatically change `VBUSINLIM`; host software must read the status and write the current limit. `DEFAULTUSB` does not distinguish a 100 mA pre-enumeration allowance from 500 mA, so the project keeps that state at code `1`. A valid high-current Type-C advertisement permits code `15`, capped at the nPM1300 maximum of 1500 mA.

The firmware requires VBUS present before and after the CC read and exactly one connected CC orientation. Missing VBUS or both fields active fails closed to 100 mA. It re-runs the policy after every reconnect because removal returns to the startup slot.

### GPIO1 push-pull, no-pull configuration

The nPM1300 Product Specification v1.3, `GPIO - General purpose input/output`, documents GPIOS base address `0x00000600`. GPIO1 uses:

| Register | Absolute address | Reset | Required value |
| --- | ---: | ---: | ---: |
| `GPIOMODE[1]` | `0x0601` | `0x00` input | `0x09` = `GPOLOGIC0`; `0x08` = `GPOLOGIC1` |
| `GPIODRIVE[1]` | `0x0606` | `0x00` | `0` = 1 mA; `1` = 6 mA |
| `GPIOPUEN[1]` | `0x060B` | `0x00` | `0` = pull-up disabled |
| `GPIOPDEN[1]` | `0x0610` | `0x01` | `0` = pull-down disabled |
| `GPIOOPENDRAIN[1]` | `0x0615` | `0x00` | `0` = open-drain disabled, therefore push-pull |
| `GPIOSTATUS` | `0x061E` | `0x00` | GPIO1 level is read in bit 1 |

The documented reset state is input with a weak pull-down; Table 1, `GPIO electrical specification`, gives the weak pull resistance as 500 kohm nominal. The `Output` section requires host software to disable any pull-up or pull-down when a GPIO is used as an output. Clearing only `GPIOOPENDRAIN[1]` is insufficient because the reset pull-down remains enabled until `GPIOPDEN[1]` is cleared.

Nordic does not document an atomic multi-register update or mandate a write order. The project safety sequence is therefore:

1. While the reset pull-down keeps the load disabled, write `GPIOMODE[1] = 0x09` to establish an actively driven low state.
2. Write `GPIOPUEN[1] = 0`, `GPIOPDEN[1] = 0`, and `GPIOOPENDRAIN[1] = 0`.
3. Leave `GPIODRIVE[1] = 0` for the default 1 mA drive unless the load calculation requires the documented 6 mA setting.
4. Only after the controlled rail may be enabled, write `GPIOMODE[1] = 0x08`. Return low with `0x09`.

An interim output-low plus pull-down is electrically non-conflicting. The required steady state is push-pull with both pulls disabled. Because the specification warns that events can occur when GPIO configuration changes on the fly and gives no glitch timing guarantee, the absence of an unintended high pulse is a bench requirement, not a source-proven property.

### VBUSOUT behavior and limits

The Product Specification v1.3, `SYSREG - System regulator`, sections `VBUS overvoltage protection`, `USB2.0 Selective Suspend`, `VBUSOUT`, and `SYSREG electrical specification`, Table 1, documents:

- VBUSOUT is supplied when VBUS is present and exceeds VBAT by `VBUSVALID`.
- `VBUSVALIDR` is 210 mV typical and `VBUSVALIDF` is 160 mV typical.
- The nPM1300 disconnects SYSREG for VBUS overvoltage or undervoltage. `VBUSOVP` is 5.5 V typical and `VBUSMIN` is 3.6 V typical with VBAT present.
- VBUSOUT remains active during nPM1300 USB selective suspend, while VBUS is disconnected from VSYS.
- `RVBUSOUT`, the VBUSOUT switch on-resistance at VBUS = 5.0 V, is 7.5 ohm typical. No minimum or maximum is specified.
- `RPDVBUSOUT`, the discharge resistance after VBUS disconnects, is 35 kohm typical. This is not the series resistance while VBUSOUT is active.
- `ISUSP` is 1.8 mA typical and excludes VBUSOUT current. Nordic requires the combined nPM1300 and VBUSOUT load current to meet the applicable USB suspend allowance.
- VBUSOUT requires decoupling. Nordic's `nPM1300 and nPM1304 Hardware Design Guidelines`, section `VBUSOUT capacitor`, requires a nominal 1 uF capacitor even when VBUSOUT is unused, with voltage rating above maximum VSYS and at least 6.3 V recommended.

Nordic describes VBUSOUT as providing overvoltage and undervoltage protection for connection to an nRF device, but immediately requires the designer to verify the nRF voltage because of `RVBUSOUT`. The application-circuit figure is an example topology, not a waiver of the receiving device's limits.

## nRF52840 compatibility decision

The nRF52840 Product Specification v1.11, `POWER - Power supply`, section `USB supply`, states that VBUS powers a dedicated internal regulator for the 3.3 V USB signaling interface. The rest of USBD uses the main supply, so VBUS and either VDD or VDDH are required. Keeping VDD and VDDH tied to V3V3 selects normal-voltage mode and is the correct independent main supply arrangement.

The same specification gives these receiving-side limits:

- `Recommended operating conditions`, Table 1: VBUS is 4.35 V minimum, 5.0 V nominal, and 5.5 V maximum.
- `Absolute maximum ratings`, Table 1: VBUS is -0.3 V minimum and 5.8 V maximum. Absolute maximum is a damage limit, not an operating target.
- `POWER - Power supply`, `USB regulator specifications`: `RSOURCE,VBUS` is 6 ohm maximum total source resistance, including the USB cable, when VDDH is not connected to VBUS. The alternate `RSOURCE,VBUSVDDH` limit is 3.8 ohm when VDDH is connected to VBUS and does not apply to the V3V3 arrangement.
- `USBD running`: `IUSB,ACTIVE,VBUS` is 2.4 mA typical and `IUSB,SUSPEND,VBUS` is 262 uA typical. These rows publish no minimum or maximum.

At the typical active USB current, the typical nPM1300 VBUSOUT drop would be only `2.4 mA * 7.5 ohm = 18 mV`. That favorable typical voltage-drop calculation does not override the explicit source-resistance maximum. The 7.5 ohm typical PMIC resistance already exceeds 6 ohm before connector, cable, PCB, fuse, or any added series resistance, and Nordic publishes no guaranteed upper bound for `RVBUSOUT`.

Therefore `nPM1300 VBUSOUT -> nRF52840 VBUS` is not a specification-compliant connection for this design and must remain deferred. Sample measurements cannot qualify a path whose typical component value violates the receiver's maximum. Use connector-side VBUS with a protection path whose guaranteed worst-case total source resistance stays at or below 6 ohm, or select a different protected switch/eFuse with a guaranteed low on-resistance. Any optional series resistor must fit inside the same complete 6 ohm budget.

## D20 scope: ESDA7P60-1U1M

ST DS14419 Rev 4 identifies the ESDA7P60-1U1M as a single-line unidirectional EOS, lightning-surge, and ESD TVS for an I/O or power line, including USB Type-C VBUS. The relevant source evidence is:

- Page 1, `Features` and `Description`: IEC 61000-4-2 level 4, +/-30 kV contact and air; IEC 61000-4-5 8/20 us surge; transient/EOS/ESD protection purpose.
- Page 2, Table 2, `Electrical characteristics-parameter values`: 5.0 V reverse stand-off, 6.7 V typical breakdown at 1 mA, 11.6 V maximum clamp at 60 A with an 8/20 us waveform, 0.06 ohm typical dynamic resistance, and 450 pF typical capacitance.
- Page 3, Table 3, `ESDA7P60-1U1M Electrical characteristics`: breakdown is 6.4 V minimum, 6.8 V typical, and 7.2 V maximum; +8 kV contact ESD clamp is 8.9 V typical at 30 ns; 60 A EOS clamp is 10.2 V typical and 11.6 V maximum. The table marks several values as specified by design and not production-tested.

D20 can shunt short transients when placed with a short, low-inductance path to the connector return. It cannot enforce the nRF52840 4.35 V to 5.5 V operating range or 5.8 V absolute maximum under every waveform: its documented clamp values are higher than those limits. System protection depends on pulse shape, source impedance, layout inductance, energy coordination, and the voltage actually reaching U5.

D20 also provides no sustained overvoltage cutoff, current limiting, reverse-polarity protection, inrush control, USB-C current negotiation, or cable/source-resistance guarantee. Nordic's FAQ separately states that external protection is required for reverse voltage on nPM130x VBUS or VSYS. Treat D20 only as the transient element in a larger protection design.

## Required bench and compliance gates

These are release gates, not optional characterization:

1. **TWI transaction trace** - Capture PMIC writes on cold boot and MCU reset. Confirm `0x0202 = 0x01`, reads of `0x0207`, `0x0205`, and `0x0207`, `0x0201 = 0x01` or `0x0f` according to presence and source class, then write-only `0x0200 = 0x01`. Read back `VBUSINILIMSTARTUP` and `VBUSINILIM0`; do not claim task readback.
2. **Current-limit behavior** - With a programmable USB source and electronic load, measure the effective limit on cold boot, low/depleted battery, battery absent where supported, warm MCU reset, PMIC reset, unplug/replug, and brownout recovery. Confirm 100 mA for default, disconnected, and invalid states and 1500 mA for valid 1.5 A and 3 A advertisements. Account for the 95 mA maximum limit at the nominal 100 mA setting, including nPM1300 consumption and any VBUSOUT current. Prove critical startup loads do not collapse VSYS.
3. **CC orientations and advertisements** - Exercise both cable orientations and default, 1.5 A, and 3 A Rp advertisements. Confirm only the connected CC field changes after debounce, the default class stays at 100 mA, both high-current classes select 1500 mA, and a dual-active invalid state falls back to 100 mA.
4. **GPIO1 glitch and levels** - Scope GPIO1 from PMIC power-on through firmware initialization, MCU reset, PMIC reset, and repeated low/high commands. Prove no unintended high pulse, both logic levels meet the load thresholds, and output current fits the selected 1 mA or 6 mA drive setting. Verify no internal pull remains enabled in the final configuration.
5. **VBUS receiver range** - At the nRF52840 VBUS pin, measure 4.35 V to 5.5 V across allowed USB source voltage, cable, temperature, operating current, attach/detach, inrush, and suspend. Capture fast peaks with adequate probe bandwidth and keep them below 5.8 V. Passing representative units does not replace worst-case component guarantees.
6. **Source-resistance budget** - Produce a worst-case calculation using guaranteed maxima for the USB source/cable allowance, connector, fuse, traces, switches, and any resistor. The sum to nRF52840 VBUS must be at most 6 ohm. Do not use the nPM1300 VBUSOUT path unless a future device revision supplies guaranteed numbers that satisfy this bound.
7. **Suspend current** - Measure total VBUS current in the actual USB suspend state. Include the nPM1300 `ISUSP`, the nRF52840 VBUS current, VBUSOUT loads, protection leakage, and board leakage; compare against the USB mode actually claimed by the product.
8. **Transient qualification** - Validate D20 placement and the complete VBUS path to the product's declared IEC 61000-4-2 and IEC 61000-4-5 levels. Record the voltage at D20 and at U5 VBUS. A component datasheet rating alone is not a board-level pass.
9. **Fault cases** - Test sustained high VBUS, reverse input where the product can encounter it, rapid attach/detach, and all combinations of USB present/absent with V3V3 present/absent. Confirm protection behavior without relying on D20 for functions it does not provide.

Until these gates pass and the source-resistance path is supported by guaranteed component limits, the hardware remains unvalidated.

## Primary sources

1. Nordic Semiconductor, [Frequently asked questions for the nPM1300 and nPM1304](https://devzone.nordicsemi.com/nordic/nordic-blog/b/blog/posts/frequently-asked-questions-for-the-npm1300-and-npm1304), Tomi Koskela, 28 January 2026, `Hardware design`.
2. Nordic Semiconductor, [nPM1300 Product Specification v1.3 - SYSREG - System regulator](https://docs.nordicsemi.com/bundle/ps_npm1300/page/vbusin.html), sections `USB port detection`, `USB2.0 Selective Suspend`, `VBUSOUT`, Table 1 `SYSREG electrical specification`, and `VBUSIN` register map.
3. Nordic Semiconductor, [nPM1300 Product Specification v1.3 - GPIO - General purpose input/output](https://docs.nordicsemi.com/r/bundle/ps_npm1300/page/chapters/core_components/gpio/doc/frontpage.html?contentId=uphz3QLsf3bwj_O_zKVnUg), section `Output`, Table 1 `GPIO electrical specification`, and `GPIOS` register map.
4. Nordic Semiconductor, [nPM1300 Product Specification v1.3 - Application circuit](https://docs.nordicsemi.com/r/bundle/ps_npm1300/page/chapters/application/frontpage.html?contentId=sxQrqNtxZD7053Ze8lVkrg), example integration figure.
5. Nordic Semiconductor, [nPM1300 and nPM1304 Hardware Design Guidelines - VBUSOUT capacitor](https://docs.nordicsemi.com/r/bundle/nwp_050/page/wp/nwp_050/vbusout_capacitor.html).
6. Nordic Semiconductor, [nRF52840 Product Specification v1.11 - POWER - Power supply](https://docs.nordicsemi.com/r/bundle/ps_nrf52840/page/power.html), sections `Main supply`, `USB supply`, and `USB regulator specifications`.
7. Nordic Semiconductor, [nRF52840 Product Specification v1.11 - Recommended operating conditions](https://docs.nordicsemi.com/r/bundle/ps_nrf52840/page/recommended_op_conditions.html), Table 1.
8. Nordic Semiconductor, [nRF52840 Product Specification v1.11 - Absolute maximum ratings](https://docs.nordicsemi.com/r/bundle/ps_nrf52840/page/abs_max_ratings.html), Table 1.
9. Nordic Semiconductor, [nRF52840 Product Specification v1.11 - USBD running](https://docs.nordicsemi.com/r/bundle/ps_nrf52840/page/_tmp/nrf52840/autodita/current/parameters.i_usbd.html).
10. STMicroelectronics, [ESDA7P60-1U1M product page](https://www.st.com/en/protections-and-emi-filters/esda7p60-1u1m.html) and linked [ESDAxxPxxx-1U1M datasheet](https://www.st.com/resource/en/datasheet/esda7p60-1u1m.pdf), DS14419 Rev 4, March 2025, pages 1-3.

## Breakout power alternatives - not implemented

This section is a source review. No circuit, firmware, CAD, or hardware was changed. Board ratings below are maker ratings, not measured Locus performance. The final subsection recommends a first power trial, not a production release.

### Pack and rail requirements

- The pack is Jauch LP735977JH, item 246524. It is a protected 1S pack. Its minimum capacity is 4800 mAh. Its nominal voltage is 3.7 V. Its charge voltage is 4.2 V. The Jauch drawing gives a standard charge rate of 0.2C and a maximum rate of 0.5C. At 4.8 Ah these rates are about 0.96 A and 2.4 A. The allowed charge temperature is **+10 C to +45 C**, not the usual 0 C to +45 C or 0 C to +50 C range. The two-wire pack does not expose its internal NTC. The drawing does not give a charge-termination current or a full charge-time profile. These remain open pack-to-charger checks. [B1]
- The required rails remain always-on 3.3 V and GPIO-controlled 3.0 V `VPERIPH`. The nominal `VPERIPH` capacitance is 97.7 uF. A change from 3.0 V to 3.3 V is a separate design choice. None of the charger boards below provides both required rails as supplied.
- The present converter's 2 A rating is not a measured system load. This review does not assign a peak load. The load, startup current, and rail capacitance must fit the selected regulators.
- Charging, pack protection, input/battery source selection, rail regulation, and load shutdown are separate functions. Keep the pack protection. A charger TS input or IC die-temperature limit does not replace the pack protection. The pack protection does not replace battery-temperature charge control.

### Candidate summary

PCB dimensions are from the maker fab prints. They exclude connector overhang and cable space. Assembly height is listed separately. It is not an IC package height or a measured clearance.

| Candidate | PCB outline and rectangular area | Listed assembly height | What it can replace | Material limits |
| --- | --- | --- | --- | --- |
| Adafruit **6091**, bq25185 charger | 31.75 x 25.4 mm, about 806 mm2 | 7.2 mm; maker product envelope is 32.0 x 26.3 mm | 1S 4.2 V charger and USB/DC-to-battery power path | No 3.3 V or 3.0 V rail. Fixed 6 h fast-charge timer. External TS and charge-enable access. Current guide says 500 mA default, with 250 mA and 1 A options. Retail text still says 1 A default. [B2-B5] |
| Adafruit **6092**, bq25185 plus buck | 29.21 x 19.05 mm, about 556 mm2 | 10.0 mm; maker product envelope is 30.2 x 19.0 mm | Charger, power path, and one nominal 3.3 V buck output | Maker rates the buck output at 1 A. It is not a buck-boost. The output falls below 3.3 V at low battery voltage. No 3.0 V rail. Fixed 6 h timer. No normal TS or charger-CE breakout. [B6-B9] |
| Adafruit **4755**, bq24074 charger | 38.1 x 33.02 mm, about 1258 mm2 | Not stated in the reviewed maker page or fab print | Charger and input/battery power path; no regulated 3.3 V or 3.0 V rail | Larger than both bq25185 boards. Maker charge labels are 0.5 A, 1 A default, and 1.5 A. **The stock schematic grounds TMR and disables both safety timers.** Stock resistor values also need review. [B10-B13] |
| Existing SparkFun **DEV-15025** circuitry | No added PCB area | No added module height | Already has a nominal 500 mA charger, diode source selection, and a 3.3 V LDO | Smallest added-area option. No external battery-temperature input on its MCP73831. It does not add the required controlled 3.0 V rail. See below. [B16-B18] |

### Adafruit 6091 and 6092 - verified common behavior

The bq25185 pins are `IN` 10, `SYS` 1, `BAT` 2, `GND` 5, `/CE` 4, `TS/MR` 6, `ILIM/VSET` 7, and `ISET` 8. Both module schematics set 4.2 V charge regulation with 13 kohm on `ILIM/VSET`. The 6091 LiFePO4 voltage option is not for this pack. [B4, B8, B5 pp. 4 and 16]

- **Pack connection:** Connect the protected pack output positive to `BATT`/`BAT`, and its negative to board ground. Connect downstream regulators to `LOAD`/`SYS`, not to the charge-input pad. Check polarity before use. The voltage and chemistry match does not prove connector compatibility or pack-maker approval.
- **Input:** Both have USB-C sink resistors of 5.1 kohm on CC1 and CC2. Both accept 5 V USB. Their separate DC inputs are documented for 5 V to 18 V. The schematics diode-OR USB and DC before `IN`. The 5.1 kohm resistors do not detect a source's current advertisement or negotiate a 1 A grant. Neither board has automatic USB current classification. Use only a source and input-current setting that permit the total draw. [B2-B4, B6-B8]
- **Input current is not charge current:** The 13 kohm setting selects the bq25185 high input-current mode. TI gives 995 mA minimum, 1050 mA typical, and 1100 mA maximum for this mode. This is shared by the load and charger. Changing an `ISET` charge-current jumper does not change this input limit. The 500 mA and 100 mA input modes require a different `ILIM/VSET` setting. [B5 pp. 6 and 16]
- **Power path:** With a valid input, the IC supplies `SYS` and reduces battery charge current when the load takes the input budget. The battery can supplement the input when required. With no input, `SYS` follows the battery through the internal BAT FET. It is not a fixed 4.5 V battery-powered rail. [B5 pp. 10 and 14-15]
- **Load voltage and current:** For the 4.2 V battery setting, input-powered `SYS` is 4.5 V nominal. TI specifies +/-2% regulation under its stated test conditions. Thus the maker label "4.5V-max" is not a guaranteed exact 4.500 V ceiling. Battery-powered `SYS` can fall to about 3 V before undervoltage cutoff. TI permits up to 3.125 A through the battery path under its IC conditions. Adafruit describes up to 3 A battery current spikes for 6091. Neither figure proves a continuous module rating, a pack rating, or a Locus peak-current budget. The USB/DC path remains near 1 A total. [B2, B5 pp. 5-7 and 15-16]
- **Charge disable is not load shutdown:** `/CE` high stops charging. It does not turn off `SYS`, and it does not prevent battery supplement mode. The 6091 `/CE` pad has a 10 kohm pull-down. The 6092 schematic ties `/CE` directly to ground. [B4, B8, B5 pp. 4 and 10]
- **Temperature as supplied:** Both schematics use a fixed 10 kohm TS resistor. This is a temperature-sense bypass. It is not battery-temperature monitoring. The IC's thermal regulation measures the charger die, not the pack. [B4, B8, B5 pp. 17-18]

#### Charge-current and timer consequences for 4.8 Ah

The 6091 current guide and rev B1 schematic use a 600 ohm default `ISET` resistor, for 500 mA. Its other resistor choices are 300 ohm for 1 A and 1200 ohm for 250 mA. The retail description still calls 1 A the default. Use the actual resistor and jumper state, not the retail default claim. The 6092 schematic uses two 600 ohm resistors in parallel for 1 A. Opening its charge jumper leaves one 600 ohm resistor for 500 mA. [B2-B4, B6-B8]

TI specifies a 360 minute fast-charge safety timer and a precharge timer at 25% of that value, or 90 minutes. The timer values are not resistor-programmable on this IC. A timer expiry stops charging and gives a latched fault. TS faults suspend charging and the timers. TI does not document the proportional DPPM/thermal timer extension that it documents for bq24074. [B5 pp. 8, 17-18]

The calculation `4.8 Ah / charge current` gives only a lower bound for replenishing 4.8 Ah:

| Nominal charge current | Ideal charge-time lower bound | Consequence |
| ---: | ---: | --- |
| 250 mA | 19.2 h | A single 6 h fast-charge interval cannot restore 4.8 Ah. |
| 500 mA | 9.6 h | A single 6 h fast-charge interval cannot restore 4.8 Ah. |
| 1 A | 4.8 h | A full charge before timeout is not proved. CV taper, current tolerance, the system load, weak USB power, and thermal regulation can extend the time. |

These calculations are not measured pack charge times. They exclude precharge and the constant-voltage tail. They do not say that every partly charged pack will time out. At 1 A the input mode leaves only about 50 mA typical before the load starts to reduce charge current. At the TI -10% charge-current limit, even the ideal 4.8 Ah time becomes about 5.33 h. The Jauch drawing does not provide the profile needed to prove completion within 6 h. [B1, B5 pp. 6-8 and 10-13]

The 6091 exposes `/CE`; the 6092 does not. This is useful for charge control, but **periodic timer resets or USB unplug/replug are not a proposed solution**. Do not bypass a charge safety timeout to make this pack fit the board.

#### External thermistor and existing TH1

The 6091 exposes `TH`/`TS/MR`. Its documented method is to open the TH jumper and connect an external NTC from TH to ground. This removes the fixed 10 kohm bypass. The sensor must be in thermal contact with the pack. The 6092 has no normal TH pad or bypass jumper. Its `TS/MR` pin goes to the fixed 10 kohm resistor R6. Adding a real sensor there requires board rework. [B3-B4, B8]

TI specifies 10 kohm at 25 C with `B25/85 = 3435 K` for bq25185. It says another NTC can require compensation. Existing TH1 is Eaton `NRL3104F3380B1F`: 10 kohm, 1% resistance tolerance, and `B25/50 = 3380 K`, with 1% beta tolerance. These beta values use different temperature intervals. Eaton lists its 3380 B25/50 and 3435 B25/85 10 kohm variants together in the same nominal resistance/temperature table. Do not reject TH1 solely because the two beta numbers differ. [B5 p. 18, B14 pp. 1-2 and 6-8]

TH1 is a possible external sensor to retain. It is **not an approved direct temperature-safety match**. The stock bq25185 thresholds do not prove the pack's +10 C to +45 C charge window. A nominally matched replacement NTC alone does not prove that window either. The final sensor curve, IC threshold and bias tolerances, thermal attachment, and charge-disable method must enforce that exact pack range. No matched replacement part or temperature-control circuit is selected here. [B1, B5 pp. 8 and 18, B14 pp. 6-8]

#### 6092 buck and EN limits

The module schematic identifies the buck as **TLV62569**, not "TPS62569" as written in the product text. IC1 takes its input from charger `SYS`. It has a 100 kohm `EN` pull-up to that same raw rail. Pulling `EN` low disables only the buck's 3.3 V output. It does not stop charging, disconnect the battery, or disable the raw terminal marked `4.5V`. That terminal remains the charger `SYS` output. [B6-B8]

TLV62569 is a step-down regulator. In 100% duty mode its required input is `VOUT + IOUT * (high-side FET resistance + inductor DCR)`. There is also voltage loss in the charger BAT FET and wiring. It therefore loses 3.3 V regulation before the battery reaches 3.3 V under load. Adafruit explicitly says its 3.3 V output can fall to 3.0 V near empty. It cannot preserve always-on regulated 3.3 V across the full usable 1S range. The module's 1 A output rating is also not the chip's standalone 2 A rating or a measured Locus load. [B6-B9; B9 pp. 1, 3-4, 6-7]

### Adafruit 4755 - larger timer-control comparison

This is the one bq24074 comparison. It is not a smaller module. It is relevant because bq25185's fixed timer is a poor fit at 500 mA for this pack.

- **Charger and output:** It supports 1S 4.2 V Li-ion/Li-polymer charging. The maker specifies 5 V to 10 V input, nominal charge choices of 0.5 A, 1 A, and 1.5 A, and a 1.5 A module load limit. Its output is 4.4 V nominal with input power, and follows the battery without input power. TI gives 4.3 V to 4.5 V for the input-powered output under its stated conditions. It does not supply either required regulated rail. Connect the protected pack to `LIPO`/BATT and ground; use `OUT` for the downstream supply. [B10-B13; B13 pp. 6, 8, 10 and 12-13]
- **Power path and controls:** It reduces charge current to support the load and permits battery supplement. `CE` high disables charge only; `OUT` remains active. `EN1`/`EN2` select 100 mA, 500 mA, resistor-set input current, or USB suspend. The board's default is resistor-set input current. Its USB-C CC resistors do not automatically select a USB current allowance. [B11-B13; B13 pp. 8-9 and 21-22]
- **Stock resistor limits:** The current Eagle file gives R1 = 1 kohm on `ILIM`, R9 = 1 kohm for the "1A" charge setting, and R2 = 10 kohm on `ITERM`. TI specifies 1.1 kohm to 8 kohm for `ILIM`; the stock 1 kohm is outside that range. Do not treat the maker's 1.5 A headline as a guaranteed source-current ceiling. With TI's typical `KISET = 890 Aohm`, the three charge resistors give about 0.445 A, 0.890 A, and 1.51 A, not exact 0.5 A, 1 A, and 1.5 A. At the default setting the external `ITERM` equation gives about 0.300 A. That is about 34% of the typical charge current. The pack's permitted termination current is not stated in the Jauch drawing. Thus the stock end-of-charge profile is not approved for this pack. [B1, B12-B13; B13 pp. 10, 12-13 and 24-26]
- **Stock timer state:** Both the maker schematic image and current Eagle netlist connect TMR pin 14 directly to ground. TI states that this disables both safety timers. The stock board is therefore not a timer-protected fix for the bq25185 timeout. It has no normal TMR adjustment pad or jumper. [B12, B13 pp. 9 and 27]
- **Chip timer capability, not a stock module feature:** A different TMR connection can use an 18 kohm to 72 kohm resistor. `tFAST = 10 * KTMR * RTMR` and `tPRE = KTMR * RTMR`. `KTMR` is 36/48/60 s per kohm, minimum/typical/maximum. At 72 kohm, fast-charge time is 7.2/9.6/12 h. Floating TMR instead gives only a 4/5/6 h fast timer. DPPM, input voltage regulation, and die thermal regulation slow the active timer in proportion to the reduced charge current. This helps with input sharing but does not prove the pack charge profile. At the stock low-current resistor's 0.445 A typical, the ideal 4.8 Ah time is about 10.8 h before CV taper. A nominal 9.6 h setting is not proof of a full charge at that setting. A timed version needs a reviewed module modification; none is implemented or approved. [B13 pp. 9, 13 and 27-28]
- **External NTC:** `THERM` is accessible. The documented procedure opens its jumper and replaces the fixed 10 kohm bypass with an external 10 kohm NTC to ground. TI uses a 103AT-2 type, with a nominal 0 C to 50 C window. This is not the Jauch +10 C to +45 C window. TI's passive TS-range extension example only widens its original window; do not assume that example can tighten it. TH1 or a replacement still needs an approved pack-temperature cutoff method. [B11-B14; B13 pp. 29-30]

### Small nPM1300 board check

The documented MIKROE **PMIC Click, MIKROE-6201**, is 57.15 x 25.4 mm. It is larger than the three charger boards above. It has an nPM1300, USB-C, an 800 mA charger, two 200 mA bucks, I2C control, and an NTC terminal. Its default NTC bypass is a fixed 10 kohm resistor. Its schematic exposes several power and GPIO signals. This is an evaluation option, not a materially smaller replacement. Its chip package size is not its board size. [B15]

The small `rroels/nPM1300-breakout` repository is not a ready-made module source. Its README says that the PCB has not been produced or tested and requires the user to obtain and assemble it. It is not a verified assembled-board alternative. This review does not claim that no other nPM1300 board exists. [B19]

### Existing SparkFun board - power-only context

The SparkFun Pro nRF52840 Mini **DEV-15025** already includes these functions. It is not necessary to add a second charger merely to obtain USB/battery operation. [B16-B17]

- The official product-linked v10 PDF, page 1, shows U2 as MCP73831 and R7 as 2 kohm. This agrees with the hookup guide's 500 mA charge statement. It shows D3 from USB to `VIN` and D4 from the battery to `VIN`. These are Schottky diode source selection, not a charger-managed system power path. The diodes are labeled 1 A / 23 V / 620 mV. [B16-B17]
- The GitHub master Eagle schematic also supports nominal 500 mA charging: U2 `PROG` connects through net `N$1` to R5, which is 2.0 kohm. Its R7 = 10 kohm is the P0.13 user-button pull-up, not the charge-current resistor. The reference designators changed; there is no charge-current conflict between these sources. This file identifies U3 as `V_REG_AP2112`, device `K-3.3V`. [B17]
- AP2112 is a 600 mA-rated LDO IC. In the SOT25 package, its pins are VIN 1, GND 2, EN 3, and OUT 5. Its dropout is 250 mV typical and 400 mV maximum at 600 mA under the datasheet conditions. This is not a guaranteed 600 mA budget at the board's external 3V3 pin. Board consumption and thermal limits also apply. The battery diode and LDO dropout also prevent a promise of regulated 3.3 V down to an empty cell. [B18 pp. 1-2 and 8]
- The on/off switch, S2, controls the LDO enable only. `VIN` remains the diode-selected raw bus when S2 disables the LDO. An external regulator supplied from `VIN` is not controlled by that switch. In the Eagle file J2 pin 12 is VIN, pin 9 is 3.3 V, and pin 11 is ground. J12 pin 2 is `V_BATT` and pin 1 is ground. [B16-B17]
- MCP73831 has no external battery-temperature input in this circuit. IC die-temperature regulation and the pack PCM are not battery-temperature charge control. Thus retaining the built-in charger is smallest in added area, but it does not provide the required pack-temperature charge cutoff. [B1, B16-B17]

Use only one charger for this pack. Do not connect a new charger in parallel with U2. Do not connect an external `SYS`/`LOAD` output directly to SparkFun VIN while also connecting SparkFun micro-USB without a source-isolation review: D3 can feed that VIN node from USB. Charger ownership, USB-source ownership, any bypass of the board LDO, and the external-rail shutdown control must be explicit. These are integration constraints, not an implemented wiring plan. [B16-B17]

### Result for integration

6091 is a real compact replacement for the charger and input/battery power path. It is not a replacement for both Locus voltage rails. At 500 mA or 250 mA its fixed timer cannot restore a full 4.8 Ah in one ordinary fast-charge cycle. At 1 A, completion before timeout is still not proved. 6092 has less PCB area, but more height, a low-battery 3.3 V dropout limit, and no normal external-NTC or charge-enable access. 4755 avoids the fixed timer only because its stock safety timers are disabled; its larger size and stock current/termination resistors also prevent a simple recommendation.

No stock charger candidate here is proved to enforce the Jauch +10 C to +45 C charge window and its complete charge profile. The existing SparkFun charger has the least added area, but no battery-temperature charge input. This charger comparison gives no production or hardware approval.

### Recommended first power trial

**[INFERENCE] Retain the DEV-15025 charger, diode source selection, and 3.3 V LDO. Add one Pololu S7V8A, item 2118, for the controlled 3.0 V peripheral rail.** This is the smallest added-board option in this comparison. It does not replace every nPM1300 function or qualify battery charging.

- The S7V8A PCB is 11.4 x 16.5 mm, with about 3 mm total height before headers. Its output range is 2.5-8 V. Its module input range is 2.7-11.8 V. Set and measure 3.0 V before connecting a load. The pot setting is not an exact voltage guarantee. [B20-B23]
- Connect SparkFun `VIN` to S7V8A `VIN`, with common ground. Connect S7V8A `VOUT` only to `VPERIPH`. Retain SparkFun `3V3` for the MCU and always-on loads. Do not join the two regulator outputs. Do not use raw battery voltage on a regulated rail. These are proposed connections, not an implemented circuit. [INFERENCE from B16-B17 and B20-B21]
- SparkFun `VIN` is after its source-selection diodes. Battery-side diode loss reduces regulator input voltage. The module must still have at least 2.7 V under load. Do not promise operation to the pack cutoff voltage. The SparkFun switch disables its LDO, not this raw VIN feed. [B16-B17, B20]
- S7V8A `SHDN` reaches TPS63060 EN pin 3. R6 is 100 kohm from VIN to EN. The stock board is on by default. Low at or below 0.4 V disables it; high at or above 1.2 V enables it. Do not connect the stock pin to an nRF GPIO without a safe reset and MCU-off state. Open-drain mode alone does not remove the raw-VIN pull-up. [B20-B22, B26]
- **[INFERENCE - DC calculation]** A 4.7 kohm external pull-down from SHDN to ground is a candidate default-off interface if module VIN never exceeds 5.5 V. A push-pull GPIO can then drive SHDN high. At VIN = 5.5 V, the nominal high-impedance node is `5.5 * 4.7 / 104.7 = 0.247 V`. GPIO-high load at 3.3 V is about 0.68-0.71 mA over 2.7-5.5 V VIN. This is within Nordic's stated DC source capability. Actual R6 tolerance, supply transients, leakage, and power sequence still need verification. This calculation is not proof of zero powered-off injection. It is not valid over the module's full 11.8 V input range. [B21-B22, B26]
- TPS63060 disconnects its input from its load in shutdown. It does not specify fast output discharge. Connected signal lines and retained capacitor charge must still be considered. [B22 p. 12]
- Pololu states 500 mA to 1 A typical continuous current for most voltage combinations, not 1 A at every input or a 2 A replacement. Its published current-limit graph shows thermal shutdown after a few seconds. Actual startup and load capacity must be checked at 3.0 V and the lowest loaded VIN. [B20]
- The board has about 60.1 uF nominal output capacitance. Retaining the given 97.7 uF external network gives about 157.8 uF nominal. TI states no upper output-capacitance limit and describes current-limited startup without a fixed timer. This does not prove startup with the actual loads and wiring. [B21, B22 pp. 9 and 15]
- The power task must change if nPM1300 is removed. The present PMIC startup and `Boot::Ready` sequence do not control this module. Preserve flush and display-sleep completion before peripheral shutdown. This research does not change that code.
- The SparkFun MCP73831 is an autonomous charger. The current nPM1300 firmware's charging-disable command does not disable it. A connected battery can charge when USB is applied. Its lack of a pack-temperature input remains a power-management limitation. [B16-B17, B24]

For a separate charger, 6091 is the more accessible candidate because it exposes TH and charge enable. It still needs a suitable timer/profile and pack-temperature control. Do not connect two chargers or two uncontrolled USB power paths to the pack. The 6092 board supplies 3.3 V, not the required 3.0 V, and has no normal external-temperature connection. It is not a direct replacement for both rails.

### Breakout primary sources

- **B1:** Jauch, [LP735977JH / 246524 drawing](https://www.jauch.com/downloadfile/68a40e0c799cb55ca5455575fe4bbb5c1/jauch_db_lp735977jh.pdf), drawing 18082025, p. 1. Pack data were checked by the integration owner.
- **B2:** Adafruit, [6091 product page](https://www.adafruit.com/product/6091), product ID, dimensions, and rated functions.
- **B3:** Adafruit, [6091 pinouts](https://learn.adafruit.com/adafruit-bq25185-usb-dc-solar-lithium-ion-polymer-charger/pinouts), current/voltage jumpers, TH, and `/CE`.
- **B4:** Adafruit, [6091 downloads](https://learn.adafruit.com/adafruit-bq25185-usb-dc-solar-lithium-ion-polymer-charger/downloads), [rev B1 schematic, sheet 1](https://cdn-learn.adafruit.com/assets/assets/000/142/615/original/components_schem.png), and [fab print](https://cdn-learn.adafruit.com/assets/assets/000/142/616/original/components_fab.png).
- **B5:** Texas Instruments, [BQ25185 datasheet](https://www.ti.com/lit/ds/symlink/bq25185.pdf), SLUSF65B, August 2026, pp. 4-8, 10-18. See `ILIM and VBATREG Resistor Map`, `Safety Timer`, and `External NTC Monitoring (TS)`.
- **B6:** Adafruit, [6092 product page](https://www.adafruit.com/product/6092), product ID, dimensions, current ratings, and low-battery output warning.
- **B7:** Adafruit, [6092 pinouts](https://learn.adafruit.com/adafruit-bq25185-usb-dc-solar-charger-with-3-3v-buck-board/pinouts), `VIN`, raw output, `EN`, and charge jumper.
- **B8:** Adafruit, [6092 downloads](https://learn.adafruit.com/adafruit-bq25185-usb-dc-solar-charger-with-3-3v-buck-board/downloads), [schematic, sheet 1](https://cdn-learn.adafruit.com/assets/assets/000/133/800/original/components_schem.png), and [fab print](https://cdn-learn.adafruit.com/assets/assets/000/133/801/original/components_fab.png).
- **B9:** Texas Instruments, [TLV62569/TLV62569P datasheet](https://www.ti.com/lit/ds/symlink/tlv62569.pdf), SLVSDG1C, October 2017, pp. 1, 3-4, and 6-7; `100% Duty Cycle Low Dropout Operation` and `Enabling/Disabling the Device`.
- **B10:** Adafruit, [4755 bq24074 product page](https://www.adafruit.com/product/4755), product ID, chemistry, input, current, and module load ratings.
- **B11:** Adafruit, [4755 pinouts](https://learn.adafruit.com/adafruit-bq24074-universal-usb-dc-solar-charger-breakout/pinouts), THERM, charge jumpers, and EN1/EN2.
- **B12:** Adafruit, [4755 downloads](https://learn.adafruit.com/adafruit-bq24074-universal-usb-dc-solar-charger-breakout/downloads), [schematic, sheet 1](https://cdn-learn.adafruit.com/assets/assets/000/094/727/original/adafruit_products_image.png), [fab print](https://cdn-learn.adafruit.com/assets/assets/000/094/728/original/adafruit_products_image.png), and [current Eagle schematic](https://github.com/adafruit/Adafruit-BQ24074-PCB/blob/master/Adafruit_BQ24074.sch). See R1, R2, R3, R5, R9, X4 TMR, and the GND net.
- **B13:** Texas Instruments, [BQ2407x datasheet](https://www.ti.com/lit/ds/symlink/bq24074.pdf), SLUS810N, October 2021, pp. 6, 8-13, 21-22, and 24-30. See `Dynamic Charge Timers (TMR Input)` and `Battery Pack Temperature Monitoring`.
- **B14:** Eaton, [NRL thermistor datasheet](https://www.eaton.com/content/dam/eaton/products/electronic-components/resources/data-sheet/eaton-nrl-epoxy-sealed-radial-lead-ntc-thermistor-data-sheet-elx1108-en.pdf), ELX1108, March 2022, pp. 1-2 and 6-8. See part numbering and the 10 kohm resistance/temperature table.
- **B15:** MIKROE, [PMIC Click MIKROE-6201](https://www.mikroe.com/pmic-click), `Specifications` and `Onboard settings and indicators`, and [schematic v100, p. 1](https://download.mikroe.com/documents/add-on-boards/click/pmic-click/pmic-click-schematic.pdf).
- **B16:** SparkFun, [Pro nRF52840 Mini hookup guide](https://learn.sparkfun.com/tutorials/sparkfun-pro-nrf52840-mini-hookup-guide/all) and its [product-linked v10 schematic](https://cdn.sparkfun.com/assets/learn_tutorials/8/2/0/nrf52840-breakout-mdbt50q-v10.pdf), p. 1. SparkFun details were checked by the integration owner.
- **B17:** SparkFun, [GitHub master Eagle schematic](https://github.com/sparkfun/nRF52840_Breakout_MDBT50Q/blob/master/Hardware/nrf52840-breakout-mdbt50q.sch), U2 `PROG`/`N$1`/R5 = 2.0 kohm, U3, D3/D4, S2, J2, and J12. The charger-resistor reference changed from R7 in the retail-linked PDF to R5 in this file.
- **B18:** Diodes Incorporated, [AP2112 datasheet](https://www.diodes.com/datasheet/download/AP2112.pdf), DS39724 Rev. 2-2, June 2017, pp. 1-2 and 8. LDO details were checked by the integration owner.
- **B19:** Board author, [rroels/nPM1300-breakout README](https://github.com/rroels/nPM1300-breakout), production/test warning and `How to Obtain the Physical PCB`.
- **B20:** Pololu, [S7V8A item 2118](https://www.pololu.com/product/2118), `Overview`, `Connections`, `Setting the Output Voltage`, and `Typical Efficiency and Output Current`.
- **B21:** Pololu, [S7V8x schematic](https://www.pololu.com/file/0J791/s7v8x-schematic.pdf), p. 1. TPS63060, R6, SHDN, and output capacitors.
- **B22:** Texas Instruments, [TPS63060/TPS63061 datasheet](https://www.ti.com/lit/ds/symlink/tps63060.pdf), SLVSA92C, September 2020, pp. 4, 6, 9, 12, and 15. EN pin, logic limits, soft start, load disconnect, and output capacitance.
- **B23:** Pololu, [S7V8x dimensions](https://www.pololu.com/file/0J1442/s7v8x-step-up-step-down-voltage-regulator-dimensions.pdf), p. 1. The product page rounds its size to 11 x 17 x 3 mm.
- **B24:** Microchip, [MCP73831/2 datasheet](https://ww1.microchip.com/downloads/aemDocuments/documents/APID/ProductDocuments/DataSheets/MCP73831-Family-Data-Sheet-DS20001984H.pdf), DS20001984H, 2020, pp. 1-5. SOT-23-5 pins, 2 kohm current setting, and IC thermal regulation.
- **B26:** Nordic, [nRF52840 absolute maximum ratings](https://docs.nordicsemi.com/r/bundle/ps_nrf52840/page/abs_max_ratings.html) and [GPIO electrical specification](https://docs.nordicsemi.com/r/bundle/ps_nrf52840/page/gpio.html). VDD + 0.3 V input limit and GPIO source-current limits.
