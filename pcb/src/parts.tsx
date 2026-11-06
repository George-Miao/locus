import { Fragment } from "react";
import type { ChipProps, DiodeProps, PushButtonProps } from "@tscircuit/props";

// Pin 57 has 44 separate land pads. tscircuit needs one logical port per pad.
const danInnerGroundPins = Array.from({ length: 44 }, (_, index) => index + 57);

const danF10nLabels = {
  pin1: ["GND_1"],
  pin2: ["GND_2"],
  pin3: ["GND_3"],
  pin4: ["GND_4"],
  pin5: ["GND_5"],
  pin6: ["GND_6"],
  pin7: ["GND_7"],
  pin8: ["GND_8"],
  pin9: ["RXD"],
  pin10: ["TXD"],
  pin11: ["RESERVED_11"],
  pin12: ["RESERVED_12"],
  pin13: ["GND_13"],
  pin14: ["GND_14"],
  pin15: ["GND_15"],
  pin16: ["RESET_N"],
  pin17: ["EXTINT"],
  pin18: ["SAFEBOOT_N"],
  pin19: ["GND_19"],
  pin20: ["TIMEPULSE"],
  pin21: ["GND_21"],
  pin22: ["GND_22"],
  pin23: ["GND_23"],
  pin24: ["RESERVED_24"],
  pin25: ["RESERVED_25"],
  pin26: ["GND_26"],
  pin27: ["GND_27"],
  pin28: ["GND_28"],
  pin29: ["GND_29"],
  pin30: ["GND_30"],
  pin31: ["VCC_RF"],
  pin32: ["ANT_CTRL"],
  pin33: ["GND_33"],
  pin34: ["EXT_RF_IN"],
  pin35: ["GND_35"],
  pin36: ["RESERVED_36"],
  pin37: ["GND_37"],
  pin38: ["GND_38"],
  pin39: ["LNA_EN"],
  pin40: ["GND_40"],
  pin41: ["GND_41"],
  pin42: ["GND_42"],
  pin43: ["GND_43"],
  pin44: ["GND_44"],
  pin45: ["RESERVED_45"],
  pin46: ["RESERVED_46"],
  pin47: ["GND_47"],
  pin48: ["GND_48"],
  pin49: ["GND_49"],
  pin50: ["GND_50"],
  pin51: ["GND_51"],
  pin52: ["VCC_52"],
  pin53: ["VCC_53"],
  pin54: ["GND_54"],
  pin55: ["V_BCKP"],
  pin56: ["GND_56"],
  ...Object.fromEntries(
    danInnerGroundPins.map(
      (pin, index) => [`pin${pin}`, [`GND_57_${index + 1}`]] as const,
    ),
  ),
} as const;

export const danF10nGroundPins = [
  1,
  2,
  3,
  4,
  5,
  6,
  7,
  8,
  13,
  14,
  15,
  19,
  21,
  22,
  23,
  26,
  27,
  28,
  29,
  30,
  33,
  35,
  37,
  38,
  40,
  41,
  42,
  43,
  44,
  47,
  48,
  49,
  50,
  51,
  54,
  56,
  ...danInnerGroundPins,
] as const;

const danEdgeOffsets = Array.from(
  { length: 14 },
  (_, index) => -7.15 + index * 1.1,
);

const danPerimeterPads = [
  ...danEdgeOffsets.map((offset, index) => ({
    pin: index + 1,
    x: -8.95,
    y: offset,
    rotation: 0,
  })),
  ...danEdgeOffsets.map((offset, index) => ({
    pin: index + 15,
    x: offset,
    y: 8.95,
    rotation: 90,
  })),
  ...danEdgeOffsets.map((offset, index) => ({
    pin: index + 29,
    x: 8.95,
    y: -offset,
    rotation: 0,
  })),
  ...danEdgeOffsets.map((offset, index) => ({
    pin: index + 43,
    x: -offset,
    y: -8.95,
    rotation: 90,
  })),
];

