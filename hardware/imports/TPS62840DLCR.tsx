import type { ChipProps } from "@tscircuit/props"

const pinLabels = {
  pin1: ["GND"],
  pin2: ["VIN"],
  pin3: ["MODE"],
  pin4: ["EN"],
  pin5: ["VSET"],
  pin6: ["STOP"],
  pin7: ["SW"],
  pin8: ["VOS"]
} as const

const pinAttributes = {
  pin1: {requiresGround: true},
  pin2: {requiresPower: true}
} as const

export const TPS62840DLCR = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      pinAttributes={pinAttributes}
      supplierPartNumbers={{
  "jlcpcb": [
    "C2071859"
  ]
}}
      manufacturerPartNumber="TPS62840DLCR"
      footprint="dfn8_p0.5001mm_w1.9003mm_pw0.25mm_pl0.55mm_pin1location(leftside,bottom)"
      cadModel={{
        objUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C2071859.obj?uuid=2a9c0ec790e848cea22868c54671a1cb",
        stepUrl: "https://modelcdn.tscircuit.com/easyeda_models/assets/C2071859.step?uuid=2a9c0ec790e848cea22868c54671a1cb",
        pcbRotationOffset: 270,
        modelOriginPosition: { x: 0, y: 0, z: 0 },
      }}
      {...props}
    />
  )
}