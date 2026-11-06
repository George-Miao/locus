import objPath from "./nPM1300_QEAA_R7.obj";
import stepPath from "./nPM1300_QEAA_R7.step";
import type { ChipProps } from "@tscircuit/props";

const pinLabels = {
  pin1: ["VOUT1"],
  pin2: ["PVSS1"],
  pin3: ["SW1"],
  pin4: ["PVDD"],
  pin5: ["SW2"],
  pin6: ["PVSS2"],
  pin7: ["GPIO0"],
  pin8: ["GPIO1"],
  pin9: ["GPIO2"],
  pin10: ["GPIO3"],
  pin11: ["GPIO4"],
  pin12: ["VDDIO"],
  pin13: ["SDA"],
  pin14: ["SCL"],
  pin15: ["SHPHLD"],
  pin16: ["VSET2"],
  pin17: ["VSET1"],
  pin18: ["NTC"],
  pin19: ["VBAT"],
  pin20: ["VSYS"],
  pin21: ["VBUS"],
  pin22: ["VBUSOUT"],
  pin23: ["CC1"],
  pin24: ["CC2"],
  pin25: ["LED0"],
  pin26: ["LED1"],
  pin27: ["LED2"],
  pin28: ["LSIN1", "VINLDO1"],
  pin29: ["LSOUT1", "VOUTLDO1"],
  pin30: ["LSIN2", "VINLDO2"],
  pin31: ["LSOUT2", "VOUTLDO2"],
  pin32: ["VOUT2"],
  pin33: ["AVSS"],
} as const;
const pinAttributes = {
  pin2: { requiresGround: true },
  pin6: { requiresGround: true },
  pin33: { requiresGround: true },
} as const;

// Assembly constraint: accept nPM1300 revision 2, build QEAA-D00 only.
// The orderable MPN does not encode die revision; verify lot marking at receipt.
// Nordic Rev1 erratum 36 limits PCM release to 0.95*VTERM. Do not raise the
// P45B charging voltage to work around it. Rev2 fixes that release limitation.
// https://docs.nordicsemi.com/r/bundle/errata_npm1300_rev2/page/err/npm1300/rev2/latest/err_300.html

