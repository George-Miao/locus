import objPath from "./A_1040310811.obj"
import stepPath from "./A_1040310811.step"
import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["DAT2"],
  pin2: ["DAT3_CS"],
  pin3: ["CMD"],
  pin4: ["VDD"],
  pin5: ["CLK"],
  pin6: ["VSS"],
  pin7: ["DAT0"],
  pin8: ["DAT1"],
  pin9: ["CARD_DETECT"],
  pin10: ["CARD_DETECT_COMMON"],
  pin11: ["SHIELD1"],
  pin12: ["SHIELD2"],
  pin13: ["SHIELD3"],
  pin14: ["SHIELD4"],
} as const

const pinAttributes = {
  pin4: {requiresPower: true},
  pin6: {requiresGround: true}
} as const

export const A_1040310811 = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      pinAttributes={pinAttributes}
      supplierPartNumbers={{
  "jlcpcb": [
    "C585350"
  ]
}}
      manufacturerPartNumber="1040310811"
      footprint={<footprint insertionDirection="from_bottom">
        <smtpad portHints={["pin10"]} pcbX="5.59002565mm" pcbY="-5.2999894mm" width="1.5500096mm" height="1.35001mm" shape="rect" />
<smtpad portHints={["pin9"]} pcbX="-5.78003035mm" pcbY="-5.1249834mm" width="1.1700002mm" height="1.7999964mm" shape="rect" />
<smtpad portHints={["pin14"]} pcbX="-3.70485035mm" pcbY="5.3499766mm" width="1.8999962mm" height="1.35001mm" shape="rect" />
<smtpad portHints={["pin13"]} pcbX="2.26516565mm" pcbY="5.3499766mm" width="1.8999962mm" height="1.35001mm" shape="rect" />
<smtpad portHints={["pin12"]} pcbX="5.76503165mm" pcbY="4.3751246mm" width="1.1999976mm" height="0.999998mm" shape="rect" />
<smtpad portHints={["pin11"]} pcbX="5.76503165mm" pcbY="0.6751066mm" width="1.1999976mm" height="0.999998mm" shape="rect" />
<smtpad portHints={["pin8"]} pcbX="-4.56997435mm" pcbY="-5.3248814mm" width="0.6999986mm" height="1.1999976mm" shape="rect" />
<smtpad portHints={["pin7"]} pcbX="-3.46990035mm" pcbY="-5.3248814mm" width="0.6999986mm" height="1.1999976mm" shape="rect" />
<smtpad portHints={["pin6"]} pcbX="-2.37008035mm" pcbY="-5.3248814mm" width="0.6999986mm" height="1.1999976mm" shape="rect" />
<smtpad portHints={["pin5"]} pcbX="-1.27000635mm" pcbY="-5.3248814mm" width="0.6999986mm" height="1.1999976mm" shape="rect" />
<smtpad portHints={["pin4"]} pcbX="-0.16993235mm" pcbY="-5.3248814mm" width="0.6999986mm" height="1.1999976mm" shape="rect" />
<smtpad portHints={["pin3"]} pcbX="0.93014165mm" pcbY="-5.3248814mm" width="0.6999986mm" height="1.1999976mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="2.02996165mm" pcbY="-5.3248814mm" width="0.6999986mm" height="1.1999976mm" shape="rect" />
<smtpad portHints={["pin1"]} pcbX="3.13003565mm" pcbY="-5.3248814mm" width="0.6999986mm" height="1.1999976mm" shape="rect" />
<silkscreenpath route={[{"x":3.7861684500001047,"y":-5.625439599999936},{"x":4.583880850000014,"y":-5.625439599999936}]} />
<silkscreenpath route={[{"x":-6.0784803500000635,"y":-3.9438072000000375},{"x":-6.0784803500000635,"y":5.677560400000061}]} />
<silkscreenpath route={[{"x":5.986519649999991,"y":-0.05610859999990225},{"x":5.986519649999991,"y":-4.393768199999954}]} />
<silkscreenpath route={[{"x":5.986519649999991,"y":3.643884000000071},{"x":5.986519649999991,"y":1.406194800000094}]} />
<silkscreenpath route={[{"x":3.446214849999933,"y":5.677560400000061},{"x":5.986519649999991,"y":5.677560400000061},{"x":5.986519649999991,"y":5.106187400000067}]} />
<silkscreenpath route={[{"x":-2.523775750000027,"y":5.677560400000061},{"x":1.0838878499999964,"y":5.677560400000061}]} />
<silkscreenpath route={[{"x":-6.0784803500000635,"y":5.677560400000061},{"x":-4.886102749999964,"y":5.677560400000061}]} />
<silkscreentext text="{NAME}" pcbX="-0.00153035mm" pcbY="7.0256166mm" anchorAlignment="center" fontSize="1mm" />
<fabricationnotepath route={[{"x":-6.007487350000019,"y":-5.787440799999899},{"x":-4.807489750000059,"y":-5.787440799999899},{"x":-4.807489750000059,"y":-5.5874412000000575},{"x":-6.007487350000019,"y":-5.5874412000000575},{"x":-6.007487350000019,"y":-5.787440799999899}]} strokeWidth="0.254mm" />
<fabricationnotepath route={[{"x":3.792493049999962,"y":-5.787440799999899},{"x":5.992488650000041,"y":-5.787440799999899},{"x":5.992488650000041,"y":-5.5874412000000575},{"x":3.792493049999962,"y":-5.5874412000000575},{"x":3.792493049999962,"y":-5.787440799999899}]} strokeWidth="0.254mm" />
<fabricationnotepath route={[{"x":3.792493049999962,"y":-5.5874412000000575},{"x":3.792493049999962,"y":-4.787442800000008},{"x":3.9924926499999174,"y":-4.787442800000008},{"x":3.9924926499999174,"y":-5.5874412000000575},{"x":3.792493049999962,"y":-5.5874412000000575}]} strokeWidth="0.254mm" />
<fabricationnotepath route={[{"x":-4.807489750000059,"y":-5.5874412000000575},{"x":-4.807489750000059,"y":-4.787442800000008},{"x":-5.007489350000014,"y":-4.787442800000008},{"x":-5.007489350000014,"y":-5.5874412000000575},{"x":-4.807489750000059,"y":-5.5874412000000575}]} strokeWidth="0.254mm" />
<fabricationnotepath route={[{"x":-5.007489350000014,"y":-4.787442800000008},{"x":3.9924926499999174,"y":-4.787442800000008},{"x":3.9924926499999174,"y":-4.587443199999939},{"x":-5.007489350000014,"y":-4.587443199999939},{"x":-5.007489350000014,"y":-4.787442800000008}]} strokeWidth="0.254mm" />
<courtyardoutline outline={[{"x":-6.614230349999957,"y":6.275616600000035},{"x":6.611169649999965,"y":6.275616600000035},{"x":6.611169649999965,"y":-6.2639833999999155},{"x":-6.614230349999957,"y":-6.2639833999999155},{"x":-6.614230349999957,"y":6.275616600000035}]} />
      </footprint>}
      cadModel={{
        objUrl: objPath,
        stepUrl: stepPath,
        pcbRotationOffset: 0,
        modelOriginPosition: { x: 0.007486649999918882, y: 0.03746499999999742, z: -0.05 },
      }}
      {...props}
    />
  )
}