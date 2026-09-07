import objPath from "./BQ25628RYKR.obj"
import stepPath from "./BQ25628RYKR.step"
import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["BTST"],
  pin2: ["REGN"],
  pin3: ["PMID_GD"],
  pin4: ["ILIM"],
  pin5: ["TS_BIAS"],
  pin6: ["TS"],
  pin7: ["N_QON"],
  pin8: ["BAT"],
  pin9: ["SYS"],
  pin10: ["STAT"],
  pin11: ["N_INT"],
  pin12: ["SDA"],
  pin13: ["SCL"],
  pin14: ["N_CE"],
  pin15: ["GND"],
  pin16: ["SW"],
  pin17: ["PMID"],
  pin18: ["VBUS"]
} as const

const pinAttributes = {
  pin15: {requiresGround: true}
} as const

export const BQ25628RYKR = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      pinAttributes={pinAttributes}
      supplierPartNumbers={{
  "jlcpcb": [
    "C6055599"
  ]
}}
      manufacturerPartNumber="BQ25628RYKR"
      footprint={<footprint>
        <smtpad portHints={["pin2"]} pcbX="-1.403604mm" pcbY="0.39291895mm" width="0.795401mm" height="0.2240026mm" shape="rect" />
<smtpad portHints={["pin3"]} pcbX="-1.403604mm" pcbY="-0.00713105mm" width="0.795401mm" height="0.2240026mm" shape="rect" />
<smtpad portHints={["pin4"]} pcbX="-1.403604mm" pcbY="-0.40692705mm" width="0.795401mm" height="0.2240026mm" shape="rect" />
<smtpad portHints={["pin6"]} pcbX="-0.625094mm" pcbY="-1.15368705mm" width="0.2240026mm" height="0.795401mm" shape="rect" />
<smtpad portHints={["pin7"]} pcbX="-0.225044mm" pcbY="-1.15368705mm" width="0.2240026mm" height="0.795401mm" shape="rect" />
<smtpad portHints={["pin8"]} pcbX="0.175006mm" pcbY="-0.97588705mm" width="0.2240026mm" height="1.1500104mm" shape="rect" />
<smtpad portHints={["pin9"]} pcbX="0.575056mm" pcbY="-0.97588705mm" width="0.2240026mm" height="1.1500104mm" shape="rect" />
<smtpad portHints={["pin11"]} pcbX="1.403604mm" pcbY="-0.40692705mm" width="0.795401mm" height="0.2240026mm" shape="rect" />
<smtpad portHints={["pin12"]} pcbX="1.403604mm" pcbY="-0.00713105mm" width="0.795401mm" height="0.2240026mm" shape="rect" />
<smtpad portHints={["pin13"]} pcbX="1.403604mm" pcbY="0.39291895mm" width="0.795401mm" height="0.2240026mm" shape="rect" />
<smtpad portHints={["pin15"]} pcbX="0.575056mm" pcbY="0.97610295mm" width="0.2240026mm" height="1.1500104mm" shape="rect" />
<smtpad portHints={["pin16"]} pcbX="0.175006mm" pcbY="0.97635695mm" width="0.2240026mm" height="1.1500104mm" shape="rect" />
<smtpad portHints={["pin17"]} pcbX="-0.225044mm" pcbY="0.97635695mm" width="0.2240026mm" height="1.1500104mm" shape="rect" />
<smtpad portHints={["pin18"]} pcbX="-0.625094mm" pcbY="1.15364895mm" width="0.2240026mm" height="0.795401mm" shape="rect" />
<smtpad portHints={["pin1"]} points={[{x: "-1.8012918mm", y: "0.73805415mm"}, {x: "-1.8012918mm", y: "0.96203135mm"}, {x: "-1.1369802mm", y: "0.96203135mm"}, {x: "-1.1369802mm", y: "1.55138755mm"}, {x: "-0.913003mm", y: "1.55138755mm"}, {x: "-0.913003mm", y: "0.75601195mm"}, {x: "-0.9125966mm", y: "0.73907015mm"}, {x: "-1.0059162mm", y: "0.73805415mm"}]} shape="polygon" />
<smtpad portHints={["pin5"]} points={[{x: "-1.8012918mm", y: "-0.73801605mm"}, {x: "-1.8012918mm", y: "-0.96199325mm"}, {x: "-1.1369802mm", y: "-0.96199325mm"}, {x: "-1.1369802mm", y: "-1.55134945mm"}, {x: "-0.913003mm", y: "-1.55134945mm"}, {x: "-0.913003mm", y: "-0.75597385mm"}, {x: "-0.9125966mm", y: "-0.73903205mm"}, {x: "-1.0059162mm", y: "-0.73801605mm"}]} shape="polygon" />
<smtpad portHints={["pin14"]} points={[{x: "1.8012918mm", y: "0.72398255mm"}, {x: "1.8012918mm", y: "0.94795975mm"}, {x: "1.1369802mm", y: "0.94795975mm"}, {x: "1.1369802mm", y: "1.53731595mm"}, {x: "0.913003mm", y: "1.53731595mm"}, {x: "0.913003mm", y: "0.74194035mm"}, {x: "0.9125966mm", y: "0.72499855mm"}, {x: "1.0059162mm", y: "0.72398255mm"}]} shape="polygon" />
<smtpad portHints={["pin10"]} points={[{x: "1.8012918mm", y: "-0.73804145mm"}, {x: "1.8012918mm", y: "-0.96201865mm"}, {x: "1.1369802mm", y: "-0.96201865mm"}, {x: "1.1369802mm", y: "-1.55137485mm"}, {x: "0.913003mm", y: "-1.55137485mm"}, {x: "0.913003mm", y: "-0.75599925mm"}, {x: "0.9125966mm", y: "-0.73905745mm"}, {x: "1.0059162mm", y: "-0.73804145mm"}]} shape="polygon" />
<silkscreenpath route={[{"x":-1.4999969999999934,"y":1.1661711499999967},{"x":-1.4999969999999934,"y":1.300003750000002}]} />
<silkscreenpath route={[{"x":-1.3411199999999894,"y":-1.2999910500000027},{"x":-1.4999969999999934,"y":-1.2999910500000027},{"x":-1.4999969999999934,"y":-1.1661330499999991}]} />
<silkscreenpath route={[{"x":1.4999970000000076,"y":-1.1661584500000117},{"x":1.4999970000000076,"y":-1.2999910500000027},{"x":1.3411199999999894,"y":-1.2999910500000027}]} />
<silkscreenpath route={[{"x":1.3411199999999894,"y":1.300003750000002},{"x":1.4999970000000076,"y":1.300003750000002},{"x":1.4999970000000076,"y":1.1520995499999884}]} />
<silkscreenpath route={[{"x":-1.4999969999999934,"y":1.300003750000002},{"x":-1.3411199999999894,"y":1.300003750000002}]} />
<silkscreencircle pcbX="-2.061972mm" pcbY="1.10792895mm" radius="0.100076mm" />
<silkscreentext text="{NAME}" pcbX="-0.1778mm" pcbY="2.54506295mm" anchorAlignment="center" fontSize="1mm" />
<courtyardoutline outline={[{"x":-2.409000000000006,"y":1.795062950000002},{"x":2.0533999999999963,"y":1.795062950000002},{"x":2.0533999999999963,"y":-1.8037370499999952},{"x":-2.409000000000006,"y":-1.8037370499999952},{"x":-2.409000000000006,"y":1.795062950000002}]} />
      </footprint>}
      cadModel={{
        objUrl: objPath,
        stepUrl: stepPath,
        pcbRotationOffset: 0,
        modelOriginPosition: { x: 0.000012699999999199463, y: -0.000006350000006705159, z: -0.02 },
      }}
      {...props}
    />
  )
}