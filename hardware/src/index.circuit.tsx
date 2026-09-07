import { Fragment } from "react";
import { IoCircuit } from "./io.circuit";
import { McuCircuit } from "./mcu.circuit";
import { PowerCircuit } from "./power.circuit";

const routedNets = [
  ["GND", 0],
  ["VBUS_USB", 6],
  ["USB_DP_CONNECTOR", 8],
  ["USB_DN_CONNECTOR", 8],
  ["USB_DP", 8],
  ["USB_DN", 8],
  ["RF_IN", 7],
  ["RF_ANT", 7],
  ["VSYS", 6],
  ["VBAT", 6],
  ["V3V3", 6],
  ["VPERIPH", 6],
  ["DEC4_6", 5],
  ["EPD_SW", 9],
  ["EPD_VDD", 9],
  ["EPD_VSH1", 9],
  ["EPD_VSH2", 9],
  ["EPD_VGL", 9],
  ["EPD_VGH", 10],
  ["EPD_VSL", 10],
  ["EPD_PUMP_NEG", 10],
  ["EPD_VCOM", 10],
  ["EPD_GDR", 10],
  ["EPD_RESE", 10],
  ["I2C_SDA", 11],
  ["I2C_SCL", 11],
  ["PMIC_INT", 11],
  ["MCU_RESET", 11],
  ["GNSS_RX", 12],
  ["GNSS_TX", 12],
  ["GNSS_PPS", 12],
  ["GNSS_EVENT", 12],
  ["GNSS_RESET", 12],
  ["SD_SCK", 13],
  ["SD_MOSI", 13],
  ["SD_MISO", 13],
  ["SD_CS", 13],
  ["SD_DETECT", 13],
  ["EPD_SCK", 11],
  ["EPD_MOSI", 11],
  ["EPD_CS", 11],
  ["EPD_DC", 11],
  ["EPD_RESET", 11],
  ["EPD_BUSY", 11],
] as const;

const powerNets: Record<string, true> = {
  VBUS_USB: true,
  VSYS: true,
  VBAT: true,
  V3V3: true,
  VPERIPH: true,
  DEC4_6: true,
  EPD_SW: true,
  EPD_VDD: true,
  EPD_VSH1: true,
  EPD_VSH2: true,
  EPD_VGL: true,
  EPD_VGH: true,
  EPD_VSL: true,
  EPD_PUMP_NEG: true,
  EPD_VCOM: true,
};

const nominalTraceWidthByNet: Record<string, string> = {
  GND: "0.5mm",
  VBUS_USB: "0.8mm",
  USB_DP_CONNECTOR: "0.2704mm",
  USB_DN_CONNECTOR: "0.2704mm",
  USB_DP: "0.2704mm",
  USB_DN: "0.2704mm",
  RF_IN: "0.3059mm",
  RF_ANT: "0.3059mm",
  VSYS: "0.8mm",
  VBAT: "0.8mm",
  V3V3: "0.5mm",
  VPERIPH: "0.6mm",
};

const signalAutorouter = {
  preset: "auto_local",
  local: true,
  traceClearance: "0.2032mm",
  allowViaInPad: false,
} as const;

const groundFanoutRoutingPhases = [
  ["Power ground fanout", 1],
  ["MCU ground fanout", 2],
  ["GNSS module ground fanout", 3],
  ["I/O ground fanout", 4],
] as const;

const signalRoutingPhases = [
  ["Power rails", 6],
  ["RF feed", 7],
  ["USB data", 8],
  ["E-paper bias", 9],
  ["E-paper high-voltage bias", 10],
  ["Low-speed control", 11],
  ["GNSS UART and event", 12],
  ["microSD SPI", 13],
] as const;

const antennaGroundViaPositions = [
  [15.6, 3.2],
  [15.6, 5.2],
  [15.6, 7.2],
  [15.4, 9.8],
  [19.8, 0.2],
  [21.8, 1.5],
] as const;

const boardFiducialPositions = [
  [-20, -35],
  [20, -55],
  [20, 13],
] as const;

const mountingHolePositions = [
  [-20, 16.5],
  [20, 16.5],
  [-20, -59],
  [20, -59],
] as const;

const railTestPoints = [
  ["TP1", "net.GND", -20, -38, -7],
  ["TP2", "net.VBUS_USB", -16, -38, -3.5],
  ["TP3", "net.VBAT", -12, -38, 0],
  ["TP4", "net.VSYS", -8, -38, 3.5],
  ["TP5", "net.V3V3", -4, -38, 7],
  ["TP6", "net.VPERIPH", 0, -38, 10.5],
] as const;

