import objPath from "./NRF52840_QIAA_R.obj";
import stepPath from "./NRF52840_QIAA_R.step";
import { Fragment } from "react";
import type { ChipProps } from "@tscircuit/props";

// Nordic nRF52840 PS v1.11 (October 2024), Pin assignments Table 1,
// Ordering Tables 2/3/10/11 and Recommended operating conditions Table 1:
// QIAA-F, aQFN73 7x7 mm/0.5 mm pitch, -R 3000/reel, -40 to +85 C.
// Normal VDD is 1.7-3.6 V; this board supplies VDD/VDDH from 3.3 V.
// H2 is P0.27; N24 is NC on Fxx+ silicon. Importer pin numbers are logical
// indices, not manufacturer pin numbers; ball aliases identify physical lands.
// Nordic nAN40 aQFN73 land pad design, Table 1: 0.275 mm copper,
// 0.375 mm solder mask, 0.300 mm paste, 0.10 mm stencil, 4.85 mm
// exposed pad, and nominal 0.300 mm exposed-pad vias on a 1.20 mm pitch.
// Nordic nAN40 aQFN73 board guideline, Table 1: 0.305 mm minimum
// through-hole drill and 0.61 mm through-via land. Use the board minimum.
// https://docs.nordicsemi.com/r/bundle/nan_040/page/app/nan_040/nan40_aqfn73_footprint.html
// https://docs.nordicsemi.com/r/bundle/nan_040/page/app/nan_040/nan40_aqfn73_board.html
const pinLabels = {
  pin1: ["A8", "P0_31", "AIN7"],
  pin2: ["A10", "P0_29", "AIN5"],
  pin3: ["A12", "P0_02", "AIN0"],
  pin4: ["A14", "P1_15"],
  pin5: ["A16", "P1_13"],
  pin6: ["A18", "DEC2"],
  pin7: ["A20", "P1_10"],
  pin8: ["A22", "VDD1"],
  pin9: ["A23", "XC2"],
  pin10: ["B1", "VDD2"],
  pin11: ["B3", "DCC"],
  pin12: ["B5", "DEC4"],
  pin13: ["B7", "VSS"],
  pin14: ["B9", "P0_30", "AIN6"],
  pin15: ["B11", "P0_28", "AIN4"],
  pin16: ["B13", "P0_03", "AIN1"],
  pin17: ["B15", "P1_14"],
  pin18: ["B17", "P1_12"],
  pin19: ["B19", "P1_11"],
  pin20: ["B24", "XC1"],
  pin21: ["C1", "DEC1"],
  pin22: ["D2", "P0_00", "XL1"],
  pin23: ["D23", "DEC3"],
  pin24: ["E24", "DEC6"],
  pin25: ["F2", "P0_01", "XL2"],
  pin26: ["F23", "VSS_PA"],
  pin27: ["G1", "P0_26"],
  pin28: ["H2", "P0_27"],
  pin29: ["H23", "ANT"],
  pin30: ["J1", "P0_04", "AIN2"],
  pin31: ["J24", "P0_10", "NFC2"],
  pin32: ["K2", "P0_05", "AIN3"],
  pin33: ["L1", "P0_06"],
  pin34: ["L24", "P0_09", "NFC1"],
  pin35: ["M2", "P0_07", "TRACECLK"],
  pin36: ["N1", "P0_08"],
  pin37: ["N24", "NC"],
  pin38: ["P2", "P1_08"],
  pin39: ["P23", "P1_07"],
  pin40: ["R1", "P1_09", "TRACEDATA3"],
  pin41: ["R24", "P1_06"],
  pin42: ["T2", "P0_11", "TRACEDATA2"],
  pin43: ["T23", "P1_05"],
  pin44: ["U1", "P0_12", "TRACEDATA1"],
  pin45: ["U24", "P1_04"],
  pin46: ["V23", "P1_03"],
  pin47: ["W1", "VDD3"],
  pin48: ["W24", "P1_02"],
  pin49: ["Y2", "VDDH"],
  pin50: ["Y23", "P1_01"],
  pin51: ["AA24", "SWDCLK"],
  pin52: ["AB2", "DCCH"],
  pin53: ["AC5", "DECUSB"],
  pin54: ["AC9", "P0_14"],
  pin55: ["AC11", "P0_16"],
  pin56: ["AC13", "P0_18", "RESET"],
  pin57: ["AC15", "P0_19"],
  pin58: ["AC17", "P0_21"],
  pin59: ["AC19", "P0_23"],
  pin60: ["AC21", "P0_25"],
  pin61: ["AD2", "VBUS"],
  pin62: ["AD4", "D_NEG"],
  pin63: ["AD6", "D_POS"],
  pin64: ["AD8", "P0_13"],
  pin65: ["AD10", "P0_15"],
  pin66: ["AD12", "P0_17"],
  pin67: ["AD14", "VDD4"],
  pin68: ["AD16", "P0_20"],
  pin69: ["AD18", "P0_22"],
  pin70: ["AD20", "P0_24"],
  pin71: ["AD22", "P1_00", "SWO", "TRACEDATA0"],
  pin72: ["AD23", "VDD5"],
  pin73: ["EP", "VSS_EP"],
  pin74: ["AC24", "SWDIO"],
} as const;