export const nPM1300_QEAA_R = (props: ChipProps<typeof pinLabels>) => {
  return (
    <chip
      pinLabels={pinLabels}
      pinAttributes={pinAttributes}
      supplierPartNumbers={{
        jlcpcb: ["C7466043"],
      }}
      manufacturerPartNumber="nPM1300-QEAA-R"
      footprint={
        <footprint>
          <smtpad
            portHints={["pin33"]}
            pcbX="-0.000127mm"
            pcbY="0.000127mm"
            width="3.499993mm"
            height="3.499993mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin1"]}
            pcbX="-2.499995mm"
            pcbY="1.749933mm"
            width="0.7999984mm"
            height="0.2800096mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin2"]}
            pcbX="-2.499995mm"
            pcbY="1.250061mm"
            width="0.7999984mm"
            height="0.2800096mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin3"]}
            pcbX="-2.499995mm"
            pcbY="0.749935mm"
            width="0.7999984mm"
            height="0.2800096mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin4"]}
            pcbX="-2.499995mm"
            pcbY="0.250063mm"
            width="0.7999984mm"
            height="0.2800096mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin5"]}
            pcbX="-2.499995mm"
            pcbY="-0.250063mm"
            width="0.7999984mm"
            height="0.2800096mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin6"]}
            pcbX="-2.499995mm"
            pcbY="-0.749935mm"
            width="0.7999984mm"
            height="0.2800096mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin7"]}
            pcbX="-2.499995mm"
            pcbY="-1.250061mm"
            width="0.7999984mm"
            height="0.2800096mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin8"]}
            pcbX="-2.499995mm"
            pcbY="-1.749933mm"
            width="0.7999984mm"
            height="0.2800096mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin9"]}
            pcbX="-1.749933mm"
            pcbY="-2.499995mm"
            width="0.2800096mm"
            height="0.7999984mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin10"]}
            pcbX="-1.250061mm"
            pcbY="-2.499995mm"
            width="0.2800096mm"
            height="0.7999984mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin11"]}
            pcbX="-0.749935mm"
            pcbY="-2.499995mm"
            width="0.2800096mm"
            height="0.7999984mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin12"]}
            pcbX="-0.250063mm"
            pcbY="-2.499995mm"
            width="0.2800096mm"
            height="0.7999984mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin13"]}
            pcbX="0.250063mm"
            pcbY="-2.499995mm"
            width="0.2800096mm"
            height="0.7999984mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin14"]}
            pcbX="0.749935mm"
            pcbY="-2.499995mm"
            width="0.2800096mm"
            height="0.7999984mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin15"]}
            pcbX="1.250061mm"
            pcbY="-2.499995mm"
            width="0.2800096mm"
            height="0.7999984mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin16"]}
            pcbX="1.749933mm"
            pcbY="-2.499995mm"
            width="0.2800096mm"
            height="0.7999984mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin17"]}
            pcbX="2.499995mm"
            pcbY="-1.749933mm"
            width="0.7999984mm"
            height="0.2800096mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin18"]}
            pcbX="2.499995mm"
            pcbY="-1.250061mm"
            width="0.7999984mm"
            height="0.2800096mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin19"]}
            pcbX="2.499995mm"
            pcbY="-0.749935mm"
            width="0.7999984mm"
            height="0.2800096mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin20"]}
            pcbX="2.499995mm"
            pcbY="-0.250063mm"
            width="0.7999984mm"
            height="0.2800096mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin21"]}
            pcbX="2.499995mm"
            pcbY="0.250063mm"
            width="0.7999984mm"
            height="0.2800096mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin22"]}
            pcbX="2.499995mm"
            pcbY="0.749935mm"
            width="0.7999984mm"
            height="0.2800096mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin23"]}
            pcbX="2.499995mm"
            pcbY="1.250061mm"
            width="0.7999984mm"
            height="0.2800096mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin24"]}
            pcbX="2.499995mm"
            pcbY="1.749933mm"
            width="0.7999984mm"
            height="0.2800096mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin25"]}
            pcbX="1.749933mm"
            pcbY="2.499995mm"
            width="0.2800096mm"
            height="0.7999984mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin26"]}
            pcbX="1.250061mm"
            pcbY="2.499995mm"
            width="0.2800096mm"
            height="0.7999984mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin27"]}
            pcbX="0.749935mm"
            pcbY="2.499995mm"
            width="0.2800096mm"
            height="0.7999984mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin28"]}
            pcbX="0.250063mm"
            pcbY="2.499995mm"
            width="0.2800096mm"
            height="0.7999984mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin29"]}
            pcbX="-0.250063mm"
            pcbY="2.499995mm"
            width="0.2800096mm"
            height="0.7999984mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin30"]}
            pcbX="-0.749935mm"
            pcbY="2.499995mm"
            width="0.2800096mm"
            height="0.7999984mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin31"]}
            pcbX="-1.250061mm"
            pcbY="2.499995mm"
            width="0.2800096mm"
            height="0.7999984mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <smtpad
            portHints={["pin32"]}
            pcbX="-1.749933mm"
            pcbY="2.499995mm"
            width="0.2800096mm"
            height="0.7999984mm"
            radius="0.1400048mm"
            shape="pill"
          />
          <silkscreenpath
            route={[
              { x: 2.2222968000000947, y: -2.603296799999953 },
              { x: 2.6032968000000665, y: -2.603296799999953 },
              { x: 2.6032968000000665, y: -2.222296799999981 },
            ]}
          />
          <silkscreenpath
            route={[
              { x: -2.6037031999998135, y: -2.222296799999981 },
              { x: -2.6037031999998135, y: -2.603296799999953 },
              { x: -2.2227031999998417, y: -2.603296799999953 },
            ]}
          />
          <silkscreenpath
            route={[
              { x: 2.6032968000000665, y: 2.2227031999999554 },
              { x: 2.6032968000000665, y: 2.603703199999927 },
              { x: 2.2222968000000947, y: 2.603703199999927 },
            ]}
          />
          <silkscreenpath
            route={[
              { x: -2.1592031999998653, y: 2.540203199999951 },
              { x: -2.540203199999837, y: 2.159203199999979 },
            ]}
          />
          <silkscreencircle
            pcbX="-3.048127mm"
            pcbY="2.286127mm"
            radius="0.127mm"
          />
          <silkscreentext
            text="{NAME}"
            pcbX="-0.149225mm"
            pcbY="3.904871mm"
            anchorAlignment="center"
            fontSize="1mm"
          />
          <courtyardoutline
            outline={[
              { x: -3.434524999999894, y: 3.1548709999999573 },
              { x: 3.1360750000002326, y: 3.1548709999999573 },
              { x: 3.1360750000002326, y: -3.136329000000046 },
              { x: -3.434524999999894, y: -3.136329000000046 },
              { x: -3.434524999999894, y: 3.1548709999999573 },
            ]}
          />
        </footprint>
      }
      cadModel={{
        objUrl: objPath,
        stepUrl: stepPath,
        pcbRotationOffset: 0,
        modelOriginPosition: {
          x: -0.000012700000070253736,
          y: -0.000012699999956566899,
          z: 0,
        },
      }}
      {...props}
    />
  );
};
