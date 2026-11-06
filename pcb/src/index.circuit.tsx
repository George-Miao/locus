import { Fragment } from "react";
import { IoCircuit, gnssBoardGeometry } from "./io.circuit";
import { McuCircuit } from "./mcu.circuit";
import { PowerCircuit } from "./power.circuit";

const routedNets = [
  ["GND", 0],
  ["VBUS_USB", 6],
  ["USB_DP_CONNECTOR", 8],
  ["USB_DN_CONNECTOR", 8],
  ["USB_DP", 8],
  ["USB_DN", 8],
  ["VSYS", 6],
  ["VBAT", 6],
  ["V3V3", 6],
  ["VPERIPH", 6],
  ["EPD_SW", 9],
  ["EPD_VDD", 9],
  ["EPD_VSH1", 9],
  ["EPD_VSH2", 9],
  ["EPD_PREVGH", 9],
  ["EPD_PREVGL", 9],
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
  ["SD_MISO_CARD", 13],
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
  EPD_SW: true,
  EPD_VDD: true,
  EPD_VSH1: true,
  EPD_VSH2: true,
  EPD_PREVGH: true,
  EPD_PREVGL: true,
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
  VSYS: "0.8mm",
  VBAT: "0.8mm",
  V3V3: "0.5mm",
  VPERIPH: "0.6mm",
};

const signalAutorouter = {
  serverUrl: "https://registry-api.tscircuit.com",
  serverMode: "job",
  serverCacheEnabled: true,
  traceClearance: "0.145mm",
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
  ["USB data", 8],
  ["E-paper bias", 9],
  ["E-paper high-voltage bias", 10],
  ["Low-speed control", 11],
  ["GNSS UART and event", 12],
  ["microSD SPI", 13],
] as const;


const boardFiducialPositions = [
  [-22, -70],
  [18, -74],
  [22, 70],
] as const;

// R1.0 matches JLC's standard internal corner profile. The asymmetric slot
// gives the modeled flex 0.32 mm nominal clearance and limits growth toward
// J5. Check routed copper, finished tolerances, and flex fit before fabrication.
// Four chords per corner stay inside the R1.0 arc by less than 0.02 mm.
const displayFpcSlotWidth = 15.1;
const displayFpcSlotHeight = 3.461770285;
const displayFpcSlotRadius = 1.0;
const displayFpcSlotPoints = [
  [displayFpcSlotWidth / 2 - displayFpcSlotRadius, displayFpcSlotHeight / 2 - displayFpcSlotRadius, 0],
  [-displayFpcSlotWidth / 2 + displayFpcSlotRadius, displayFpcSlotHeight / 2 - displayFpcSlotRadius, 90],
  [-displayFpcSlotWidth / 2 + displayFpcSlotRadius, -displayFpcSlotHeight / 2 + displayFpcSlotRadius, 180],
  [displayFpcSlotWidth / 2 - displayFpcSlotRadius, -displayFpcSlotHeight / 2 + displayFpcSlotRadius, 270],
].flatMap(([x, y, start]) =>
  Array.from({ length: 5 }, (_, step) => {
    const angle = ((start + step * 22.5) * Math.PI) / 180;
    return {
      x: x + displayFpcSlotRadius * Math.cos(angle),
      y: y + displayFpcSlotRadius * Math.sin(angle),
    };
  }),
);

// Mechanical board-local coordinates from model/src/dimensions.py.
const mountingHolePositions = [
  [-29.3, -77.4475],
  [29.3, -77.4475],
  [-29.3, 77.4475],
  [29.3, 77.4475],
] as const;
// model/src/dimensions.py maps PCB-local Y to model Y by adding the resolved
// pcb_center_y datum, 15.9425 mm. These non-copper projections reproduce the
// geometry built in model/src/{battery,display,electronics,enclosure}.py.
const mechanicalProjectionGeometry = {
  caseOuter: {
    pcbX: 0,
    pcbY: 0,
    width: 68,
    height: 168.095,
    cornerRadius: 8.8,
  },
  caseInterior: {
    pcbX: 0,
    pcbY: 0,
    width: 64.8,
    height: 164.895,
    cornerRadius: 7.2,
  },
  displayGlass: {
    pcbX: 0,
    pcbY: -35.5425,
    width: 53,
    height: 92.99,
  },
  cycledPouch: {
    pcbX: 0,
    pcbY: -33.1425,
    width: 60.8,
    height: 79.8,
  },
  compliantButton: {
    pcbX: -32.35,
    pcbY: -65.4425,
    width: 3.5,
    height: 8,
  },
  fpcSweep: {
    pcbX: -0.46,
    pcbY: 12.3133851425,
    width: 13.8,
    height: 2.721770285,
  },
} as const;