const danInnerOffsets = [-6.65, -4.75, -2.85, -0.95, 0.95, 2.85, 4.75, 6.65];
const danGroundPads = danInnerOffsets.flatMap((x) =>
  danInnerOffsets
    .filter((y) => {
      const edge = Math.max(Math.abs(x), Math.abs(y));
      return edge >= 4.75 && !(Math.abs(x) === 6.65 && Math.abs(y) === 6.65);
    })
    .map((y) => ({ x, y })),
);

// u-blox DAN-F10N Integration Manual UBXDOC-963802114-13252 R02 p58
// Figure 18/Table 27: keep the copper land pattern on its centered datum.
// Data Sheet UBXDOC-963802114-13074 R04 p17 Figures 4-5 identifies pin 1.
// Ground labels occupy the outer bands; the signal rows remain centered.
export const DANF10N = (props: ChipProps<typeof danF10nLabels>) => (
  <chip
    pinLabels={danF10nLabels}
    noConnect={[
      "RESERVED_11",
      "RESERVED_12",
      "SAFEBOOT_N",
      "RESERVED_24",
      "RESERVED_25",
      "VCC_RF",
      "ANT_CTRL",
      "EXT_RF_IN",
      "RESERVED_36",
      "LNA_EN",
      "RESERVED_45",
      "RESERVED_46",
    ]}
    schPinArrangement={{
      leftSide: [9, 16, 17, 18, 32, 34, 52, 53, 55],
      rightSide: [10, 20, 31, 39, 11, 12, 24, 25, 36, 45, 46],
      topSide: danF10nGroundPins.slice(0, 40),
      bottomSide: danF10nGroundPins.slice(40),
    }}
    schWidth={8.2}
    schHeight={5.6}
    manufacturerPartNumber="DAN-F10N-00B"
    supplierPartNumbers={{ digikey: ["672-DAN-F10N-00B-ND"] }}
    footprint={
      <footprint>
        {danPerimeterPads.map(({ pin, x, y, rotation }) => (
          <Fragment key={pin}>
            <smtpad
              portHints={[`pin${pin}`]}
              pcbX={`${x}mm`}
              pcbY={`${y}mm`}
              width={rotation === 90 ? "0.8mm" : "1.5mm"}
              height={rotation === 90 ? "1.5mm" : "0.8mm"}
              shape="rect"
              solderPasteMargin="-0.05mm"
            />
          </Fragment>
        ))}
        {danGroundPads.map(({ x, y }, index) => (
          <Fragment key={`${x}-${y}`}>
            <smtpad
              portHints={[`pin${danInnerGroundPins[index]}`]}
              pcbX={`${x}mm`}
              pcbY={`${y}mm`}
              width="1.1mm"
              height="1.1mm"
              shape="rect"
              solderPasteMargin="-0.05mm"
            />
          </Fragment>
        ))}
        <silkscreencircle
          pcbX="-7.8mm"
          pcbY="-7.15mm"
          radius="0.25mm"
          isFilled
        />
        <courtyardrect
          pcbX={0}
          pcbY={0}
          width="21mm"
          height="21mm"
          strokeWidth="0.2mm"
          isStrokeDashed
        />
        <silkscreenrect width="20mm" height="20mm" strokeWidth="0.2mm" />
      </footprint>
    }
    {...props}
  />
);

const lps25hbLabels = {
  pin1: ["VDDIO"],
  pin2: ["SCL", "SPC"],
  pin3: ["RESERVED_GND"],
  pin4: ["SDA", "SDI"],
  pin5: ["SA0", "SDO"],
  pin6: ["CS"],
  pin7: ["INT_DRDY"],
  pin8: ["GND_8"],
  pin9: ["GND_9"],
  pin10: ["VDD"],
} as const;

const lps25hbPinAttributes = {
  pin1: { requiresPower: true },
  pin3: { requiresGround: true }, // Reserved pin: ST requires GND.
  pin8: { requiresGround: true },
  pin9: { requiresGround: true },
  pin10: { requiresPower: true },
} as const;