const criticalRouteConnections = [
  ".J1 > .CC1",
  ".J1 > .CC2",
  ".U2 > .VBUSOUT",
  ".J2 > .NTC",
  ".U2 > .SHPHLD",
  ".U2 > .VSET1",
  ".U2 > .VSET2",
  ".U2 > .SW2",
  ".U5 > .DEC1",
  ".U5 > .DEC3",
  ".U5 > .DCC",
  ".L4 > .pin2",
  ".U5 > .DECUSB",
  ".U5 > .XC1",
  ".U5 > .XC2",
  ".C26 > .pin1",
  ".C27 > .pin1",
  ".U5 > .XL1",
  ".U5 > .XL2",
  ".C28 > .pin1",
  ".C29 > .pin1",
  ".SW3 > .pin1",
  ".J6 > .SWDIO",
  ".J6 > .SWDCLK",
  ".J6 > .SWO",
  ".R22 > .pin1",
  ".R23 > .pin1",
] as const;

export default () => (
  <board
    title="GNSS Logger MAX"
    schX={0.45}
    schY={-4.4}
    width="47mm"
    height="125mm"
    material="fr4"
    thickness="1.6mm"
    layers={4}
    doubleSidedAssembly={false}
    allowBlindAndBuriedVias={false}
    isViaInPadAllowed={false}
    automaticPoursEnabled={false}
    defaultTraceWidth="0.2mm"
    minTraceWidth="0.2mm"
    minTraceToPadEdgeClearance="0.2mm"
    minPadEdgeToPadEdgeClearance="0.2mm"
    minViaEdgeToPadEdgeClearance="0.2mm"
    minViaHoleEdgeToViaHoleEdgeClearance="0.2mm"
    minPlatedHoleDrillEdgeToDrillEdgeClearance="0.25mm"
    minBoardEdgeClearance="0.3mm"
    minViaHoleDiameter="0.3mm"
    minViaPadDiameter="0.6mm"
    routingDisabled
    autorouter={signalAutorouter}
    autorouterEffortLevel="5x"
  >
    <schematicsheet
      name="Main"
      displayName="GNSS Logger MAX"
      sheetIndex={0}
      sheetSize="ANSI_B"
      sheetWidth="485mm"
      sheetHeight="470mm"
    />
    {/* Join the section dividers to the inner sheet border. */}
    <group name="SectionDividerEnds" schSheetName="Main">
      {[
        [-26.16358, 0.95, -24.565, 0.95],
        [24.60044, 0.95, 25.26358, 0.95],
        [-26.16358, 8.75, -24.565, 8.75],
        [-26.16358, 17.37027, -24.565, 17.37027],
        [-8.46175, 28.525, -8.46175, 29.30157],
        [15.41206, 28.525, 15.41206, 29.30157],
        [24.60044, 20.6557, 25.26358, 20.6557],
        [-26.16358, -12.815, -12.79013, -12.815],
        [14.04353, -12.815, 25.26358, -12.815],
      ].map(([x1, y1, x2, y2], index) => (
        <Fragment key={index}>
          <schematicline
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            strokeWidth={0.02}
            color="#000000"
            isDashed
          />
        </Fragment>
      ))}
    </group>
    {routedNets.map(([name, routingPhaseIndex]) => (
      <Fragment key={name}>
        <net
          name={name}
          routingPhaseIndex={routingPhaseIndex}
          isGroundNet={name === "GND"}
          isPowerNet={powerNets[name] ?? false}
          nominalTraceWidth={nominalTraceWidthByNet[name]}
        />
      </Fragment>
    ))}
    {groundFanoutRoutingPhases.map(([name, phaseIndex]) => (
      <autoroutingphase
        key={name}
        name={name}
        phaseIndex={phaseIndex}
        autorouter="fanout"
        fanoutRoutingLayers={["top", "inner1"]}
        fanoutBoundaryPadding="2mm"
        fanoutPourNetMap={{ inner1: "GND" }}
      />
    ))}
    <autoroutingphase
      name="Critical local routes"
      phaseIndex={5}
      connections={[...criticalRouteConnections]}
      autorouter={signalAutorouter}
    />
    {signalRoutingPhases.map(([name, phaseIndex]) => (
      <autoroutingphase key={name} name={name} phaseIndex={phaseIndex} />
    ))}
    <autoroutingphase name="Remaining point-to-point routes" />
    <copperpour
      name="TopGroundPlane"
      connectsTo="net.GND"
      layer="top"
      clearance="0.2032mm"
      boardEdgeMargin="0.3mm"
      useThermalReliefs
    />
    <copperpour
      name="InnerGroundPlane"
      connectsTo="net.GND"
      layer="inner1"
      clearance="0.2mm"
      boardEdgeMargin="0.3mm"
      unbroken
      useThermalReliefs
    />
    <copperpour
      name="InnerGroundPlane2"
      connectsTo="net.GND"
      layer="inner2"
      clearance="0.2mm"
      boardEdgeMargin="0.3mm"
      unbroken
      useThermalReliefs
    />
    <copperpour
      name="BottomGroundPlane"
      connectsTo="net.GND"
      layer="bottom"
      clearance="0.2mm"
      boardEdgeMargin="0.3mm"
      useThermalReliefs
    />
    <copperpour
      name="GnssTopGroundReference"
      connectsTo="net.GND"
      layer="top"
      clearance="0.2032mm"
      outline={[
        { x: -10, y: 30 },
        { x: 10, y: 30 },
        { x: 10, y: 50 },
        { x: -10, y: 50 },
      ]}
      unbroken
      useThermalReliefs
    />
    <keepout
      shape="rect"
      pcbX={0}
      pcbY={40}
      width="20mm"
      height="20mm"
      layers={["inner2", "bottom"]}
      excludeRefs={[".U6"]}
    />
    <keepout
      shape="rect"
      pcbX={19.25}
      pcbY={6.35}
      width="6.5mm"
      height="6.5mm"
      layers={["top", "inner1", "inner2", "bottom"]}
      excludeRefs={[".A1"]}
    />
    {antennaGroundViaPositions.map(([pcbX, pcbY], index) => (
      <Fragment key={`rf-ground-via-${index}`}>
        <via
          name={`RF_GND_VIA_${index + 1}`}
          pcbX={pcbX}
          pcbY={pcbY}
          fromLayer="top"
          toLayer="bottom"
          holeDiameter="0.3mm"
          outerDiameter="0.6mm"
          connectsTo="net.GND"
        />
      </Fragment>
    ))}
    {boardFiducialPositions.map(([pcbX, pcbY], index) => (
      <fiducial
        key={`board-fiducial-${index}`}
        name={`FD${index + 1}`}
        pcbX={pcbX}
        pcbY={pcbY}
        padDiameter="1mm"
        soldermaskPullback="0.5mm"
      />
    ))}
    {mountingHolePositions.map(([pcbX, pcbY], index) => (
      <Fragment key={`mounting-hole-${index}`}>
        <hole name={`H${index + 1}`} diameter="2.7mm" pcbX={pcbX} pcbY={pcbY} />
        <keepout
          shape="circle"
          radius="1.85mm"
          pcbX={pcbX}
          pcbY={pcbY}
          layers={["top", "inner1", "inner2", "bottom"]}
          excludeRefs={[`.H${index + 1}`]}
        />
      </Fragment>
    ))}
    <fabricationnotetext
      text="FAB: JLC04161H-7628, 4L 1.60mm, L1/L4 1oz, L2/L3 0.5oz solid GND, L1-L2 H=0.2104mm, ENIG"
      pcbX={0}
      pcbY={-34.5}
      fontSize="0.55mm"
    />
    <fabricationnotetext
      text="IMPEDANCE: USB 90ohm diff W=0.2704mm S=0.2032mm; RF 50ohm GCPW W=0.3059mm G=0.2032mm; verify coupons"
      pcbX={0}
      pcbY={-35.2}
      fontSize="0.55mm"
    />
    <fabricationnotetext
      text="ASSEMBLY: 0.08mm stencil at nRF52840/nPM1300; fill and cap exposed-pad thermal vias; no via-in-pad elsewhere"
      pcbX={0}
      pcbY={-35.9}
      fontSize="0.55mm"
    />
    <group name="ProductionTests" schSheetName="Main">
      <schematicsection
        name="test-points"
        displayName="Production Test Points"
      />
      {railTestPoints.map(([name, target, pcbX, pcbY, schX]) => (
        <testpoint
          key={name}
          name={name}
          schSectionName="test-points"
          footprintVariant="pad"
          padDiameter="1.5mm"
          pcbX={pcbX}
          pcbY={pcbY}
          schX={schX}
          schY={3.5}
          schSheetName="Main"
          connections={{ pin1: target }}
        />
      ))}
    </group>
    <silkscreentext
      text="BAT +"
      pcbX={-31}
      pcbY={-30}
      fontSize="0.9mm"
      layer="top"
    />
    <silkscreentext
      text="BAT -"
      pcbX={-35}
      pcbY={-26}
      fontSize="0.9mm"
      layer="top"
    />
    <PowerCircuit />
    <McuCircuit />
    <IoCircuit />
  </board>
);
