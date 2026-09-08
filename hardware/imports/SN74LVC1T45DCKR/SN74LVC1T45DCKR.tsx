import type { ChipProps } from "@tscircuit/props";
import { Fragment } from "react";

const pinLabels = {
  pin1: ["VCCA"],
  pin2: ["GND"],
  pin3: ["A"],
  pin4: ["B"],
  pin5: ["DIR"],
  pin6: ["VCCB"],
} as const;

// TI SN74LVC1T45, SCES515N (June 2024), p2 Table4-1: DCK physical pins.
// pp4-6,13-14: supplies1.65..5.5V; DIR is referenced to VCCA, HIGH=A->B;
// either supply at GND puts both data ports Hi-Z, Ioff <= +/-2uA over -40..85C.
// A and B input circuits remain active: the parent defines both idle levels.
// DCK0006A drawing4214835/D (11/2024), appended pp39-40: 0.65mm lead pitch;
// recommended copper pads0.9x0.4mm, opposite pad-row centers2.2mm apart.
// The installed sot363 generator hardcodes row centers at +/-0.84mm, so use
// this manufacturer-specific footprint instead of that nonmatching pattern.
export const SN74LVC1T45DCKR = (props: ChipProps<typeof pinLabels>) => (
  <chip
    pinLabels={pinLabels}
    pinAttributes={{
      pin1: { requiresPower: true },
      pin2: { requiresGround: true },
      pin6: { requiresPower: true },
    }}
    schWidth={2.1}
    schHeight={1.4}
    schPinArrangement={{ leftSide: [3, 1, 5], rightSide: [4, 6, 2] }}
    manufacturerPartNumber="SN74LVC1T45DCKR"
    datasheetUrl="https://www.ti.com/lit/ds/symlink/sn74lvc1t45.pdf"
    footprint={
      <footprint>
        {[1, 2, 3, 4, 5, 6].map((pin) => (
          <Fragment key={pin}>
            <smtpad
              portHints={[`pin${pin}`]}
              pcbX={pin <= 3 ? -1.1 : 1.1}
              pcbY={pin <= 3 ? (2 - pin) * 0.65 : (pin - 5) * 0.65}
              width="0.9mm"
              height="0.4mm"
              shape="rect"
            />
          </Fragment>
        ))}
        <silkscreenline
          x1={-0.65}
          y1={1.15}
          x2={0.65}
          y2={1.15}
          strokeWidth="0.15mm"
        />
        <silkscreenline
          x1={-0.65}
          y1={-1.15}
          x2={0.65}
          y2={-1.15}
          strokeWidth="0.15mm"
        />
        <silkscreencircle pcbX={-0.45} pcbY={0.65} radius="0.1mm" isFilled />
        <courtyardrect width="3.6mm" height="2.7mm" />
      </footprint>
    }
    {...props}
  />
);