// ST LPS25HB DocID027112 Rev4 Figure 2/Table 2 pp7-8 and Figure 22/
// Table 24 p46 define the physical pins and 0.3 x 0.45 mm terminals.
// TN1198 DocID027255 Rev1 pp3-6 adds 0.1 mm to each land dimension.
// These trial centers move 0.125 mm outward from the nominal terminals:
// 0.375 mm terminal overlap remains, and copper reaches beyond the
// 2.6 mm maximum body. ST has not qualified these project land centers.
// Coordinates are top-view footprint-local, with +Y upward.
export const lps25hbPads = [
  { pin: 1, x: 0.3, y: 1.045, width: 0.4, height: 0.55 },
  { pin: 2, x: -0.3, y: 1.045, width: 0.4, height: 0.55 },
  { pin: 3, x: -1.045, y: 0.6, width: 0.55, height: 0.4 },
  { pin: 4, x: -1.045, y: 0, width: 0.55, height: 0.4 },
  { pin: 5, x: -1.045, y: -0.6, width: 0.55, height: 0.4 },
  { pin: 6, x: -0.3, y: -1.045, width: 0.4, height: 0.55 },
  { pin: 7, x: 0.3, y: -1.045, width: 0.4, height: 0.55 },
  { pin: 8, x: 1.045, y: -0.6, width: 0.55, height: 0.4 },
  { pin: 9, x: 1.045, y: 0, width: 0.55, height: 0.4 },
  { pin: 10, x: 1.045, y: 0.6, width: 0.55, height: 0.4 },
] as const;

export const LPS25HB = (props: ChipProps<typeof lps25hbLabels>) => (
  <chip
    pinLabels={lps25hbLabels}
    pinAttributes={lps25hbPinAttributes}
    schPinArrangement={{
      leftSide: [1, 10, 6, 5],
      rightSide: [2, 4, 7],
      bottomSide: [3, 8, 9],
    }}
    schPinStyle={{
      pin3: { marginRight: 0.4 },
      pin8: { marginRight: 0.4 },
    }}
    schWidth={4}
    schHeight={3.2}
    manufacturerPartNumber="LPS25HBTR"
    datasheetUrl="https://www.st.com/resource/en/datasheet/lps25hb.pdf"
    footprint={
      <footprint>
        {lps25hbPads.map(({ pin, x, y, width, height }) => (
          <Fragment key={pin}>
            <smtpad
              portHints={[`pin${pin}`]}
              pcbX={`${x}mm`}
              pcbY={`${y}mm`}
              width={`${width}mm`}
              height={`${height}mm`}
              shape="rect"
            />
          </Fragment>
        ))}
        <courtyardrect
          width="3.1mm"
          height="3.1mm"
          strokeWidth="0.05mm"
          isStrokeDashed
        />
      </footprint>
    }
    {...props}
  />
);

const peripheralInputBufferLabels = {
  pin1: ["INPUT_1"],
  pin2: ["OUTPUT_3"],
  pin3: ["INPUT_2"],
  pin4: ["GND"],
  pin5: ["OUTPUT_2"],
  pin6: ["INPUT_3"],
  pin7: ["OUTPUT_1"],
  pin8: ["VCC"],
} as const;

const peripheralInputBufferPinAttributes = {
  pin4: { requiresGround: true },
  pin8: { requiresPower: true },
} as const;

