import { A_0467002_NRHF as BatteryFuse } from "../imports/A_0467002_NRHF";
import { A_1N4148WS_7_F as BaseClampDiode } from "../imports/A_1N4148WS_7_F";
import { AO3401A as BatteryProtectionPmos } from "../imports/AO3401A";
import { B3U_1000P } from "../imports/B3U_1000P";
import { DFE252010F_2R2M_P2 } from "../imports/DFE252010F_2R2M_P2/DFE252010F_2R2M_P2";
import { DFE252012PD_R47M_P2 } from "../imports/DFE252012PD_R47M_P2";
import { ESDA7P60_1U1M } from "../imports/ESDA7P60_1U1M";
import { MMBT3904LT1G as PolaritySenseNpn } from "../imports/MMBT3904LT1G";
import { TPS628502DRLR } from "../imports/TPS628502DRLR";
import { nPM1300_QEAA_R as NPM1300 } from "../imports/nPM1300_QEAA_R7/nPM1300_QEAA_R7";
import { USB4110_GF_A } from "../imports/USB4110_GF_A";
import { USBLC6_2SC6 } from "../imports/USBLC6_2SC6/USBLC6_2SC6";
import { BatteryPackConnector, ThermistorConnector } from "./battery.circuit";

export const PowerCircuit = () => (
  <group
    name="Power"
    pcbX={0}
    pcbY={0}
    schTitle="Power and Battery"
    schSheetName="Main"
    schX={0}
    schY={0}
    schWidth={38}
    schHeight={30}
    schPadding="1mm"
  >
    <USB4110_GF_A layer="bottom" name="J1" noConnect={["SBU1", "SBU2"]}
    schX={16.4}
    schY={4.7}
    schSectionName="usb-input"
    pcbX={28.42}
    pcbY={-65.9425}
    pcbRotation={90} />
    <USBLC6_2SC6 layer="bottom" name="U1"
    schX={21.8}
    schY={2.6}
    schSectionName="usb-input"
    pcbX={23}
    pcbY={-64}
    pcbRotation={90} />
    <USBLC6_2SC6 layer="bottom" name="U21"
    schX={21.8}
    schY={5.4}
    schSectionName="usb-input"
    pcbX={23}
    pcbY={-68.1}
    pcbRotation={90} />
    <fuse layer="bottom" name="F20"
    schX={14.4}
    schY={0.56}
    schSectionName="usb-input"
    currentRating="1.5A"
    voltageRating="24V"
    footprint="1812"
    manufacturerPartNumber="MF-MSMF150/24X-2"
    supplierPartNumbers={{ jlcpcb: ["C78695"] }}
    pcbX={22.05}
    pcbY={-59.95}
    pcbRotation={0} />
    <ESDA7P60_1U1M layer="bottom" name="D20"
    schX={16.9}
    schY={0.6}
    schSectionName="usb-input"
    pcbX={18.1}
    pcbY={-59.95}
    pcbRotation={90} />
    <netlabel
      net="VBUS_USB"
      connectsTo=".D20 > .C"
      schX={16}
      schY={1.4}
      anchorSide="bottom"
    />
    <netlabel
      net="VBUS_RAW"
      connectsTo=".F20 > .pin1"
      schX={13.87}
      schY={1.4}
      anchorSide="bottom"
    />
    <netlabel
      net="VBUS_USB"
      connectsTo=".F20 > .pin2"
      schX={14.93}
      schY={1.4}
      anchorSide="bottom"
    />
    <NPM1300 layer="bottom" name="U2"
    schX={-14.92}
    schY={14}
    schSectionName="power-management"
    noConnect={["SW1", "VOUT1"]}
    pcbX={0}
    pcbY={-32.5}
    pcbRotation={270} />
    {/* U20 is on the bottom layer. tscircuit composes its bottom-side mirror
        with the 90 degree counterclockwise component rotation. Relative to the
        U20 origin in board-top coordinates, the upper row is pin 1 at
        (-0.75, 0.74), pin 2 at (-0.25, 0.74), pin 3 at (0.25, 0.74), and pin 4
        at (0.75, 0.74). The lower row is pins 8, 7, 6, and 5 at the same x
        positions and y = -0.74. This is the expected mirrored board-coordinate
        form of the TI top-view footprint. The final lands are 0.30 x 0.67 mm. */}
    <TPS628502DRLR
      layer="bottom"
      name="U20"
      noConnect={["PG"]}
      schX={-22.43}
      schY={14}
      schSectionName="power-management"
      pcbX={-4.8}
      pcbY={-45}
      pcbRotation={90}
    />
    <BatteryPackConnector
      layer="bottom"
      name="J2"
      schX={-24}
      schY={7}
      schWidth={2.2}
      schHeight={0.8}
      schSectionName="battery-input"
      pcbX={-27}
      pcbY={14.7}
      pcbRotation={90}
    />
    <ThermistorConnector
      layer="bottom"
      name="TH1"
      schX={-23.7}
      schY={1.5}
      schWidth={2.2}
      schHeight={0.6}
      schSectionName="battery-input"
      pcbX={-23.5}
      pcbY={13.8}
      pcbRotation={90}
    />
    {/* At r90 both PTH land fields start at board Y=12 mm, north of the
        display stack, with separate west-side routing corridors. */}
    <fabricationnotetext
      text="J2/TH1: DISPLAY-SIDE TAILS/FILLETS MUST STAY WITHIN MODELED ROOF-RELIEF ENVELOPE; NO TOP SOLDER BUMP UNDER GLASS"
      pcbX={0}
      pcbY={-37.3}
      fontSize="0.55mm"
    />
    {/* Pack protection is internal; board fuse and reverse-polarity isolation remain. */}
    <BatteryFuse
      layer="bottom"
      name="F21"
      schX={-21.1}
      schY={7.06}
      schSectionName="battery-input"
      pcbX={-27}
      pcbY={-4.1}
      pcbRotation={90}
    />
    <BatteryProtectionPmos
      layer="bottom"
      name="Q20"
      schX={-20}
      schY={4.8}
      schSectionName="battery-input"
      pcbX={-24.7}
      pcbY={-7.7}
      pcbRotation={180}
    />
    <BatteryProtectionPmos
      layer="bottom"
      name="Q21"
      schX={-17}
      schY={4.8}
      schSectionName="battery-input"
      pcbX={-20.6}
      pcbY={-7.7}
      pcbRotation={0}
    />
    <PolaritySenseNpn
      layer="bottom"
      name="Q22"
      schX={-13.5}
      schY={5.6}
      schSectionName="battery-input"
      pcbX={-22.8}
      pcbY={-12.6}
      pcbRotation={0}
    />
    <BaseClampDiode
      layer="bottom"
      name="D21"
      schX={-11.8}
      schY={2}
      schSectionName="battery-input"
      pcbX={-27.5}
      pcbY={-12.8}
      pcbRotation={90}
    />
    {/* Q22 senses pack negative, which is system GND after J2. */}
    <resistor
      layer="bottom"
      name="R72"
      schX={-23.5}
      schY={2.8}
      schSectionName="battery-input"
      resistance="470k"
      tolerance="5%"
      manufacturerPartNumber="RC0402JR-07470KL"
      supplierPartNumbers={{
        jlcpcb: ["C137865"],
        digikey: ["311-470KJRCT-ND"],
      }}
      footprint="0402"
      pcbX={-22.65}
      pcbY={-10.12}
      pcbRotation={0}
    />
    <resistor
      layer="bottom"
      name="R73"
      schX={-17}
      schY={2}
      schSectionName="battery-input"
      resistance="470k"
      tolerance="5%"
      manufacturerPartNumber="RC0402JR-07470KL"
      supplierPartNumbers={{
        jlcpcb: ["C137865"],
        digikey: ["311-470KJRCT-ND"],
      }}
      footprint="0402"
      pcbX={-27.5}
      pcbY={-8}
      pcbRotation={90}
    />
    <resistor
      layer="bottom"
      name="R74"
      schX={-11.6}
      schY={7.3}
      schSectionName="battery-input"
      resistance="1M"
      tolerance="5%"
      manufacturerPartNumber="RC0402JR-071ML"
      supplierPartNumbers={{
        jlcpcb: ["C93949"],
        digikey: ["311-1.0MJRCT-ND"],
      }}
      footprint="0402"
      pcbX={-27.5}
      pcbY={-9.9}
      pcbRotation={90}
    />
    <DFE252010F_2R2M_P2
      layer="bottom"
      name="L2"
      schX={-17.99}
      schY={14.8}
      schSectionName="power-management"
      pcbX={-0.25}
      pcbY={-37.7}
      pcbRotation={270}
    />
    <DFE252012PD_R47M_P2
      layer="bottom"
      name="L20"
      schX={-19.4}
      schY={16.3}
      schSectionName="power-management"
      pcbX={-5.05}
      pcbY={-47.8}
      pcbRotation={90}
    />
    {/* Explicit output labels disambiguate folded automatic net routing. */}
    <netlabel
      net="V3V3"
      connectsTo=".L2 > .pin1"
      schX={-18.9}
      schY={14.8}
      anchorSide="right"
    />
    <netlabel
      net="VPERIPH"
      connectsTo=".L20 > .pin2"
      schX={-18.7}
      schY={16.3}
      anchorSide="left"
    />

    <capacitor layer="bottom" name="C1"
    schX={19.2}
    schY={0.6}
    schOrientation="vertical"
    schSectionName="usb-input"
    capacitance="1uF"
    maxVoltageRating="10V"
    manufacturerPartNumber="CL10A105KP8NNNC"
    supplierPartNumbers={{
      jlcpcb: ["C26413"],
      digikey: ["1276-1182-1-ND"],
    }}
    footprint="0603"
    pcbX={18}
    pcbY={-63.6}
    pcbRotation={90} />
    <capacitor layer="bottom" name="C2"
    schX={-23.5}
    schY={18.5}
    schOrientation="vertical"
    schSectionName="power-management"
    capacitance="10uF"
    maxVoltageRating="25V"
    manufacturerPartNumber="CL21A106KAYNNNE"
    supplierPartNumbers={{
      jlcpcb: ["C15850"],
      digikey: ["1276-2891-1-ND"],
    }}
    footprint="0805"
    pcbX={7.12}
    pcbY={-32.5}
    pcbRotation={180} />
    <capacitor layer="bottom" name="C3"
    schX={-22.1}
    schY={18.5}
    schOrientation="vertical"
    schSectionName="power-management"
    capacitance="10uF"
    maxVoltageRating="25V"
    manufacturerPartNumber="CL21A106KAYNNNE"
    supplierPartNumbers={{
      jlcpcb: ["C15850"],
      digikey: ["1276-2891-1-ND"],
    }}
    footprint="0805"
    pcbX={6.4}
    pcbY={-35.3}
    pcbRotation={180} />
    <capacitor layer="bottom" name="C4"
    schX={-20.7}
    schY={18}
    schOrientation="vertical"
    schSectionName="power-management"
    capacitance="10uF"
    maxVoltageRating="25V"
    manufacturerPartNumber="CL21A106KAYNNNE"
    supplierPartNumbers={{
      jlcpcb: ["C15850"],
      digikey: ["1276-2891-1-ND"],
    }}
    footprint="0805"
    pcbX={6.4}
    pcbY={-29.7}
    pcbRotation={180} />
    <capacitor layer="bottom" name="C5"
    schX={-12}
    schY={13.3}
    schSectionName="power-management"
    capacitance="1uF"
    maxVoltageRating="10V"
    manufacturerPartNumber="CL10A105KP8NNNC"
    supplierPartNumbers={{
      jlcpcb: ["C26413"],
      digikey: ["1276-1182-1-ND"],
    }}
    footprint="0603"
    maxDecouplingTraceLength="3mm"
    pcbX={0.8}
    pcbY={-27.3}
    pcbRotation={270} />
    <capacitor layer="bottom" name="C6"
    schX={-13.5}
    schY={3}
    schSectionName="battery-input"
    capacitance="2.2uF"
    maxVoltageRating="10V"
    manufacturerPartNumber="CL10A225KP8NNNC"
    supplierPartNumbers={{
      jlcpcb: ["C1607"],
      digikey: ["1276-1085-1-ND"],
    }}
    footprint="0603"
    pcbX={-17.2}
    pcbY={-10}
    pcbRotation={90} />
    <capacitor layer="bottom" name="C8"
    schX={-12}
    schY={14.9}
    schSectionName="power-management"
    capacitance="10uF"
    maxVoltageRating="25V"
    manufacturerPartNumber="CL21A106KAYNNNE"
    supplierPartNumbers={{
      jlcpcb: ["C15850"],
      digikey: ["1276-2891-1-ND"],
    }}
    footprint="0805"
    maxDecouplingTraceLength="7mm"
    pcbX={-0.25}
    pcbY={-41.15}
    pcbRotation={90} />
    <capacitor layer="bottom" name="C9"
    schX={-19}
    schY={18}
    schOrientation="vertical"
    schSectionName="power-management"
    capacitance="100nF"
    maxVoltageRating="16V"
    manufacturerPartNumber="GRM155R71C104KA88D"
    supplierPartNumbers={{ jlcpcb: ["C71629"] }}
    footprint="0402"
    pcbX={-4.4}
    pcbY={-33}
    pcbRotation={0} />
    <capacitor layer="bottom" name="C10"
    schX={-17.6}
    schY={18.5}
    schOrientation="vertical"
    schSectionName="power-management"
    capacitance="100nF"
    maxVoltageRating="16V"
    manufacturerPartNumber="GRM155R71C104KA88D"
    supplierPartNumbers={{ jlcpcb: ["C71629"] }}
    footprint="0402"
    pcbX={2.4}
    pcbY={-37.2}
    pcbRotation={90} />
    <capacitor layer="bottom" name="C11"
    schX={-16.2}
    schY={18}
    schOrientation="vertical"
    schSectionName="power-management"
    capacitance="100nF"
    maxVoltageRating="16V"
    manufacturerPartNumber="GRM155R71C104KA88D"
    supplierPartNumbers={{ jlcpcb: ["C71629"] }}
    footprint="0402"
    pcbX={3.9}
    pcbY={-27.4}
    pcbRotation={270} />
    <capacitor layer="bottom" name="C12"
    schX={-14.8}
    schY={18.5}
    schOrientation="vertical"
    schSectionName="power-management"
    capacitance="100nF"
    maxVoltageRating="16V"
    manufacturerPartNumber="GRM155R71C104KA88D"
    supplierPartNumbers={{ jlcpcb: ["C71629"] }}
    footprint="0402"
    pcbX={4.3}
    pcbY={-32.5}
    pcbRotation={180} />
    <netlabel
      net="GND"
      connectsTo=".C4 > .pin2"
      schX={-22.7}
      schY={17.3}
      anchorSide="top"
    />
    {/* nPM1300 PS 1.3 GPIO Output/GPIOOPENDRAIN[0]: GPIO0 is open-drain
        POF, active high. Pull up to its VDDIO rail (V3V3), not VPERIPH.
        10k sinks 0.33mA nominal, below the default 1mA GPIO drive strength.
        https://docs.nordicsemi.com/r/bundle/ps_npm1300/page/chapters/core_components/gpio/doc/frontpage.html */}
    <resistor layer="bottom" name="R105"
    resistance="10k"
    tolerance="1%"
    manufacturerPartNumber="RC0402FR-0710KL"
    supplierPartNumbers={{ jlcpcb: ["C60490"] }}
    footprint="0402"
    schX={-12}
    schY={18.1}
    schSectionName="power-management"
    pcbX={-2.4}
    pcbY={-37.2}
    pcbRotation={270} />
    <trace from=".R105 > .pin1" to="net.V3V3" />
    <trace from=".R105 > .pin2" to="net.PMIC_INT" />

    {/* Nordic nPM1300 PS 1.3 BUCK Tables 1/2: grounded VSET1=OFF;
        250..500k on VSET2=3.3V. Keep BUCK1 disabled in firmware. */}
    <resistor layer="bottom" name="R1"
    schX={-17}
    schY={10.7}
    schOrientation="vertical"
    schSectionName="power-management"
    resistance="0"
    manufacturerPartNumber="RC0402JR-070RL"
    supplierPartNumbers={{
      jlcpcb: ["C60485"],
      digikey: ["311-0.0JRCT-ND"],
    }}
    footprint="0402"
    pcbX={-1.8}
    pcbY={-27.3}
    pcbRotation={270} />
    <resistor layer="bottom" name="R2"
    schX={-18.5}
    schY={10.7}
    schOrientation="vertical"
    schSectionName="power-management"
    resistance="330k"
    tolerance="1%"
    manufacturerPartNumber="RC0402FR-07330KL"
    supplierPartNumbers={{
      jlcpcb: ["C138006"],
      digikey: ["311-330KLRCT-ND"],
    }}
    footprint="0402"
    pcbX={-4.4}
    pcbY={-30.4}
    pcbRotation={0} />
    <netlabel
      net="GND"
      connectsTo=".R1 > .pin2"
      schX={-17}
      schY={9.65}
      anchorSide="top"
    />
    <netlabel
      net="GND"
      connectsTo=".R2 > .pin2"
      schX={-18.5}
      schY={9.65}
      anchorSide="top"
    />
    <capacitor layer="bottom" name="C70"
    schX={-24.64}
    schY={15.2}
    schSectionName="power-management"
    capacitance="10uF"
    maxVoltageRating="25V"
    manufacturerPartNumber="CL21A106KAYNNNE"
    supplierPartNumbers={{
      jlcpcb: ["C15850"],
      digikey: ["1276-2891-1-ND"],
    }}
    footprint="0805"
    maxDecouplingTraceLength="2mm"
    pcbX={-8.2}
    pcbY={-44.4}
    pcbRotation={0} />
    <capacitor layer="bottom" name="C71"
    schX={-20.1}
    schY={15.2}
    schOrientation="vertical"
    schSectionName="power-management"
    capacitance="10uF"
    maxVoltageRating="25V"
    manufacturerPartNumber="CL21A106KAYNNNE"
    supplierPartNumbers={{
      jlcpcb: ["C15850"],
      digikey: ["1276-2891-1-ND"],
    }}
    footprint="0805"
    maxDecouplingTraceLength="6mm"
    pcbX={-5.05}
    pcbY={-51.2}
    pcbRotation={90} />
    <capacitor layer="bottom" name="C72"
    schX={20.7}
    schY={0.6}
    schOrientation="vertical"
    schSectionName="usb-input"
    capacitance="100nF"
    maxVoltageRating="16V"
    manufacturerPartNumber="GRM155R71C104KA88D"
    supplierPartNumbers={{ jlcpcb: ["C71629"] }}
    footprint="0402"
    pcbX={19.9}
    pcbY={-65}
    pcbRotation={0} />
    <capacitor layer="bottom" name="C73"
    schX={22.6}
    schY={0.6}
    schOrientation="vertical"
    schSectionName="usb-input"
    capacitance="100nF"
    maxVoltageRating="16V"
    manufacturerPartNumber="GRM155R71C104KA88D"
    supplierPartNumbers={{ jlcpcb: ["C71629"] }}
    footprint="0402"
    pcbX={19.9}
    pcbY={-68.3}
    pcbRotation={0} />
    {/* TI SLUSEC8C Rev C Table 8-1, page 12: grounded COMP/FSET
        selects compensation 1 at 2.25MHz for the distributed output network.
        Two local 10uF nominal capacitors give margin above its 10uF effective
        minimum; the complete network remains below the 200uF maximum. */}
    <capacitor
      layer="bottom"
      name="C74"
      schX={-17.58}
      schY={11.9}
      schOrientation="vertical"
      schSectionName="power-management"
      capacitance="10pF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM1555C1H100JA01D"
      supplierPartNumbers={{ digikey: ["490-5921-1-ND"] }}
      footprint="0402"
      pcbX={-1.35}
      pcbY={-46.7}
      pcbRotation={270}
    />
    <capacitor
      layer="bottom"
      name="C75"
      schX={-18.71}
      schY={13.3}
      schOrientation="vertical"
      schSectionName="power-management"
      capacitance="10uF"
      maxVoltageRating="25V"
      manufacturerPartNumber="CL21A106KAYNNNE"
      supplierPartNumbers={{
        jlcpcb: ["C15850"],
        digikey: ["1276-2891-1-ND"],
      }}
      footprint="0805"
      maxDecouplingTraceLength="6mm"
      pcbX={-7.65}
      pcbY={-51.2}
      pcbRotation={90}
    />
    {/* VOUT = 0.6V * (1 + 52.3k / 13.0k) = 3.01385V nominal.
        The 1% resistor-only range is 2.966-3.063V; including +/-1% VFB gives
        2.936-3.093V under the datasheet's stated regulation conditions. */}
    <resistor layer="bottom" name="R70"
    schX={-20.93}
    schY={11.9}
    schOrientation="vertical"
    schSectionName="power-management"
    resistance="52.3k"
    tolerance="1%"
    manufacturerPartNumber="RC0402FR-0752K3L"
    supplierPartNumbers={{
      jlcpcb: ["C276275"],
      digikey: ["YAG3179CT-ND"],
    }}
    footprint="0402"
    pcbX={-2.7}
    pcbY={-46.7}
    pcbRotation={270} />
    <resistor layer="bottom" name="R75"
    schX={-21.5}
    schY={10.5}
    schOrientation="vertical"
    schSectionName="power-management"
    resistance="13k"
    tolerance="1%"
    manufacturerPartNumber="RC0402FR-0713KL"
    supplierPartNumbers={{ digikey: ["311-13.0KLRCT-ND"] }}
    footprint="0402"
    pcbX={-2.7}
    pcbY={-48.7}
    pcbRotation={90} />
    <resistor layer="bottom" name="R71"
    schX={-25}
    schY={12.5}
    schOrientation="vertical"
    schSectionName="power-management"
    resistance="100k"
    tolerance="5%"
    manufacturerPartNumber="RC0402JR-07100KL"
    supplierPartNumbers={{
      jlcpcb: ["C106234"],
      digikey: ["311-100KJRCT-ND"],
    }}
    footprint="0402"
    pcbX={-5.05}
    pcbY={-42.7}
    pcbRotation={270} />
    <B3U_1000P layer="bottom" name="SW1"
    schX={-11.8}
    schY={11}
    schSectionName="power-management"
    pcbX={-8.5}
    pcbY={-30.7}
    pcbRotation={0} />

    <trace from=".J1 > .VBUS1" to="net.VBUS_RAW" thickness="0.4mm" />
    <trace from=".J1 > .VBUS2" to="net.VBUS_RAW" thickness="0.4mm" />
    <trace
      from=".J1 > .GND1"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.4mm"
    />
    <trace
      from=".J1 > .GND2"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.4mm"
    />
    <trace
      from=".J1 > .EH1"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.4mm"
    />
    <trace
      from=".J1 > .EH2"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.4mm"
    />
    <trace
      from=".J1 > .EH3"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.4mm"
    />
    <trace
      from=".J1 > .EH4"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.4mm"
    />
    <trace from=".J1 > .CC1" to=".U21 > .IO11" />
    <trace from=".U21 > .IO12" to=".U2 > .CC1" />
    <trace from=".J1 > .CC2" to=".U21 > .IO21" />
    <trace from=".U21 > .IO22" to=".U2 > .CC2" />
    <trace from=".U21 > .VBUS" to="net.VBUS_USB" />
    <trace from=".U21 > .GND" to="net.GND" routingPhaseIndex={1} />
    <trace
      from=".J1 > .DP1"
      to="net.USB_DP_CONNECTOR"
      thickness="0.2704mm"
      maxViaCount={0}
    />
    <trace
      from=".J1 > .DP2"
      to="net.USB_DP_CONNECTOR"
      thickness="0.2704mm"
      maxViaCount={0}
    />
    <trace
      from=".J1 > .DN1"
      to="net.USB_DN_CONNECTOR"
      thickness="0.2704mm"
      maxViaCount={0}
    />
    <trace
      from=".J1 > .DN2"
      to="net.USB_DN_CONNECTOR"
      thickness="0.2704mm"
      maxViaCount={0}
    />
    {/* ST DS4260 Rev 7 pp. 1-2 shows symmetric I/O1 (pins 1/6) and
        I/O2 (pins 3/4) cells; Table 2 rates any I/O pin and specifies
        0.015 pF I/O-to-GND matching. Channel 2 carries DP here so the
        bottom-side 90-degree placement preserves pair ordering. */}
    <trace
      from=".U1 > .IO21"
      to="net.USB_DP_CONNECTOR"
      thickness="0.2704mm"
      maxViaCount={0}
    />
    <trace
      from=".U1 > .IO22"
      to="net.USB_DP"
      thickness="0.2704mm"
      maxViaCount={0}
    />
    <trace
      from=".U1 > .IO11"
      to="net.USB_DN_CONNECTOR"
      thickness="0.2704mm"
      maxViaCount={0}
    />
    <trace
      from=".U1 > .IO12"
      to="net.USB_DN"
      thickness="0.2704mm"
      maxViaCount={0}
    />
    <trace from=".U1 > .VBUS" to="net.VBUS_USB" />
    <trace from=".U1 > .GND" to="net.GND" routingPhaseIndex={1} />
    <trace
      from=".F20 > .pin2"
      to=".D20 > .C"
      thickness="0.8mm"
      maxViaCount={0}
    />
    <trace
      from=".F20 > .pin2"
      to=".C1 > .pin1"
      thickness="0.8mm"
      maxViaCount={0}
    />
    <trace
      from=".U1 > .VBUS"
      to=".C1 > .pin1"
      thickness="0.3mm"
      maxViaCount={0}
    />
    <trace
      from=".U1 > .VBUS"
      to=".C72 > .pin1"
      thickness="0.3mm"
      maxViaCount={0}
    />
    <trace
      from=".U21 > .VBUS"
      to=".C73 > .pin1"
      thickness="0.3mm"
      maxViaCount={0}
    />
    <netlabel
      net="GND"
      connectsTo=".D20 > .A"
      schX={18.05}
      schY={0.6}
      anchorSide="left"
    />
    <netlabel
      net="VBUS_USB"
      connectsTo=".C1 > .pin1"
      schX={19.2}
      schY={1.25}
      anchorSide="bottom"
    />
    <netlabel
      net="GND"
      connectsTo=".C1 > .pin2"
      schX={19.2}
      schY={0}
      anchorSide="top"
    />
    <netlabel
      net="VBUS_USB"
      connectsTo=".C72 > .pin1"
      schX={20.7}
      schY={1.25}
      anchorSide="bottom"
    />
    <netlabel
      net="GND"
      connectsTo=".C72 > .pin2"
      schX={20.7}
      schY={0}
      anchorSide="top"
    />
    <netlabel
      net="VBUS_USB"
      connectsTo=".C73 > .pin1"
      schX={22.6}
      schY={1.25}
      anchorSide="bottom"
    />
    <netlabel
      net="GND"
      connectsTo=".C73 > .pin2"
      schX={22.6}
      schY={0}
      anchorSide="top"
    />

    <netlabel
      net="VBUS_USB"
      connectsTo=".U2 > .VBUS"
      schX={-13.75}
      schY={13.1}
      anchorSide="left"
    />
    <trace
      from=".U2 > .VBUSOUT"
      to=".C5 > .pin1"
      thickness="0.3mm"
      maxViaCount={0}
    />
    <trace from=".C5 > .pin2" to="net.GND" />
    <netlabel
      net="VSYS"
      connectsTo=".U2 > .VSYS"
      schX={-13.75}
      schY={12.9}
      anchorSide="left"
    />
    <trace from=".U2 > .PVDD" to="net.VSYS" thickness="0.8mm" />
    <netlabel
      net="VSYS"
      connectsTo=".C4 > .pin1"
      schX={-20.7}
      schY={18.55}
      anchorSide="bottom"
    />
    <trace from=".C12 > .pin1" to="net.VSYS" thickness="0.3mm" />
    <trace from=".C12 > .pin2" to="net.GND" />
    <trace from=".C2 > .pin1" to="net.VSYS" thickness="0.5mm" />
    <trace from=".C2 > .pin2" to="net.GND" />
    <trace from=".C3 > .pin1" to="net.VSYS" thickness="0.5mm" />
    <trace from=".C3 > .pin2" to="net.GND" />
    <trace from=".C10 > .pin1" to="net.VSYS" thickness="0.3mm" />
    <trace from=".C10 > .pin2" to="net.GND" />
    <netlabel
      net="VSYS"
      connectsTo=".C11 > .pin1"
      schX={-16.2}
      schY={18.55}
      anchorSide="bottom"
    />
    <trace from=".C11 > .pin2" to="net.GND" />

    <trace
      from=".J2 > .BAT_POS"
      to=".F21 > .pin1"
      thickness="0.8mm"
      maxViaCount={0}
    />
    <trace
      from=".F21 > .pin2"
      to="net.BAT_FUSED"
      thickness="0.8mm"
      maxViaCount={0}
    />
    <trace from=".Q20 > .D" to="net.BAT_FUSED" thickness="0.8mm" />
    <trace
      from=".Q20 > .S"
      to="net.BAT_COMMON"
      thickness="0.8mm"
      maxViaCount={0}
    />
    <trace from=".Q21 > .S" to="net.BAT_COMMON" thickness="0.8mm" />
    <trace from=".Q21 > .D" to="net.VBAT" thickness="0.8mm" />
    <trace from=".Q20 > .G" to="net.BAT_GATE" />
    <trace from=".Q21 > .G" to="net.BAT_GATE" />
    <trace from=".R72 > .pin1" to="net.BAT_GATE" />
    <trace from=".R72 > .pin2" to="net.BAT_COMMON" />
    <trace from=".Q22 > .C" to="net.BAT_GATE" />
    <trace from=".Q22 > .E" to="net.GND" />
    <trace from=".R73 > .pin1" to="net.BAT_FUSED" />
    <trace from=".R73 > .pin2" to="net.BAT_SENSE" />
    <trace from=".R74 > .pin1" to="net.BAT_SENSE" />
    <trace from=".R74 > .pin2" to="net.GND" />
    <trace from=".Q22 > .B" to="net.BAT_SENSE" />
    <trace from=".D21 > .pin1" to="net.BAT_SENSE" />
    <trace from=".D21 > .pin2" to="net.GND" />
    <trace from=".J2 > .BAT_NEG" to="net.GND" routingPhaseIndex={1} thickness="0.8mm" />
    <trace from=".TH1 > .NTC" to=".U2 > .NTC" />
    <trace from=".TH1 > .NTC_RETURN" to="net.GND" />
    {/* Jauch LP735977JH part 246524 exposes only protected AWG20 +/- leads.
        Its internal 10k/B3435 NTC is not exposed. TH1 is a separate insulated
        Eaton NRL3104F3380B1F. Charging remains disabled until the pack,
        sensor coupling, and profile are qualified. */}
    <netlabel
      net="VBAT"
      connectsTo=".U2 > .VBAT"
      schX={-13.75}
      schY={12.7}
      anchorSide="left"
    />
    <trace from=".C6 > .pin1" to="net.VBAT" thickness="0.5mm" />
    <trace from=".C6 > .pin2" to="net.GND" />
    <trace from=".U2 > .PVSS1" to="net.GND" />
    <trace from=".U2 > .PVSS2" to="net.GND" />
    <trace from=".U2 > .AVSS" to="net.GND" />

    <trace from=".U2 > .VDDIO" to="net.V3V3" thickness="0.25mm" />
    <trace from=".C9 > .pin1" to="net.V3V3" />
    <trace from=".C9 > .pin2" to="net.GND" />
    <trace from=".U2 > .SDA" to="net.I2C_SDA" />
    <trace from=".U2 > .SCL" to="net.I2C_SCL" />
    <trace from=".U2 > .GPIO0" to="net.PMIC_INT" />
    <trace from=".U2 > .SHPHLD" to=".SW1 > .pin1" />
    <trace from=".SW1 > .pin2" to="net.GND" routingPhaseIndex={1} />

    <trace from=".U2 > .VSET1" to=".R1 > .pin1" />

    <trace from=".U2 > .VSET2" to=".R2 > .pin1" />
    <trace
      from=".U2 > .SW2"
      to=".L2 > .pin2"
      thickness="0.4mm"
      maxViaCount={0}
    />
    <trace
      from=".U2 > .VOUT2"
      to="net.V3V3"
      thickness="0.25mm"
      maxViaCount={0}
    />
    <trace from=".C8 > .pin1" to="net.V3V3" />
    <trace from=".C8 > .pin2" to="net.GND" />

    <trace
      from=".U20 > .VIN"
      to=".C70 > .pin1"
      thickness="0.25mm"
      maxViaCount={0}
    />
    <trace from=".C70 > .pin1" to="net.VSYS" thickness="0.6mm" />
    <trace from=".C70 > .pin2" to="net.GND" />
    <netlabel
      net="GND"
      connectsTo=".U20 > .GND"
      schX={-22.9}
      schY={12}
      anchorSide="top"
    />
    <netlabel
      net="GND"
      connectsTo=".U20 > .MODE_SYNC"
      schX={-24.3}
      schY={13.6}
      anchorSide="right"
    />
    <netlabel
      net="GND"
      connectsTo=".U20 > .COMP_FSET"
      schX={-24.3}
      schY={12.8}
      anchorSide="right"
    />
    <trace from=".R70 > .pin1" to="net.VPERIPH" />
    <trace from=".R70 > .pin2" to="net.VPERIPH_FB" />
    <trace from=".R75 > .pin1" to="net.VPERIPH_FB" />
    <trace from=".R75 > .pin2" to="net.GND" routingPhaseIndex={1} />
    <trace from=".C74 > .pin1" to="net.VPERIPH" />
    <trace from=".C74 > .pin2" to="net.VPERIPH_FB" />
    <netlabel
      net="VPERIPH_FB"
      connectsTo=".U20 > .FB"
      schX={-19.8}
      schY={12.9}
    />
    <trace from=".U2 > .GPIO1" to="net.VPERIPH_EN" />
    <trace from=".U20 > .EN" to="net.VPERIPH_EN" />
    <trace from=".R71 > .pin1" to="net.VPERIPH_EN" />
    <netlabel
      net="VPERIPH_EN"
      connectsTo=".U20 > .EN"
      schX={-24.3}
      schY={14.4}
      anchorSide="right"
    />
    <netlabel
      net="GND"
      connectsTo=".R71 > .pin2"
      schX={-25}
      schY={11.9}
      anchorSide="top"
    />
    <trace
      from=".U20 > .SW"
      to=".L20 > .pin1"
      thickness="0.25mm"
      maxViaCount={0}
    />
    <trace
      from=".L20 > .pin2"
      to=".C71 > .pin1"
      thickness="0.6mm"
      maxViaCount={0}
    />
    <trace from=".C75 > .pin1" to="net.VPERIPH" />
    <trace from=".C75 > .pin2" to="net.GND" />
    <trace from=".C71 > .pin2" to="net.GND" />
  </group>
);
