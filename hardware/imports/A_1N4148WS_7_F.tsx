import type { DiodeProps } from "@tscircuit/props";

const pinLabels = {
  pin1: ["cathode", "neg"],
  pin2: ["anode", "pos"],
} as const;

// Physical pin1 is K, unlike the builtin diode's pin1=A artwork.
export const A_1N4148WS_7_F = (props: DiodeProps) => {
  const { name = "D1", ...restProps } = props;

  return (
    <diode
      name={name}
      pinLabels={pinLabels}
      symbol={
        <symbol>
          <port
            name="cathode"
            pinNumber={1}
            aliases={["neg"]}
            direction="left"
            schX={-1.3}
            schY={0}
            schStemLength={0}
          />
          <port
            name="anode"
            pinNumber={2}
            aliases={["pos"]}
            direction="right"
            schX={1.3}
            schY={0}
            schStemLength={0}
          />
          <schematicpath
            points={[
              { x: -1.3, y: 0 },
              { x: -0.18, y: 0 },
            ]}
            strokeColor="#880000"
          />
          <schematicpath
            points={[
              { x: 0.18, y: 0 },
              { x: 1.3, y: 0 },
            ]}
            strokeColor="#880000"
          />
          <schematictext text="1 K" schX={-0.85} schY={0.2} fontSize={0.14} />
          <schematictext text="2 A" schX={0.85} schY={0.2} fontSize={0.14} />
          <schematicpath
            points={[
              { x: -0.18, y: -0.22 },
              { x: -0.18, y: 0.22 },
            ]}
            strokeColor="#880000"
          />
          <schematicpath
            points={[
              { x: 0.18, y: -0.22 },
              { x: -0.18, y: 0 },
              { x: 0.18, y: 0.22 },
              { x: 0.18, y: -0.22 },
            ]}
            strokeColor="#880000"
          />
          <schematictext text={name} schX={0} schY={0.5} fontSize={0.18} />
          <schematictext
            text="1N4148WS-7-F"
            schX={0}
            schY={-0.5}
            fontSize={0.16}
          />
        </symbol>
      }
      supplierPartNumbers={{
        jlcpcb: ["C60580"],
      }}
      manufacturerPartNumber="1N4148WS-7-F"
      footprint="smdpads2_p2.3449mm_pw1mm_ph0.7mm_cyw3.8528mm_cyh2.1002mm"
      cadModel={{
        objUrl:
          "https://modelcdn.tscircuit.com/easyeda_models/assets/C60580.obj?uuid=7459fe65e23146c0a8d836e46a0add72",
        stepUrl:
          "https://modelcdn.tscircuit.com/easyeda_models/assets/C60580.step?uuid=7459fe65e23146c0a8d836e46a0add72",
        pcbRotationOffset: 0,
        modelOriginPosition: { x: 0, y: 0.00011430000006384944, z: 0 },
      }}
      {...restProps}
    />
  );
};