export const PeripheralInputBuffer = (
  props: ChipProps<typeof peripheralInputBufferLabels>,
) => (
  <chip
    pinLabels={peripheralInputBufferLabels}
    pinAttributes={peripheralInputBufferPinAttributes}
    schPinArrangement={{
      leftSide: [1, 3, 6, 8],
      rightSide: [7, 5, 2, 4],
    }}
    manufacturerPartNumber="SN74LVC3G34DCUR"
    supplierPartNumbers={{ jlcpcb: ["C130024"] }}
    footprint={
      <footprint>
        <smtpad
          portHints={["pin1"]}
          pcbX="-1.3mm"
          pcbY="0.75mm"
          width="0.9mm"
          height="0.3mm"
          shape="rect"
        />
        <smtpad
          portHints={["pin2"]}
          pcbX="-1.3mm"
          pcbY="0.25mm"
          width="0.9mm"
          height="0.3mm"
          shape="rect"
        />
        <smtpad
          portHints={["pin3"]}
          pcbX="-1.3mm"
          pcbY="-0.25mm"
          width="0.9mm"
          height="0.3mm"
          shape="rect"
        />
        <smtpad
          portHints={["pin4"]}
          pcbX="-1.3mm"
          pcbY="-0.75mm"
          width="0.9mm"
          height="0.3mm"
          shape="rect"
        />
        <smtpad
          portHints={["pin5"]}
          pcbX="1.3mm"
          pcbY="-0.75mm"
          width="0.9mm"
          height="0.3mm"
          shape="rect"
        />
        <smtpad
          portHints={["pin6"]}
          pcbX="1.3mm"
          pcbY="-0.25mm"
          width="0.9mm"
          height="0.3mm"
          shape="rect"
        />
        <smtpad
          portHints={["pin7"]}
          pcbX="1.3mm"
          pcbY="0.25mm"
          width="0.9mm"
          height="0.3mm"
          shape="rect"
        />
        <smtpad
          portHints={["pin8"]}
          pcbX="1.3mm"
          pcbY="0.75mm"
          width="0.9mm"
          height="0.3mm"
          shape="rect"
        />
        <silkscreenrect width="2.3mm" height="2mm" strokeWidth="0.15mm" />
        <silkscreencircle
          pcbX="-0.75mm"
          pcbY="0.65mm"
          radius="0.15mm"
          isFilled
        />
        <courtyardrect width="3.8mm" height="2.8mm" />
      </footprint>
    }
    {...props}
  />
);

// onsemi MBR0530T1/D Rev9 (October 2024), pp1-2,4: SOD-123, 30 V,
// 0.5 A at TL=100 C; physical pin1 K (stripe), pin2 A. Keep that numbering
// in the symbol, source ports, and footprint rather than builtin A1/K2 artwork.
export const EpaperChargePumpDiode = (props: DiodeProps) => (
  <diode
    {...props}
    schottky
    pinLabels={{ pin1: ["cathode", "neg"], pin2: ["anode", "pos"] }}
    datasheetUrl="https://www.onsemi.com/pdf/datasheet/mbr0530t1-d.pdf"
    symbol={
      <symbol>
        <port
          name="cathode"
          pinNumber={1}
          aliases={["neg"]}
          direction="left"
          schX={-0.8}
          schY={0}
          schStemLength={0}
        />
        <port
          name="anode"
          pinNumber={2}
          aliases={["pos"]}
          direction="right"
          schX={0.8}
          schY={0}
          schStemLength={0}
        />
        <schematicpath
          points={[
            { x: -0.8, y: 0 },
            { x: -0.18, y: 0 },
          ]}
        />
        <schematicpath
          points={[
            { x: 0.18, y: 0 },
            { x: 0.8, y: 0 },
          ]}
        />
        <schematicpath
          points={[
            { x: -0.3, y: 0.14 },
            { x: -0.3, y: 0.22 },
            { x: -0.18, y: 0.22 },
            { x: -0.18, y: -0.22 },
            { x: -0.06, y: -0.22 },
            { x: -0.06, y: -0.14 },
          ]}
        />
        <schematicpath
          points={[
            { x: 0.18, y: -0.22 },
            { x: -0.18, y: 0 },
            { x: 0.18, y: 0.22 },
            { x: 0.18, y: -0.22 },
          ]}
        />
        <schematictext text={props.name} schX={0} schY={0.5} fontSize={0.18} />
        <schematictext text="MBR0530T1G" schX={0} schY={-0.5} fontSize={0.16} />
      </symbol>
    }
    manufacturerPartNumber="MBR0530T1G"
    supplierPartNumbers={{ jlcpcb: ["C82046"] }}
    footprint={
      <footprint>
        <smtpad
          portHints={["pin1", "cathode"]}
          pcbX="-1.65mm"
          pcbY="0mm"
          width="1.2mm"
          height="1.2mm"
          shape="rect"
        />
        <smtpad
          portHints={["pin2", "anode"]}
          pcbX="1.65mm"
          pcbY="0mm"
          width="1.2mm"
          height="1.2mm"
          shape="rect"
        />
        <silkscreenrect width="2.8mm" height="1.6mm" strokeWidth="0.15mm" />
        <silkscreenline
          x1="-1.1mm"
          y1="-0.8mm"
          x2="-1.1mm"
          y2="0.8mm"
          strokeWidth="0.2mm"
        />
        <courtyardrect width="4.5mm" height="2.4mm" />
      </footprint>
    }
  />
);

