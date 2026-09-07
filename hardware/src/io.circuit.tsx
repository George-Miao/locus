import { Fragment } from "react";
import { A_1040310811 } from "../imports/A_1040310811/A_1040310811";
import { FH12_24S_0_5SH_55_ } from "../imports/FH12_24S_0_5SH_55_/FH12_24S_0_5SH_55_";
import {
  DANF10N,
  EpaperChargePumpDiode,
  MicroSdEsdArray,
  PeripheralInputBuffer,
  danF10nGroundPins,
} from "./parts";

const peripheralPowerTraceWidth = "0.4mm";
const ePaperPumpTraceWidth = "0.4mm";
const ePaperHighVoltageTraceWidth = "0.25mm";

export const IoCircuit = () => (
  <group
    name="IO"
    schTitle="GNSS, Storage, and Display"
    schSheetName="Main"
    pcbX={0}
    pcbY={0}
    schX={0}
    schY={0}
    schWidth={42}
    schHeight={30}
    schPadding="1mm"
  >
    <schematicsection name="gnss" displayName="DAN-F10N GNSS Receiver" />
    <schematicsection
      name="epaper-interface"
      displayName="GDEY0213B74 - 2.13 inch, 122 x 250"
    />
    <schematicsection name="storage" displayName="microSD Storage" />
    <schematicsection name="epaper-bias" displayName="E-paper Bias Generator" />

    <DANF10N name="U6" schSectionName="gnss" pcbX={0} pcbY={40} />
    <fabricationnoterect
      pcbX={0}
      pcbY={40}
      width="41mm"
      height="41mm"
      strokeWidth="0.2mm"
      isStrokeDashed
    />
    <fabricationnotetext
      text="DAN-F10N: 10mm COMPONENT KEEPOUT"
      pcbX={0}
      pcbY={18.5}
      fontSize="0.55mm"
    />
    <fabricationnotetext
      text="NO SIGNAL ROUTES BELOW U6; SOLID GND"
      pcbX={0}
      pcbY={17.7}
      fontSize="0.55mm"
    />
    <FH12_24S_0_5SH_55_
      name="J5"
      schSectionName="epaper-interface"
      noConnect={["NC1", "NC4", "TSCL", "TSDA", "VPP"]}
      pcbX={18.5}
      pcbY={-16}
      pcbRotation={90}
    />
    <A_1040310811
      name="J8"
      schSectionName="storage"
      pcbX={17}
      pcbY={-36}
      pcbRotation={90}
    />
    <MicroSdEsdArray name="U34" schSectionName="storage" pcbX={8} pcbY={-36} />
    <via
      name="VIA_SD_ESD1"
      fromLayer="top"
      toLayer="bottom"
      outerDiameter="0.6mm"
      holeDiameter="0.3mm"
      connectsTo="net.GND"
      pcbX={7.25}
      pcbY={-38.3}
    />
    <via
      name="VIA_SD_ESD2"
      fromLayer="top"
      toLayer="bottom"
      outerDiameter="0.6mm"
      holeDiameter="0.3mm"
      connectsTo="net.GND"
      pcbX={8.75}
      pcbY={-38.3}
    />

    {/* Symbol pins are D-S-G; physical DMN3067LW pads are G-S-D. */}
    <mosfet
      name="Q1"
      schX={-7}
      schY={-17}
      schSectionName="epaper-bias"
      channelType="n"
      mosfetMode="enhancement"
      manufacturerPartNumber="DMN3067LW-7"
      supplierPartNumbers={{ jlcpcb: ["C212325"] }}
      footprint={
        <footprint>
          <smtpad
            portHints={["pin3"]}
            pcbX="-0.5mm"
            pcbY="-0.95mm"
            width="0.7mm"
            height="0.9mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin2"]}
            pcbX="0.5mm"
            pcbY="-0.95mm"
            width="0.7mm"
            height="0.9mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin1"]}
            pcbX="0mm"
            pcbY="0.95mm"
            width="0.7mm"
            height="0.9mm"
            shape="rect"
          />
          <silkscreenrect width="2.1mm" height="1.3mm" strokeWidth="0.15mm" />
          <silkscreencircle
            pcbX="-0.75mm"
            pcbY="-0.5mm"
            radius="0.12mm"
            isFilled
          />
          <courtyardrect width="2.8mm" height="3mm" />
        </footprint>
      }
      pcbX={-3}
      pcbY={-12}
    />
    <inductor
      name="L6"
      schX={-7}
      schY={-14.5}
      schSectionName="epaper-bias"
      inductance="47uH"
      maxCurrentRating="600mA"
      manufacturerPartNumber="LQH44PH470MPRL"
      supplierPartNumbers={{
        digikey: ["490-LQH44PH470MPRLCT-ND"],
      }}
      footprint={
        <footprint>
          <smtpad
            portHints={["pin1"]}
            pcbX="-1.475mm"
            pcbY="0mm"
            width="1.45mm"
            height="3.3mm"
            shape="rect"
          />
          <smtpad
            portHints={["pin2"]}
            pcbX="1.475mm"
            pcbY="0mm"
            width="1.45mm"
            height="3.3mm"
            shape="rect"
          />
          <silkscreenline
            x1="-2mm"
            y1="-2mm"
            x2="2mm"
            y2="-2mm"
            strokeWidth="0.15mm"
          />
          <silkscreenline
            x1="-2mm"
            y1="2mm"
            x2="2mm"
            y2="2mm"
            strokeWidth="0.15mm"
          />
          <courtyardrect width="5mm" height="4.6mm" />
        </footprint>
      }
      pcbX={1.3}
      pcbY={-13}
    />
    <EpaperChargePumpDiode
      name="D1"
      schX={0}
      schY={-19}
      schSectionName="epaper-bias"
      pcbX={-2}
      pcbY={-18}
    />
    <EpaperChargePumpDiode
      name="D2"
      schX={3}
      schY={-19}
      schSectionName="epaper-bias"
      pcbX={3}
      pcbY={-18}
    />
    <EpaperChargePumpDiode
      name="D3"
      schX={-3.5}
      schY={-16}
      schSectionName="epaper-bias"
      pcbX={8}
      pcbY={-18}
    />

    <resistor
      name="R19"
      schX={-10}
      schY={-19}
      schSectionName="epaper-bias"
      resistance="1M"
      manufacturerPartNumber="RC0402JR-071ML"
      supplierPartNumbers={{ digikey: ["311-1.0MJRCT-ND"] }}
      footprint="0402"
      pcbX={-4.7}
      pcbY={-15.5}
    />
    <resistor
      name="R20"
      schX={-7}
      schY={-19}
      schSectionName="epaper-bias"
      resistance="2.2"
      manufacturerPartNumber="CRCW08052R20FKEA"
      supplierPartNumbers={{ digikey: ["541-2.20CCCT-ND"] }}
      footprint="0805"
      pcbX={-2.4}
      pcbY={-15.5}
    />
    <capacitor
      name="C32"
      schX={-13}
      schY={-16}
      schSectionName="epaper-bias"
      capacitance="4.7uF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM31CR71H475KA12L"
      supplierPartNumbers={{ jlcpcb: ["C77096"] }}
      footprint="1206"
      pcbX={11.2}
      pcbY={-15.3}
    />
    <capacitor
      name="C33"
      schX={-11}
      schY={-16}
      schSectionName="epaper-bias"
      capacitance="100nF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM155R71H104KE14D"
      supplierPartNumbers={{ jlcpcb: ["C77020"] }}
      footprint="0402"
      pcbX={7.6}
      pcbY={-15.5}
    />
    <capacitor
      name="C34"
      schX={7}
      schY={-16}
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM21BR71H105KA12L"
      supplierPartNumbers={{ jlcpcb: ["C77083"] }}
      footprint="0805"
      pcbX={-3.1}
      pcbY={-21}
    />
    <capacitor
      name="C35"
      schX={10}
      schY={-16}
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM21BR71H105KA12L"
      supplierPartNumbers={{ jlcpcb: ["C77083"] }}
      footprint="0805"
      pcbX={-3.1}
      pcbY={-24}
    />
    <capacitor
      name="C36"
      schX={-1}
      schY={-16}
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM21BR71H105KA12L"
      supplierPartNumbers={{ jlcpcb: ["C77083"] }}
      footprint="0805"
      pcbX={0.5}
      pcbY={-24}
    />
    <capacitor
      name="C37"
      schX={16}
      schY={-16}
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM21BR71H105KA12L"
      supplierPartNumbers={{ jlcpcb: ["C77083"] }}
      footprint="0805"
      pcbX={4.1}
      pcbY={-24}
    />
    <capacitor
      name="C38"
      schX={5}
      schY={-19}
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM21BR71H105KA12L"
      supplierPartNumbers={{ jlcpcb: ["C77083"] }}
      footprint="0805"
      pcbX={7.7}
      pcbY={-24}
    />
    <capacitor
      name="C39"
      schX={19}
      schY={-16}
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM21BR71H105KA12L"
      supplierPartNumbers={{ jlcpcb: ["C77083"] }}
      footprint="0805"
      pcbX={11.3}
      pcbY={-24}
    />
    <capacitor
      name="C40"
      schX={-3.5}
      schY={-19}
      schSectionName="epaper-bias"
      capacitance="4.7uF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM31CR71H475KA12L"
      supplierPartNumbers={{ jlcpcb: ["C77096"] }}
      footprint="1206"
      pcbX={-2.3}
      pcbY={-28}
    />
    <capacitor
      name="C47"
      schX={13}
      schY={-16}
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM21BR71H105KA12L"
      supplierPartNumbers={{ jlcpcb: ["C77083"] }}
      footprint="0805"
      pcbX={0.5}
      pcbY={-21}
    />
    <capacitor
      name="C84"
      schX={-13}
      schY={-19}
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM21BR71H105KA12L"
      supplierPartNumbers={{ jlcpcb: ["C77083"] }}
      footprint="0805"
      pcbX={4.1}
      pcbY={-21}
    />

    <capacitor
      name="C41"
      schSectionName="gnss"
      capacitance="100nF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM155R71H104KE14D"
      supplierPartNumbers={{ jlcpcb: ["C77020"] }}
      footprint="0402"
      pcbX={-16}
      pcbY={16}
    />
    <capacitor
      name="C44"
      schSectionName="gnss"
      capacitance="2.2uF"
      maxVoltageRating="10V"
      manufacturerPartNumber="GRM155R61A225KE95D"
      supplierPartNumbers={{ jlcpcb: ["C77002"] }}
      footprint="0402"
      pcbX={-13.5}
      pcbY={16}
    />
    <capacitor
      name="C45"
      schSectionName="gnss"
      capacitance="22uF"
      maxVoltageRating="6.3V"
      manufacturerPartNumber="GRM188R60J226MEA0D"
      supplierPartNumbers={{ jlcpcb: ["C77042"] }}
      footprint="0603"
      pcbX={-10.3}
      pcbY={16}
    />
    <capacitor
      name="C46"
      schSectionName="gnss"
      capacitance="100nF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM155R71H104KE14D"
      supplierPartNumbers={{ jlcpcb: ["C77020"] }}
      footprint="0402"
      pcbX={-7.6}
      pcbY={16}
    />
    <PeripheralInputBuffer
      name="U30"
      schSectionName="gnss"
      pcbX={-13}
      pcbY={12.5}
    />
    <capacitor
      name="C80"
      schSectionName="gnss"
      capacitance="100nF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM155R71H104KE14D"
      supplierPartNumbers={{ jlcpcb: ["C77020"] }}
      footprint="0402"
      pcbX={-9.8}
      pcbY={12.5}
    />
    <PeripheralInputBuffer
      name="U31"
      schSectionName="storage"
      pcbX={8}
      pcbY={-41}
    />
    <capacitor
      name="C81"
      schSectionName="storage"
      capacitance="100nF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM155R71H104KE14D"
      supplierPartNumbers={{ jlcpcb: ["C77020"] }}
      footprint="0402"
      pcbX={8}
      pcbY={-43.5}
    />
    <PeripheralInputBuffer
      name="U32"
      schSectionName="epaper-interface"
      pcbX={8}
      pcbY={-8}
    />
    <capacitor
      name="C82"
      schSectionName="epaper-interface"
      capacitance="100nF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM155R71H104KE14D"
      supplierPartNumbers={{ jlcpcb: ["C77020"] }}
      footprint="0402"
      pcbX={11.2}
      pcbY={-8}
    />
    <PeripheralInputBuffer
      name="U33"
      schSectionName="epaper-interface"
      noConnect={["OUTPUT_3"]}
      pcbX={8}
      pcbY={-12}
    />
    <capacitor
      name="C83"
      schSectionName="epaper-interface"
      capacitance="100nF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM155R71H104KE14D"
      supplierPartNumbers={{ jlcpcb: ["C77020"] }}
      footprint="0402"
      pcbX={11.2}
      pcbY={-12}
    />

    <capacitor
      name="C42"
      schSectionName="storage"
      capacitance="100nF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM155R71H104KE14D"
      supplierPartNumbers={{ jlcpcb: ["C77020"] }}
      footprint="0402"
      pcbX={8}
      pcbY={-33}
    />
    <capacitor
      name="C43"
      schSectionName="storage"
      capacitance="47uF"
      maxVoltageRating="6.3V"
      manufacturerPartNumber="GRM31CR60J476KE19L"
      supplierPartNumbers={{ jlcpcb: ["C97948"] }}
      footprint="1206"
      pcbX={8}
      pcbY={-31}
    />
    <resistor
      name="R80"
      schSectionName="storage"
      resistance="10k"
      manufacturerPartNumber="RC0402FR-0710KL"
      supplierPartNumbers={{ jlcpcb: ["C60490"] }}
      footprint="0402"
      pcbX={20}
      pcbY={-28}
    />
    <resistor
      name="R81"
      schSectionName="storage"
      resistance="47k"
      manufacturerPartNumber="RC0402FR-0747KL"
      supplierPartNumbers={{ jlcpcb: ["C93943"] }}
      footprint="0402"
      pcbX={10.5}
      pcbY={-44}
    />
    <resistor
      name="R82"
      schSectionName="storage"
      resistance="47k"
      manufacturerPartNumber="RC0402FR-0747KL"
      supplierPartNumbers={{ jlcpcb: ["C93943"] }}
      footprint="0402"
      pcbX={12.7}
      pcbY={-44}
    />
    <resistor
      name="R83"
      schSectionName="storage"
      resistance="47k"
      manufacturerPartNumber="RC0402FR-0747KL"
      supplierPartNumbers={{ jlcpcb: ["C93943"] }}
      footprint="0402"
      pcbX={14.9}
      pcbY={-44}
    />
    <resistor
      name="R84"
      schSectionName="storage"
      resistance="47k"
      manufacturerPartNumber="RC0402FR-0747KL"
      supplierPartNumbers={{ jlcpcb: ["C93943"] }}
      footprint="0402"
      pcbX={17.1}
      pcbY={-44}
    />
    <resistor
      name="R85"
      schSectionName="storage"
      resistance="47k"
      manufacturerPartNumber="RC0402FR-0747KL"
      supplierPartNumbers={{ jlcpcb: ["C93943"] }}
      footprint="0402"
      pcbX={19.3}
      pcbY={-44}
    />
    <resistor
      name="R86"
      schSectionName="gnss"
      resistance="47k"
      manufacturerPartNumber="RC0402FR-0747KL"
      supplierPartNumbers={{ jlcpcb: ["C93943"] }}
      footprint="0402"
      pcbX={-7.3}
      pcbY={12.5}
    />
    <resistor
      name="R87"
      schSectionName="gnss"
      resistance="47k"
      manufacturerPartNumber="RC0402FR-0747KL"
      supplierPartNumbers={{ jlcpcb: ["C93943"] }}
      footprint="0402"
      pcbX={-5.1}
      pcbY={12.5}
    />
    <resistor
      name="R88"
      schSectionName="gnss"
      resistance="47k"
      manufacturerPartNumber="RC0402FR-0747KL"
      supplierPartNumbers={{ jlcpcb: ["C93943"] }}
      footprint="0402"
      pcbX={-2.9}
      pcbY={12.5}
    />
    <resistor
      name="R89"
      schSectionName="storage"
      resistance="47k"
      manufacturerPartNumber="RC0402FR-0747KL"
      supplierPartNumbers={{ jlcpcb: ["C93943"] }}
      footprint="0402"
      pcbX={21.5}
      pcbY={-44}
    />
    <resistor
      name="R90"
      schSectionName="epaper-interface"
      resistance="47k"
      manufacturerPartNumber="RC0402FR-0747KL"
      supplierPartNumbers={{ jlcpcb: ["C93943"] }}
      footprint="0402"
      pcbX={-4}
      pcbY={-8}
    />
    <resistor
      name="R91"
      schSectionName="epaper-interface"
      resistance="47k"
      manufacturerPartNumber="RC0402FR-0747KL"
      supplierPartNumbers={{ jlcpcb: ["C93943"] }}
      footprint="0402"
      pcbX={-1.8}
      pcbY={-8}
    />
    <resistor
      name="R92"
      schSectionName="epaper-interface"
      resistance="47k"
      manufacturerPartNumber="RC0402FR-0747KL"
      supplierPartNumbers={{ jlcpcb: ["C93943"] }}
      footprint="0402"
      pcbX={0.4}
      pcbY={-8}
    />
    <resistor
      name="R93"
      schSectionName="epaper-interface"
      resistance="47k"
      manufacturerPartNumber="RC0402FR-0747KL"
      supplierPartNumbers={{ jlcpcb: ["C93943"] }}
      footprint="0402"
      pcbX={2.6}
      pcbY={-8}
    />
    <resistor
      name="R94"
      schSectionName="epaper-interface"
      resistance="47k"
      manufacturerPartNumber="RC0402FR-0747KL"
      supplierPartNumbers={{ jlcpcb: ["C93943"] }}
      footprint="0402"
      pcbX={4.8}
      pcbY={-8}
    />
    <resistor
      name="R95"
      schSectionName="storage"
      resistance="47k"
      manufacturerPartNumber="RC0402FR-0747KL"
      supplierPartNumbers={{ jlcpcb: ["C93943"] }}
      footprint="0402"
      pcbX={9}
      pcbY={-46}
    />
    <resistor
      name="R96"
      schSectionName="storage"
      resistance="47k"
      manufacturerPartNumber="RC0402FR-0747KL"
      supplierPartNumbers={{ jlcpcb: ["C93943"] }}
      footprint="0402"
      pcbX={11.2}
      pcbY={-46}
    />
    {danF10nGroundPins.map((pin) => (
      <Fragment key={`dan-gnd-${pin}`}>
        <trace from={`.U6 > .pin${pin}`} to="net.GND" routingPhaseIndex={3} />
      </Fragment>
    ))}
    <trace from=".U6 > .pin9" to="net.GNSS_RX_BUFFERED" />
    <trace from=".U6 > .pin10" to="net.GNSS_TX" />
    <trace from=".U6 > .pin16" to="net.GNSS_RESET_BUFFERED" />
    <trace from=".U6 > .pin17" to="net.GNSS_EVENT_BUFFERED" />
    <trace from=".U6 > .pin20" to="net.GNSS_PPS" />
    <trace
      from=".U6 > .pin52"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace
      from=".U6 > .pin53"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".U6 > .pin55" to="net.V3V3" />
    <trace from=".U30 > .INPUT_1" to="net.GNSS_RX" />
    <trace from=".U30 > .OUTPUT_1" to="net.GNSS_RX_BUFFERED" />
    <trace from=".U30 > .INPUT_2" to="net.GNSS_RESET" />
    <trace from=".U30 > .OUTPUT_2" to="net.GNSS_RESET_BUFFERED" />
    <trace from=".U30 > .INPUT_3" to="net.GNSS_EVENT" />
    <trace from=".U30 > .OUTPUT_3" to="net.GNSS_EVENT_BUFFERED" />
    <trace
      from=".U30 > .VCC"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".U30 > .GND" to="net.GND" routingPhaseIndex={4} />
    <trace
      from=".C41 > .pin1"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".C41 > .pin2" to="net.GND" routingPhaseIndex={4} />
    <trace
      from=".C44 > .pin1"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".C44 > .pin2" to="net.GND" routingPhaseIndex={4} />
    <trace
      from=".C45 > .pin1"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".C45 > .pin2" to="net.GND" routingPhaseIndex={4} />
    <trace from=".C46 > .pin1" to="net.V3V3" />
    <trace from=".C46 > .pin2" to="net.GND" routingPhaseIndex={4} />
    <trace
      from=".C80 > .pin1"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".C80 > .pin2" to="net.GND" routingPhaseIndex={4} />
    <trace from=".R86 > .pin1" to="net.GNSS_RX" />
    <trace from=".R86 > .pin2" to="net.V3V3" />
    <trace from=".R87 > .pin1" to="net.GNSS_RESET" />
    <trace from=".R87 > .pin2" to="net.V3V3" />
    <trace from=".R88 > .pin1" to="net.GNSS_EVENT" />
    <trace from=".R88 > .pin2" to="net.V3V3" />
    <trace
      from=".U31 > .VCC"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".U31 > .GND" to="net.GND" routingPhaseIndex={4} />
    <trace
      from=".C81 > .pin1"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".C81 > .pin2" to="net.GND" routingPhaseIndex={4} />
    <trace
      from=".U32 > .VCC"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".U32 > .GND" to="net.GND" routingPhaseIndex={4} />
    <trace
      from=".C82 > .pin1"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".C82 > .pin2" to="net.GND" routingPhaseIndex={4} />
    <trace
      from=".U33 > .VCC"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".U33 > .GND" to="net.GND" routingPhaseIndex={4} />
    <trace
      from=".C83 > .pin1"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".C83 > .pin2" to="net.GND" routingPhaseIndex={4} />
    <trace from=".U32 > .INPUT_1" to="net.EPD_CS" />
    <trace from=".U32 > .OUTPUT_1" to="net.EPD_CS_BUFFERED" />
    <trace from=".U32 > .INPUT_2" to="net.EPD_SCK" />
    <trace from=".U32 > .OUTPUT_2" to="net.EPD_SCK_BUFFERED" />
    <trace from=".U32 > .INPUT_3" to="net.EPD_MOSI" />
    <trace from=".U32 > .OUTPUT_3" to="net.EPD_MOSI_BUFFERED" />
    <trace from=".U33 > .INPUT_1" to="net.EPD_DC" />
    <trace from=".U33 > .OUTPUT_1" to="net.EPD_DC_BUFFERED" />
    <trace from=".U33 > .INPUT_2" to="net.EPD_RESET" />
    <trace from=".U33 > .OUTPUT_2" to="net.EPD_RESET_BUFFERED" />
    <trace from=".U33 > .INPUT_3" to="net.GND" routingPhaseIndex={4} />

    <trace from=".J5 > .GDR" to="net.EPD_GDR" />
    <trace
      from=".J5 > .RESE"
      to="net.EPD_RESE"
      thickness={ePaperPumpTraceWidth}
    />
    <trace
      from=".J5 > .VSH2"
      to="net.EPD_VSH2"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace from=".J5 > .BS1" to="net.GND" routingPhaseIndex={4} />
    <trace from=".J5 > .BUSY" to="net.EPD_BUSY" />
    <trace from=".J5 > .RST" to="net.EPD_RESET_BUFFERED" />
    <trace from=".J5 > .D_C" to="net.EPD_DC_BUFFERED" />
    <trace from=".J5 > .CS" to="net.EPD_CS_BUFFERED" />
    <trace from=".J5 > .SCLK" to="net.EPD_SCK_BUFFERED" />
    <trace from=".J5 > .SDI" to="net.EPD_MOSI_BUFFERED" />
    <trace
      from=".J5 > .VDDIO"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace
      from=".J5 > .VCI"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".J5 > .VSS" to="net.GND" routingPhaseIndex={4} />
    <trace
      from=".J5 > .VDD"
      to="net.EPD_VDD"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".J5 > .VSH1"
      to="net.EPD_VSH1"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".J5 > .VGH"
      to="net.EPD_VGH"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".J5 > .VSL"
      to="net.EPD_VSL"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".J5 > .VGL"
      to="net.EPD_VGL"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".J5 > .VCOM"
      to="net.EPD_VCOM"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace from=".J5 > .MOUNT1" to="net.GND" routingPhaseIndex={4} />
    <trace from=".J5 > .MOUNT2" to="net.GND" routingPhaseIndex={4} />

    <trace from=".Q1 > .gate" to="net.EPD_GDR" />
    <trace
      from=".Q1 > .source"
      to="net.EPD_RESE"
      thickness={ePaperPumpTraceWidth}
    />
    <trace
      from=".Q1 > .drain"
      to="net.EPD_SW"
      thickness={ePaperPumpTraceWidth}
    />
    <trace from=".R19 > .pin1" to="net.EPD_GDR" />
    <trace from=".R19 > .pin2" to="net.GND" routingPhaseIndex={4} />
    <trace
      from=".R20 > .pin1"
      to="net.EPD_RESE"
      thickness={ePaperPumpTraceWidth}
    />
    <trace
      from=".R20 > .pin2"
      to="net.GND"
      routingPhaseIndex={4}
      thickness={ePaperPumpTraceWidth}
    />
    <trace
      from=".L6 > .pin1"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace
      from=".L6 > .pin2"
      to="net.EPD_SW"
      thickness={ePaperPumpTraceWidth}
    />
    <trace
      from=".C32 > .pin1"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace
      from=".C32 > .pin2"
      to="net.GND"
      routingPhaseIndex={4}
      thickness={peripheralPowerTraceWidth}
    />
    <trace
      from=".C33 > .pin1"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace
      from=".C33 > .pin2"
      to="net.GND"
      routingPhaseIndex={4}
      thickness={peripheralPowerTraceWidth}
    />
    <trace
      from=".C34 > .pin1"
      to="net.EPD_VDD"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C34 > .pin2"
      to="net.GND"
      routingPhaseIndex={4}
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C35 > .pin1"
      to="net.EPD_VSH1"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C35 > .pin2"
      to="net.GND"
      routingPhaseIndex={4}
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C36 > .pin1"
      to="net.EPD_VGH"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C36 > .pin2"
      to="net.GND"
      routingPhaseIndex={4}
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C37 > .pin1"
      to="net.EPD_VSL"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C37 > .pin2"
      to="net.GND"
      routingPhaseIndex={4}
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C38 > .pin1"
      to="net.EPD_VGL"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C38 > .pin2"
      to="net.GND"
      routingPhaseIndex={4}
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C39 > .pin1"
      to="net.EPD_VCOM"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C39 > .pin2"
      to="net.GND"
      routingPhaseIndex={4}
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C47 > .pin1"
      to="net.EPD_VSH2"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C47 > .pin2"
      to="net.GND"
      routingPhaseIndex={4}
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C84 > .pin1"
      to="net.VPERIPH"
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C84 > .pin2"
      to="net.GND"
      routingPhaseIndex={4}
      thickness={ePaperHighVoltageTraceWidth}
    />
    <trace
      from=".C40 > .pin1"
      to="net.EPD_PUMP_NEG"
      thickness={ePaperPumpTraceWidth}
    />
    <trace
      from=".C40 > .pin2"
      to="net.EPD_SW"
      thickness={ePaperPumpTraceWidth}
    />
    <trace
      from=".D1 > .cathode"
      to="net.GND"
      routingPhaseIndex={4}
      thickness={ePaperPumpTraceWidth}
    />
    <trace
      from=".D1 > .anode"
      to="net.EPD_PUMP_NEG"
      thickness={ePaperPumpTraceWidth}
    />
    <trace
      from=".D2 > .anode"
      to="net.EPD_VGL"
      thickness={ePaperPumpTraceWidth}
    />
    <trace
      from=".D2 > .cathode"
      to="net.EPD_PUMP_NEG"
      thickness={ePaperPumpTraceWidth}
    />
    <trace
      from=".D3 > .anode"
      to="net.EPD_SW"
      thickness={ePaperPumpTraceWidth}
    />
    <trace
      from=".D3 > .cathode"
      to="net.EPD_VGH"
      thickness={ePaperPumpTraceWidth}
    />

    <trace from=".U31 > .INPUT_1" to="net.SD_CS" />
    <trace from=".U34 > .SD_CS" to="net.SD_CS_BUFFERED" />
    <trace from=".U34 > .SD_MOSI" to="net.SD_MOSI_BUFFERED" />
    <trace from=".U34 > .SD_SCK" to="net.SD_SCK_BUFFERED" />
    <trace from=".U34 > .SD_MISO" to="net.SD_MISO" />
    <trace from=".U34 > .SD_DAT1" to=".J8 > .DAT1" />
    <trace from=".U34 > .SD_DAT2" to=".J8 > .DAT2" />
    <trace
      from=".U34 > .GND_1"
      to="net.GND"
      routingPhaseIndex={4}
      thickness="0.25mm"
    />
    <trace
      from=".U34 > .GND_2"
      to="net.GND"
      routingPhaseIndex={4}
      thickness="0.25mm"
    />

    <trace from=".U31 > .OUTPUT_1" to="net.SD_CS_BUFFERED" />
    <trace from=".U31 > .INPUT_2" to="net.SD_MOSI" />
    <trace from=".U31 > .OUTPUT_2" to="net.SD_MOSI_BUFFERED" />
    <trace from=".U31 > .INPUT_3" to="net.SD_SCK" />
    <trace from=".U31 > .OUTPUT_3" to="net.SD_SCK_BUFFERED" />
    <trace from=".J8 > .DAT3_CS" to="net.SD_CS_BUFFERED" />
    <trace from=".J8 > .CMD" to="net.SD_MOSI_BUFFERED" />
    <trace
      from=".J8 > .VDD"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".J8 > .CLK" to="net.SD_SCK_BUFFERED" />
    <trace from=".J8 > .VSS" to="net.GND" routingPhaseIndex={4} />
    <trace from=".J8 > .DAT0" to="net.SD_MISO" />
    <trace from=".J8 > .CARD_DETECT" to="net.SD_DETECT" />
    <trace
      from=".J8 > .CARD_DETECT_COMMON"
      to="net.GND"
      routingPhaseIndex={4}
    />
    <trace from=".J8 > .SHIELD1" to="net.GND" routingPhaseIndex={4} />
    <trace from=".J8 > .SHIELD2" to="net.GND" routingPhaseIndex={4} />
    <trace from=".J8 > .SHIELD3" to="net.GND" routingPhaseIndex={4} />
    <trace from=".J8 > .SHIELD4" to="net.GND" routingPhaseIndex={4} />
    <trace
      from=".C42 > .pin1"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".C42 > .pin2" to="net.GND" routingPhaseIndex={4} />
    <trace
      from=".C43 > .pin1"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".C43 > .pin2" to="net.GND" routingPhaseIndex={4} />
    <trace from=".R80 > .pin1" to="net.SD_DETECT" />
    <trace from=".R80 > .pin2" to="net.V3V3" />
    <trace from=".R81 > .pin1" to=".J8 > .DAT1" />
    <trace from=".R81 > .pin2" to="net.VPERIPH" />
    <trace from=".R82 > .pin1" to=".J8 > .DAT2" />
    <trace from=".R82 > .pin2" to="net.VPERIPH" />
    <trace from=".R83 > .pin1" to="net.SD_CS_BUFFERED" />
    <trace from=".R83 > .pin2" to="net.VPERIPH" />
    <trace from=".R84 > .pin1" to="net.SD_MOSI_BUFFERED" />
    <trace from=".R84 > .pin2" to="net.VPERIPH" />
    <trace from=".R85 > .pin1" to="net.SD_MISO" />
    <trace from=".R85 > .pin2" to="net.VPERIPH" />
    <trace from=".R89 > .pin1" to="net.SD_SCK" />
    <trace from=".R89 > .pin2" to="net.GND" routingPhaseIndex={4} />
    <trace from=".R90 > .pin1" to="net.EPD_CS" />
    <trace from=".R90 > .pin2" to="net.V3V3" />
    <trace from=".R91 > .pin1" to="net.EPD_SCK" />
    <trace from=".R91 > .pin2" to="net.GND" routingPhaseIndex={4} />
    <trace from=".R92 > .pin1" to="net.EPD_MOSI" />
    <trace from=".R92 > .pin2" to="net.GND" routingPhaseIndex={4} />
    <trace from=".R93 > .pin1" to="net.EPD_DC" />
    <trace from=".R93 > .pin2" to="net.GND" routingPhaseIndex={4} />
    <trace from=".R94 > .pin1" to="net.EPD_RESET" />
    <trace from=".R94 > .pin2" to="net.V3V3" />
    <trace from=".R95 > .pin1" to="net.SD_CS" />
    <trace from=".R95 > .pin2" to="net.V3V3" />
    <trace from=".R96 > .pin1" to="net.SD_MOSI" />
    <trace from=".R96 > .pin2" to="net.V3V3" />
  </group>
);