// The pinned core emits the mask margin but drops solderPasteMargin. The
// project KiCad exporter restores signal paste margins and converts this 3x3
// exposed-pad grid to paste-only apertures.
const exposedPadPasteCenters = [-1.7, 0, 1.7];
const exposedPadViaCenters = [-1.8, -0.6, 0.6, 1.8];

export const NRF52840_QIAA_F = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      noConnect={["NC", "DEC2", "DCCH"]}
      pinAttributes={{ NC: { doNotConnect: true } }}
      datasheetUrl="https://docs.nordicsemi.com/r/bundle/ps_nrf52840/page/pin.html"
      manufacturerPartNumber="nRF52840-QIAA-F-R"
      footprint={
        <footprint>
          <smtpad portHints={["pin1"]}
          pcbX="-3.24993mm"
          pcbY="-1.249934mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin2"]}
          pcbX="-3.24993mm"
          pcbY="-0.750062mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin3"]}
          pcbX="-3.24993mm"
          pcbY="-0.249936mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin4"]}
          pcbX="-3.24993mm"
          pcbY="0.249936mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin5"]}
          pcbX="-3.24993mm"
          pcbY="0.750062mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin6"]}
          pcbX="-3.24993mm"
          pcbY="1.249934mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin7"]}
          pcbX="-3.24993mm"
          pcbY="1.75006mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin8"]}
          pcbX="-3.24993mm"
          pcbY="2.249932mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin9"]}
          pcbX="-3.24993mm"
          pcbY="2.750058mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin10"]}
          pcbX="-2.750058mm"
          pcbY="-3.24993mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin11"]}
          pcbX="-2.750058mm"
          pcbY="-2.499868mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin12"]}
          pcbX="-2.750058mm"
          pcbY="-1.999996mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin13"]}
          pcbX="-2.750058mm"
          pcbY="-1.49987mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin14"]}
          pcbX="-2.750058mm"
          pcbY="-0.999998mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin15"]}
          pcbX="-2.750058mm"
          pcbY="-0.499872mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin16"]}
          pcbX="-2.750058mm"
          pcbY="0mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin17"]}
          pcbX="-2.750058mm"
          pcbY="0.500126mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin18"]}
          pcbX="-2.750058mm"
          pcbY="0.999998mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin19"]}
          pcbX="-2.750058mm"
          pcbY="1.500124mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin20"]}
          pcbX="-2.750058mm"
          pcbY="3.24993mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin21"]}
          pcbX="-2.249932mm"
          pcbY="-3.24993mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin22"]}
          pcbX="-1.999996mm"
          pcbY="-2.750058mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin23"]}
          pcbX="-1.999996mm"
          pcbY="2.750058mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin24"]}
          pcbX="-1.75006mm"
          pcbY="3.24993mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin25"]}
          pcbX="-1.49987mm"
          pcbY="-2.750058mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin26"]}
          pcbX="-1.49987mm"
          pcbY="2.750058mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin27"]}
          pcbX="-1.249934mm"
          pcbY="-3.24993mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin28"]}
          pcbX="-0.999998mm"
          pcbY="-2.750058mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin29"]}
          pcbX="-0.999998mm"
          pcbY="2.750058mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin30"]}
          pcbX="-0.750062mm"
          pcbY="-3.24993mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin31"]}
          pcbX="-0.750062mm"
          pcbY="3.24993mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin32"]}
          pcbX="-0.499872mm"
          pcbY="-2.750058mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin33"]}
          pcbX="-0.249936mm"
          pcbY="-3.24993mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin34"]}
          pcbX="-0.249936mm"
          pcbY="3.24993mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin35"]}
          pcbX="0mm"
          pcbY="-2.750058mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin36"]}
          pcbX="0.249936mm"
          pcbY="-3.24993mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin37"]}
          pcbX="0.249936mm"
          pcbY="3.24993mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin38"]}
          pcbX="0.500126mm"
          pcbY="-2.750058mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin39"]}
          pcbX="0.499872mm"
          pcbY="2.750058mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin40"]}
          pcbX="0.750062mm"
          pcbY="-3.24993mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin41"]}
          pcbX="0.750062mm"
          pcbY="3.24993mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin42"]}
          pcbX="0.999998mm"
          pcbY="-2.750058mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin43"]}
          pcbX="0.999998mm"
          pcbY="2.750058mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin44"]}
          pcbX="1.249934mm"
          pcbY="-3.24993mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin45"]}
          pcbX="1.249934mm"
          pcbY="3.24993mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin46"]}
          pcbX="1.49987mm"
          pcbY="2.750058mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin47"]}
          pcbX="1.75006mm"
          pcbY="-3.24993mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin48"]}
          pcbX="1.75006mm"
          pcbY="3.24993mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin49"]}
          pcbX="1.999996mm"
          pcbY="-2.750058mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin50"]}
          pcbX="1.999996mm"
          pcbY="2.750058mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin51"]}
          pcbX="2.249932mm"
          pcbY="3.24993mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin52"]}
          pcbX="2.500122mm"
          pcbY="-2.750058mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin53"]}
          pcbX="2.750058mm"
          pcbY="-1.999996mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin54"]}
          pcbX="2.750058mm"
          pcbY="-0.999998mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin55"]}
          pcbX="2.750058mm"
          pcbY="-0.499872mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin56"]}
          pcbX="2.750058mm"
          pcbY="0mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin57"]}
          pcbX="2.750058mm"
          pcbY="0.500126mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin58"]}
          pcbX="2.750058mm"
          pcbY="0.999998mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin59"]}
          pcbX="2.750058mm"
          pcbY="1.500124mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin60"]}
          pcbX="2.750058mm"
          pcbY="1.999996mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin61"]}
          pcbX="3.24993mm"
          pcbY="-2.750058mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin62"]}
          pcbX="3.24993mm"
          pcbY="-2.249932mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin63"]}
          pcbX="3.24993mm"
          pcbY="-1.75006mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin64"]}
          pcbX="3.24993mm"
          pcbY="-1.249934mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin65"]}
          pcbX="3.24993mm"
          pcbY="-0.750062mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin66"]}
          pcbX="3.24993mm"
          pcbY="-0.249936mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin67"]}
          pcbX="3.24993mm"
          pcbY="0.249936mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin68"]}
          pcbX="3.24993mm"
          pcbY="0.750062mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin69"]}
          pcbX="3.24993mm"
          pcbY="1.249934mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin70"]}
          pcbX="3.24993mm"
          pcbY="1.75006mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin71"]}
          pcbX="3.24993mm"
          pcbY="2.249932mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad portHints={["pin72"]}
          pcbX="3.24993mm"
          pcbY="2.750058mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <smtpad
            portHints={["pin73"]}
            pcbX="0mm"
            pcbY="0mm"
            width="4.85mm"
            height="4.85mm"
            shape="rect"
            solderMaskMargin="0mm"
            solderPasteMargin="-2.425mm"
          />
          {exposedPadPasteCenters.flatMap((x) =>
            exposedPadPasteCenters.map((y) => (
              <Fragment key={`ep-paste-${x}-${y}`}>
                <smtpad
                  portHints={["pin73"]}
                  pcbX={`${x}mm`}
                  pcbY={`${y}mm`}
                  width="1.35mm"
                  height="1.35mm"
                  shape="rect"
                  solderPasteMargin="0mm"
                />
              </Fragment>
            )),
          )}
          {exposedPadViaCenters.flatMap((x) =>
            exposedPadViaCenters.map((y) => (
              <Fragment key={`ep-via-${x}-${y}`}>
                <platedhole
                  portHints={["pin73"]}
                  pcbX={`${x}mm`}
                  pcbY={`${y}mm`}
                  holeDiameter="0.305mm"
                  outerDiameter="0.61mm"
                  shape="circle"
                  coveredWithSolderMask
                />
              </Fragment>
            )),
          )}
          <smtpad portHints={["pin74"]}
          pcbX="2.750058mm"
          pcbY="3.24993mm" radius="0.1375mm" solderMaskMargin="0.05mm" solderPasteMargin="0.0125mm" shape="circle" />
          <silkscreenpath
            route={[
              { x: -3.5001200000000097, y: -3.0500319999999874 },
              { x: -2.999994000000001, y: -3.549903999999998 },
              { x: -2.990850000000009, y: -3.549903999999998 },
            ]}
          />
          <silkscreenpath
            route={[
              { x: 3.5500056000000058, y: -3.5500055999999915 },
              { x: 3.5500056000000058, y: 3.549980199999993 },
              { x: -3.549980199999993, y: 3.549980199999993 },
              { x: -3.549980199999993, y: -3.5500055999999915 },
              { x: 3.5500056000000058, y: -3.5500055999999915 },
            ]}
          />
          <silkscreencircle
            pcbX="-3.350006mm"
            pcbY="-3.850132mm"
            radius="0.100076mm"
          />
          <fabricationnotepath
            route={[
              { x: -3.549980199999993, y: -2.7999944000000028 },
              { x: -3.549980199999993, y: -3.5500056000000058 },
              { x: -2.7999943999999886, y: -3.5500056000000058 },
              { x: -3.549980199999993, y: -2.7999944000000028 },
            ]}
            strokeWidth="0.254mm"
          />
          <courtyardoutline
            outline={[
              { x: -3.797871999999998, y: 3.7978720000000123 },
              { x: 3.8141279999999966, y: 3.7978720000000123 },
              { x: 3.8141279999999966, y: -4.195127999999983 },
              { x: -3.797871999999998, y: -4.195127999999983 },
              { x: -3.797871999999998, y: 3.7978720000000123 },
            ]}
          />
        </footprint>
      }
      cadModel={{
        objUrl: objPath,
        stepUrl: stepPath,
        pcbRotationOffset: 90,
        modelOriginPosition: { x: 0, y: 0, z: 0 },
      }}
      {...props}
    />
  );
};