const microSdEsdLabels = {
  pin1: ["NC_1"],
  pin2: ["NC_2"],
  pin3: ["NC_3"],
  pin4: ["NC_4"],
  pin5: ["GND_1"],
  pin6: ["NC_6"],
  pin7: ["NC_7"],
  pin8: ["SD_DAT2"],
  pin9: ["SD_DAT1"],
  pin10: ["GND_2"],
  pin11: ["SD_MISO"],
  pin12: ["SD_SCK"],
  pin13: ["SD_MOSI"],
  pin14: ["SD_CS"],
} as const;

const microSdEsdPinAttributes = {
  pin5: { requiresGround: true },
  pin10: { requiresGround: true },
} as const;

export const MicroSdEsdArray = (props: ChipProps<typeof microSdEsdLabels>) => (
  <chip
    pinLabels={microSdEsdLabels}
    pinAttributes={microSdEsdPinAttributes}
    noConnect={["NC_1", "NC_2", "NC_3", "NC_4", "NC_6", "NC_7"]}
    schPinArrangement={{
      leftSide: [14, 13, 12, 11, 9, 8],
      rightSide: [5, 10],
    }}
    manufacturerPartNumber="TPD6E05U06RVZR"
    supplierPartNumbers={{ jlcpcb: ["C962978"] }}
    footprint={
      <footprint>
        {[1, 2, 3, 4, 5, 6, 7].map((pin, index) => (
          <Fragment key={`esd-left-${pin}`}>
            <smtpad
              portHints={[`pin${pin}`]}
              pcbX="-0.75mm"
              pcbY={`${1.5 - index * 0.5}mm`}
              width="0.5mm"
              height="0.25mm"
              shape="rect"
            />
          </Fragment>
        ))}
        {[8, 9, 10, 11, 12, 13, 14].map((pin, index) => (
          <Fragment key={`esd-right-${pin}`}>
            <smtpad
              portHints={[`pin${pin}`]}
              pcbX="0.75mm"
              pcbY={`${-1.5 + index * 0.5}mm`}
              width="0.5mm"
              height="0.25mm"
              shape="rect"
            />
          </Fragment>
        ))}
        <silkscreencircle pcbX="-1.1mm" pcbY="1.7mm" radius="0.12mm" isFilled />
        <courtyardrect width="2.3mm" height="4mm" />
      </footprint>
    }
    {...props}
  />
);

const swdLabels = {
  pin1: ["VTREF"],
  pin2: ["SWDIO"],
  pin3: ["GND1"],
  pin4: ["SWDCLK"],
  pin5: ["GND2"],
  pin6: ["SWO"],
  pin7: ["KEY"],
  pin8: ["NC"],
  pin9: ["GND_DETECT"],
  pin10: ["RESET"],
} as const;

// Samtec FTSH drawing Rev BY, pp1,3: 2x5, 1.27 mm pitch, -01 3.05 mm
// mating posts, -L 10 uin Au contact / matte-Sn tail, -K keyed housing.
// -K is a housing key, NOT an omitted pin 7; pin7 and pin8 remain electrically NC.
// Samtec FTSH THT catalog F-226 p1: -55 to +125 C; 280 VAC/396 VDC
// component rating, 3.4 A/contact with two powered pins when mated to CLP.
// This board's VTREF is a 3.3 V reference, not a target-power input.
export const SwdHeader = (props: ChipProps<typeof swdLabels>) => (
  <chip
    pinLabels={swdLabels}
    noConnect={["KEY", "NC"]}
    datasheetUrl="https://suddendocs.samtec.com/prints/ftsh-1xx-xx-xxx-d-xxx-xx-mkt.pdf"
    manufacturerPartNumber="FTSH-105-01-L-D-K"
    supplierPartNumbers={{ digikey: ["SAM8798-ND"] }}
    footprint={
      <footprint insertionDirection="from_above">
        {Array.from({ length: 5 }, (_, row) => {
          const x = (row - 2) * 1.27;
          const odd = row * 2 + 1;
          const even = odd + 1;

          return (
            <Fragment key={row}>
              <platedhole
                portHints={[`pin${odd}`]}
                pcbX={`${x}mm`}
                pcbY="0.635mm"
                holeDiameter="0.71mm"
                outerDiameter="1mm"
                shape="circle"
              />
              <platedhole
                portHints={[`pin${even}`]}
                pcbX={`${x}mm`}
                pcbY="-0.635mm"
                holeDiameter="0.71mm"
                outerDiameter="1mm"
                shape="circle"
              />
            </Fragment>
          );
        })}
      </footprint>
    }
    {...props}
  />
);

