import type { ChipProps } from "@tscircuit/props";

const pinLabels = {
  pin1: ["B"],
  pin2: ["E"],
  pin3: ["C"],
} as const;

export const MMBT3904LT1G = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      symbol={
        <symbol>
          <port
            name="pin1"
            pinNumber={1}
            aliases={["B"]}
            direction="left"
            schX={-0.8}
            schY={0}
            schStemLength={0}
          />
          <port
            name="pin3"
            pinNumber={3}
            aliases={["C"]}
            direction="up"
            schX={0.2}
            schY={0.9}
            schStemLength={0}
          />
          <port
            name="pin2"
            pinNumber={2}
            aliases={["E"]}
            direction="down"
            schX={0.2}
            schY={-0.9}
            schStemLength={0}
          />
          <schematicpath
            points={[
              { x: -0.8, y: 0 },
              { x: 0, y: 0 },
            ]}
            strokeColor="#880000"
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
          <schematictext text="1 B" schX={-0.6} schY={0.2} fontSize={0.14} />
          <schematictext
            text="3 C"
            schX={0.4}
            schY={0.65}
            anchor="left"
            fontSize={0.14}
          />
          <schematictext
            text="2 E"
            schX={0.4}
            schY={-0.65}
            anchor="left"
            fontSize={0.14}
          />
          <schematicpath
            points={[
              { x: 0.2, y: 0.2 },
              { x: 0, y: 0.06 },
            ]}
            strokeColor="#880000"
          />
          <schematicpath
            points={[
              { x: 0, y: -0.06 },
              { x: 0.2, y: -0.2 },
            ]}
            strokeColor="#880000"
          />
          <schematicpath
            points={[
              { x: 0, y: 0.18 },
              { x: 0, y: -0.18 },
            ]}
            strokeColor="#880000"
          />
          <schematicpath
            points={[
              { x: 0.2, y: -0.2 },
              { x: 0.14, y: -0.1 },
              { x: 0.08, y: -0.18 },
              { x: 0.2, y: -0.2 },
            ]}
            strokeColor="#880000"
            isFilled
            fillColor="#880000"
          />
          <schematictext
            text={props.name ?? ""}
            schX={0.7}
            schY={0.15}
            anchor="left"
            fontSize={0.18}
          />
          <schematictext
            text="MMBT3904LT1G"
            schX={0.7}
            schY={-0.15}
            anchor="left"
            fontSize={0.16}
          />
        </symbol>
      }
      supplierPartNumbers={{
        jlcpcb: ["C81464"],
      }}
      manufacturerPartNumber="MMBT3904LT1G"
      footprint="sot23w_p1.23mm_pw0.6mm_pl1.07mm_pin1location(rightside,bottom)"
      cadModel={{
        objUrl:
          "https://modelcdn.tscircuit.com/easyeda_models/assets/C81464.obj?uuid=cefd4596db214da394d9632b2b88f8f2",
        stepUrl:
          "https://modelcdn.tscircuit.com/easyeda_models/assets/C81464.step?uuid=cefd4596db214da394d9632b2b88f8f2",
        pcbRotationOffset: 90,
        modelOriginPosition: { x: 0.000012699999956566899, y: 0, z: 0 },
      }}
      {...props}
    />
  );
};