// Each 1.5 mm pad at |X| = 31.3 leaves 0.35 mm to the board edge and
// 0.15 mm to the modeled 60.8 mm-wide cycled-pouch envelope.
const railTestPoints = [
  ["TP1", "net.GND", -31.3, 18],
  ["TP2", "net.VBUS_USB", 31.3, -74],
  ["TP3", "net.VBAT", -31.3, 7],
  ["TP4", "net.VSYS", -31.3, -53],
  ["TP5", "net.V3V3", 31.3, 10],
  ["TP6", "net.VPERIPH", 31.3, 18],
] as const;

const criticalRouteConnections = [
  ".J1 > .CC1",
  ".J1 > .CC2",
  ".U2 > .VBUSOUT",
  ".TH1 > .NTC",
  ".U2 > .SHPHLD",
  ".U2 > .VSET1",
  ".U2 > .VSET2",
  ".U2 > .SW2",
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

const schematicSheet = {
  width: 485,
  height: 380,
  centerY: 0,
} as const;
// tscircuit schematic coordinates use a 1.1-unit, 10.16 mm resistor span.
const schematicUnitsPerMm = 1.1 / 10.16;
const frame = {
  left: -(schematicSheet.width / 2 - 5) * schematicUnitsPerMm,
  right: (schematicSheet.width / 2 - 5) * schematicUnitsPerMm,
  top: (schematicSheet.height / 2 - 5) * schematicUnitsPerMm,
  bottom: -(schematicSheet.height / 2 - 5) * schematicUnitsPerMm,
};
const columns = { powerRight: frame.left + 16, logicRight: frame.left + 37 };
const rows = {
  powerBottom: frame.top - 11,
  batteryBottom: frame.top - 27,
  coreBottom: frame.top - 14,
  testsBottom: frame.top - 16,
  gnssBottom: frame.top - 27,
  radioBottom: frame.top - 7,
  expansionBottom: frame.top - 13,
  usbBottom: frame.top - 21,
};
const sectionY = (y: number) => y + schematicSheet.centerY;

export const schematicSections = {
  "power-management": {
    left: frame.left,
    right: columns.powerRight,
    top: sectionY(frame.top),
    bottom: sectionY(rows.powerBottom),
  },
  "battery-input": {
    left: frame.left,
    right: columns.powerRight,
    top: sectionY(rows.powerBottom),
    bottom: sectionY(rows.batteryBottom),
  },
  "epaper-interface": {
    left: frame.left,
    right: columns.powerRight,
    top: sectionY(rows.batteryBottom),
    bottom: sectionY(frame.bottom),
  },
  "mcu-core": {
    left: columns.powerRight,
    right: columns.logicRight,
    top: sectionY(frame.top),
    bottom: sectionY(rows.coreBottom),
  },
  "test-points": {
    left: columns.powerRight,
    right: columns.logicRight,
    top: sectionY(rows.coreBottom),
    bottom: sectionY(rows.testsBottom),
  },
  gnss: {
    left: columns.powerRight,
    right: columns.logicRight,
    top: sectionY(rows.testsBottom),
    bottom: sectionY(rows.gnssBottom),
  },
  "epaper-bias": {
    left: columns.powerRight,
    right: columns.logicRight,
    top: sectionY(rows.gnssBottom),
    bottom: sectionY(frame.bottom),
  },
  radio: {
    left: columns.logicRight,
    right: frame.right,
    top: sectionY(frame.top),
    bottom: sectionY(rows.radioBottom),
  },
  debug: {
    left: columns.logicRight,
    right: frame.right,
    top: sectionY(rows.radioBottom),
    bottom: sectionY(rows.expansionBottom),
  },
  "usb-input": {
    left: columns.logicRight,
    right: frame.right,
    top: sectionY(rows.expansionBottom),
    bottom: sectionY(rows.usbBottom),
  },
  storage: {
    left: columns.logicRight,
    right: frame.right,
    top: sectionY(rows.usbBottom),
    bottom: sectionY(frame.bottom),
  },
} as const;


// Standard four-layer board. All vias are plated through with at least
// 0.305 mm drills and 0.61 mm lands; no blind or in-pad vias.
export default () => (
  <board
    title="Locus"
    schX={0}
    schY={0}
    width="64.8mm"
    height="164.895mm"
    borderRadius="7.2mm"
    boardAnchorPosition={{ x: 0, y: 0 }}
    anchorAlignment="center"
    material="fr4"
    thickness="1.6mm"
    layers={4}
    doubleSidedAssembly={true}
    automaticPoursEnabled={false}
    defaultTraceWidth="0.2mm"
    minTraceWidth="0.145mm"
    minTraceToPadEdgeClearance="0.145mm"
    minPadEdgeToPadEdgeClearance="0.145mm"
    minViaEdgeToPadEdgeClearance="0.145mm"
    minViaHoleEdgeToViaHoleEdgeClearance="0.2mm"
    minPlatedHoleDrillEdgeToDrillEdgeClearance="0.25mm"
    minBoardEdgeClearance="0.3mm"
    minViaHoleDiameter="0.305mm"
    minViaPadDiameter="0.61mm"
    routingDisabled={true}
    autorouter={signalAutorouter}
    autorouterEffortLevel="5x"
  >
    <schematicsheet
      name="Main"
      displayName="Locus"
      sheetIndex={0}
      sheetSize="ANSI_B"
      sheetWidth={`${schematicSheet.width}mm`}
      sheetHeight={`${schematicSheet.height}mm`}
    />
    {/* Component schSectionName values control placement. Draw all borders and
        headings here so automatic section bounds cannot leave broken lines. */}
    <group
      name="SchematicFrame"
      pcbX={0}
      pcbY={0}
      schSheetName="Main"
      schY={schematicSheet.centerY}
    >
      {[
        [frame.left, rows.powerBottom, columns.powerRight, rows.powerBottom],
        [
          frame.left,
          rows.batteryBottom,
          columns.powerRight,
          rows.batteryBottom,
        ],
        [
          columns.powerRight,
          rows.coreBottom,
          columns.logicRight,
          rows.coreBottom,
        ],
        [
          columns.powerRight,
          rows.testsBottom,
          columns.logicRight,
          rows.testsBottom,
        ],
        [
          columns.powerRight,
          rows.gnssBottom,
          columns.logicRight,
          rows.gnssBottom,
        ],
        [columns.logicRight, rows.radioBottom, frame.right, rows.radioBottom],
        [
          columns.logicRight,
          rows.expansionBottom,
          frame.right,
          rows.expansionBottom,
        ],
        [columns.logicRight, rows.usbBottom, frame.right, rows.usbBottom],
        [columns.powerRight, frame.top, columns.powerRight, frame.bottom],
        [columns.logicRight, frame.top, columns.logicRight, frame.bottom],
      ].map(([x1, y1, x2, y2], index) => (
        <Fragment key={index}>
          <schematicline
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            strokeWidth={0.02}
            color="#808080"
            isDashed
          />
        </Fragment>
      ))}
      {(
        [
          ["Power Management", frame.left + 0.4, frame.top - 0.5],
          [
            "Battery Protection and Temperature",
            frame.left + 0.4,
            rows.powerBottom - 0.35,
          ],
          [
            "GDEY037T03 - 3.7 inch, 240 x 416",
            frame.left + 0.4,
            rows.batteryBottom - 0.35,
          ],
          ["nRF52840 Core", columns.powerRight + 0.4, frame.top - 0.5],
          [
            "Production Test Points",
            columns.powerRight + 0.4,
            rows.coreBottom - 0.35,
          ],
          [
            "DAN-F10N GNSS Receiver",
            columns.powerRight + 0.4,
            rows.testsBottom - 0.35,
          ],
          [
            "E-paper Bias Generator",
            columns.powerRight + 0.4,
            rows.gnssBottom - 0.35,
          ],
          ["2.4 GHz Radio", columns.logicRight + 0.4, frame.top - 0.5],
          [
            "Programming, Pressure, and Expansion",
            columns.logicRight + 0.4,
            rows.radioBottom - 0.35,
          ],
          [
            "USB-C Input and Protection",
            columns.logicRight + 0.4,
            rows.expansionBottom - 0.35,
          ],
          ["microSD Storage", columns.logicRight + 0.4, rows.usbBottom - 0.35],
        ] as const
      )
        // The sheet-bounds calculation treats text positions as centers.
        .map(([text, schX, schY]) => (
          <Fragment key={text}>
            <schematictext
              text={text}
              schX={schX + text.length * 0.05}
              schY={schY}
              anchor="top_center"
              fontSize={0.18}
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
      <Fragment key={name}>
        <autoroutingphase
          name={name}
          phaseIndex={phaseIndex}
          autorouter="fanout"
          fanoutRoutingLayers={["top", "inner1"]}
          fanoutBoundaryPadding="2mm"
          fanoutPourNetMap={{ inner1: "GND" }}
        />
      </Fragment>
    ))}
    <autoroutingphase
      name="Critical local routes"
      phaseIndex={5}
      connections={[...criticalRouteConnections]}
      autorouter={signalAutorouter}
    />
    {signalRoutingPhases.map(([name, phaseIndex]) => (
      <Fragment key={name}>
        <autoroutingphase name={name} phaseIndex={phaseIndex} />
      </Fragment>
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
      name="InnerV3V3Plane"
      connectsTo="net.V3V3"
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
    {/* u-blox DAN-F10N Integration Manual UBXDOC-963802114-13252 R02
        pp53-54 recommends a centered 70 x 70 mm ground plane; the 64.8 mm
        board cannot contain it. Preserve the full 41 mm project reserve as
        the largest centered local reference that avoids U5, while the global
        bottom pour continues GND toward the board edges. */}
    <copperpour
      name="GnssBottomGroundReference"
      connectsTo="net.GND"
      layer="bottom"
      clearance="0.2mm"
      outline={[
        {
          x:
            gnssBoardGeometry.datum.x -
            gnssBoardGeometry.projectComponentReserveSize / 2,
          y:
            gnssBoardGeometry.datum.y -
            gnssBoardGeometry.projectComponentReserveSize / 2,
        },
        {
          x:
            gnssBoardGeometry.datum.x +
            gnssBoardGeometry.projectComponentReserveSize / 2,
          y:
            gnssBoardGeometry.datum.y -
            gnssBoardGeometry.projectComponentReserveSize / 2,
        },
        {
          x:
            gnssBoardGeometry.datum.x +
            gnssBoardGeometry.projectComponentReserveSize / 2,
          y:
            gnssBoardGeometry.datum.y +
            gnssBoardGeometry.projectComponentReserveSize / 2,
        },
        {
          x:
            gnssBoardGeometry.datum.x -
            gnssBoardGeometry.projectComponentReserveSize / 2,
          y:
            gnssBoardGeometry.datum.y +
            gnssBoardGeometry.projectComponentReserveSize / 2,
        },
      ]}
      unbroken
      useThermalReliefs
    />
    {/* Integration Manual R02 p56 Figure 16 requires solid mounting-side
        GND, no signal below the module, short mounting-layer escapes, and
        layer changes at least 20 mm from the body edge. Fabrication geometry
        conveys those net-specific rules without a generic keepout that would
        also seal U6's GND lands or used signal pads. Pages 56-57 prescribe no
        manufacturer via count or dimensions. */}
    <fabricationnoterect
      pcbX={gnssBoardGeometry.datum.x}
      pcbY={gnssBoardGeometry.datum.y}
      width={gnssBoardGeometry.maximumBodySize}
      height={gnssBoardGeometry.maximumBodySize}
      strokeWidth="0.15mm"
    />
    <fabricationnoterect
      pcbX={gnssBoardGeometry.datum.x}
      pcbY={gnssBoardGeometry.datum.y}
      width={gnssBoardGeometry.layerTransitionBoundarySize}
      height={gnssBoardGeometry.layerTransitionBoundarySize}
      strokeWidth="0.15mm"
      isStrokeDashed
    />
    <fabricationnotetext
      text="U6 B.Cu: CONTINUOUS GND; NO NON-GND SIGNAL BELOW 20.2mm MAX BODY"
      pcbX={gnssBoardGeometry.datum.x}
      pcbY={
        gnssBoardGeometry.datum.y +
        gnssBoardGeometry.projectComponentReserveSize / 2 +
        1
      }
      fontSize="0.45mm"
    />
    <fabricationnotetext
      text="U6 ESCAPE ON B.Cu: 9/10 EAST; 16/17/20 NORTH; 52/53/55 SOUTH THEN WEST OF FPC; CHANGE LAYER BEYOND DASHED 20mm BODY-EDGE BOUNDARY"
      pcbX={gnssBoardGeometry.datum.x}
      pcbY={
        gnssBoardGeometry.datum.y +
        gnssBoardGeometry.projectComponentReserveSize / 2 +
        1.7
      }
      fontSize="0.42mm"
    />
    {/* Keep the modeled flex sweep. Check the finished R1.0 slot with JLC. */}
    <cutout
      name="DisplayFpcSlot"
      shape="polygon"
      pcbX={-0.46}
      pcbY={12.2633851425}
      points={displayFpcSlotPoints}
    />
    {/* Assembly projections only: fabrication notes, never copper keepouts. */}
    <fabricationnoterect
      {...mechanicalProjectionGeometry.caseOuter}
      strokeWidth="0.12mm"
      isStrokeDashed
    />
    <fabricationnoterect
      {...mechanicalProjectionGeometry.caseInterior}
      strokeWidth="0.12mm"
      isStrokeDashed
    />
    <fabricationnotetext
      text="CASE OUTER 68 x 168.095 R8.8"
      pcbX={0}
      pcbY={81.1}
      fontSize="0.45mm"
    />
    <fabricationnotetext
      text="CASE INNER 64.8 x 164.895 R7.2; WALL 1.6"
      pcbX={0}
      pcbY={80.4}
      fontSize="0.45mm"
    />
    <fabricationnoterect
      {...mechanicalProjectionGeometry.displayGlass}
      strokeWidth="0.12mm"
      isStrokeDashed
    />
    <fabricationnotetext
      text="DISPLAY GLASS 53 x 92.99"
      pcbX={-14}
      pcbY={10.2}
      fontSize="0.45mm"
    />
    <fabricationnoterect
      {...mechanicalProjectionGeometry.cycledPouch}
      strokeWidth="0.12mm"
      isStrokeDashed
    />
    <fabricationnotetext
      text="CYCLED POUCH 60.8 x 79.8; Z 7.9 + 0.2"
      pcbX={-12}
      pcbY={6}
      fontSize="0.45mm"
    />
    <fabricationnoterect
      {...mechanicalProjectionGeometry.compliantButton}
      strokeWidth="0.12mm"
      isStrokeDashed
    />
    <fabricationnotetext
      text="BUTTON FLEX 3.5 x 8; TRAVEL 0.4"
      pcbX={-23.5}
      pcbY={-69.5}
      fontSize="0.45mm"
    />
    <fabricationnoterect
      {...mechanicalProjectionGeometry.fpcSweep}
      strokeWidth="0.12mm"
      isStrokeDashed
    />
    <fabricationnotetext
      text="FPC SWEEP 13.8 x 2.7218; R1.4"
      pcbX={-0.46}
      pcbY={14.45}
      fontSize="0.45mm"
    />
    {boardFiducialPositions.map(([pcbX, pcbY], index) => (
      <Fragment key={`board-fiducial-${index}`}>
        <fiducial
          name={`FD${index + 1}`}
          pcbX={pcbX}
          pcbY={pcbY}
          layer="bottom"
          padDiameter="1mm"
          soldermaskPullback="0.5mm"
        />
      </Fragment>
    ))}
    {mountingHolePositions.map(([pcbX, pcbY], index) => (
      <Fragment key={`mounting-hole-${index}`}>
        <hole name={`H${index + 1}`} diameter="5mm" pcbX={pcbX} pcbY={pcbY} />
        <keepout
          shape="circle"
          radius="3mm"
          pcbX={pcbX}
          pcbY={pcbY}
          layers={["top", "inner1", "inner2", "bottom"]}
          excludeRefs={[`.H${index + 1}`]}
        />
      </Fragment>
    ))}
    <fabricationnotetext
      text="FAB: 4L 1.60mm FR4; L1/L4 1oz; L2 GND; L3 V3V3; ENIG; plated through vias 0.305/0.61mm minimum"
      pcbX={0}
      pcbY={-34.5}
      fontSize="0.55mm"
    />
    <fabricationnotetext
      text="NO blind, buried, micro, or via-in-pad features. U5 antenna keepout applies on all copper layers."
      pcbX={0}
      pcbY={-35.2}
      fontSize="0.55mm"
    />
    <fabricationnotetext
      text="UNROUTED: KiCad placement export is a footprint and stencil review base, not fabrication output."
      pcbX={0}
      pcbY={-35.9}
      fontSize="0.55mm"
    />
    <group
      name="ProductionTests"
      schSheetName="Main"
      pcbX={0}
      pcbY={0}
    >
      {railTestPoints.map(([name, target, pcbX, pcbY], index) => (
        <Fragment key={name}>
          <testpoint
            name={name}
            schSectionName="test-points"
            footprintVariant="pad"
            padDiameter="1.5mm"
            layer="bottom"
            pcbX={pcbX}
            pcbY={pcbY}
            schX={columns.powerRight + 1.4 + index * 3.64}
            schY={rows.testsBottom + 0.7}
            schSheetName="Main"
            connections={{ pin1: target }}
          />
        </Fragment>
      ))}
    </group>
    <silkscreentext
      text="B+"
      pcbX={-29.8}
      pcbY={16.2}
      fontSize="0.9mm"
      layer="bottom"
    />
    <silkscreentext
      text="B-"
      pcbX={-29.8}
      pcbY={13.2}
      fontSize="0.9mm"
      layer="bottom"
    />
    <PowerCircuit />
    <McuCircuit />
    <IoCircuit />
  </board>
);