export const TactileSwitch = (props: PushButtonProps) => (
  <pushbutton
    manufacturerPartNumber="TS-1187A-B-A-B"
    supplierPartNumbers={{ jlcpcb: ["C318884"] }}
    footprint={
      <footprint>
        <smtpad
          portHints={["pin1"]}
          pcbX="-3mm"
          pcbY="-1.85mm"
          width="1mm"
          height="0.75mm"
          shape="rect"
        />
        <smtpad
          portHints={["pin2"]}
          pcbX="3mm"
          pcbY="-1.85mm"
          width="1mm"
          height="0.75mm"
          shape="rect"
        />
        <smtpad
          portHints={["pin1"]}
          pcbX="-3mm"
          pcbY="1.85mm"
          width="1mm"
          height="0.75mm"
          shape="rect"
        />
        <smtpad
          portHints={["pin2"]}
          pcbX="3mm"
          pcbY="1.85mm"
          width="1mm"
          height="0.75mm"
          shape="rect"
        />
        <silkscreenrect width="5.1mm" height="5.1mm" strokeWidth="0.15mm" />
        <silkscreencircle radius="1.3mm" strokeWidth="0.15mm" />
        <courtyardrect width="7.2mm" height="5.5mm" />
      </footprint>
    }
    {...props}
  />
);

const sideSwitchPins = {
  pin1: ["CONTACT_1"],
  pin2: ["CONTACT_2"],
  pin3: ["CONTACT_1_DUP"],
  pin4: ["MOUNT_GND_1"],
  pin5: ["MOUNT_GND_2"],
} as const;

// Panasonic EVPAE series drawing ANCTB26E (2025-07), page 2:
// EVPAEBB2A is a 4.5 x 2.6 x 2.9 mm, 0.95 mm mount-height,
// side-actuated edge switch. The recommended lands are 0.6 x 1.65 mm for
// terminals 1/2/1' with 1.15 mm pitch; the two mounting terminals use
// 1.0 x 0.8 mm lands across a 5.6 mm span. The push plate faces local -Y.
export const SideTactileSwitch = (
  props: ChipProps<typeof sideSwitchPins>,
) => (
  <chip
    pinLabels={sideSwitchPins}
    schPinArrangement={{ leftSide: [1, 3], rightSide: [2, 4, 5] }}
    schWidth={3.5}
    schHeight={1.4}
    manufacturerPartNumber="EVPAEBB2A"
    datasheetUrl="https://industry.panasonic.com/ac/cdn/e/control/switch/light-touch/catalog/sw_lt_eng_4522s_side_eg.pdf"
    footprint={
      <footprint>
        <smtpad
          portHints={["pin1"]}
          pcbX="-1.15mm"
          pcbY="0.825mm"
          width="0.6mm"
          height="1.65mm"
          shape="rect"
        />
        <smtpad
          portHints={["pin2"]}
          pcbX="0mm"
          pcbY="0.825mm"
          width="0.6mm"
          height="1.65mm"
          shape="rect"
        />
        <smtpad
          portHints={["pin3"]}
          pcbX="1.15mm"
          pcbY="0.825mm"
          width="0.6mm"
          height="1.65mm"
          shape="rect"
        />
        <smtpad
          portHints={["pin4"]}
          pcbX="-2.8mm"
          pcbY="-0.4mm"
          width="1mm"
          height="0.8mm"
          shape="rect"
        />
        <smtpad
          portHints={["pin5"]}
          pcbX="2.8mm"
          pcbY="-0.4mm"
          width="1mm"
          height="0.8mm"
          shape="rect"
        />
        <silkscreenrect pcbY="-0.35mm" width="4.8mm" height="2.9mm" strokeWidth="0.15mm" />
        <courtyardrect pcbY="-0.35mm" width="6.2mm" height="3.5mm" />
      </footprint>
    }
    {...props}
  />
);

