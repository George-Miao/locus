import type { ChipProps } from "@tscircuit/props";

const pinLabels = {
  pin1: ["C"],
  pin2: ["A"],
} as const;

export const ESDA7P60_1U1M = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      symbol={
        <symbol>
          <port
            name="pin2"
            pinNumber={2}
            aliases={["A"]}
            direction="right"
            schX={0.9}
            schY={0}
            schStemLength={0}
          />
          <port
            name="pin1"
            pinNumber={1}
            aliases={["C"]}
            direction="left"
            schX={-0.9}
            schY={0}
            schStemLength={0}
          />
          <schematicpath
            points={[
              { x: -0.9, y: 0 },
              { x: -0.1, y: 0 },
            ]}
            strokeColor="#880000"
          />
          <schematicpath
            points={[
              { x: 0.1, y: 0 },
              { x: 0.9, y: 0 },
            ]}
            strokeColor="#880000"
          />
          <schematictext text="1 C" schX={-0.65} schY={0.2} fontSize={0.14} />
          <schematictext text="2 A" schX={0.65} schY={0.2} fontSize={0.14} />
          <schematicpath
            points={[
              { x: -0.18, y: 0.18 },
              { x: -0.1, y: 0.1 },
              { x: -0.1, y: -0.1 },
              { x: -0.02, y: -0.18 },
            ]}
            strokeColor="#880000"
          />
          <schematicpath
            svgPath="M 0.1 -0.12 L -0.1 0 L 0.1 0.14 Z"
            strokeColor="#880000"
          />
          <schematictext
            text={props.name ?? ""}
            schX={0}
            schY={0.45}
            fontSize={0.18}
          />
          <schematictext
            text="ESDA7P60-1U1M"
            schX={0}
            schY={-0.45}
            fontSize={0.16}
          />
        </symbol>
      }
      supplierPartNumbers={{
        jlcpcb: ["C1975146"],
      }}
      manufacturerPartNumber="ESDA7P60-1U1M"
      footprint="smdpads2_p1.1001mm_pw0.4mm_ph1mm"
      cadModel={{
        objUrl:
          "https://modelcdn.tscircuit.com/easyeda_models/assets/C1975146.obj?uuid=afcd1d2abf494e62b2d1d2858f6a5add",
        stepUrl:
          "https://modelcdn.tscircuit.com/easyeda_models/assets/C1975146.step?uuid=afcd1d2abf494e62b2d1d2858f6a5add",
        pcbRotationOffset: 180,
        modelOriginPosition: { x: 0, y: 0, z: -0.01 },
      }}
      {...props}
    />
  );
};
