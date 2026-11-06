import objPath from "./DFE252010F_2R2M_P2.obj";
import stepPath from "./DFE252010F_2R2M_P2.step";
import type { InductorProps } from "@tscircuit/props";

export const DFE252010F_2R2M_P2 = (
  props: Omit<InductorProps, "inductance">,
) => {
  return (
    <inductor
      inductance="2.2uH"
      maxCurrentRating="2.3A"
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
            ]}
          />
          <silkscreenpath
            route={[
              { x: 1.35, y: -1.1 },
              { x: -1.35, y: -1.1 },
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
