import type { ChipProps } from "@tscircuit/props";

const pinLabels = {
  pin1: ["G"],
  pin2: ["S"],
  pin3: ["D"],
} as const;

export const AO3401A = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      symbol={
        <symbol>
          <schematicpath
            points={[
              { x: 0.2, y: 0 },
              { x: 0.08, y: 0.04 },
              { x: 0.08, y: -0.04 },
              { x: 0.2, y: 0 },
            ]}
            strokeColor="#880000"
            isFilled
            fillColor="#880000"
          />
          <schematicpath
            points={[
              { x: 0.4, y: -0.04 },
              { x: 0.46, y: 0.06 },
              { x: 0.34, y: 0.06 },
              { x: 0.4, y: -0.04 },
            ]}
            strokeColor="#880000"
            isFilled
            fillColor="#880000"
          />
          <schematicpath
            points={[
              { x: 0.2, y: -0.2 },
              { x: 0.4, y: -0.2 },
              { x: 0.4, y: -0.04 },
            ]}
            strokeColor="#880000"
          />
          <schematicpath
            points={[
              { x: 0.2, y: 0.14 },
              { x: 0.2, y: 0.2 },
              { x: 0.4, y: 0.2 },
              { x: 0.4, y: 0.06 },
            ]}
            strokeColor="#880000"
          />
          <schematicpath
            points={[
              { x: 0.2, y: 0.14 },
              { x: 0, y: 0.14 },
            ]}
            strokeColor="#880000"
          />
          <schematicpath
            points={[
              { x: 0, y: 0 },
              { x: 0.2, y: 0 },
              { x: 0.2, y: -0.2 },
            ]}
            strokeColor="#880000"
          />
          <schematicpath
            points={[
              { x: 0.2, y: -0.14 },
              { x: 0, y: -0.14 },
            ]}
            strokeColor="#880000"
          />
          <schematicpath
            points={[
              { x: -0.04, y: 0.18 },
              { x: -0.04, y: -0.18 },
            ]}
            strokeColor="#880000"
          />
          <schematicpath
            points={[
              { x: 0, y: 0.1 },
              { x: 0, y: 0.18 },
            ]}
            strokeColor="#880000"
          />
          <schematicpath
            points={[
              { x: 0, y: -0.04 },
              { x: 0, y: 0.04 },
            ]}
            strokeColor="#880000"
          />
          <schematicpath
            points={[
              { x: 0, y: -0.18 },
              { x: 0, y: -0.1 },
            ]}
            strokeColor="#880000"
          />
          <schematicpath
            points={[
              { x: -0.2, y: 0 },
              { x: -0.04, y: 0 },
            ]}
            strokeColor="#880000"
          />
          <schematicpath
            points={[
              { x: 0.46, y: -0.04 },
              { x: 0.44, y: -0.04 },
              { x: 0.36, y: -0.04 },
              { x: 0.34, y: -0.04 },
            ]}
            strokeColor="#880000"
          />
          <port
            name="pin3"
            pinNumber={3}
            aliases={["D"]}
            direction="up"
            schX={0.2}
            schY={0.9}
            schStemLength={0}
          />
          <port
            name="pin1"
            pinNumber={1}
            aliases={["G"]}
            direction="left"
            schX={-0.8}
            schY={0}
            schStemLength={0}
          />
          <port
            name="pin2"
            pinNumber={2}
            aliases={["S"]}
            direction="down"
            schX={0.2}
            schY={-0.9}
            schStemLength={0}
          />
          <schematicpath
            points={[
              { x: 0.2, y: 0.2 },
              { x: 0.2, y: 0.9 },
            ]}
            strokeColor="#880000"
          />
          <schematicpath
            points={[
              { x: 0.2, y: -0.2 },
              { x: 0.2, y: -0.9 },
            ]}
            strokeColor="#880000"
          />
          <schematicpath
            points={[
              { x: -0.8, y: 0 },
              { x: -0.2, y: 0 },
            ]}
            strokeColor="#880000"
          />
          <schematictext text="1 G" schX={-0.6} schY={0.2} fontSize={0.14} />
          <schematictext
            text="3 D"
            schX={0.4}
            schY={0.65}
            anchor="left"
            fontSize={0.14}
          />
          <schematictext
            text="2 S"
            schX={0.4}
            schY={-0.65}
            anchor="left"
            fontSize={0.14}
          />
          <schematictext
            text={props.name ?? ""}
            schX={0.7}
            schY={0.15}
            anchor="left"
            fontSize={0.18}
          />
          <schematictext
            text="AO3401A"
            schX={0.7}
            schY={-0.15}
            anchor="left"
            fontSize={0.16}
          />
        </symbol>
      }
      supplierPartNumbers={{
        jlcpcb: ["C15127"],
      }}
      manufacturerPartNumber="AO3401A"
      footprint="sot23w_p1.15mm_pw0.8mm_pin1location(rightside,bottom)"
      cadModel={{
        objUrl:
          "https://modelcdn.tscircuit.com/easyeda_models/assets/C15127.obj?uuid=d777607a152f4f3aac9bb0d0c14ed6fd",
        stepUrl:
          "https://modelcdn.tscircuit.com/easyeda_models/assets/C15127.step?uuid=d777607a152f4f3aac9bb0d0c14ed6fd",
        pcbRotationOffset: 180,
        modelOriginPosition: {
          x: 0.00003809999999759839,
          y: -0.00003810000001180924,
          z: 0.050795,
        },
      }}
      {...props}
    />
  );
};
