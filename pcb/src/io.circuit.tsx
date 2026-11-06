import { Fragment } from "react";
import { A_1040310811 } from "../imports/A_1040310811/A_1040310811";
import { FH12_24S_0_5SH_55_ } from "../imports/FH12_24S_0_5SH_55_/FH12_24S_0_5SH_55_";
import { SN74LVC1T45DCKR } from "../imports/SN74LVC1T45DCKR/SN74LVC1T45DCKR";
import {
  LPS25HB,
  DANF10N,
  EpaperChargePumpDiode,
  MicroSdEsdArray,
  PeripheralInputBuffer,
  danF10nGroundPins,
} from "./parts";

const peripheralPowerTraceWidth = "0.4mm";
const ePaperPumpTraceWidth = "0.4mm";
const ePaperHighVoltageTraceWidth = "0.25mm";

// Keep the U7 datum and the existing C88/C89 positions for this PCB trial.
const lps25hbPcbPosition = {
  x: -14.2587296,
  y: -43,
} as const;

// ST TN1198 DocID027255 Rev1 pp3-6: do not put unrelated copper under
// the sensor. These footprint-local rectangles cover the 2.6 mm maximum
// body except the copper lands. The 0.4 mm-wide openings permit only
// pad-covered outward exits; no wider routing corridor crosses the body.
// The exporter adds a full-body surface restriction for fill and vias.
export const lps25hbBodyNoCopperRects = [
  { x: 0, y: 0, width: 1.54, height: 1.54 },
  { x: -0.635, y: 1.035, width: 0.27, height: 0.53 },
  { x: 0, y: 1.035, width: 0.2, height: 0.53 },
  { x: 0.635, y: 1.035, width: 0.27, height: 0.53 },
  { x: -0.635, y: -1.035, width: 0.27, height: 0.53 },
  { x: 0, y: -1.035, width: 0.2, height: 0.53 },
  { x: 0.635, y: -1.035, width: 0.27, height: 0.53 },
  { x: -1.035, y: 1.05, width: 0.53, height: 0.5 },
  { x: 1.035, y: 1.05, width: 0.53, height: 0.5 },
  { x: -1.035, y: -1.05, width: 0.53, height: 0.5 },
  { x: 1.035, y: -1.05, width: 0.53, height: 0.5 },
  { x: -1.035, y: -0.3, width: 0.53, height: 0.2 },
  { x: -1.035, y: 0.3, width: 0.53, height: 0.2 },
  { x: 1.035, y: -0.3, width: 0.53, height: 0.2 },
  { x: 1.035, y: 0.3, width: 0.53, height: 0.2 },
] as const;

// pcbPath coordinates are U7-footprint-local. The bottom r0 transform is
// (-x,y): positive local X exits the physical west side.
// Every path leaves its land straight outward before turning outside
// the maximum body. Any layer transition must also be outside the body.
const lps25hbEscapePaths = {
  VDDIO: {
    path: [
      { x: 0.3, y: 1.52 },
      { x: -0.015, y: 1.866235 },
    ],
  },
  SCL: {
    path: [
      { x: -0.3, y: 1.376235 },
      { x: -1.52, y: 1.376235 },
      { x: -1.52, y: 1.62 },
    ],
  },
  RESERVED_GND: {
    path: [
      { x: -1.52, y: 0.6 },
      { x: -1.62, y: 0.6 },
    ],
  },
  SDA: {
    path: [
      { x: -1.52, y: 0 },
      { x: -1.62, y: 0 },
    ],
  },
  SA0: {
    path: [
      { x: -1.52, y: -0.6 },
      { x: -1.62, y: -0.6 },
    ],
  },
  CS: {
    path: [
      { x: -0.3, y: -1.52 },
      { x: -0.3, y: -1.62 },
    ],
  },
  GND_8: {
    path: [
      { x: 1.52, y: -0.6 },
      { x: 1.62, y: -0.6 },
    ],
  },
  GND_9: {
    path: [
      { x: 1.52, y: 0 },
      { x: 1.62, y: 0 },
    ],
  },
  VDD: {
    path: [
      { x: 1.52, y: 0.6 },
      { x: 1.56, y: 0.6 },
      { x: 1.56, y: 1.616235 },
    ],
  },
} satisfies Record<string, { path: Array<{ x: number; y: number }> }>;

const ioGroupBoardOffset = {
  x: -12.9562704,
  y: 7.423765225,
} as const;

export const gnssBoardGeometry = {
  datum: { x: 0, y: 40 },
  maximumBodySize: 20.2,
  packageCourtyardSize: 21,
  projectComponentReserveSize: 41,
  // 20.2 mm body plus UBXDOC-963802114-13252 R02 p56's 20 mm edge distance.
  layerTransitionBoundarySize: 60.2,
} as const;

// The IO translation composes local (12.9562704, 32.576234775) to the
// board-global U6 datum (0, 40).
const gnssGroupLocalDatum = {
  x: gnssBoardGeometry.datum.x - ioGroupBoardOffset.x,
  y: gnssBoardGeometry.datum.y - ioGroupBoardOffset.y,
} as const;


