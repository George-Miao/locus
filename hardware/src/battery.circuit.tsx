import type { ChipProps } from "@tscircuit/props";
import { Fragment } from "react";
import { AO3401A } from "../imports/AO3401A";

const connectorPins = {
  pin1: ["BAT_POS"],
  pin2: ["NTC"],
  pin3: ["BAT_NEG"],
  pin4: ["NTC_RETURN"],
} as const;

// JST PH ePH drawing: 2mm pitch, top-entry B4B-PH-K-S; PHR-4 mating
// housing with SPH-002T-P0.5S contacts. Pin 4 must NOT join cell negative.
export const BatteryCellConnector = (
  props: ChipProps<typeof connectorPins>,
) => (
  <chip
    pinLabels={connectorPins}
    manufacturerPartNumber="B4B-PH-K-S(LF)(SN)"
    schPinArrangement={{ rightSide: [1, 2, 3, 4] }}
    footprint={
      <footprint insertionDirection="from_above">
        {[1, 2, 3, 4].map((pin) => (
          <Fragment key={pin}>
            <platedhole
              portHints={[`pin${pin}`]}
              pcbX={(pin - 2.5) * 2}
              pcbY={0}
              holeDiameter="0.75mm"
              outerDiameter="1.4mm"
              shape="circle"
            />
          </Fragment>
        ))}
      </footprint>
    }
    {...props}
  />
);

const protectorPins = {
  pin1: ["NC"],
  pin2: ["COUT"],
  pin3: ["DOUT"],
  pin4: ["VSS"],
  pin5: ["BAT"],
  pin6: ["VMINUS"],
} as const;

// TI SLUSBU9I (Aug 2024), p3 pin table; DSE0006A rev B Jan 2024,
// example board layout. Pin 1 is the longer index land, NOT an exposed pad.
const CellProtector = (props: ChipProps<typeof protectorPins>) => (
  <chip
    pinLabels={protectorPins}
    noConnect={["NC"]}
    manufacturerPartNumber="BQ29737DSER"
    schPinArrangement={{ leftSide: [5, 4], rightSide: [2, 3, 6] }}
    schWidth={2.2}
    schHeight={2.4}
    footprint={
      <footprint>
        {[1, 2, 3, 4, 5, 6].map((pin) => (
          <Fragment key={pin}>
            <smtpad
              portHints={[`pin${pin}`]}
              pcbX={pin === 1 ? -0.55 : pin <= 3 ? -0.6 : 0.6}
              pcbY={pin <= 3 ? (2 - pin) * 0.5 : (pin - 5) * 0.5}
              width={pin === 1 ? "0.8mm" : "0.7mm"}
              height="0.25mm"
              shape="rect"
            />
          </Fragment>
        ))}
      </footprint>
    }
    {...props}
  />
);

const fetPins = { pin1: ["G"], pin2: ["S"], pin3: ["D"] } as const;

// AOS AO3400A rev 3.1 July 2023 pp1-2: 30V N-channel, +/-12V VGS,
// 48mOhm max at VGS=2.5V, 5.7A package rating, 30A pulsed (SOA-limited).
const ProtectionNmos = (props: ChipProps<typeof fetPins>) => (
  <chip
    pinLabels={fetPins}
    manufacturerPartNumber="AO3400A"
    schPinArrangement={{ leftSide: [1], topSide: [3], bottomSide: [2] }}
    schWidth={1.5}
    schHeight={1.2}
    footprint="sot23"
    {...props}
  />
);

