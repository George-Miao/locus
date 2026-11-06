import { Fragment } from "react";
import type { ChipProps } from "@tscircuit/props";

// Raytac MDBT50Q-1MV2 Rev L (2023-05-24), section 2.5: physical pin map.
// Raytac Footprint_Design Guide (230606), nRF52840 Eagle library
// MDBT50Q_52840_230606.lbr, package MDBT50Q: top-view host lands.
// The 61 staggered pads are 0.6 x 0.4 mm, with the short side along X
// for the end/inner rows. Module body is 10.5 x 15.5 x 2.05 mm nominal
// (2D drawing v1.1: height +0.20/-0.15 mm); antenna is at local +Y.
// https://www.raytac.com/product/ins.php?index_id=24
// https://www.raytac.com/document/index.php?index_m_id=12
const pinLabels = {
  pin1: ["GND_1"],
  pin2: ["GND_2"],
  pin3: ["P1_10"],
  pin4: ["P1_11"],
  pin5: ["P1_12"],
  pin6: ["P1_13"],
  pin7: ["P1_14"],
  pin8: ["P1_15"],
  pin9: ["P0_03", "AIN1"],
  pin10: ["P0_29", "AIN5"],
  pin11: ["P0_02", "AIN0"],
  pin12: ["P0_31", "AIN7"],
  pin13: ["P0_28", "AIN4"],
  pin14: ["P0_30", "AIN6"],
  pin15: ["GND_15"],
  pin16: ["P0_27"],
  pin17: ["P0_00", "XL1"],
  pin18: ["P0_01", "XL2"],
  pin19: ["P0_26"],
  pin20: ["P0_04", "AIN2"],
  pin21: ["P0_05", "AIN3"],
  pin22: ["P0_06"],
  pin23: ["P0_07", "TRACECLK"],
  pin24: ["P0_08"],
  pin25: ["P1_08"],
  pin26: ["P1_09", "TRACEDATA3"],
  pin27: ["P0_11", "TRACEDATA2"],
  pin28: ["VDD"],
  pin29: ["P0_12", "TRACEDATA1"],
  pin30: ["VDDH"],
  pin31: ["DCCH"],
  pin32: ["VBUS"],
  pin33: ["GND_33"],
  pin34: ["D_NEG"],
  pin35: ["D_POS"],
  pin36: ["P0_14"],
  pin37: ["P0_13"],
  pin38: ["P0_16"],
  pin39: ["P0_15"],
  pin40: ["P0_18", "RESET"],
  pin41: ["P0_17"],
  pin42: ["P0_19"],
  pin43: ["P0_21"],
  pin44: ["P0_20"],
  pin45: ["P0_23"],
  pin46: ["P0_22"],
  pin47: ["P1_00", "SWO", "TRACEDATA0"],
  pin48: ["P0_24"],
  pin49: ["P0_25"],
  pin50: ["P1_02"],
  pin51: ["SWDIO"],
  pin52: ["P0_09", "NFC1"],
  pin53: ["SWDCLK"],
  pin54: ["P0_10", "NFC2"],
  pin55: ["GND_55"],
  pin56: ["P1_04"],
  pin57: ["P1_06"],
  pin58: ["P1_07"],
  pin59: ["P1_05"],
  pin60: ["P1_03"],
  pin61: ["P1_01"],
} as const;

// [physical pad, X, Y, vertical]; dimensions and centers are from Raytac's
// MDBT50Q Eagle package. Each physical ground land has its own port.
const pads = [
  [1, -4.65, 3.75, false],
  [2, -4.65, 2.65, false],
  [3, -4.65, 1.85, false],
  [4, -4.65, 0.25, false],
  [5, -3.75, -0.15, false],
  [6, -4.65, -0.55, false],
  [7, -3.75, -0.95, false],
  [8, -4.65, -1.35, false],
  [9, -3.75, -1.75, false],
  [10, -4.65, -2.15, false],
  [11, -3.75, -2.55, false],
  [12, -4.65, -2.95, false],
  [13, -3.75, -3.35, false],
  [14, -4.65, -3.75, false],
  [15, -4.8, -7.15, true],
  [16, -4, -7.15, true],
  [17, -3.2, -7.15, true],
  [18, -2.4, -7.15, true],
  [19, -2, -6.25, true],
  [20, -1.6, -7.15, true],
  [21, -1.2, -6.25, true],
  [22, -0.8, -7.15, true],
  [23, -0.4, -6.25, true],
  [24, 0, -7.15, true],
  [25, 0.4, -6.25, true],
  [26, 0.8, -7.15, true],
  [27, 1.2, -6.25, true],
  [28, 1.6, -7.15, true],
  [29, 2, -6.25, true],
  [30, 2.4, -7.15, true],
  [31, 3.2, -7.15, true],
  [32, 4, -7.15, true],
  [33, 4.8, -7.15, true],
  [34, 4.65, -6.15, false],
  [35, 4.65, -5.35, false],
  [36, 3.75, -4.95, false],
  [37, 4.65, -4.55, false],
  [38, 3.75, -4.15, false],
  [39, 4.65, -3.75, false],
  [40, 3.75, -3.35, false],
  [41, 4.65, -2.95, false],
  [42, 3.75, -2.55, false],
  [43, 3.75, -1.75, false],
  [44, 4.65, -1.35, false],
  [45, 3.75, -0.95, false],
  [46, 4.65, -0.55, false],
  [47, 3.75, -0.15, false],
  [48, 4.65, 0.25, false],
  [49, 3.75, 0.65, false],
  [50, 3.75, 1.45, false],
  [51, 4.65, 1.85, false],
  [52, 3.75, 2.25, false],
  [53, 4.65, 2.65, false],
  [54, 3.75, 3.05, false],
  [55, 4.65, 3.75, false],
  [56, -2, -0.55, true],
  [57, -1.2, -0.55, true],
  [58, -0.4, -0.55, true],
  [59, 0.4, -0.55, true],
  [60, 1.2, -0.55, true],
  [61, 2, -0.55, true],
] as const;

export const MDBT50Q_1MV2 = (props: ChipProps<typeof pinLabels>) => (
  <chip
    pinLabels={pinLabels}
    noConnect={["VDDH", "DCCH"]}
    datasheetUrl="https://www.raytac.com/download/index.php?index_id=43"
    manufacturerPartNumber="MDBT50Q-1MV2"
    footprint={
      <footprint>
        {pads.map(([number, x, y, vertical]) => (
          <Fragment key={number}>
            <smtpad
              portHints={[`pin${number}`]}
              pcbX={`${x}mm`}
              pcbY={`${y}mm`}
              width={vertical ? "0.4mm" : "0.6mm"}
              height={vertical ? "0.6mm" : "0.4mm"}
              shape="rect"
            />
          </Fragment>
        ))}
        {/* tscircuit centers the asymmetric pad cloud, not the Eagle body.
            At bottom -90 degrees, these offsets place the body at board
            X=22, Y=3 and pad 1 at X=25.75, Y=-1.65. */}
        <courtyardrect pcbX="1.75mm" pcbY="-1.75mm" width="10.5mm" height="15.5mm" />
      </footprint>
    }
    {...props}
  />
);
