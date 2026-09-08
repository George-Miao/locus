import objPath from "./ABS07_32_768KHZ_9_T.obj";
import stepPath from "./ABS07_32_768KHZ_9_T.step";
import type { CrystalProps } from "@tscircuit/props";

type ImportedCrystalProps = Omit<CrystalProps, "frequency" | "pinVariant">;

// Abracon ABS07, revised 08-10-22, pp1,3-4: 32.768 kHz, CL=9 pF,
// +/-20 ppm at 25 C, -40 to +85 C, ESR <=70 kohm, drive <=0.5 uW.
// Two non-polar electrodes; manufacturer land pattern is 1.1 x 1.9 mm,
// with a 1.4 mm inner gap (2.5 mm center spacing).
export const ABS07_32_768KHZ_9_T = (props: ImportedCrystalProps) => {
  const { name = "X1", ...restProps } = props;

  return (
    <crystal
      name={name}
      frequency="32.768kHz"
      pinVariant="two_pin"
      datasheetUrl="https://abracon.com/Resonators/ABS07.pdf"
      symbol={
        <symbol>
          <port
            name="pin1"
            pinNumber={1}
            aliases={["pos", "left", "X1"]}
            direction="left"
            schX={-0.8}
            schY={0}
            schStemLength={0}
          />
          <port
            name="pin2"
            pinNumber={2}
            aliases={["neg", "right", "X2"]}
            direction="right"
            schX={0.8}
            schY={0}
            schStemLength={0}
          />
          <schematicpath
            points={[
              { x: -0.8, y: 0 },
              { x: -0.3, y: 0 },
            ]}
          />
          <schematicpath
            points={[
              { x: 0.3, y: 0 },
              { x: 0.8, y: 0 },
            ]}
          />
          <schematicpath
            points={[
              { x: -0.3, y: -0.3 },
              { x: -0.3, y: 0.3 },
            ]}
          />
          <schematicpath
            points={[
              { x: 0.3, y: -0.3 },
              { x: 0.3, y: 0.3 },
            ]}
          />
          <schematicrect schX={0} schY={0} width={0.3} height={0.45} />
          <schematictext text={name} schX={0} schY={0.55} fontSize={0.18} />
          <schematictext
            text="32.768 kHz / 9 pF"
            schX={0}
            schY={-0.55}
            fontSize={0.16}
          />
        </symbol>
      }
      supplierPartNumbers={{
        jlcpcb: ["C179635"],
      }}
      manufacturerPartNumber="ABS07-32.768KHZ-9-T"
      footprint={
        <footprint>
          <smtpad
            portHints={["pin2"]}
            pcbX="1.25mm"
            pcbY="0mm"
            width="1.1mm"
            height="1.9mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin1"]}
            pcbX="-1.25mm"
            pcbY="0mm"
            width="1.1mm"
            height="1.9mm"
            shape="rect"
          />
          <silkscreenpath
            route={[
              { x: -2.0285710000000563, y: -1.078484000000003 },
              { x: -2.0285710000000563, y: 1.0787379999999303 },
              { x: 2.0286217999999963, y: 1.0787379999999303 },
              { x: 2.0286217999999963, y: -1.078484000000003 },
              { x: -2.0285710000000563, y: -1.078484000000003 },
            ]}
          />
          <silkscreentext
            text="{NAME}"
            pcbX="0.003429mm"
            pcbY="2.080516mm"
            anchorAlignment="center"
            fontSize="1mm"
          />
          <courtyardoutline
            outline={[
              { x: -2.2785710000000563, y: 1.3305159999999887 },
              { x: 2.285429000000022, y: 1.3305159999999887 },
              { x: 2.285429000000022, y: -1.328484000000003 },
              { x: -2.2785710000000563, y: -1.328484000000003 },
              { x: -2.2785710000000563, y: 1.3305159999999887 },
            ]}
          />
        </footprint>
      }
      cadModel={{
        objUrl: objPath,
        stepUrl: stepPath,
        pcbRotationOffset: 0,
        modelOriginPosition: {
          x: -0.000025400000026820635,
          y: -0.00013969999997698324,
          z: -0.01,
        },
      }}
      {...restProps}
    />
  );
};