export const BatteryPcmCircuit = () => (
  <>
    {/* TI SLUSBU9I pp3,6,16-20: BQ29737 OVP 4.250V/1s, UVP 2.800V/96ms,
        OCC -50mV/16ms, OCD +100mV/16ms, SCD +300mV/250us.
        These are independent FAULT thresholds, not a 4.25V charging target.
        nPM1300 remains disabled pending cell/NTC/fault validation; target 4.2V,
        100mA. CELL_NEG floats at cutoff. No system return may bypass Q40/Q41.
        Q40's source-to-drain body diode permits low-current UV recovery.
        Q20/Q21 polarity control is referenced to CELL_NEG and stays on at UV.
        Do not attempt recovery of a damaged or <2.5V P45B cell. */}
    <CellProtector
      name="U40"
      schX={-20}
      schY={-1}
      schSectionName="battery-input"
      pcbX={-16}
      pcbY={14}
    />
    <ProtectionNmos
      name="Q40"
      schX={-18}
      schY={-4.3}
      schSectionName="battery-input"
      pcbX={-11}
      pcbY={14}
    />
    <ProtectionNmos
      name="Q41"
      schX={-13}
      schY={-4.3}
      schSectionName="battery-input"
      pcbX={-7}
      pcbY={14}
    />
    {/* External reverse-cell clamp: S=U40.BAT, D=R108, G=BAT_FUSED.
        Valid cell: G is at S (or slightly above it while discharging), so
        Q42 is off; its diode points CELL_NEG -> R108 -> BAT, reverse biased.
        Reversed cell: G=S-Vcell, so Q42 turns on and clamps BAT to VSS.
        The clamp is AFTER R100: no unknown input-current times R100 drop
        is relied upon to keep the unpowered BAT pin above VSS-0.3V;
        no protection is attributed to unspecified BQ29737 input clamps.
        AOS AO3401A rev3.1 pp1-2: +/-12V VGS, <=85mOhm at -2.5V.
        R100/C100 filters startup but does not guarantee transient abs-max:
        an initial-tolerance-only RC=29.4us reaches -0.3V in 1.65us for a
        5.5V negative step; MLCC temperature/DC bias further changes this.
        Q42 has no guaranteed turn-on time here; measure all U40 pin voltages.
        An unpowered COUT can turn Q41 on if CELL_NEG rises. Then USB current
        can flow R100 -> Q42 -> R108 -> Q40 diode -> R104 -> Q41; no SCD
        duration bound applies. R100 (330ohm/1206/0.25W) limits sustained
        shunt current to <17mA and its dissipation to <0.094W at 5.5V.
        R108 limits C100's direct discharge peak (<0.56A at 5.5V; <2uJ).
        Validate startup overshoot, Q42/diode stress and charged-rail discharge
        before assembly acceptance. This is a source correction, not proof
        of fully safe reverse-cell hot insertion. */}
    <AO3401A
      name="Q42"
      schX={-13}
      schY={0}
      schSectionName="battery-input"
      pcbX={-3}
      pcbY={14}
    />
    <resistor
      name="R106"
      resistance="1M"
      tolerance="5%"
      manufacturerPartNumber="RC0402JR-071ML"
      supplierPartNumbers={{ digikey: ["311-1.0MJRCT-ND"] }}
      footprint="0402"
      schX={-16}
      schY={1}
      schSectionName="battery-input"
      pcbX={-3}
      pcbY={17}
    />
    {/* Defined pack-side reference while USB and battery delivery are absent.
        This is a load across the protected output, not a CELL_NEG bypass. */}
    <resistor
      name="R107"
      resistance="1M"
      tolerance="5%"
      manufacturerPartNumber="RC0402JR-071ML"
      supplierPartNumbers={{ digikey: ["311-1.0MJRCT-ND"] }}
      footprint="0402"
      schX={-23}
      schY={-4.3}
      schSectionName="battery-input"
      pcbX={-3}
      pcbY={19}
    />
    <resistor
      name="R108"
      resistance="10"
      tolerance="1%"
      manufacturerPartNumber="RC0603FR-0710RL"
      footprint="0603"
      schX={-13}
      schY={-2}
      schSectionName="battery-input"
      pcbX={0}
      pcbY={17}
    />
    <trace from=".R107 > .pin1" to="net.VBAT" />
    <trace from=".R107 > .pin2" to="net.GND" />
    <trace from=".Q42 > .S" to=".U40 > .BAT" />
    <trace from=".Q42 > .D" to=".R108 > .pin1" />
    <trace from=".R108 > .pin2" to="net.CELL_NEG" />
    <trace from=".Q42 > .G" to="net.BAT_FUSED" />
    <trace from=".R106 > .pin1" to=".U40 > .BAT" />
    <trace from=".R106 > .pin2" to="net.BAT_FUSED" />
    <resistor
      name="R100"
      resistance="330"
      tolerance="1%"
      footprint="1206"
      manufacturerPartNumber="RC1206FR-07330RL"
      schX={-23}
      schY={0.5}
      schSectionName="battery-input"
      pcbX={-18}
      pcbY={14}
    />
    <capacitor
      name="C100"
      capacitance="100nF"
      maxVoltageRating="16V"
      manufacturerPartNumber="GRM155R71C104KA88D"
      footprint="0402"
      schX={-23}
      schY={-1.5}
      schSectionName="battery-input"
      pcbX={-18}
      pcbY={16}
    />
    <resistor
      name="R101"
      resistance="2.2k"
      tolerance="1%"
      footprint="0402"
      manufacturerPartNumber="RC0402FR-072K2L"
      schX={-16.5}
      schY={-1}
      schSectionName="battery-input"
      pcbX={-14}
      pcbY={16}
    />
    <resistor
      name="R102"
      resistance="5.1M"
      tolerance="1%"
      footprint="0603"
      manufacturerPartNumber="RC0603FR-075M1L"
      schX={-20}
      schY={-5.7}
      schSectionName="battery-input"
      pcbX={-11}
      pcbY={17}
    />
    <resistor
      name="R103"
      resistance="5.1M"
      tolerance="1%"
      footprint="0603"
      manufacturerPartNumber="RC0603FR-075M1L"
      schX={-15.5}
      schY={-5.7}
      schSectionName="battery-input"
      pcbX={-7}
      pcbY={17}
    />
    {/* WSL2512, Vishay 30100 rev23-Nov-2023 pp1-3: 180mOhm +/-1%,
        0.9W design allowance (manufacturer pulse calculator), +/-75ppm/K.
        Calculator short-pulse limit is 0.671J at 70C for this value.
        R104 plus BOTH MOSFETs
        sets the current threshold: never quote a fixed trip current from R104
        alone. R104 bounds board load-short current (<25A at 4.27V with
        tolerance/TCR allowance). Worst-case 375us resistor energy is 0.039J.
        FET SOA, inductive turnoff and fuse coordination still require
        PCB-specific qualification. No claim covers a short bypassing R104. */}
    <resistor
      name="R104"
      resistance="0.18"
      tolerance="1%"
      footprint="2512"
      manufacturerPartNumber="WSL2512R1800FEA"
      schX={-15}
      schY={-3}
      schSectionName="battery-input"
      pcbX={-11}
      pcbY={21}
    />
    <netlabel
      net="VBAT"
      connectsTo=".R100 > .pin1"
      schX={-24}
      schY={0.5}
      anchorSide="right"
    />
    <netlabel
      net="CELL_NEG"
      connectsTo=".U40 > .VSS"
      schX={-21.5}
      schY={-3}
      anchorSide="top"
    />
    <netlabel
      net="GND"
      connectsTo=".Q41 > .S"
      schX={-13}
      schY={-5.7}
      anchorSide="top"
    />
    <schematictext
      text="TH1: cell-attached 10k NTC; J2.2 to J2.4 ONLY"
      schX={-18}
      schY={-6.5}
      fontSize={0.18}
    />
    <trace from=".R100 > .pin1" to="net.VBAT" />
    <trace from=".R100 > .pin2" to=".U40 > .BAT" />
    <trace from=".C100 > .pin1" to=".U40 > .BAT" />
    <trace from=".C100 > .pin2" to="net.CELL_NEG" />
    <trace from=".U40 > .VSS" to="net.CELL_NEG" />
    <trace from=".U40 > .VMINUS" to=".R101 > .pin1" />
    <trace from=".R101 > .pin2" to="net.GND" />
    <trace from=".U40 > .DOUT" to=".Q40 > .G" />
    <trace from=".U40 > .COUT" to=".Q41 > .G" />
    <trace from=".Q40 > .S" to="net.CELL_NEG" thickness="0.8mm" />
    <trace from=".Q40 > .D" to=".R104 > .pin1" thickness="0.8mm" />
    <trace from=".R104 > .pin2" to=".Q41 > .D" thickness="0.8mm" />
    <trace from=".Q41 > .S" to="net.GND" thickness="0.8mm" />
    <trace from=".R102 > .pin1" to=".Q40 > .G" />
    <trace from=".R102 > .pin2" to="net.CELL_NEG" />
    <trace from=".R103 > .pin1" to=".Q41 > .G" />
    <trace from=".R103 > .pin2" to="net.GND" />
  </>
);
