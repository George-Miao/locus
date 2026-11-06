import type { ChipProps } from "@tscircuit/props";
import { Fragment } from "react";

const batteryPins = {
  pin1: ["BAT_POS"],
  pin2: ["BAT_NEG"],
} as const;

// J2 is the fabricated pair of plated holes where the separately purchased
// BAT1 protected pack's red and black AWG20 leads terminate. The pack's PCM
// and NTC remain inside BAT1; no raw-cell or NTC terminal is exposed. Do not
// solder directly to the pouch tabs or cell body.
export const BatteryPackConnector = (
  props: ChipProps<typeof batteryPins>,
) => (
  <chip
    pinLabels={batteryPins}
    schPinArrangement={{ rightSide: [1, 2] }}
    footprint={
      <footprint insertionDirection="from_above">
        {[1, 2].map((pin) => (
          <Fragment key={pin}>
            <platedhole
              portHints={[`pin${pin}`]}
              pcbX={(pin - 1.5) * 3}
              pcbY={0}
              holeDiameter="1.2mm"
              outerDiameter="2.4mm"
              shape="circle"
            />
          </Fragment>
        ))}
        <courtyardrect width="6.4mm" height="3.2mm" />
      </footprint>
    }
    {...props}
  />
);

const thermistorPins = {
  pin1: ["NTC"],
  pin2: ["NTC_RETURN"],
} as const;

// Separate offboard Eaton NRL3104F3380B1F thermistor required by the nPM1300
// charger configuration. The protected Jauch pack's internal NTC is not
// available at its two-wire interface. Charging remains disabled until this
// external sensor and its thermal coupling are physically qualified.
export const ThermistorConnector = (
  props: ChipProps<typeof thermistorPins>,
) => (
  <chip
    pinLabels={thermistorPins}
    manufacturerPartNumber="NRL3104F3380B1F"
    datasheetUrl="https://www.eaton.com/content/dam/eaton/products/electronic-components/resources/data-sheet/eaton-ntc-disc-thermistor-nrl-data-sheet.pdf"
    schPinArrangement={{ rightSide: [1, 2] }}
    footprint={
      <footprint insertionDirection="from_above">
        {[1, 2].map((pin) => (
          <Fragment key={pin}>
            <platedhole
              portHints={[`pin${pin}`]}
              pcbX={(pin - 1.5) * 2}
              pcbY={0}
              holeDiameter="0.8mm"
              outerDiameter="1.6mm"
              shape="circle"
            />
          </Fragment>
        ))}
        <courtyardrect width="4.6mm" height="2.4mm" />
      </footprint>
    }
    {...props}
  />
);
