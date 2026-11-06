import type { ChipProps } from "@tscircuit/props";

// GCT USB4110 drawing B4, 2024-05-22, sheet 1: component-side PCB
// layout. Contacts run left to right: A1/B12, A4/B9, B8, A5, B7,
// A6, A7, B6, A8, B5, B4/A9, B1/A12. The two locator holes are
// unplated. GND lands 5 and 16 are 0.15 mm shorter than the recommended
// 1.15 mm lands, only at the hole-facing end. This gives 0.325 mm
// nominal hole-to-copper clearance; qualify the reduced GND solder land
// and drill tolerance with the assembler before release.
const pinLabels = {
  pin1: ["EH1"],
  pin2: ["EH2"],
  pin3: ["EH3"],
  pin4: ["EH4"],
  pin5: ["A1", "B12", "GND1"],
  pin6: ["A4", "B9", "VBUS1"],
  pin7: ["B8", "SBU2"],
  pin8: ["A5", "CC1"],
  pin9: ["B7", "DN2"],
  pin10: ["A6", "DP1"],
  pin11: ["A7", "DN1"],
  pin12: ["B6", "DP2"],
  pin13: ["A8", "SBU1"],
  pin14: ["B5", "CC2"],
  pin15: ["B4", "A9", "VBUS2"],
  pin16: ["B1", "A12", "GND2"],
} as const;

export const USB4110_GF_A = (props: ChipProps<typeof pinLabels>) => (
  <chip
    pinLabels={pinLabels}
    manufacturerPartNumber="USB4110-GF-A"
    supplierPartNumbers={{ jlcpcb: ["C5143397"] }}
    footprint={
      <footprint>
        <hole pcbX="-2.89mm" pcbY="1.39mm" diameter="0.65mm" />
        <hole pcbX="2.89mm" pcbY="1.39mm" diameter="0.65mm" />
        <smtpad portHints={["pin1"]} pcbX="-5.11mm" pcbY="1.89mm" width="2.18mm" height="2mm" shape="rect" />
        <smtpad portHints={["pin2"]} pcbX="5.11mm" pcbY="1.89mm" width="2.18mm" height="2mm" shape="rect" />
        <smtpad portHints={["pin3"]} pcbX="5.11mm" pcbY="-2.04mm" width="2.18mm" height="2mm" shape="rect" />
        <smtpad portHints={["pin4"]} pcbX="-5.11mm" pcbY="-2.04mm" width="2.18mm" height="2mm" shape="rect" />
        <smtpad portHints={["pin5"]} pcbX="-3.2mm" pcbY="2.54mm" width="0.6mm" height="1mm" shape="rect" />
        <smtpad portHints={["pin6"]} pcbX="-2.4mm" pcbY="2.465mm" width="0.6mm" height="1.15mm" shape="rect" />
        <smtpad portHints={["pin7"]} pcbX="-1.75mm" pcbY="2.465mm" width="0.3mm" height="1.15mm" shape="rect" />
        <smtpad portHints={["pin8"]} pcbX="-1.25mm" pcbY="2.465mm" width="0.3mm" height="1.15mm" shape="rect" />
        <smtpad portHints={["pin9"]} pcbX="-0.75mm" pcbY="2.465mm" width="0.3mm" height="1.15mm" shape="rect" />
        <smtpad portHints={["pin10"]} pcbX="-0.25mm" pcbY="2.465mm" width="0.3mm" height="1.15mm" shape="rect" />
        <smtpad portHints={["pin11"]} pcbX="0.25mm" pcbY="2.465mm" width="0.3mm" height="1.15mm" shape="rect" />
        <smtpad portHints={["pin12"]} pcbX="0.75mm" pcbY="2.465mm" width="0.3mm" height="1.15mm" shape="rect" />
        <smtpad portHints={["pin13"]} pcbX="1.25mm" pcbY="2.465mm" width="0.3mm" height="1.15mm" shape="rect" />
        <smtpad portHints={["pin14"]} pcbX="1.75mm" pcbY="2.465mm" width="0.3mm" height="1.15mm" shape="rect" />
        <smtpad portHints={["pin15"]} pcbX="2.4mm" pcbY="2.465mm" width="0.6mm" height="1.15mm" shape="rect" />
        <smtpad portHints={["pin16"]} pcbX="3.2mm" pcbY="2.54mm" width="0.6mm" height="1mm" shape="rect" />
      </footprint>
    }
    {...props}
  />
);
