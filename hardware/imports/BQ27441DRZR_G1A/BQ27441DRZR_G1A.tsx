import objPath from "./BQ27441DRZR_G1A.obj"
import stepPath from "./BQ27441DRZR_G1A.step"
import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["SDA"],
  pin2: ["SCL"],
  pin3: ["VSS"],
  pin4: ["NC3"],
  pin5: ["VDD"],
  pin6: ["BAT"],
  pin7: ["SRN"],
  pin8: ["SRP"],
  pin9: ["NC2"],
  pin10: ["BIN"],
  pin11: ["NC1"],
  pin12: ["GPOUT"],
  pin13: ["EP"]
} as const

const pinAttributes = {
  pin3: {requiresGround: true},
  pin4: {doNotConnect: true},
  pin5: {requiresPower: true},
  pin9: {doNotConnect: true},
  pin11: {doNotConnect: true}
} as const

export const BQ27441DRZR_G1A = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      pinAttributes={pinAttributes}
      supplierPartNumbers={{
  "jlcpcb": [
    "C473397"
  ]
}}
      manufacturerPartNumber="BQ27441DRZR-G1A"
      footprint={<footprint>
        <smtpad portHints={["pin12"]} pcbX="-1.0001504mm" pcbY="1.974977mm" width="0.1999996mm" height="0.850011mm" shape="rect" />
<smtpad portHints={["pin11"]} pcbX="-0.6001004mm" pcbY="1.974977mm" width="0.1999996mm" height="0.850011mm" shape="rect" />
<smtpad portHints={["pin10"]} pcbX="-0.2000504mm" pcbY="1.974977mm" width="0.1999996mm" height="0.850011mm" shape="rect" />
<smtpad portHints={["pin9"]} pcbX="0.1999996mm" pcbY="1.974977mm" width="0.1999996mm" height="0.850011mm" shape="rect" />
<smtpad portHints={["pin8"]} pcbX="0.5997956mm" pcbY="1.974977mm" width="0.1999996mm" height="0.850011mm" shape="rect" />
<smtpad portHints={["pin7"]} pcbX="0.9998456mm" pcbY="1.974977mm" width="0.1999996mm" height="0.850011mm" shape="rect" />
<smtpad portHints={["pin6"]} pcbX="0.9998456mm" pcbY="-1.974977mm" width="0.1999996mm" height="0.850011mm" shape="rect" />
<smtpad portHints={["pin5"]} pcbX="0.5997956mm" pcbY="-1.974977mm" width="0.1999996mm" height="0.850011mm" shape="rect" />
<smtpad portHints={["pin4"]} pcbX="0.1997456mm" pcbY="-1.974977mm" width="0.1999996mm" height="0.850011mm" shape="rect" />
<smtpad portHints={["pin3"]} pcbX="-0.2000504mm" pcbY="-1.974977mm" width="0.1999996mm" height="0.850011mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="-0.6001004mm" pcbY="-1.974977mm" width="0.1999996mm" height="0.850011mm" shape="rect" />
<smtpad portHints={["pin1"]} pcbX="-1.0001504mm" pcbY="-1.974977mm" width="0.1999996mm" height="0.850011mm" shape="rect" />
<smtpad portHints={["pin13"]} points={[{x: "-1.651mm", y: "1.2699492mm"}, {x: "1.651mm", y: "1.2699492mm"}, {x: "1.651mm", y: "1.0159492mm"}, {x: "1.016mm", y: "1.0159492mm"}, {x: "1.016mm", y: "-1.0160508mm"}, {x: "1.651mm", y: "-1.0160508mm"}, {x: "1.651mm", y: "-1.2700508mm"}, {x: "-1.651mm", y: "-1.2700508mm"}, {x: "-1.651mm", y: "-1.0160508mm"}, {x: "-1.016mm", y: "-1.0160508mm"}, {x: "-1.016mm", y: "1.0159492mm"}, {x: "-1.651mm", y: "1.0159492mm"}]} shape="polygon" />
<silkscreenpath route={[{"x":-1.279296400000021,"y":2.2855681999999433},{"x":-1.3974318000000494,"y":2.2855681999999433}]} />
<silkscreenpath route={[{"x":1.6510000000000673,"y":1.4041120000000546},{"x":1.6505935999998655,"y":2.2855681999999433},{"x":1.2790170000000671,"y":2.2855681999999433}]} />
<silkscreenpath route={[{"x":1.6505681999999524,"y":-0.8208264000001009},{"x":1.6505681999999524,"y":0.8208518000001277}]} />
<silkscreenpath route={[{"x":1.2790423999999803,"y":-2.2864318000000594},{"x":1.5235681999999997,"y":-2.2864318000000594},{"x":1.6505681999999524,"y":-2.2864318000000594},{"x":1.6505681999999524,"y":-1.404111999999941}]} />
<silkscreenpath route={[{"x":-1.6514318000000685,"y":-1.404111999999941},{"x":-1.6514318000000685,"y":-1.7784317999999075},{"x":-1.6514318000000685,"y":-2.0324318000000403},{"x":-1.3974318000000494,"y":-2.2864318000000594},{"x":-1.279296400000021,"y":-2.2864318000000594}]} />
<silkscreenpath route={[{"x":-1.6514318000000685,"y":0.8208518000001277},{"x":-1.6514318000000685,"y":-0.8208264000001009}]} />
<silkscreenpath route={[{"x":-1.279296400000021,"y":2.2855681999999433},{"x":-1.6514318000000685,"y":2.2855681999999433},{"x":-1.6514318000000685,"y":1.4041374000000815}]} />
<silkscreencircle pcbX="-0.9899904mm" pcbY="-2.689987mm" radius="0.078994mm" />
<silkscreentext text="{NAME}" pcbX="-0.0004064mm" pcbY="3.412619mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-1.9014064000000417,"y":2.6626189999999497},{"x":1.9005935999998655,"y":2.6626189999999497},{"x":1.9005935999998655,"y":-3.0189809999999397},{"x":-1.9014064000000417,"y":-3.0189809999999397},{"x":-1.9014064000000417,"y":2.6626189999999497}]} />
      </footprint>}
      cadModel={{
        objUrl: objPath,
        stepUrl: stepPath,
        pcbRotationOffset: 0,
        modelOriginPosition: { x: -0.000012700000070253736, y: 0.00006349999989652133, z: 0 },
      }}
      {...props}
    />
  )
}