export const IoCircuit = () => (
  <group
    name="IO"
    schTitle="GNSS, Storage, Display, and Pressure"
    schSheetName="Main"
    schX={0}
    schY={0}
    pcbX={ioGroupBoardOffset.x}
    pcbY={ioGroupBoardOffset.y}
    schWidth={42}
    schHeight={30}
    schPadding="1mm"
  >
    <DANF10N
      layer="bottom"
      name="U6"
      schX={4.5}
      schY={-0.7}
      schSectionName="gnss"
      pcbX={gnssGroupLocalDatum.x}
      pcbY={gnssGroupLocalDatum.y}
    />
    {/* u-blox DAN-F10N Data Sheet UBXDOC-963802114-13074 R04 p17
        gives the 20.2 mm maximum body. Integration Manual
        UBXDOC-963802114-13252 R02 p58 Figure 18/Table 27 gives the centered
        21 mm package courtyard; p56 section 4.5 recommends 10 mm component
        clearance per nominal-body edge. The separate 41 mm square is this
        project's conservative rounding of the resulting 40.2 mm envelope. */}
    <fabricationnoterect
      pcbX={gnssGroupLocalDatum.x}
      pcbY={gnssGroupLocalDatum.y}
      width={gnssBoardGeometry.packageCourtyardSize}
      height={gnssBoardGeometry.packageCourtyardSize}
      strokeWidth="0.15mm"
    />
    <fabricationnoterect
      pcbX={gnssGroupLocalDatum.x}
      pcbY={gnssGroupLocalDatum.y}
      width={gnssBoardGeometry.projectComponentReserveSize}
      height={gnssBoardGeometry.projectComponentReserveSize}
      strokeWidth="0.2mm"
      isStrokeDashed
    />
    <fabricationnotetext
      text="U6 CENTERED PACKAGE: 20.2mm MAX BODY; EXACT 21mm COURTYARD"
      pcbX={gnssGroupLocalDatum.x}
      pcbY={
        gnssGroupLocalDatum.y -
        gnssBoardGeometry.packageCourtyardSize / 2 -
        0.8
      }
      fontSize="0.5mm"
    />
    <fabricationnotetext
      text="U6 CENTERED 41mm COMPONENT/RF RESERVE: CONSERVATIVE PROJECT MARGIN"
      pcbX={gnssGroupLocalDatum.x}
      pcbY={
        gnssGroupLocalDatum.y -
        gnssBoardGeometry.projectComponentReserveSize / 2 -
        0.8
      }
      fontSize="0.5mm"
    />
    {/* ST LPS25HB DocID027112 Rev4 Table 2 p8 and Figure 12 p22:
        VDD/VDDIO use always-on V3V3 so the shared I2C lines cannot
        back-power the sensor. CS high selects I2C; SA0 low selects
        7-bit address 0x5c. Pin 3 is reserved and must be grounded.
        Unused pin 7 INT_DRDY is an output and stays open.
        Existing R17/R18 provide the shared 4.7k I2C pull-ups. */}
    {/* C88 and C89 retain their positions north of the supply exits.
        Both remain 100 nF; Figure 12 requires 100 nF at VDD. */}
    <LPS25HB layer="bottom" name="U7"
    schSectionName="debug"
    schX={14.82}
    schY={10.2}
    noConnect={["INT_DRDY"]}
    pcbX={lps25hbPcbPosition.x}
    pcbY={lps25hbPcbPosition.y} />
    <capacitor layer="bottom" name="C88"
    schSectionName="debug"
    schX={11.9}
    schY={8.1}
    schOrientation="vertical"
    capacitance="100nF"
    maxVoltageRating="50V"
    manufacturerPartNumber="GRM155R71H104KE14D"
    datasheetUrl="https://www.murata.com/en-us/products/productdetail?partno=GRM155R71H104KE14D"
    supplierPartNumbers={{ jlcpcb: ["C77020"] }}
    footprint="0402"
    pcbX={-14.2437296}
    pcbY={-40.623765225}
    pcbRotation={270}
    maxDecouplingTraceLength="2mm" />
    <capacitor layer="bottom" name="C89"
    schSectionName="debug"
    schX={17.6}
    schY={8.1}
    schOrientation="vertical"
    capacitance="100nF"
    maxVoltageRating="50V"
    manufacturerPartNumber="GRM155R71H104KE14D"
    datasheetUrl="https://www.murata.com/en-us/products/productdetail?partno=GRM155R71H104KE14D"
    supplierPartNumbers={{ jlcpcb: ["C77020"] }}
    footprint="0402"
    pcbX={-15.8187296}
    pcbY={-40.873765225}
    pcbRotation={270}
    maxDecouplingTraceLength="2mm" />
    {/* ST TN1198 Rev1 pp3-6: keep the body surface free of unrelated
        copper and keep vias outside it. Individual mask openings and
        paste apertures are exporter-owned. Qualify the trial lands,
        solder process and pressure vent before fabrication. */}
    {lps25hbBodyNoCopperRects.map(({ x, y, width, height }, index) => (
      <Fragment key={`u7-body-no-copper-${index}`}>
        <keepout
          shape="rect"
          pcbX={lps25hbPcbPosition.x - x}
          pcbY={lps25hbPcbPosition.y + y}
          width={width}
          height={height}
          layers={["bottom"]}
          excludeRefs={[".U7"]}
        />
      </Fragment>
    ))}
    <fabricationnotetext
      text="U7 LPS25HBTR TRIAL: NO FILL OR VIAS UNDER BODY; QUALIFY LANDS AND VENT"
      pcbX={lps25hbPcbPosition.x}
      pcbY={lps25hbPcbPosition.y}
      fontSize="0.45mm"
    />
    {/* Auxiliary assembly BOM: 1x Good Display GDEY037T03 panel with
        integral 24-contact FPC/stiffener. GDEY037T03-new Rev1.0
        (2024-12-25) identifies the FT21 option, 240x416 pixels, UC8253,
        and 53x92.99x2.125mm. Its pp7,35 define the electrical interface.
        Confirm the purchased panel option, tail orientation, mechanical
        thickness and enclosure strain relief before fabrication.
        Invariant: footprint origin is the model's board-local FPC entry datum
        (-0.46, 7.704270285), not the body or slot center. */}
    <FH12_24S_0_5SH_55_ layer="bottom" name="J5"
    schSectionName="epaper-interface"
    schX={-14.6}
    schY={-13.3}
    noConnect={["NC1", "NC2", "TSCL", "TSDA"]}
    pcbX={-0.46 + 12.9562704}
    pcbY={7.704270285 - 7.423765225}
    pcbRotation={0} />
    {/* Bottom-side 90deg places the card mouth at the right board edge. */}
    <A_1040310811 layer="bottom" name="J8"
    schSectionName="storage"
    schX={18.8}
    schY={-14}
    schWidth={3.8}
    schPinArrangement={{
      leftSide: [1, 2, 3, 4, 5, 7, 8, 9],
      rightSide: [6, 10, 11, 12, 13, 14],
    }}
    schPinStyle={{
      pin1: { marginBottom: 0.1 },
      pin2: { marginBottom: 0.1 },
      pin3: { marginBottom: 0.1 },
      pin4: { marginBottom: 0.1 },
      pin5: { marginBottom: 0.1 },
      pin7: { marginBottom: 0.1 },
      pin8: { marginBottom: 0.1 },
    }}
    pcbX={39.0212888}
    pcbY={-50.758734775}
    pcbRotation={90} />
    {/* TI SLVSBO7O Rev O (2024-08), Table 4-3 p5 and Sections 5.4/6.3
        pp7,12 give pins 8,9,11-14 the same I/O protection characteristics.
        On top at r180, the clamps follow fixed J8's physical signal order.
        U34 is west of J8 to leave a via fanout and J8 supply lane;
        pins 5/10 retain their ground functions. */}
    <MicroSdEsdArray layer="top" name="U34"
    schX={21.5}
    schY={-17.7}
    schSectionName="storage"
    pinLabels={{
      pin1: ["NC_1"],
      pin2: ["NC_2"],
      pin3: ["NC_3"],
      pin4: ["NC_4"],
      pin5: ["GND_1"],
      pin6: ["NC_6"],
      pin7: ["NC_7"],
      pin8: ["SD_DAT1"],
      pin9: ["SD_MISO"],
      pin10: ["GND_2"],
      pin11: ["SD_SCK"],
      pin12: ["SD_MOSI"],
      pin13: ["SD_CS"],
      pin14: ["SD_DAT2"],
    }}
    pcbX={41.4562704}
    pcbY={-50.038765225}
    pcbRotation={180} />
    {/* Legacy SD VOHmin=0.75*3.0V=2.25V cannot guarantee the nRF's
        VIHmin=0.7*3.3V=2.31V. U35 translates card A -> MCU B.
        TI SCES515N pp4-6: A VIHmin2.0V at VCCA3.0..3.6V;
        at unspecified intermediate VCCA, VIHmin=0.7*VCCA.
        DIR follows VCCA; either supply at GND isolates both ports.
        R85 defines the card-side input; R97 defines B during isolation. */}
    <SN74LVC1T45DCKR layer="bottom" name="U35"
    schSectionName="storage"
    schX={18.7}
    schY={-8}
    supplierPartNumbers={{ jlcpcb: ["C9382"] }}
    pcbX={27.2562704}
    pcbY={-46.923765225}
    pcbRotation={0} />
    {/* Murata X7R +/-10%, 50V, 0402; local bypass for each U35 supply. */}
    <capacitor layer="bottom" name="C86"
    schSectionName="storage"
    schX={14.1}
    schY={-8}
    schOrientation="vertical"
    capacitance="100nF"
    maxVoltageRating="50V"
    manufacturerPartNumber="GRM155R71H104KE14D"
    datasheetUrl="https://www.murata.com/en-us/products/productdetail?partno=GRM155R71H104KE14D"
    supplierPartNumbers={{ jlcpcb: ["C77020"] }}
    footprint="0402"
    pcbX={28.3562704}
    pcbY={-44.423765225}
    pcbRotation={270} />
    <capacitor layer="bottom" name="C87"
    schSectionName="storage"
    schX={23.5}
    schY={-8}
    schOrientation="vertical"
    capacitance="100nF"
    maxVoltageRating="50V"
    manufacturerPartNumber="GRM155R71H104KE14D"
    datasheetUrl="https://www.murata.com/en-us/products/productdetail?partno=GRM155R71H104KE14D"
    supplierPartNumbers={{ jlcpcb: ["C77020"] }}
    footprint="0402"
    pcbX={24.3062704}
    pcbY={-46.273765225}
    pcbRotation={0} />
    {/* Vishay 20035 Rev2026-04-14 pp2-3: 0402, 1%, 100ppm/K,
        63mW/50V standard operation. At U35 Ioffmax2uA, 100k gives
        <=0.2V nominal on isolated B, below VILmax0.8V at 3.3V.
        Enabled B sees only33uA nominal static pull-down loading. */}
    <resistor layer="bottom" name="R97"
    schSectionName="storage"
    schX={22}
    schY={-10}
    resistance="100k"
    tolerance="1%"
    manufacturerPartNumber="CRCW0402100KFKED"
    datasheetUrl="https://www.vishay.com/docs/20035/dcrcwe3.pdf"
    supplierPartNumbers={{ jlcpcb: ["C481918"] }}
    footprint="0402"
    pcbX={24.5562704}
    pcbY={-44.723765225}
    pcbRotation={0} />

    {/* GDEY037T03-new Rev1.0 (2024-12-25), p35 reference circuit: Si1308EDL.
        Vishay 63399 RevC (2014-10-06), pp1-2: G1/S2/D3, 30V,
        RDS(on) <=185mOhm at VGS=2.5V; Qg typ1.4nC at4.5V.
        Custom symbol keeps manufacturer pad numbers, not builtin D1/S2/G3. */}
    <chip layer="bottom" name="Q1"
    schX={-5.5}
    schY={-11}
    schSectionName="epaper-bias"
    pinLabels={{ pin1: ["gate"], pin2: ["source"], pin3: ["drain"] }}
    manufacturerPartNumber="Si1308EDL-T1-GE3"
    datasheetUrl="https://www.vishay.com/docs/63399/si1308edl.pdf"
    supplierPartNumbers={{ digikey: ["SI1308EDL-T1-GE3CT-ND"], jlcpcb: ["C469327"] }}
    symbol={
      <symbol>
        <port
          name="gate"
          pinNumber={1}
          direction="left"
          schX={-0.8}
          schY={0}
          schStemLength={0}
        />
        <port
          name="source"
          pinNumber={2}
          direction="down"
          schX={0.3}
          schY={-0.8}
          schStemLength={0}
        />
        <port
          name="drain"
          pinNumber={3}
          direction="up"
          schX={0.3}
          schY={0.8}
          schStemLength={0}
        />
        <schematicpath
          points={[
            { x: -0.8, y: 0 },
            { x: -0.2, y: 0 },
          ]}
        />
        <schematicpath
          points={[
            { x: -0.2, y: -0.35 },
            { x: -0.2, y: 0.35 },
          ]}
        />
        <schematicpath
          points={[
            { x: 0, y: 0.35 },
            { x: 0, y: 0.15 },
          ]}
        />
        <schematicpath
          points={[
            { x: 0, y: 0.1 },
            { x: 0, y: -0.1 },
          ]}
        />
        <schematicpath
          points={[
            { x: 0, y: -0.15 },
            { x: 0, y: -0.35 },
          ]}
        />
        <schematicpath
          points={[
            { x: 0.3, y: 0.8 },
            { x: 0.3, y: 0.25 },
            { x: 0, y: 0.25 },
          ]}
        />
        <schematicpath
          points={[
            { x: 0, y: -0.25 },
            { x: 0.3, y: -0.25 },
            { x: 0.3, y: -0.8 },
          ]}
        />
        <schematicpath
          points={[
            { x: 0.3, y: -0.25 },
            { x: 0.3, y: 0 },
            { x: 0, y: 0 },
            { x: 0.12, y: 0.08 },
            { x: 0.12, y: -0.08 },
            { x: 0, y: 0 },
          ]}
        />
        <schematictext text="Q1" schX={0.8} schY={0.3} fontSize={0.18} />
        <schematictext
          text="Si1308EDL"
          schX={0.9}
          schY={-0.1}
          fontSize={0.16}
        />
      </symbol>
    }
    footprint="sot323"
    pcbX={13.7562704}
    pcbY={-22.123765225}
    pcbRotation={0} />
    {/* GDEY037T03-new Rev1.0 p35 specifies 10uH, 1A. TDK SPM5010T-100M-LR
        product data: 10uH +/-20%, 1.2A rated, Isat1.6A typ, 5.4x5.1x1.0mm;
        recommended land A/B/C = 1.4/3.0/2.8mm. */}
    <inductor layer="bottom" name="L6"
    schX={-5.5}
    schY={-8.7}
    schSectionName="epaper-bias"
    inductance="10uH"
    maxCurrentRating="1.2A"
    manufacturerPartNumber="SPM5010T-100M-LR"
    datasheetUrl="https://product.tdk.com/en/search/inductor/inductor/smd/info?part_no=SPM5010T-100M-LR"
    supplierPartNumbers={{ jlcpcb: ["C2045936"] }}
    footprint={
      <footprint>
        <smtpad
          portHints={["pin1"]}
          pcbX="-2.1mm"
          pcbY="0mm"
          width="1.4mm"
          height="3mm"
          shape="rect"
        />
        <smtpad
          portHints={["pin2"]}
          pcbX="2.1mm"
          pcbY="0mm"
          width="1.4mm"
          height="3mm"
          shape="rect"
        />
        <silkscreenrect width="5.8mm" height="5.5mm" strokeWidth="0.15mm" />
        <courtyardrect width="6.4mm" height="6.1mm" />
      </footprint>
    }
    pcbX={8.8562704}
    pcbY={-22.123765225}
    pcbRotation={180} />
    <EpaperChargePumpDiode layer="bottom" name="D1"
    schX={2}
    schY={-10}
    schSectionName="epaper-bias"
    pcbX={13.7562704}
    pcbY={-30.623765225}
    pcbRotation={270} />
    <EpaperChargePumpDiode layer="bottom" name="D2"
    schX={6.5}
    schY={-12}
    schSectionName="epaper-bias"
    pcbX={17.5062704}
    pcbY={-27.286265225}
    pcbRotation={180} />
    <EpaperChargePumpDiode layer="bottom" name="D3"
    schX={-1.5}
    schY={-9.3}
    schSectionName="epaper-bias"
    pcbX={15.3562704}
    pcbY={-19.563765225}
    pcbRotation={0} />

    {/* GDEY037T03-new Rev1.0 p35 specifies R1=1Mohm and R2=0.47ohm.
        Vishay CRCW parts are 1%, with 100mW (0603) and 125mW (0805)
        ratings in standard operation. */}
    <resistor
      layer="bottom"
      name="R19"
      schX={-8}
      schY={-13}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      resistance="1M"
      tolerance="1%"
      manufacturerPartNumber="CRCW06031M00FKEA"
      datasheetUrl="https://www.vishay.com/docs/20035/dcrcwe3.pdf"
      supplierPartNumbers={{ jlcpcb: ["C844922"] }}
      footprint="0603"
      pcbX={17.0562704}
      pcbY={-25.123765225}
      pcbRotation={180}
    />
    <resistor
      layer="bottom"
      name="R20"
      schX={-5.5}
      schY={-13}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      resistance="0.47"
      tolerance="1%"
      manufacturerPartNumber="CRCW0805R470FKEA"
      datasheetUrl="https://www.vishay.com/docs/20035/dcrcwe3.pdf"
      footprint="0805"
      pcbX={17.1562704}
      pcbY={-22.773765225}
      pcbRotation={180}
    />
    {/* Good Display GDEY037T03-new Rev1.0 p35: C32 and C40 are nominal4.7uF;
        C34-C39/C47/C84 are nominal1uF. C33 adds local 100nF bypass.
        Rail capacitors use Murata X7R 100V1206 parts. SimSurfing curves are
        graph estimates, not guaranteed effective capacitance; measure bias
        rails, ripple and transients before accepting hardware. */}
    <schematictext
      text="C32/C40: 4.7uF 50V; C34-C39/C47/C84: 1uF 100V"
      schX={4.5}
      schY={-7.65}
      fontSize={0.14}
    />
    <schematictext
      text="L6: 10uH, 1.2A"
      schX={4.5}
      schY={-8}
      fontSize={0.14}
    />
    <capacitor
      layer="bottom"
      name="C32"
      schX={-7.4}
      schY={-15.6}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      capacitance="4.7uF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM31CR71H475KA12L"
      datasheetUrl="https://ds.murata.com/simsurfing/mlcc.html?partnumbers=%5B%22GRM31CR71H475KA12%22%5D"
      supplierPartNumbers={{ jlcpcb: ["C77096"] }}
      footprint="1206"
      pcbX={4.2562704}
      pcbY={-26.623765225}
      pcbRotation={90}
    />
    <capacitor
      layer="bottom"
      name="C33"
      schX={-3.9}
      schY={-15.6}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      capacitance="100nF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM155R71H104KE14D"
      datasheetUrl="https://www.murata.com/en-us/products/productdetail?partno=GRM155R71H104KE14D"
      supplierPartNumbers={{ jlcpcb: ["C77020"] }}
      footprint="0402"
      pcbX={4.2562704}
      pcbY={-29.773765225}
      pcbRotation={0}
    />
    <netlabel
      net="VPERIPH"
      connectsTo=".C33 > .pin1"
      schX={-3.9}
      schY={-15}
      anchorSide="bottom"
    />
    <netlabel
      net="GND"
      connectsTo=".C33 > .pin2"
      schX={-3.9}
      schY={-16.2}
      anchorSide="top"
    />
    <capacitor
      layer="bottom"
      name="C34"
      schX={-7.4}
      schY={-18.3}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="100V"
      manufacturerPartNumber="GRM31CR72A105KA01L"
      datasheetUrl="https://ds.murata.com/simsurfing/mlcc.html?partnumbers=%5B%22GRM31CR72A105KA01%22%5D"
      footprint="1206"
      pcbX={14.7562704}
      pcbY={-15.823765225}
      pcbRotation={90}
    />
    <capacitor
      layer="bottom"
      name="C35"
      schX={-3.9}
      schY={-18.3}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="100V"
      manufacturerPartNumber="GRM31CR72A105KA01L"
      datasheetUrl="https://ds.murata.com/simsurfing/mlcc.html?partnumbers=%5B%22GRM31CR72A105KA01%22%5D"
      footprint="1206"
      pcbX={12.2562704}
      pcbY={-15.823765225}
      pcbRotation={90}
    />
    <capacitor
      layer="bottom"
      name="C36"
      schX={3.1}
      schY={-15.6}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="100V"
      manufacturerPartNumber="GRM31CR72A105KA01L"
      datasheetUrl="https://ds.murata.com/simsurfing/mlcc.html?partnumbers=%5B%22GRM31CR72A105KA01%22%5D"
      footprint="1206"
      pcbX={20.1062704}
      pcbY={-19.443765225}
      pcbRotation={180}
    />
    <capacitor
      layer="bottom"
      name="C37"
      schX={3.1}
      schY={-18.3}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="100V"
      manufacturerPartNumber="GRM31CR72A105KA01L"
      datasheetUrl="https://ds.murata.com/simsurfing/mlcc.html?partnumbers=%5B%22GRM31CR72A105KA01%22%5D"
      footprint="1206"
      pcbX={7.2562704}
      pcbY={-15.823765225}
      pcbRotation={90}
    />
    <capacitor
      layer="bottom"
      name="C38"
      schX={6.6}
      schY={-15.6}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="100V"
      manufacturerPartNumber="GRM31CR72A105KA01L"
      datasheetUrl="https://ds.murata.com/simsurfing/mlcc.html?partnumbers=%5B%22GRM31CR72A105KA01%22%5D"
      footprint="1206"
      pcbX={22.2562704}
      pcbY={-27.286265225}
      pcbRotation={180}
    />
    <capacitor
      layer="bottom"
      name="C39"
      schX={6.6}
      schY={-18.3}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="100V"
      manufacturerPartNumber="GRM31CR72A105KA01L"
      datasheetUrl="https://ds.murata.com/simsurfing/mlcc.html?partnumbers=%5B%22GRM31CR72A105KA01%22%5D"
      footprint="1206"
      pcbX={4.2562704}
      pcbY={-20.823765225}
      pcbRotation={90}
    />
    <capacitor
      layer="bottom"
      name="C40"
      schX={-1.5}
      schY={-12}
      schSectionName="epaper-bias"
      capacitance="4.7uF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM31CR71H475KA12L"
      datasheetUrl="https://ds.murata.com/simsurfing/mlcc.html?partnumbers=%5B%22GRM31CR71H475KA12%22%5D"
      supplierPartNumbers={{ jlcpcb: ["C77096"] }}
      footprint="1206"
      pcbX={13.7562704}
      pcbY={-25.823765225}
      pcbRotation={270}
    />
    <capacitor
      layer="bottom"
      name="C47"
      schX={-0.4}
      schY={-18.3}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="100V"
      manufacturerPartNumber="GRM31CR72A105KA01L"
      datasheetUrl="https://ds.murata.com/simsurfing/mlcc.html?partnumbers=%5B%22GRM31CR72A105KA01%22%5D"
      footprint="1206"
      pcbX={23.6562704}
      pcbY={-17.923765225}
      pcbRotation={90}
    />
    <capacitor
      layer="bottom"
      name="C84"
      schX={-0.4}
      schY={-15.6}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="100V"
      manufacturerPartNumber="GRM31CR72A105KA01L"
      datasheetUrl="https://ds.murata.com/simsurfing/mlcc.html?partnumbers=%5B%22GRM31CR72A105KA01%22%5D"
      footprint="1206"
      pcbX={17.2562704}
      pcbY={-15.823765225}
      pcbRotation={90}
    />

    {/* C41/C44/C45/C46 are project supply filtering, not manufacturer-
        required local decouplers. DAN-F10N Integration Manual
        UBXDOC-963802114-13252 R02 p50 section 4.1.1 instead requires low
        ripple and recommends at most 0.2 ohm series resistance to VCC.
        These parts sit south of the 41 mm reserve and west of the FPC slot;
        keep the bottom-layer feeds wide and direct around that slot. */}
    <capacitor
      layer="bottom"
      name="C41"
      schSectionName="gnss"
      schX={-7.8}
      schY={-5.5}
      schOrientation="vertical"
      capacitance="100nF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM155R71H104KE14D"
      supplierPartNumbers={{ jlcpcb: ["C77020"] }}
      footprint="0402"
      pcbX={3.0562704}
      pcbY={10.376234775}
      pcbRotation={90}
    />
    <capacitor
      layer="bottom"
      name="C44"
      schSectionName="gnss"
      schX={-5.8}
      schY={-5.5}
      schOrientation="vertical"
      capacitance="2.2uF"
      maxVoltageRating="10V"
      manufacturerPartNumber="GRM155R61A225KE95D"
      supplierPartNumbers={{ jlcpcb: ["C77002"] }}
      footprint="0402"
      pcbX={1.6562704}
      pcbY={10.376234775}
      pcbRotation={90}
    />
    <capacitor
      layer="bottom"
      name="C45"
      schSectionName="gnss"
      schX={-3.8}
      schY={-5.5}
      schOrientation="vertical"
      capacitance="22uF"
      maxVoltageRating="6.3V"
      manufacturerPartNumber="GRM188R60J226MEA0D"
      supplierPartNumbers={{ jlcpcb: ["C77042"] }}
      footprint="0603"
      pcbX={-0.1437296}
      pcbY={10.376234775}
      pcbRotation={90}
    />
    <capacitor
      layer="bottom"
      name="C46"
      schSectionName="gnss"
      schX={-1.8}
      schY={-5.5}
      schOrientation="vertical"
      capacitance="100nF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM155R71H104KE14D"
      supplierPartNumbers={{ jlcpcb: ["C77020"] }}
      footprint="0402"
      pcbX={4.4562704}
      pcbY={10.376234775}
      pcbRotation={90}
    />
    {/* U30 and its bypass and pull network sit north of the 60.2 mm
        layer-transition boundary. Rotate U30 so pin 7 faces west, but
        remains east of the U6 pin 10 escape corridor. The UART signals
        leave the body on bottom copper without crossing. Integration Manual
        UBXDOC-963802114-13252 R02 p56 Figure 16 prohibits signals
        below the module body and places layer changes beyond the boundary. */}
    <PeripheralInputBuffer
      layer="bottom"
      name="U30"
      schSectionName="gnss"
      schX={-5}
      schY={1.6}
      pcbX={26.9562704}
      pcbY={64.576234775}
      pcbRotation={0}
    />
    <netlabel
      net="GNSS_RX"
      connectsTo=".U30 > .INPUT_1"
      schX={-6.85}
      schY={1.9}
      anchorSide="right"
    />
    <capacitor
      layer="bottom"
      name="C80"
      schSectionName="gnss"
      schX={0.2}
      schY={-5.5}
      schOrientation="vertical"
      capacitance="100nF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM155R71H104KE14D"
      supplierPartNumbers={{ jlcpcb: ["C77020"] }}
      footprint="0402"
      pcbX={29.9562704}
      pcbY={64.576234775}
      pcbRotation={180}
    />
    <PeripheralInputBuffer layer="bottom" name="U31"
    schSectionName="storage"
    schX={16}
    schY={-3.5}
    pcbX={26.9562704}
    pcbY={-53.623765225}
    pcbRotation={180} />
    <netlabel
      net="SD_CS"
      connectsTo=".U31 > .INPUT_1"
      schX={13.8}
      schY={-2.1}
      anchorSide="right"
    />
    <netlabel
      net="SD_MOSI"
      connectsTo=".U31 > .INPUT_2"
      schX={13.6}
      schY={-2.85}
      anchorSide="right"
    />
    <netlabel
      net="SD_SCK"
      connectsTo=".U31 > .INPUT_3"
      schX={13.8}
      schY={-3.6}
      anchorSide="right"
    />
    <netlabel
      net="VPERIPH"
      connectsTo=".U31 > .VCC"
      schX={13.6}
      schY={-4.35}
      anchorSide="right"
    />
    <netlabel
      net="GND"
      connectsTo=".U31 > .GND"
      schX={17.65}
      schY={-3.8}
      anchorSide="left"
    />
    <capacitor layer="bottom" name="C81"
    schSectionName="storage"
    schX={12.8}
    schY={-17.9}
    schOrientation="vertical"
    capacitance="100nF"
    maxVoltageRating="50V"
    manufacturerPartNumber="GRM155R71H104KE14D"
    supplierPartNumbers={{ jlcpcb: ["C77020"] }}
    footprint="0402"
    pcbX={30.0562704}
    pcbY={-54.373765225}
    pcbRotation={180} />
    <PeripheralInputBuffer layer="bottom" name="U32"
    schSectionName="epaper-interface"
    schX={-21}
    schY={-9}
    pcbX={16.1562704}
    pcbY={-5.223765225}
    pcbRotation={0} />
    <netlabel
      net="VPERIPH"
      connectsTo=".U32 > .VCC"
      schX={-22.65}
      schY={-9.3}
      anchorSide="right"
    />
    <netlabel
      net="GND"
      connectsTo=".U32 > .GND"
      schX={-19.35}
      schY={-9.3}
      anchorSide="left"
    />
    <netlabel
      net="EPD_MOSI"
      connectsTo=".U32 > .INPUT_3"
      schX={-22.65}
      schY={-9.1}
      anchorSide="right"
    />
    <capacitor layer="bottom" name="C82"
    schSectionName="epaper-interface"
    schX={-14.6}
    schY={-18.5}
    schOrientation="vertical"
    capacitance="100nF"
    maxVoltageRating="50V"
    manufacturerPartNumber="GRM155R71H104KE14D"
    supplierPartNumbers={{ jlcpcb: ["C77020"] }}
    footprint="0402"
    pcbX={13.0362704}
    pcbY={-4.473765225}
    pcbRotation={0} />
    <PeripheralInputBuffer layer="bottom" name="U33"
    schSectionName="epaper-interface"
    schX={-21}
    schY={-18.2}
    noConnect={["OUTPUT_3"]}
    pcbX={9.9562704}
    pcbY={-5.223765225}
    pcbRotation={0} />
    <netlabel
      net="EPD_DC"
      connectsTo=".U33 > .INPUT_1"
      schX={-22.65}
      schY={-17.9}
      anchorSide="right"
    />
    <netlabel
      net="EPD_RESET"
      connectsTo=".U33 > .INPUT_2"
      schX={-22.65}
      schY={-18.1}
      anchorSide="right"
    />
    <netlabel
      net="GND"
      connectsTo=".U33 > .INPUT_3"
      schX={-22.65}
      schY={-18.3}
      anchorSide="right"
    />
    <netlabel
      net="VPERIPH"
      connectsTo=".U33 > .VCC"
      schX={-22.65}
      schY={-18.5}
      anchorSide="right"
    />
    <netlabel
      net="GND"
      connectsTo=".U33 > .GND"
      schX={-19.35}
      schY={-18.5}
      anchorSide="left"
    />
    <capacitor layer="bottom" name="C83"
    schSectionName="epaper-interface"
    schX={-12.6}
    schY={-18.5}
    schOrientation="vertical"
    capacitance="100nF"
    maxVoltageRating="50V"
    manufacturerPartNumber="GRM155R71H104KE14D"
    supplierPartNumbers={{ jlcpcb: ["C77020"] }}
    footprint="0402"
    pcbX={6.9062704}
    pcbY={-4.473765225}
    pcbRotation={0} />

    {/* C42 remains the top-side local bypass outside the display glass.
        Its pads face J8's VDD/VSS corridor after U34 moves west.
        C43 remains south of J8 on the bottom in the underside bay. */}
    <capacitor layer="top" name="C42"
    schSectionName="storage"
    schX={14.5}
    schY={-17.9}
    schOrientation="vertical"
    capacitance="100nF"
    maxVoltageRating="50V"
    manufacturerPartNumber="GRM155R71H104KE14D"
    supplierPartNumbers={{ jlcpcb: ["C77020"] }}
    footprint="0402"
    pcbX={43.9562704}
    pcbY={-50.588765225}
    pcbRotation={270} />
    <capacitor layer="bottom" name="C43"
    schSectionName="storage"
    schX={16.2}
    schY={-17.9}
    schOrientation="vertical"
    capacitance="47uF"
    maxVoltageRating="6.3V"
    manufacturerPartNumber="GRM31CR60J476KE19L"
    supplierPartNumbers={{ jlcpcb: ["C97948"] }}
    footprint="1206"
    pcbX={42.4562704}
    pcbY={-59.423765225}
    pcbRotation={0} />
    <resistor layer="bottom" name="R80"
    schSectionName="storage"
    schX={14}
    schY={-15.8}
    resistance="10k"
    manufacturerPartNumber="RC0402FR-0710KL"
    supplierPartNumbers={{ jlcpcb: ["C60490"] }}
    footprint="0402"
    pcbX={31.1562704}
    pcbY={-42.623765225}
    pcbRotation={0} />
    <netlabel
      net="SD_DETECT"
      connectsTo=".R80 > .pin1"
      schX={13.3}
      schY={-15.8}
      anchorSide="right"
    />
    <netlabel
      net="V3V3"
      connectsTo=".R80 > .pin2"
      schX={14.7}
      schY={-15.8}
      anchorSide="left"
    />
    <resistor layer="bottom" name="R81"
    schSectionName="storage"
    schX={23.6}
    schY={-11.2}
    schOrientation="vertical"
    resistance="47k"
    manufacturerPartNumber="RC0402FR-0747KL"
    supplierPartNumbers={{ jlcpcb: ["C93943"] }}
    footprint="0402"
    pcbX={29.9562704}
    pcbY={-46.023765225}
    pcbRotation={90} />
    <resistor layer="bottom" name="R82"
    schSectionName="storage"
    schX={14}
    schY={-11.2}
    schOrientation="vertical"
    resistance="47k"
    manufacturerPartNumber="RC0402FR-0747KL"
    supplierPartNumbers={{ jlcpcb: ["C93943"] }}
    footprint="0402"
    pcbX={31.4562704}
    pcbY={-46.023765225}
    pcbRotation={90} />
    <resistor layer="bottom" name="R83"
    schSectionName="storage"
    schX={16.4}
    schY={-11.2}
    schOrientation="vertical"
    resistance="47k"
    manufacturerPartNumber="RC0402FR-0747KL"
    supplierPartNumbers={{ jlcpcb: ["C93943"] }}
    footprint="0402"
    pcbX={24.9562704}
    pcbY={-58.423765225}
    pcbRotation={0} />
    <resistor layer="bottom" name="R84"
    schSectionName="storage"
    schX={18.8}
    schY={-11.2}
    schOrientation="vertical"
    resistance="47k"
    manufacturerPartNumber="RC0402FR-0747KL"
    supplierPartNumbers={{ jlcpcb: ["C93943"] }}
    footprint="0402"
    pcbX={27.3562704}
    pcbY={-58.423765225}
    pcbRotation={0} />
    <resistor layer="bottom" name="R85"
    schSectionName="storage"
    schX={21.2}
    schY={-11.2}
    schOrientation="vertical"
    resistance="47k"
    manufacturerPartNumber="RC0402FR-0747KL"
    supplierPartNumbers={{ jlcpcb: ["C93943"] }}
    footprint="0402"
    pcbX={28.9562704}
    pcbY={-49.823765225}
    pcbRotation={0} />
    {/* R86 is beyond the east edge of the 41 mm reserve; R87/R88 are north
        of the 20 mm transition boundary with U30. Keep their U6-side signal
        paths on bottom until those boundaries have been crossed. */}
    <resistor layer="bottom" name="R86"
    schSectionName="gnss"
    schX={-5}
    schY={-0.7}
    resistance="47k"
    manufacturerPartNumber="RC0402FR-0747KL"
    supplierPartNumbers={{ jlcpcb: ["C93943"] }}
    footprint="0402"
    pcbX={35.9562704}
    pcbY={34.226234775}
    pcbRotation={0} />
    <netlabel
      net="GNSS_RX"
      connectsTo=".R86 > .pin1"
      schX={-5.9}
      schY={-0.7}
      anchorSide="right"
    />
    <resistor layer="bottom" name="R87"
    schSectionName="gnss"
    schX={-5}
    schY={-2.2}
    resistance="47k"
    manufacturerPartNumber="RC0402FR-0747KL"
    supplierPartNumbers={{ jlcpcb: ["C93943"] }}
    footprint="0402"
    pcbX={25.7562704}
    pcbY={67.576234775}
    pcbRotation={0} />
    <resistor layer="bottom" name="R88"
    schSectionName="gnss"
    schX={-5}
    schY={-3.7}
    resistance="47k"
    manufacturerPartNumber="RC0402FR-0747KL"
    supplierPartNumbers={{ jlcpcb: ["C93943"] }}
    footprint="0402"
    pcbX={27.7562704}
    pcbY={67.576234775}
    pcbRotation={180} />
    <resistor layer="bottom" name="R89"
    schSectionName="storage"
    schX={20.5}
    schY={-5.4}
    resistance="47k"
    manufacturerPartNumber="RC0402FR-0747KL"
    supplierPartNumbers={{ jlcpcb: ["C93943"] }}
    footprint="0402"
    pcbX={29.7562704}
    pcbY={-58.423765225}
    pcbRotation={0} />
    <netlabel
      net="SD_SCK"
      connectsTo=".R89 > .pin1"
      schX={19.6}
      schY={-5.4}
      anchorSide="right"
    />
    <netlabel
      net="GND"
      connectsTo=".R89 > .pin2"
      schX={21.4}
      schY={-5.4}
      anchorSide="left"
    />
    <resistor layer="bottom" name="R90"
    schSectionName="epaper-interface"
    schX={-22.2}
    schY={-11.3}
    resistance="47k"
    manufacturerPartNumber="RC0402FR-0747KL"
    supplierPartNumbers={{ jlcpcb: ["C93943"] }}
    footprint="0402"
    pcbX={14.4562704}
    pcbY={-7.923765225}
    pcbRotation={0} />
    <resistor layer="bottom" name="R91"
    schSectionName="epaper-interface"
    schX={-22.2}
    schY={-12.6}
    resistance="47k"
    manufacturerPartNumber="RC0402FR-0747KL"
    supplierPartNumbers={{ jlcpcb: ["C93943"] }}
    footprint="0402"
    pcbX={16.7562704}
    pcbY={-7.923765225}
    pcbRotation={0} />
    <resistor layer="bottom" name="R92"
    schSectionName="epaper-interface"
    schX={-22.2}
    schY={-13.9}
    resistance="47k"
    manufacturerPartNumber="RC0402FR-0747KL"
    supplierPartNumbers={{ jlcpcb: ["C93943"] }}
    footprint="0402"
    pcbX={19.0562704}
    pcbY={-7.923765225}
    pcbRotation={0} />
    <netlabel
      net="EPD_MOSI"
      connectsTo=".R92 > .pin1"
      schX={-23}
      schY={-13.9}
      anchorSide="right"
    />
    <resistor layer="bottom" name="R93"
    schSectionName="epaper-interface"
    schX={-22.2}
    schY={-15.2}
    resistance="47k"
    manufacturerPartNumber="RC0402FR-0747KL"
    supplierPartNumbers={{ jlcpcb: ["C93943"] }}
    footprint="0402"
    pcbX={7.7562704}
    pcbY={-7.923765225}
    pcbRotation={0} />
    <netlabel
      net="EPD_DC"
      connectsTo=".R93 > .pin1"
      schX={-23}
      schY={-15.2}
      anchorSide="right"
    />
    <resistor layer="bottom" name="R94"
    schSectionName="epaper-interface"
    schX={-22.2}
    schY={-16.5}
    resistance="47k"
    manufacturerPartNumber="RC0402FR-0747KL"
    supplierPartNumbers={{ jlcpcb: ["C93943"] }}
    footprint="0402"
    pcbX={10.0562704}
    pcbY={-7.923765225}
    pcbRotation={0} />
    <netlabel
      net="EPD_RESET"
      connectsTo=".R94 > .pin1"
      schX={-23}
      schY={-16.5}
      anchorSide="right"
    />
    <resistor layer="bottom" name="R95"
    schSectionName="storage"
    schX={13.5}
    schY={-5.4}
    resistance="47k"
    manufacturerPartNumber="RC0402FR-0747KL"
    supplierPartNumbers={{ jlcpcb: ["C93943"] }}
    footprint="0402"
    pcbX={23.9562704}
    pcbY={-52.873765225}
    pcbRotation={0} />
    <netlabel
      net="SD_CS"
      connectsTo=".R95 > .pin1"
      schX={12.6}
      schY={-5.4}
      anchorSide="right"
    />
    <netlabel
      net="V3V3"
      connectsTo=".R95 > .pin2"
      schX={14.4}
      schY={-5.4}
      anchorSide="left"
    />
    <resistor layer="bottom" name="R96"
    schSectionName="storage"
    schX={17}
    schY={-5.4}
    resistance="47k"
    manufacturerPartNumber="RC0402FR-0747KL"
    supplierPartNumbers={{ jlcpcb: ["C93943"] }}
    footprint="0402"
    pcbX={23.9562704}
    pcbY={-54.373765225}
    pcbRotation={0} />
    <netlabel
      net="SD_MOSI"
      connectsTo=".R96 > .pin1"
      schX={16.1}
      schY={-5.4}
      anchorSide="right"
    />
    <netlabel
      net="V3V3"
      connectsTo=".R96 > .pin2"
      schX={17.9}
      schY={-5.4}
      anchorSide="left"
    />
    {/* Off-state contract: GNSS_TX/GNSS_PPS/EPD_BUSY remain direct MCU
        inputs without pulls, including after peripheral-driver drop.
        u-blox DAN-F10N Data Sheet UBXDOC-963802114-13074 R04 pp12-13
        forbids driving digital pins with VCC=0;
        GDEY037T03-new Rev1.0 p7 bounds BUSY to VCI+0.3V (not fail-safe).
        U30-U33 SN74LVC3G34 SCES366L pp1,5 provide partial-power-down
        protection, but Ioff is +/-10uA max, not zero leakage.
        U35 translates SD_MISO and has no output enable. While VPERIPH is
        on, it continuously drives J7 SPI_MISO from the card-side input,
        independent of SD chip select. J7 is monitor/debug only: do not
        attach another SPI slave or drive MISO externally. Do not drive
        unpowered GNSS return pins. Keep V3V3 on through peripheral
        discharge. Measure rail decay and leakage with the selected
        card/panel; no card-specific Ioff is assumed. */}
    {danF10nGroundPins.map((pin) => (
      <Fragment key={`dan-gnd-${pin}`}>
        <trace from={`.U6 > .pin${pin}`} to="net.GND" routingPhaseIndex={5} />
      </Fragment>
    ))}
    <trace from=".U6 > .pin9" to="net.GNSS_RX_BUFFERED" />
    <trace from=".U6 > .pin10" to="net.GNSS_TX" />
    <trace from=".U6 > .pin16" to="net.GNSS_RESET_BUFFERED" />
    <trace from=".U6 > .pin17" to="net.GNSS_EVENT_BUFFERED" />
    <trace from=".U6 > .pin20" to="net.GNSS_PPS" />
    <trace
      from=".U6 > .pin52"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace
      from=".U6 > .pin53"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <netlabel
      net="VPERIPH"
      connectsTo=".U6 > .pin52"
      schX={-0.6}
      schY={-1.1}
      anchorSide="right"
    />
    <trace from=".U6 > .pin55" to="net.V3V3" />
    <trace from=".U30 > .OUTPUT_1" to="net.GNSS_RX_BUFFERED" />
    <trace from=".U30 > .INPUT_2" to="net.GNSS_RESET" />
    <trace from=".U30 > .OUTPUT_2" to="net.GNSS_RESET_BUFFERED" />
    <trace from=".U30 > .INPUT_3" to="net.GNSS_EVENT" />
    <trace from=".U30 > .OUTPUT_3" to="net.GNSS_EVENT_BUFFERED" />
    <trace
      from=".U30 > .VCC"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".U30 > .GND" to="net.GND" routingPhaseIndex={6} />
    <trace
      from=".C41 > .pin1"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".C41 > .pin2" to="net.GND" routingPhaseIndex={6} />
    <trace
      from=".C44 > .pin1"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".C44 > .pin2" to="net.GND" routingPhaseIndex={6} />
    <trace
      from=".C45 > .pin1"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".C45 > .pin2" to="net.GND" routingPhaseIndex={6} />
    <trace from=".C46 > .pin1" to="net.V3V3" />
    <trace from=".C46 > .pin2" to="net.GND" routingPhaseIndex={6} />
    <trace
      from=".C80 > .pin1"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".C80 > .pin2" to="net.GND" routingPhaseIndex={6} />
    <trace from=".R86 > .pin2" to="net.V3V3" />
    <trace from=".R87 > .pin1" to="net.GNSS_RESET" />
    <trace from=".R87 > .pin2" to="net.V3V3" />
    <trace from=".R88 > .pin1" to="net.GNSS_EVENT" />
    <trace from=".R88 > .pin2" to="net.V3V3" />
    <trace
      from=".C81 > .pin1"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace
      from=".C81 > .pin2"
      to="net.GND"
      schDisplayLabel="GND"
      routingPhaseIndex={6}
    />
    <trace
      from=".C82 > .pin1"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".C82 > .pin2" to="net.GND" routingPhaseIndex={6} />
    <trace
      from=".C83 > .pin1"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".C83 > .pin2" to="net.GND" routingPhaseIndex={6} />
    <trace from=".U32 > .INPUT_1" to="net.EPD_CS" />
    <trace from=".U32 > .OUTPUT_1" to="net.EPD_CS_BUFFERED" />
    <trace from=".U32 > .INPUT_2" to="net.EPD_SCK" />
    <trace from=".U32 > .OUTPUT_2" to="net.EPD_SCK_BUFFERED" />
    <trace from=".U32 > .OUTPUT_3" to="net.EPD_MOSI_BUFFERED" />
    <trace from=".U33 > .OUTPUT_1" to="net.EPD_DC_BUFFERED" />
    <trace from=".U33 > .OUTPUT_2" to="net.EPD_RESET_BUFFERED" />

    {/* Good Display GDEY037T03-new Rev1.0 pp7,35 physical FPC circuit:
        L6: VCI->SW; Q1 D=SW, G=GDR, S=RESE; R20=0.47ohm to GND.
        D3: SW(A)->PREVGH(K). C40: SW to PUMP_NEG, nominal4.7uF.
        D1: PUMP_NEG(A)->GND(K); D2: PREVGL(A)->PUMP_NEG(K).
        NC1 and NC2 stay open. VSH2-5, VDD18, VSH1-20, VGH21,
        VSL22, VGL23 and VCOM24 each have a 1uF reservoir to VSS.
        Stable board references D1/D2 are opposite reference drawing D2/D1. */}
    <trace from=".J5 > .GDR" to="net.EPD_GDR" />
    <trace from=".J5 > .RESE" to="net.EPD_RESE" thickness={ePaperPumpTraceWidth} />
    <trace
      from=".J5 > .VSH2"
      to="net.EPD_VSH2"
      schDisplayLabel="EPD_VSH2"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace from=".J5 > .BS" to="net.GND" routingPhaseIndex={6} />
    <trace from=".J5 > .BUSY" to="net.EPD_BUSY" />
    <trace from=".J5 > .RES" to="net.EPD_RESET_BUFFERED" />
    <trace from=".J5 > .D_C" to="net.EPD_DC_BUFFERED" />
    <trace from=".J5 > .CS" to="net.EPD_CS_BUFFERED" />
    <trace from=".J5 > .SCLK" to="net.EPD_SCK_BUFFERED" />
    <trace from=".J5 > .SDI" to="net.EPD_MOSI_BUFFERED" />
    <trace
      from=".J5 > .VDDIO"
      to="net.VPERIPH"
      schDisplayLabel="VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace
      from=".J5 > .VCI"
      to="net.VPERIPH"
      schDisplayLabel="VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".J5 > .VSS" to="net.GND" routingPhaseIndex={6} />
    <trace
      from=".J5 > .VDD"
      to="net.EPD_VDD"
      schDisplayLabel="EPD_VDD"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace from=".J5 > .VPP" to="net.GND" routingPhaseIndex={6} />
    <trace
      from=".J5 > .VSH1"
      to="net.EPD_VSH1"
      schDisplayLabel="EPD_VSH1"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".J5 > .VGH"
      to="net.EPD_PREVGH"
      schDisplayLabel="EPD_PREVGH"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".J5 > .VSL"
      to="net.EPD_VSL"
      schDisplayLabel="EPD_VSL"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".J5 > .VGL"
      to="net.EPD_PREVGL"
      schDisplayLabel="EPD_PREVGL"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".J5 > .VCOM"
      to="net.EPD_VCOM"
      schDisplayLabel="EPD_VCOM"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace from=".J5 > .MOUNT1" to="net.GND" routingPhaseIndex={6} />
    <trace from=".J5 > .MOUNT2" to="net.GND" routingPhaseIndex={6} />

    <trace from=".Q1 > .gate" to="net.EPD_GDR" />
    <trace
      from=".Q1 > .source"
      to="net.EPD_RESE"
      thickness={ePaperPumpTraceWidth}
    />
    <trace
      from=".Q1 > .drain"
      to="net.EPD_SW"
      thickness={ePaperPumpTraceWidth}
    />
    <trace from=".R19 > .pin1" to="net.EPD_GDR" />
    <trace from=".R19 > .pin2" to="net.GND" routingPhaseIndex={6} />
    <trace
      from=".R20 > .pin1"
      to="net.EPD_RESE"
      thickness={ePaperPumpTraceWidth}
    />
    <trace
      from=".R20 > .pin2"
      to="net.GND"
      routingPhaseIndex={6}
      thickness={ePaperPumpTraceWidth}
    />
    <trace
      from=".L6 > .pin1"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace
      from=".L6 > .pin2"
      to="net.EPD_SW"
      thickness={ePaperPumpTraceWidth}
    />
    <trace
      from=".C32 > .pin1"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace
      from=".C32 > .pin2"
      to="net.GND"
      routingPhaseIndex={6}
      thickness={peripheralPowerTraceWidth}
    />
    <trace
      from=".C34 > .pin1"
      to="net.EPD_VDD"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C34 > .pin2"
      to="net.GND"
      routingPhaseIndex={6}
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C35 > .pin1"
      to="net.EPD_VSH1"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C35 > .pin2"
      to="net.GND"
      routingPhaseIndex={6}
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C36 > .pin1"
      to="net.EPD_PREVGH"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C36 > .pin2"
      to="net.GND"
      routingPhaseIndex={6}
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C37 > .pin1"
      to="net.EPD_VSL"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C37 > .pin2"
      to="net.GND"
      routingPhaseIndex={6}
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C38 > .pin1"
      to="net.EPD_PREVGL"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C38 > .pin2"
      to="net.GND"
      routingPhaseIndex={6}
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C39 > .pin1"
      to="net.EPD_VCOM"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C39 > .pin2"
      to="net.GND"
      routingPhaseIndex={6}
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C47 > .pin1"
      to="net.EPD_VSH2"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C47 > .pin2"
      to="net.GND"
      routingPhaseIndex={6}
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C84 > .pin1"
      to="net.VPERIPH"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C84 > .pin2"
      to="net.GND"
      routingPhaseIndex={6}
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C40 > .pin1"
      to="net.EPD_PUMP_NEG"
      thickness={ePaperPumpTraceWidth}
    />
    <trace
      from=".C40 > .pin2"
      to="net.EPD_SW"
      thickness={ePaperPumpTraceWidth}
    />
    <trace
      from=".D1 > .cathode"
      to="net.GND"
      routingPhaseIndex={6}
      thickness={ePaperPumpTraceWidth}
    />
    <trace
      from=".D1 > .anode"
      to="net.EPD_PUMP_NEG"
      thickness={ePaperPumpTraceWidth}
    />
    <trace
      from=".D2 > .anode"
      to="net.EPD_PREVGL"
      thickness={ePaperPumpTraceWidth}
    />
    <trace
      from=".D2 > .cathode"
      to="net.EPD_PUMP_NEG"
      thickness={ePaperPumpTraceWidth}
    />
    <trace
      from=".D3 > .anode"
      to="net.EPD_SW"
      thickness={ePaperPumpTraceWidth}
    />
    <trace
      from=".D3 > .cathode"
      to="net.EPD_PREVGH"
      thickness={ePaperPumpTraceWidth}
    />

    <trace from=".U34 > .SD_CS" to=".J8 > .DAT3_CS" />
    <trace from=".U34 > .SD_MOSI" to=".J8 > .CMD" />
    <trace from=".U34 > .SD_SCK" to=".J8 > .CLK" />
    <trace from=".U34 > .SD_MISO" to=".J8 > .DAT0" />
    <trace from=".U34 > .SD_DAT1" to=".J8 > .DAT1" />
    <trace from=".U34 > .SD_DAT2" to=".J8 > .DAT2" />
    <trace
      from=".U34 > .GND_1"
      to="net.GND"
      routingPhaseIndex={6}
      thickness="0.25mm"
    />
    <trace
      from=".U34 > .GND_2"
      to="net.GND"
      routingPhaseIndex={6}
      thickness="0.25mm"
    />
    <trace from=".U35 > .A" to="net.SD_MISO_CARD" />
    <trace from=".U35 > .B" to="net.SD_MISO" />
    <trace
      from=".U35 > .VCCA"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".U35 > .DIR" to="net.VPERIPH" />
    <trace
      from=".U35 > .VCCB"
      to="net.V3V3"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".U35 > .GND" to="net.GND" routingPhaseIndex={6} />
    <trace
      from=".C86 > .pin1"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".C86 > .pin2" to="net.GND" routingPhaseIndex={6} />
    <trace
      from=".C87 > .pin1"
      to="net.V3V3"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".C87 > .pin2" to="net.GND" routingPhaseIndex={6} />
    <trace from=".R97 > .pin1" to="net.SD_MISO" />
    <trace from=".R97 > .pin2" to="net.GND" routingPhaseIndex={6} />

    <trace from=".U31 > .OUTPUT_1" to="net.SD_CS_BUFFERED" />
    <trace from=".U31 > .OUTPUT_2" to="net.SD_MOSI_BUFFERED" />
    <trace from=".U31 > .OUTPUT_3" to="net.SD_SCK_BUFFERED" />
    <trace from=".J8 > .DAT3_CS" to="net.SD_CS_BUFFERED" />
    <trace from=".J8 > .CMD" to="net.SD_MOSI_BUFFERED" />
    <trace
      from=".J8 > .VDD"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".J8 > .CLK" to="net.SD_SCK_BUFFERED" />
    <trace from=".J8 > .VSS" to="net.GND" routingPhaseIndex={6} />
    <trace from=".J8 > .DAT0" to="net.SD_MISO_CARD" />
    <trace from=".J8 > .CARD_DETECT" to="net.SD_DETECT" />
    <trace
      from=".J8 > .CARD_DETECT_COMMON"
      to="net.GND"
      routingPhaseIndex={6}
    />
    <trace from=".J8 > .SHIELD1" to="net.GND" routingPhaseIndex={6} />
    <trace from=".J8 > .SHIELD2" to="net.GND" routingPhaseIndex={6} />
    <trace from=".J8 > .SHIELD3" to="net.GND" routingPhaseIndex={6} />
    <trace from=".J8 > .SHIELD4" to="net.GND" routingPhaseIndex={6} />
    <trace
      from=".C42 > .pin1"
      to=".J8 > .VDD"
      thickness={peripheralPowerTraceWidth}
    />
    <trace
      from=".C42 > .pin2"
      to=".J8 > .VSS"
      schDisplayLabel="GND"
      routingPhaseIndex={6}
    />
    <trace
      from=".C43 > .pin1"
      to=".J8 > .VDD"
      thickness={peripheralPowerTraceWidth}
    />
    <trace
      from=".C43 > .pin2"
      to="net.GND"
      schDisplayLabel="GND"
      routingPhaseIndex={6}
    />
    <trace from=".R81 > .pin1" to=".J8 > .DAT1" />
    <trace from=".R81 > .pin2" to="net.VPERIPH" />
    <trace from=".R82 > .pin1" to=".J8 > .DAT2" />
    <trace from=".R82 > .pin2" to="net.VPERIPH" />
    <trace from=".R83 > .pin1" to="net.SD_CS_BUFFERED" />
    <trace from=".R83 > .pin2" to="net.VPERIPH" />
    <trace from=".R84 > .pin1" to="net.SD_MOSI_BUFFERED" />
    <trace from=".R84 > .pin2" to="net.VPERIPH" />
    <trace from=".R85 > .pin1" to="net.SD_MISO_CARD" />
    <trace from=".R85 > .pin2" to="net.VPERIPH" />
    <trace from=".R90 > .pin1" to="net.EPD_CS" />
    <trace from=".R90 > .pin2" to="net.V3V3" />
    <trace from=".R91 > .pin1" to="net.EPD_SCK" />
    <trace from=".R91 > .pin2" to="net.GND" routingPhaseIndex={6} />
    <trace from=".R92 > .pin2" to="net.GND" routingPhaseIndex={6} />
    <trace from=".R93 > .pin2" to="net.GND" routingPhaseIndex={6} />
    <trace from=".R94 > .pin2" to="net.V3V3" />
    <trace
      from=".U7 > .VDDIO"
      to=".C88 > .pin1"
      thickness="0.145mm"
      pcbPathRelativeTo=".U7 > .VDDIO"
      pcbPath={lps25hbEscapePaths.VDDIO.path}
      maxViaCount={1}
    />
    <trace
      from=".U7 > .VDD"
      to=".C89 > .pin1"
      thickness="0.145mm"
      pcbPathRelativeTo=".U7 > .VDD"
      pcbPath={lps25hbEscapePaths.VDD.path}
      maxViaCount={1}
    />
    <trace
      from=".U7 > .SCL"
      to="net.I2C_SCL"
      thickness="0.145mm"
      pcbPathRelativeTo=".U7 > .SCL"
      pcbPath={lps25hbEscapePaths.SCL.path}
      maxViaCount={0}
    />
    <trace
      from=".U7 > .SDA"
      to="net.I2C_SDA"
      thickness="0.145mm"
      pcbPathRelativeTo=".U7 > .SDA"
      pcbPath={lps25hbEscapePaths.SDA.path}
      maxViaCount={0}
    />
    <trace
      from=".U7 > .CS"
      to="net.V3V3"
      thickness="0.145mm"
      pcbPathRelativeTo=".U7 > .CS"
      pcbPath={lps25hbEscapePaths.CS.path}
      maxViaCount={1}
    />
    <trace
      from=".U7 > .SA0"
      to="net.GND"
      thickness="0.145mm"
      pcbPathRelativeTo=".U7 > .SA0"
      pcbPath={lps25hbEscapePaths.SA0.path}
      maxViaCount={1}
      routingPhaseIndex={6}
    />
    <trace
      from=".U7 > .RESERVED_GND"
      to="net.GND"
      thickness="0.145mm"
      pcbPathRelativeTo=".U7 > .RESERVED_GND"
      pcbPath={lps25hbEscapePaths.RESERVED_GND.path}
      maxViaCount={1}
      routingPhaseIndex={6}
    />
    <trace
      from=".U7 > .GND_8"
      to="net.GND"
      thickness="0.145mm"
      pcbPathRelativeTo=".U7 > .GND_8"
      pcbPath={lps25hbEscapePaths.GND_8.path}
      maxViaCount={1}
      routingPhaseIndex={6}
    />
    <trace
      from=".U7 > .GND_9"
      to="net.GND"
      thickness="0.145mm"
      pcbPathRelativeTo=".U7 > .GND_9"
      pcbPath={lps25hbEscapePaths.GND_9.path}
      maxViaCount={1}
      routingPhaseIndex={6}
    />
    <trace from=".C88 > .pin1" to="net.V3V3" />
    <trace from=".C88 > .pin2" to="net.GND" routingPhaseIndex={6} />
    <trace from=".C89 > .pin1" to="net.V3V3" />
    <trace from=".C89 > .pin2" to="net.GND" routingPhaseIndex={6} />
  </group>
);
