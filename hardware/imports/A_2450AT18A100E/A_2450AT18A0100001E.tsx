import objPath from "./A_2450AT18A100E.obj";
import stepPath from "./A_2450AT18A100E.step";
import type { ChipProps } from "@tscircuit/props";

const pinLabels = {
  pin1: ["ANT"],
  pin2: ["NC"],
} as const;

// Johanson Doc36S0021A Rev4.0 (2024), pp1-3: 2400-2500 MHz, 50 ohm,
// 3 W CW maximum, -40 to +125 C. Corner mount with a 6.5 x 6.5 mm clearance.
// Pad 2 is soldered for mechanical stability but must remain electrically open.
export const A_2450AT18A0100001E = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      noConnect={["NC"]}
      pinAttributes={{ NC: { doNotConnect: true } }}
      datasheetUrl="https://www.johansontechnology.com/docs/3827/Antenna-2450AT18A0100001E-Rev4.0.pdf"
      symbol={
        <symbol>
          <schematicpath
            points={[
              { x: 0, y: 0 },
              { x: -0.2, y: 0.2 },
            ]}
            strokeColor="#8D2323"
          />
          <schematicpath
            points={[
              { x: 0.2, y: 0.2 },
              { x: 0, y: 0 },
            ]}
            strokeColor="#8D2323"
          />
          <schematicpath
            points={[
              { x: 0, y: 0 },
              { x: 0, y: -0.2 },
            ]}
            strokeColor="#8D2323"
          />
          <port
            name="pin1"
            pinNumber={1}
            aliases={["ANT"]}
            direction="down"
            schX={0}
            schY={-1}
            schStemLength={0}
          />
          <schematicpath
            points={[
              { x: 0, y: -0.2 },
              { x: 0, y: -1 },
            ]}
            strokeColor="#880000"
          />
          <schematictext
            text="1 ANT"
            schX={-0.15}
            schY={-0.65}
            anchor="right"
            fontSize={0.14}
          />
          <schematicpath
            points={[
              { x: 0, y: 0 },
              { x: 0, y: 0.3 },
            ]}
            strokeColor="#880000"
          />
          <port
            name="pin2"
            pinNumber={2}
            aliases={["NC"]}
            direction="up"
            schX={0}
            schY={0.9}
            schStemLength={0}
          />
          <schematicpath
            points={[
              { x: 0, y: 0.3 },
              { x: 0, y: 0.9 },
            ]}
            strokeColor="#880000"
          />
          <schematictext
            text="2 NC"
            schX={-0.15}
            schY={0.65}
            anchor="right"
            fontSize={0.14}
          />
          <schematictext
            text={props.name ?? ""}
            schX={0.4}
            schY={1.35}
            anchor="left"
            fontSize={0.18}
          />
          <schematictext
            text="2450AT18A0100001E"
            schX={0.4}
            schY={1.08}
            anchor="left"
            fontSize={0.14}
          />
        </symbol>
      }
      supplierPartNumbers={{
        jlcpcb: ["C89334"],
      }}
      manufacturerPartNumber="2450AT18A0100001E"
      footprint={
        <footprint>
          <smtpad
            portHints={["pin1"]}
            pcbX="-1.7mm"
            pcbY="0mm"
            width="0.8mm"
            height="1.6mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin2"]}
            pcbX="1.7mm"
            pcbY="0mm"
            width="0.8mm"
            height="1.6mm"
            shape="rect"
          />
          <silkscreenpath
            route={[
              { x: -0.7619999999998299, y: 0.2540000000000191 },
              { x: -0.7619999999998299, y: -0.2539999999999054 },
              { x: -0.2539999999999054, y: -0.2539999999999054 },
              { x: -0.2539999999999054, y: 0.2540000000000191 },
              { x: -0.7619999999998299, y: 0.2540000000000191 },
            ]}
          />
          <silkscreenpath
            route={[
              { x: -1.6759935999999698, y: 1.059967400000005 },
              { x: 1.6759936000000835, y: 1.0499852000000374 },
            ]}
          />
          <silkscreenpath
            route={[
              { x: 1.5240000000001146, y: -1.0500105999999505 },
              { x: -1.6759428000000298, y: -1.0499852000000374 },
            ]}
          />
          <silkscreentext
            text="{NAME}"
            pcbX="-0.000254mm"
            pcbY="2.0668mm"
            anchorAlignment="center"
            fontSize="1mm"
          />
          <fabricationnotepath
            route={[
              { x: -1.2597129999999197, y: 0.22793960000001334 },
              { x: -0.2838195999999016, y: 0.22793960000001334 },
              { x: -0.2838195999999016, y: -0.20652739999991354 },
              { x: -1.2599669999999605, y: -0.2116073999999344 },
              { x: -1.2597129999999197, y: -0.17978119999997944 },
              { x: -1.2597129999999197, y: 0.22793960000001334 },
            ]}
            strokeWidth="0.254mm"
          />
          <courtyardoutline
            outline={[
              { x: -2.3330539999998336, y: 1.3167999999999438 },
              { x: 2.3325459999999794, y: 1.3167999999999438 },
              { x: 2.3325459999999794, y: -1.291400000000067 },
              { x: -2.3330539999998336, y: -1.291400000000067 },
              { x: -2.3330539999998336, y: 1.3167999999999438 },
            ]}
          />
        </footprint>
      }
      cadModel={{
        objUrl: objPath,
        stepUrl: stepPath,
        pcbRotationOffset: 180,
        modelOriginPosition: { x: 0, y: 0, z: -0.65 },
      }}
      {...props}
    />
  );
};
