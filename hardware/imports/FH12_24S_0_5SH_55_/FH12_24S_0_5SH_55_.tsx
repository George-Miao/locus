import objPath from "./FH12_24S_0_5SH_55_.obj";
import stepPath from "./FH12_24S_0_5SH_55_.step";
import type { ChipProps } from "@tscircuit/props";

// J5 mates the bare Good Display GDEY0213B74, not a Waveshare carrier board.
// Panel Rev1, 2021-03-17, pp7-9 and p29: 24 contacts at 0.5mm pitch;
// stiffened tail thickness 0.30 +/-0.03mm. Pin1 and pin4 are separate NCs.
// Hirose drawing 0000987484 / EDC3-150229-11, sheet1, and FH12 catalog:
// FH12-24S-0.5SH(55) is bottom-contact, horizontal-insertion, front-flip ZIF,
// 0.3mm FPC/FFC, 50V AC/DC, 0.5A/contact, 20 mating cycles, gold contacts.
// Manufacturer top view has contact1 at left with the solder row above the
// opening. This imported footprint is rotated 180 degrees: contact1 is at
// +X on the -Y solder row, opposite contact24 at -X; do not mirror it.
// At insertion the exposed FPC conductors must face the PCB. Panel drawing
// p7 shows pin1 and pin24 at opposite tail edges; verify the actual marked
// tail, stiffener and required fold in the enclosure before mating/powering.
// Drawing agreement is not physical assembly/fit/strain-relief validation.

const pinLabels = {
  pin1: ["NC1"],
  pin2: ["GDR"],
  pin3: ["RESE"],
  pin4: ["NC4"],
  pin5: ["VSH2"],
  pin6: ["TSCL"],
  pin7: ["TSDA"],
  pin8: ["BS1"],
  pin9: ["BUSY"],
  pin10: ["RST"],
  pin11: ["D_C"],
  pin12: ["CS"],
  pin13: ["SCLK"],
  pin14: ["SDI"],
  pin15: ["VDDIO"],
  pin16: ["VCI"],
  pin17: ["VSS"],
  pin18: ["VDD"],
  pin19: ["VPP"],
  pin20: ["VSH1"],
  pin21: ["VGH"],
  pin22: ["VSL"],
  pin23: ["VGL"],
  pin24: ["VCOM"],
  pin25: ["MOUNT1"],
  pin26: ["MOUNT2"],
} as const;

export const FH12_24S_0_5SH_55_ = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      schWidth={2.1}
      schHeight={6.4}
      schPinArrangement={{
        leftSide: [
          1, 2, 3, 4, 5, 6, 7, 9, 10, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21,
          22, 23, 24,
        ],
        rightSide: [8, 17, 25, 26],
      }}
      schPinStyle={Object.fromEntries(
        Array.from({ length: 24 }, (_, index) => [
          `pin${index + 1}`,
          { marginBottom: 0.04 },
        ]),
      )}
      supplierPartNumbers={{
        jlcpcb: ["C202112"],
      }}
      manufacturerPartNumber="FH12-24S-0.5SH(55)"
      datasheetUrl="https://www.hirose.com/en/product/p/CL0586-0521-0-55"
      footprint={
        <footprint>
          <smtpad
            portHints={["pin12"]}
            pcbX="0.249936mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin13"]}
            pcbX="-0.249936mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin14"]}
            pcbX="-0.750062mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin15"]}
            pcbX="-1.249934mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin16"]}
            pcbX="-1.75006mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin17"]}
            pcbX="-2.249932mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin18"]}
            pcbX="-2.750058mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin19"]}
            pcbX="-3.24993mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin20"]}
            pcbX="-3.750056mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin21"]}
            pcbX="-4.249928mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin22"]}
            pcbX="-4.750054mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin23"]}
            pcbX="-5.249926mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin24"]}
            pcbX="-5.750052mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin25"]}
            pcbX="7.795514mm"
            pcbY="1.36276715mm"
            width="1.5999968mm"
            height="2.2999954mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin26"]}
            pcbX="-7.795514mm"
            pcbY="1.36276715mm"
            width="1.5999968mm"
            height="2.2999954mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin11"]}
            pcbX="0.750316mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin10"]}
            pcbX="1.250442mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin9"]}
            pcbX="1.750568mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin8"]}
            pcbX="2.25044mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin7"]}
            pcbX="2.750312mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin6"]}
            pcbX="3.250184mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin5"]}
            pcbX="3.750564mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin4"]}
            pcbX="4.250182mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin3"]}
            pcbX="4.750308mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin2"]}
            pcbX="5.250434mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin1"]}
            pcbX="5.75056mm"
            pcbY="-1.81276625mm"
            width="0.2800096mm"
            height="1.3999972mm"
            shape="rect"
          />
          <silkscreenpath
            route={[
              { x: -7.550073800000007, y: 2.762764350000012 },
              { x: -7.550073800000007, y: 4.362761149999997 },
            ]}
          />
          <silkscreenpath
            route={[
              { x: -7.550073800000007, y: 4.412773750000014 },
              { x: 7.549921400000002, y: 4.412773750000014 },
              { x: 7.549921400000002, y: 2.762764350000012 },
            ]}
          />
          <silkscreenpath
            route={[
              { x: 7.549921400000002, y: -0.03723004999999091 },
              { x: 7.549921400000002, y: -1.2372276499999941 },
              { x: 6.121704799999989, y: -1.2372276499999941 },
            ]}
          />
          <silkscreenpath
            route={[
              { x: -6.121196800000007, y: -1.2372276499999941 },
              { x: -7.550073800000007, y: -1.2372276499999941 },
              { x: -7.550073800000007, y: -0.03723004999999091 },
            ]}
          />
          <silkscreenpath
            route={[
              { x: 5.8501026, y: -0.31414085000000114 },
              { x: 5.450052599999992, y: 0.0859091500000062 },
              { x: 6.2498985999999945, y: 0.0859091500000062 },
              { x: 5.8501026, y: -0.31414085000000114 },
            ]}
          />
          <silkscreenpath
            route={[
              { x: 6.499072600000005, y: -1.6882808499999982 },
              { x: 6.375884219950663, y: -1.563192321495336 },
              { x: 6.500342599999996, y: -1.4393673297605005 },
              { x: 6.624800980049315, y: -1.563192321495336 },
              { x: 6.501612599999987, y: -1.6882808499999982 },
            ]}
          />
          <silkscreentext
            text="{NAME}"
            pcbX="0.009906mm"
            pcbY="5.41734575mm"
            anchorAlignment="center"
            fontSize="1mm"
          />
          <courtyardoutline
            outline={[
              { x: -8.837994000000009, y: 4.6673457499999955 },
              { x: 8.857805999999997, y: 4.6673457499999955 },
              { x: 8.857805999999997, y: -2.7668542499999944 },
              { x: -8.837994000000009, y: -2.7668542499999944 },
              { x: -8.837994000000009, y: 4.6673457499999955 },
            ]}
          />
        </footprint>
      }
      cadModel={{
        objUrl: objPath,
        stepUrl: stepPath,
        pcbRotationOffset: 180,
        modelOriginPosition: {
          x: -0.000012699999984988608,
          y: 1.3889803499999942,
          z: -0.05,
        },
      }}
      {...props}
    />
  );
};
