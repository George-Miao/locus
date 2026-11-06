import objPath from "./TPS63900DSKR.obj"
import stepPath from "./TPS63900DSKR.step"
import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["EN"],
  pin2: ["SEL"],
  pin3: ["CFG1"],
  pin4: ["CFG2"],
  pin5: ["CFG3"],
  pin6: ["VOUT"],
  pin7: ["LX2"],
  pin8: ["GND"],
  pin9: ["LX1"],
  pin10: ["VIN"],
  pin11: ["EP"]
} as const

const pinAttributes = {
  pin8: {requiresGround: true},
  pin10: {requiresPower: true}
} as const

export const TPS63900DSKR = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      pinAttributes={pinAttributes}
      supplierPartNumbers={{
  "jlcpcb": [
    "C1518762"
  ]
}}
      manufacturerPartNumber="TPS63900DSKR"
      footprint={<footprint>
        <smtpad portHints={["pin1"]} pcbX="-1.157605mm" pcbY="0.999998mm" width="0.6649974mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin2"]} pcbX="-1.157605mm" pcbY="0.499872mm" width="0.6649974mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin3"]} pcbX="-1.157605mm" pcbY="0mm" width="0.6649974mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin4"]} pcbX="-1.157605mm" pcbY="-0.500126mm" width="0.6649974mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin5"]} pcbX="-1.157605mm" pcbY="-0.999998mm" width="0.6649974mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin10"]} pcbX="1.157605mm" pcbY="0.999998mm" width="0.6649974mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin9"]} pcbX="1.157605mm" pcbY="0.499872mm" width="0.6649974mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin8"]} pcbX="1.157605mm" pcbY="0mm" width="0.6649974mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin7"]} pcbX="1.157605mm" pcbY="-0.500126mm" width="0.6649974mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin6"]} pcbX="1.157605mm" pcbY="-0.999998mm" width="0.6649974mm" height="0.2800096mm" shape="rect" />
<smtpad portHints={["pin11"]} pcbX="0.000127mm" pcbY="0mm" width="1.1999976mm" height="1.999996mm" shape="rect" />
<silkscreenpath route={[{"x":-1.3261847999999645,"y":1.3261085999999978},{"x":1.3261847999999645,"y":1.3261085999999978}]} />
<silkscreenpath route={[{"x":1.3261847999999645,"y":-1.3262609999999313},{"x":-1.3261847999999645,"y":-1.3262609999999313}]} />
<silkscreencircle pcbX="-1.789811mm" pcbY="0.999998mm" radius="0.100076mm" />
<silkscreentext text="{NAME}" pcbX="-0.212725mm" pcbY="2.317498mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-2.1518249999998034,"y":1.5674980000000005},{"x":1.7263750000001892,"y":1.5674980000000005},{"x":1.7263750000001892,"y":-1.574102000000039},{"x":-2.1518249999998034,"y":-1.574102000000039},{"x":-2.1518249999998034,"y":1.5674980000000005}]} />
      </footprint>}
      cadModel={{
        objUrl: objPath,
        stepUrl: stepPath,
        pcbRotationOffset: 0,
        modelOriginPosition: { x: -0.000012700000070253736, y: 0.00006350000001020817, z: -0.02 },
      }}
      {...props}
    />
  )
}