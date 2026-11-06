import { Fragment } from "react";
import type { ChipProps } from "@tscircuit/props";

const pinLabels = {
  pin1: ["VIN"],
  pin2: ["EN"],
  pin3: ["MODE_SYNC"],
  pin4: ["COMP_FSET"],
  pin5: ["FB"],
  pin6: ["PG"],
  pin7: ["SW"],
  pin8: ["GND"],
} as const;

const pinAttributes = {
  pin1: { requiresPower: true },
  pin8: { requiresGround: true },
} as const;

const pads = [
  { pin: 1, x: -0.74, y: 0.75 },
  { pin: 2, x: -0.74, y: 0.25 },
  { pin: 3, x: -0.74, y: -0.25 },
  { pin: 4, x: -0.74, y: -0.75 },
  { pin: 5, x: 0.74, y: -0.75 },
  { pin: 6, x: 0.74, y: -0.25 },
  { pin: 7, x: 0.74, y: 0.25 },
  { pin: 8, x: 0.74, y: 0.75 },
] as const;

// TI SLUSEC8C Rev C Figure 5-1 and Table 5-1, page 3, define the top-view
// pin order. DRL0008A, datasheet page 37, specifies 0.67 x 0.30 mm lands,
// 0.50 mm row pitch, and 1.48 mm column-center spacing.
export const TPS628502DRLR = (props: ChipProps<typeof pinLabels>) => (
  <chip
    pinLabels={pinLabels}
    pinAttributes={pinAttributes}
    schPinArrangement={{
      leftSide: [1, 2, 3, 4],
      rightSide: [7, 5, 6],
      bottomSide: [8],
    }}
    schWidth={2.6}
    schHeight={2.4}
    manufacturerPartNumber="TPS628502DRLR"
    // Table 6-3, page 4: VIN 2.7-6 V, L 0.32-1.2 uH, effective
    // COUT 8-200 uF and effective CIN 5 uF minimum.
    datasheetUrl="https://www.ti.com/lit/ds/symlink/tps628502.pdf"
    supplierPartNumbers={{ digikey: ["296-TPS628502DRLRCT-ND"] }}
    footprint={
      <footprint>
        {pads.map(({ pin, x, y }) => (
          <Fragment key={pin}>
            <smtpad
              portHints={[`pin${pin}`]}
              pcbX={`${x}mm`}
              pcbY={`${y}mm`}
              width="0.67mm"
              height="0.3mm"
              shape="rect"
            />
          </Fragment>
        ))}
        <silkscreenrect width="2.1mm" height="1.6mm" strokeWidth="0.15mm" />
      </footprint>
    }
    {...props}
  />
);
