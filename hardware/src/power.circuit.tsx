import { A_0467002_NRHF as BatteryFuse } from "../imports/A_0467002_NRHF";
import { A_1N4148WS_7_F as BaseClampDiode } from "../imports/A_1N4148WS_7_F";
import { AO3401A as BatteryProtectionPmos } from "../imports/AO3401A";
import { B3U_1000P } from "../imports/B3U_1000P";
import { DFE252010F_2R2M_P2 } from "../imports/DFE252010F_2R2M_P2/DFE252010F_2R2M_P2";
import { ESDA7P60_1U1M } from "../imports/ESDA7P60_1U1M";
import { MMBT3904LT1G as PolaritySenseNpn } from "../imports/MMBT3904LT1G";
import { TPS62840DLCR } from "../imports/TPS62840DLCR";
import { nPM1300_QEAA_R as NPM1300 } from "../imports/nPM1300_QEAA_R7/nPM1300_QEAA_R7";
import { USB4105_GF_A } from "../imports/USB4105_GF_A/USB4105_GF_A";
import { USBLC6_2SC6 } from "../imports/USBLC6_2SC6/USBLC6_2SC6";
import { BatteryConnector } from "./parts";

export const PowerCircuit = () => (
  <group
    name="Power"
    schTitle="Power and Battery"
    schSheetName="Main"
    pcbX={0}
    pcbY={0}
    schX={-12}
    schY={19}
    schWidth={38}
    schHeight={30}
    schPadding="1mm"
  >
    <schematicsection
      name="usb-input"
      displayName="USB-C Input and Protection"
    />
    <schematicsection name="power-management" />
    <schematictext
      text="Power Management"
      schX={-13.5}
      schY={9.5}
      anchor="top_left"
      fontSize={0.18}
    />
    <schematicsection
      name="battery-input"
      displayName="Battery Input Protection"
    />

    <USB4105_GF_A
      name="J1"
      schX={-9}
      schY={-4.3}
      schSectionName="usb-input"
      pcbX={0}
      pcbY={-58.27}
      pcbRotation={0}
    />
    <USBLC6_2SC6
      name="U1"
      schX={-2.8}
      schY={-6.5}
      schSectionName="usb-input"
      pcbX={-5}
      pcbY={-50.5}
    />
    <USBLC6_2SC6
      name="U21"
      schX={-2.8}
      schY={-3.4}
      schSectionName="usb-input"
      pcbX={0}
      pcbY={-50.5}
    />
    <fuse
      name="F20"
      schX={-11}
      schY={-8.5}
      schSectionName="usb-input"
      currentRating="1.5A"
      voltageRating="24V"
      footprint="1812"
      manufacturerPartNumber="MF-MSMF150/24X-2"
      supplierPartNumbers={{ jlcpcb: ["C78695"] }}
      pcbX={6}
      pcbY={-50.5}
    />
    <ESDA7P60_1U1M
      name="D20"
      schX={-8.5}
      schY={-8.5}
      schSectionName="usb-input"
      pcbX={11}
      pcbY={-50.5}
    />
    <NPM1300
      name="U2"
      schX={-2.5}
      schY={3.5}
      schSectionName="power-management"
      noConnect={["SW1", "VOUT1"]}
      pcbX={-16}
      pcbY={-26}
    />
    <via
      name="V20"
      connectsTo="net.GND"
      fromLayer="top"
      toLayer="bottom"
      holeDiameter="0.2mm"
      outerDiameter="0.45mm"
      pcbX={-16.7}
      pcbY={-26.7}
    />
    <via
      name="V21"
      connectsTo="net.GND"
      fromLayer="top"
      toLayer="bottom"
      holeDiameter="0.2mm"
      outerDiameter="0.45mm"
      pcbX={-15.3}
      pcbY={-26.7}
    />
    <via
      name="V22"
      connectsTo="net.GND"
      fromLayer="top"
      toLayer="bottom"
      holeDiameter="0.2mm"
      outerDiameter="0.45mm"
      pcbX={-16.7}
      pcbY={-25.3}
    />
    <via
      name="V23"
      connectsTo="net.GND"
      fromLayer="top"
      toLayer="bottom"
      holeDiameter="0.2mm"
      outerDiameter="0.45mm"
      pcbX={-15.3}
      pcbY={-25.3}
    />
    <via
      name="V24"
      connectsTo="net.GND"
      fromLayer="top"
      toLayer="bottom"
      holeDiameter="0.3mm"
      outerDiameter="0.6mm"
      pcbX={-19.2}
      pcbY={-24.75}
    />
    <via
      name="V25"
      connectsTo="net.GND"
      fromLayer="top"
      toLayer="bottom"
      holeDiameter="0.3mm"
      outerDiameter="0.6mm"
      pcbX={-19.2}
      pcbY={-26.75}
    />
    <via
      name="V26"
      connectsTo="net.GND"
      fromLayer="top"
      toLayer="bottom"
      holeDiameter="0.3mm"
      outerDiameter="0.6mm"
      pcbX={-8}
      pcbY={-29}
    />
    <via
      name="V27"
      connectsTo="net.GND"
      fromLayer="top"
      toLayer="bottom"
      holeDiameter="0.3mm"
      outerDiameter="0.6mm"
      pcbX={13}
      pcbY={-52.5}
    />
    <TPS62840DLCR
      name="U20"
      schX={-9.3}
      schY={3.5}
      schSectionName="power-management"
      pcbX={-16}
      pcbY={-12}
    />
    <BatteryConnector
      name="J2"
      schX={-8}
      schY={-12}
      schSectionName="battery-input"
      pcbX={-21}
      pcbY={6}
      pcbRotation={90}
    />
    {/* Common-source PMOS pair blocks reverse insertion even when USB powers VBAT. */}
    <BatteryFuse
      name="F21"
      schX={-11}
      schY={-12}
      schSectionName="battery-input"
      pcbX={-18}
      pcbY={10.5}
    />
    <BatteryProtectionPmos
      name="Q20"
      schX={-8}
      schY={-14.8}
      schSectionName="battery-input"
      pcbX={-17}
      pcbY={6}
    />
    <BatteryProtectionPmos
      name="Q21"
      schX={-5}
      schY={-14.8}
      schSectionName="battery-input"
      pcbX={-12.8}
      pcbY={6}
    />
    <PolaritySenseNpn
      name="Q22"
      schX={-1.5}
      schY={-14}
      schSectionName="battery-input"
      pcbX={-8.3}
      pcbY={6}
    />
    <BaseClampDiode
      name="D21"
      schX={-3.5}
      schY={-12}
      schSectionName="battery-input"
      pcbX={-3}
      pcbY={5.5}
    />
    {/* Q22 enables the pair only for positive BAT+; D21 clamps reverse VBE. */}
    <resistor
      name="R72"
      schX={-10.5}
      schY={-14.8}
      schSectionName="battery-input"
      resistance="470k"
      tolerance="5%"
      manufacturerPartNumber="RC0402JR-07470KL"
      supplierPartNumbers={{ digikey: ["311-470KJRCT-ND"] }}
      footprint="0402"
      pcbX={-12.8}
      pcbY={9}
    />
    <resistor
      name="R73"
      schX={-5}
      schY={-16.5}
      schSectionName="battery-input"
      resistance="470k"
      tolerance="5%"
      manufacturerPartNumber="RC0402JR-07470KL"
      supplierPartNumbers={{ digikey: ["311-470KJRCT-ND"] }}
      footprint="0402"
      pcbX={-7}
      pcbY={9}
    />
    <resistor
      name="R74"
      schX={-1.5}
      schY={-12}
      schSectionName="battery-input"
      resistance="1M"
      tolerance="5%"
      manufacturerPartNumber="RC0402JR-071ML"
      supplierPartNumbers={{ digikey: ["311-1.0MJRCT-ND"] }}
      footprint="0402"
      pcbX={-4.8}
      pcbY={9}
    />
    <DFE252010F_2R2M_P2
      name="L2"
      schX={-4.3}
      schY={5.2}
      schSectionName="power-management"
      pcbX={-21.1}
      pcbY={-26}
    />
    <DFE252010F_2R2M_P2
      name="L20"
      schX={-7.2}
      schY={3.5}
      schSectionName="power-management"
      pcbX={-12.5}
      pcbY={-12}
    />

    <capacitor
      name="C1"
      schX={-6.5}
      schY={-8.5}
      schSectionName="usb-input"
      capacitance="1uF"
      maxVoltageRating="10V"
      manufacturerPartNumber="CL10A105KP8NNNC"
      supplierPartNumbers={{
        jlcpcb: ["C26413"],
        digikey: ["1276-1182-1-ND"],
      }}
      footprint="0603"
      pcbX={-10.5}
      pcbY={-22.5}
    />
    <capacitor
      name="C2"
      schX={-11}
      schY={8.2}
      schSectionName="power-management"
      capacitance="10uF"
      maxVoltageRating="25V"
      manufacturerPartNumber="CL21A106KAYNNNE"
      supplierPartNumbers={{
        jlcpcb: ["C15850"],
        digikey: ["1276-2891-1-ND"],
      }}
      footprint="0805"
      pcbX={-21}
      pcbY={-21.3}
    />
    <capacitor
      name="C3"
      schX={-9.6}
      schY={8.2}
      schSectionName="power-management"
      capacitance="10uF"
      maxVoltageRating="25V"
      manufacturerPartNumber="CL21A106KAYNNNE"
      supplierPartNumbers={{
        jlcpcb: ["C15850"],
        digikey: ["1276-2891-1-ND"],
      }}
      footprint="0805"
      pcbX={-21}
      pcbY={-33}
    />
    <capacitor
      name="C4"
      schX={-8.2}
      schY={8.2}
      schSectionName="power-management"
      capacitance="10uF"
      maxVoltageRating="25V"
      manufacturerPartNumber="CL21A106KAYNNNE"
      supplierPartNumbers={{
        jlcpcb: ["C15850"],
        digikey: ["1276-2891-1-ND"],
      }}
      footprint="0805"
      pcbX={-10.5}
      pcbY={-30}
    />
    <capacitor
      name="C5"
      schX={0.5}
      schY={1.8}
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
      pcbX={-10.5}
      pcbY={-25}
    />
    <capacitor
      name="C6"
      schX={-1.5}
      schY={-16.5}
      schSectionName="battery-input"
      capacitance="2.2uF"
      maxVoltageRating="10V"
      manufacturerPartNumber="CL10A225KP8NNNC"
      supplierPartNumbers={{
        jlcpcb: ["C1607"],
        digikey: ["1276-1085-1-ND"],
      }}
      footprint="0603"
      pcbX={-10.5}
      pcbY={-27.5}
    />
    <capacitor
      name="C8"
      schX={0.5}
      schY={4}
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
      pcbX={-21.4}
      pcbY={-28.8}
      pcbRotation={0}
    />
    <capacitor
      name="C9"
      schX={-6.5}
      schY={8.2}
      schSectionName="power-management"
      capacitance="100nF"
      maxVoltageRating="16V"
      manufacturerPartNumber="GRM155R71C104KA88D"
      supplierPartNumbers={{ jlcpcb: ["C71629"] }}
      footprint="0402"
      pcbX={-13.5}
      pcbY={-31.3}
    />
    <capacitor
      name="C10"
      schX={-5.1}
      schY={8.2}
      schSectionName="power-management"
      capacitance="100nF"
      maxVoltageRating="16V"
      manufacturerPartNumber="GRM155R71C104KA88D"
      supplierPartNumbers={{ jlcpcb: ["C71629"] }}
      footprint="0402"
      pcbX={-20.8}
      pcbY={-23.5}
    />
    <capacitor
      name="C11"
      schX={-3.7}
      schY={8.2}
      schSectionName="power-management"
      capacitance="100nF"
      maxVoltageRating="16V"
      manufacturerPartNumber="GRM155R71C104KA88D"
      supplierPartNumbers={{ jlcpcb: ["C71629"] }}
      footprint="0402"
      pcbX={-18}
      pcbY={-30.5}
    />
    <capacitor
      name="C12"
      schX={-2.3}
      schY={8.2}
      schSectionName="power-management"
      capacitance="100nF"
      maxVoltageRating="16V"
      manufacturerPartNumber="GRM155R71C104KA88D"
      supplierPartNumbers={{ jlcpcb: ["C71629"] }}
      footprint="0402"
      pcbX={-10.5}
      pcbY={-32.3}
    />

    <resistor
      name="R1"
      schX={-4.2}
      schY={0.3}
      schSectionName="power-management"
      resistance="0"
      manufacturerPartNumber="RC0402JR-070RL"
      supplierPartNumbers={{ digikey: ["311-0.0JRCT-ND"] }}
      footprint="0402"
      pcbX={-10}
      pcbY={-19.5}
    />
    <resistor
      name="R2"
      schX={-2.8}
      schY={0.3}
      schSectionName="power-management"
      resistance="330k"
      tolerance="1%"
      manufacturerPartNumber="RC0402FR-07330KL"
      supplierPartNumbers={{ digikey: ["311-330KLRCT-ND"] }}
      footprint="0402"
      pcbX={-12.2}
      pcbY={-19.5}
    />
    <capacitor
      name="C70"
      schX={-10.7}
      schY={5.7}
      schSectionName="power-management"
      capacitance="4.7uF"
      maxVoltageRating="10V"
      manufacturerPartNumber="CL10A475KP8NNNC"
      supplierPartNumbers={{
        jlcpcb: ["C1705"],
        digikey: ["1276-1044-1-ND"],
      }}
      footprint="0603"
      maxDecouplingTraceLength="2mm"
      pcbX={-16.5}
      pcbY={-14.25}
      pcbRotation={180}
    />
    <capacitor
      name="C71"
      schX={-7.2}
      schY={1.5}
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
      pcbX={-13}
      pcbY={-14.55}
      pcbRotation={180}
    />
    <capacitor
      name="C72"
      schX={-4.7}
      schY={-8.5}
      schSectionName="usb-input"
      capacitance="100nF"
      maxVoltageRating="16V"
      manufacturerPartNumber="GRM155R71C104KA88D"
      supplierPartNumbers={{ jlcpcb: ["C71629"] }}
      footprint="0402"
      pcbX={-8.2}
      pcbY={-50.5}
    />
    <capacitor
      name="C73"
      schX={-2.8}
      schY={-8.5}
      schSectionName="usb-input"
      capacitance="100nF"
      maxVoltageRating="16V"
      manufacturerPartNumber="GRM155R71C104KA88D"
      supplierPartNumbers={{ jlcpcb: ["C71629"] }}
      footprint="0402"
      pcbX={-10.5}
      pcbY={-50.5}
    />
    <resistor
      name="R70"
      schX={-9.2}
      schY={1.2}
      schSectionName="power-management"
      resistance="52.3k"
      tolerance="1%"
      manufacturerPartNumber="RC0402FR-0752K3L"
      supplierPartNumbers={{ digikey: ["YAG3179CT-ND"] }}
      footprint="0402"
      pcbX={-9.5}
      pcbY={-12}
    />
    <resistor
      name="R71"
      schX={-10.8}
      schY={2.7}
      schSectionName="power-management"
      resistance="100k"
      tolerance="5%"
      manufacturerPartNumber="RC0402JR-07100KL"
      supplierPartNumbers={{ digikey: ["311-100KJRCT-ND"] }}
      footprint="0402"
      pcbX={-9.5}
      pcbY={-15}
    />
    <B3U_1000P
      name="SW1"
      schX={0.7}
      schY={0.1}
      schSectionName="power-management"
      pcbX={-19}
      pcbY={-1}
    />

    <trace from=".J1 > .VBUS1" to="net.VBUS_RAW" thickness="0.4mm" />
    <trace from=".J1 > .VBUS2" to="net.VBUS_RAW" thickness="0.4mm" />
    <trace from=".J1 > .VBUS3" to="net.VBUS_RAW" thickness="0.4mm" />
    <trace from=".J1 > .VBUS4" to="net.VBUS_RAW" thickness="0.4mm" />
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
      from=".J1 > .GND3"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.4mm"
    />
    <trace
      from=".J1 > .GND4"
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
    <trace
      from=".U1 > .IO11"
      to="net.USB_DP_CONNECTOR"
      thickness="0.2704mm"
      maxViaCount={0}
    />
    <trace
      from=".U1 > .IO12"
      to="net.USB_DP"
      thickness="0.2704mm"
      maxViaCount={0}
    />
    <trace
      from=".U1 > .IO21"
      to="net.USB_DN_CONNECTOR"
      thickness="0.2704mm"
      maxViaCount={0}
    />
    <trace
      from=".U1 > .IO22"
      to="net.USB_DN"
      thickness="0.2704mm"
      maxViaCount={0}
    />
    <trace from=".U1 > .VBUS" to="net.VBUS_USB" />
    <trace from=".U1 > .GND" to="net.GND" routingPhaseIndex={1} />
    <trace from=".C72 > .pin1" to="net.VBUS_USB" thickness="0.3mm" />
    <trace
      from=".C72 > .pin2"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.3mm"
    />
    <trace from=".C73 > .pin1" to="net.VBUS_USB" thickness="0.3mm" />
    <trace
      from=".C73 > .pin2"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.3mm"
    />
    <trace from=".D20 > .C" to="net.VBUS_USB" thickness="0.8mm" />
    <trace
      from=".D20 > .A"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.8mm"
    />
    <trace from=".F20 > .pin1" to="net.VBUS_RAW" thickness="0.8mm" />
    <trace from=".F20 > .pin2" to="net.VBUS_USB" thickness="0.8mm" />
    <trace from=".C1 > .pin1" to="net.VBUS_USB" thickness="0.5mm" />
    <trace
      from=".C1 > .pin2"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.5mm"
    />

    <trace from=".U2 > .VBUS" to="net.VBUS_USB" thickness="0.8mm" />
    <trace from=".U2 > .VBUSOUT" to=".C5 > .pin1" thickness="0.3mm" />
    <trace
      from=".C5 > .pin2"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.3mm"
    />
    <trace from=".U2 > .VSYS" to="net.VSYS" thickness="0.8mm" />
    <trace from=".U2 > .PVDD" to="net.VSYS" thickness="0.8mm" />
    <trace from=".C4 > .pin1" to="net.VSYS" thickness="0.5mm" />
    <trace
      from=".C4 > .pin2"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.5mm"
    />
    <trace from=".C12 > .pin1" to="net.VSYS" thickness="0.3mm" />
    <trace
      from=".C12 > .pin2"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.3mm"
    />
    <trace from=".C2 > .pin1" to="net.VSYS" thickness="0.5mm" />
    <trace
      from=".C2 > .pin2"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.5mm"
    />
    <trace from=".C3 > .pin1" to="net.VSYS" thickness="0.5mm" />
    <trace
      from=".C3 > .pin2"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.5mm"
    />
    <trace from=".C10 > .pin1" to="net.VSYS" thickness="0.3mm" />
    <trace
      from=".C10 > .pin2"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.3mm"
    />
    <trace from=".C11 > .pin1" to="net.VSYS" thickness="0.3mm" />
    <trace
      from=".C11 > .pin2"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.3mm"
    />

    <trace from=".J2 > .BAT_POS" to=".F21 > .pin1" thickness="0.8mm" />
    <trace from=".F21 > .pin2" to="net.BAT_FUSED" thickness="0.8mm" />
    <trace from=".Q20 > .D" to="net.BAT_FUSED" thickness="0.8mm" />
    <trace from=".Q20 > .S" to="net.BAT_COMMON" thickness="0.8mm" />
    <trace from=".Q21 > .S" to="net.BAT_COMMON" thickness="0.8mm" />
    <trace from=".Q21 > .D" to="net.VBAT" thickness="0.8mm" />
    <trace from=".Q20 > .G" to="net.BAT_GATE" />
    <trace from=".Q21 > .G" to="net.BAT_GATE" />
    <trace from=".R72 > .pin1" to="net.BAT_GATE" />
    <trace from=".R72 > .pin2" to="net.BAT_COMMON" />
    <trace from=".Q22 > .C" to="net.BAT_GATE" />
    <trace from=".Q22 > .E" to="net.GND" routingPhaseIndex={1} />
    <trace from=".R73 > .pin1" to="net.BAT_FUSED" />
    <trace from=".R73 > .pin2" to="net.BAT_SENSE" />
    <trace from=".R74 > .pin1" to="net.BAT_SENSE" />
    <trace from=".R74 > .pin2" to="net.GND" routingPhaseIndex={1} />
    <trace from=".Q22 > .B" to="net.BAT_SENSE" />
    <trace from=".D21 > .pin1" to="net.BAT_SENSE" />
    <trace from=".D21 > .pin2" to="net.GND" routingPhaseIndex={1} />
    <trace from=".J2 > .NTC" to=".U2 > .NTC" />
    <trace
      from=".J2 > .BAT_NEG"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.8mm"
    />
    <trace from=".U2 > .VBAT" to="net.VBAT" thickness="0.8mm" />
    <trace from=".C6 > .pin1" to="net.VBAT" thickness="0.5mm" />
    <trace
      from=".C6 > .pin2"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.5mm"
    />

    <trace
      name="PMIC_PVSS1_GND"
      from=".U2 > .PVSS1"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.5mm"
    />
    <trace
      name="PMIC_PVSS2_GND"
      from=".U2 > .PVSS2"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.5mm"
    />
    <trace
      name="PMIC_AVSS_GND"
      from=".U2 > .AVSS"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.3mm"
    />
    <trace from=".U2 > .VDDIO" to="net.V3V3" thickness="0.25mm" />
    <trace from=".C9 > .pin1" to="net.V3V3" thickness="0.25mm" />
    <trace
      from=".C9 > .pin2"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.25mm"
    />
    <trace from=".U2 > .SDA" to="net.I2C_SDA" />
    <trace from=".U2 > .SCL" to="net.I2C_SCL" />
    <trace from=".U2 > .GPIO0" to="net.PMIC_INT" />
    <trace from=".U2 > .SHPHLD" to=".SW1 > .pin1" />
    <trace from=".SW1 > .pin2" to="net.GND" routingPhaseIndex={1} />

    <trace from=".U2 > .VSET1" to=".R1 > .pin1" />
    <trace from=".R1 > .pin2" to="net.GND" routingPhaseIndex={1} />

    <trace from=".U2 > .VSET2" to=".R2 > .pin1" />
    <trace from=".R2 > .pin2" to="net.GND" routingPhaseIndex={1} />
    <trace from=".U2 > .SW2" to=".L2 > .pin2" thickness="0.4mm" />
    <trace from=".L2 > .pin1" to="net.V3V3" thickness="0.4mm" />
    <trace from=".U2 > .VOUT2" to="net.V3V3" thickness="0.25mm" />
    <trace from=".C8 > .pin1" to="net.V3V3" thickness="0.4mm" />
    <trace
      from=".C8 > .pin2"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.4mm"
    />

    <trace from=".U20 > .VIN" to=".C70 > .pin1" thickness="0.6mm" />
    <trace from=".C70 > .pin1" to="net.VSYS" thickness="0.6mm" />
    <trace
      from=".C70 > .pin2"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.6mm"
    />
    <trace
      from=".U20 > .GND"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.6mm"
    />
    <trace from=".U20 > .MODE" to="net.GND" routingPhaseIndex={1} />
    <trace from=".U20 > .STOP" to="net.GND" routingPhaseIndex={1} />
    <trace from=".U20 > .VSET" to=".R70 > .pin1" />
    <trace from=".R70 > .pin2" to="net.GND" routingPhaseIndex={1} />
    <trace from=".U20 > .EN" to=".U2 > .GPIO1" />
    <trace from=".R71 > .pin1" to=".U20 > .EN" />
    <trace from=".R71 > .pin2" to="net.GND" routingPhaseIndex={1} />
    <trace from=".U20 > .SW" to=".L20 > .pin1" thickness="0.5mm" />
    <trace from=".L20 > .pin2" to="net.VPERIPH" thickness="0.6mm" />
    <trace from=".U20 > .VOS" to="net.VPERIPH" thickness="0.25mm" />
    <trace from=".C71 > .pin1" to="net.VPERIPH" thickness="0.6mm" />
    <trace
      from=".C71 > .pin2"
      to="net.GND"
      routingPhaseIndex={1}
      thickness="0.6mm"
    />
  </group>
);