const devLabels = {
  pin1: ["GND"],
  pin2: ["3V3"],
  pin3: ["UART_TX"],
  pin4: ["UART_RX"],
  pin5: ["PPS"],
  pin6: ["I2C_SDA"],
  pin7: ["I2C_SCL"],
  pin8: ["SPI_SCK"],
  pin9: ["SPI_MOSI"],
  pin10: ["SPI_MISO"],
} as const;

// Wurth 61301011121 Rev003.001 (2025-07-22), pp1-2: 1x10 THT,
// 2.54 mm pitch, 1.10 mm finished holes; 3 A/250 VAC component rating,
// -40 to +105 C, gold-plated copper-alloy contacts. Locus signals remain 3.3 V.
export const DevelopmentHeader = (props: ChipProps<typeof devLabels>) => (
  <chip
    pinLabels={devLabels}
    manufacturerPartNumber="61301011121"
    supplierPartNumbers={{ digikey: ["732-2670-ND"] }}
    datasheetUrl="https://www.we-online.com/components/products/datasheet/61301011121.pdf"
    footprint={
      <footprint insertionDirection="from_above">
        {Array.from({ length: 10 }, (_, index) => (
          <Fragment key={index}>
            <platedhole
              portHints={[`pin${index + 1}`]}
              pcbX={`${(index - 4.5) * 2.54}mm`}
              pcbY="0mm"
              holeDiameter="1.1mm"
              outerDiameter="1.7mm"
              shape="circle"
            />
          </Fragment>
        ))}
      </footprint>
    }
    {...props}
  />
);

const crystalLabels = {
  pin1: ["XI"],
  pin2: ["CASE1"],
  pin3: ["XO"],
  pin4: ["CASE2"],
} as const;

// Abracon ABM11W Rev10.06.2020, pp1-2,5: 32 MHz, CL=8 pF,
// D1X = -40 to +85 C, +/-10 ppm initial, +/-20 ppm temperature stability.
// ESR <=50 ohm, drive 10 uW typical/100 uW max; T3 = 3000/reel.
// Top-view land numbering mirrors the datasheet bottom view: 2 and 4 are GND.
export const MainCrystal = (props: ChipProps<typeof crystalLabels>) => (
  <chip
    pinLabels={crystalLabels}
    manufacturerPartNumber="ABM11W-32.0000MHZ-8-D1X-T3"
    supplierPartNumbers={{ jlcpcb: ["C5189005"] }}
    displayName="32 MHz / 8 pF"
    datasheetUrl="https://abracon.com/Resonators/ABM11W.pdf"
    footprint={
      <footprint>
        <smtpad
          portHints={["pin1"]}
          pcbX="-0.6375mm"
          pcbY="-0.4875mm"
          width="0.875mm"
          height="0.775mm"
          shape="rect"
        />
        <smtpad
          portHints={["pin2"]}
          pcbX="0.6375mm"
          pcbY="-0.4875mm"
          width="0.875mm"
          height="0.775mm"
          shape="rect"
        />
        <smtpad
          portHints={["pin3"]}
          pcbX="0.6375mm"
          pcbY="0.4875mm"
          width="0.875mm"
          height="0.775mm"
          shape="rect"
        />
        <smtpad
          portHints={["pin4"]}
          pcbX="-0.6375mm"
          pcbY="0.4875mm"
          width="0.875mm"
          height="0.775mm"
          shape="rect"
        />
      </footprint>
    }
    {...props}
  />
);
