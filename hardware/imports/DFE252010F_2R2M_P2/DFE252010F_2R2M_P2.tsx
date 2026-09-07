import objPath from "./DFE252010F_2R2M_P2.obj";
import stepPath from "./DFE252010F_2R2M_P2.step";
import type { ChipProps } from "@tscircuit/props";

const pinLabels = {
  pin1: ["pin1"],
  pin2: ["pin2"],
} as const;

export const DFE252010F_2R2M_P2 = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      symbol={
        <symbol>
          <port
            name="pin2"
            pinNumber={2}
            aliases={["2"]}
            direction="right"
            schX={0.4}
            schY={0}
            schStemLength={0.08}
          />
          <port
            name="pin1"
            pinNumber={1}
            aliases={["1"]}
            direction="left"
            schX={-0.4}
            schY={0}
            schStemLength={0.08}
          />
          <schematicpath
            svgPath="M -0.32 0.0004 A 0.08 0.08 0 1 0 -0.16 -0.0004"
            strokeColor="#880000"
          />
          <schematicpath
            svgPath="M -0.16 0.0004 A 0.08 0.08 0 1 0 0 -0.0004"
            strokeColor="#880000"
          />
          <schematicpath
            svgPath="M 0.16 0.0004 A 0.08 0.08 0 1 0 0.32 -0.0004"
            strokeColor="#880000"
          />
          <schematicpath
            svgPath="M 0 0.0004 A 0.08 0.08 0 1 0 0.16 -0.0004"
            strokeColor="#880000"
          />
          <schematictext
            text="{NAME}"
            schX={-0.18}
            schY={0.22}
            fontSize={0.12}
          />
          <schematictext text="2.2uH" schX={-0.2} schY={-0.22} fontSize={0.1} />
        </symbol>
      }
      supplierPartNumbers={{
        jlcpcb: ["C488330"],
      }}
      manufacturerPartNumber="DFE252010F-2R2M=P2"
      footprint={
        <footprint>
          <smtpad
            portHints={["pin1"]}
            pcbX="-1mm"
            pcbY="0mm"
            width="0.8mm"
            height="2mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin2"]}
            pcbX="1mm"
            pcbY="0mm"
            width="0.8mm"
            height="2mm"
            shape="rect"
          />
          <silkscreenpath
            route={[
              { x: -1.35, y: 1.1 },
              { x: 1.35, y: 1.1 },
              { x: 1.35, y: -1.1 },
              { x: -1.35, y: -1.1 },
              { x: -1.35, y: 1.1 },
            ]}
          />
          <silkscreentext
            text="{NAME}"
            pcbX="0mm"
            pcbY="1.8mm"
            anchorAlignment="center"
            fontSize="0.7mm"
          />
          <courtyardoutline
            outline={[
              { x: -1.55, y: -1.3 },
              { x: 1.55, y: -1.3 },
              { x: 1.55, y: 1.3 },
              { x: -1.55, y: 1.3 },
              { x: -1.55, y: -1.3 },
            ]}
          />
        </footprint>
      }
      cadModel={{
        objUrl: objPath,
        stepUrl: stepPath,
        pcbRotationOffset: 0,
        modelOriginPosition: { x: 0.000012700000070253736, y: 0, z: 0 },
      }}
      {...props}
    />
  );
};
