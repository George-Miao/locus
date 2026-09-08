import { Fragment } from "react";
import { A_1040310811 } from "../imports/A_1040310811/A_1040310811";
import { FH12_24S_0_5SH_55_ } from "../imports/FH12_24S_0_5SH_55_/FH12_24S_0_5SH_55_";
import { SN74LVC1T45DCKR } from "../imports/SN74LVC1T45DCKR/SN74LVC1T45DCKR";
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
    <DANF10N
      name="U6"
      schX={4.5}
      schY={-0.7}
      schSectionName="gnss"
      pcbX={0}
      pcbY={40}
    />
    <netlabel
      net="VPERIPH"
      connectsTo={[".U6 > .pin52", ".U6 > .pin53"]}
      schX={-0.6}
      schY={-1}
      anchorSide="bottom"
    />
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
    {/* Auxiliary assembly BOM: 1x Good Display GDEY0213B74 bare panel,
        integral 24-contact FPC/stiffener (no separate extension cable).
        Rev1 pp6-10: SSD1680Z8, 122x250 pixels, 29.2x59.2x1.0mm,
        VCI2.2..3.7V (3.0V typ), 0..50C operating range. J5 is the
        separately populated Hirose receptacle. No Waveshare carrier BOM.
        Verify actual panel-tail orientation and enclosure strain relief. */}
    <FH12_24S_0_5SH_55_
      name="J5"
      schSectionName="epaper-interface"
      schX={-14.6}
      schY={-13.3}
      noConnect={["NC1", "NC4", "TSCL", "TSDA", "VPP"]}
      pcbX={18.5}
      pcbY={-16}
      pcbRotation={90}
    />
    <netlabel
      net="VPERIPH"
      connectsTo={[".J5 > .VDDIO", ".J5 > .VCI"]}
      schX={-16.9}
      schY={-13.95}
      anchorSide="right"
    />
    <netlabel
      net="EPD_VSH2"
      connectsTo=".J5 > .VSH2"
      schX={-16.9}
      schY={-11.72}
      anchorSide="right"
    />
    <netlabel
      net="EPD_VDD"
      connectsTo=".J5 > .VDD"
      schX={-16.9}
      schY={-14.36}
      anchorSide="right"
    />
    <netlabel
      net="EPD_VSH1"
      connectsTo=".J5 > .VSH1"
      schX={-16.9}
      schY={-14.84}
      anchorSide="right"
    />
    <netlabel
      net="EPD_VGH"
      connectsTo=".J5 > .VGH"
      schX={-16.9}
      schY={-15.08}
      anchorSide="right"
    />
    <netlabel
      net="EPD_VSL"
      connectsTo=".J5 > .VSL"
      schX={-16.9}
      schY={-15.32}
      anchorSide="right"
    />
    <netlabel
      net="EPD_VGL"
      connectsTo=".J5 > .VGL"
      schX={-16.9}
      schY={-15.56}
      anchorSide="right"
    />
    <netlabel
      net="EPD_VCOM"
      connectsTo=".J5 > .VCOM"
      schX={-16.9}
      schY={-15.8}
      anchorSide="right"
    />
    <A_1040310811
      name="J8"
      schSectionName="storage"
      schX={18.8}
      schY={-14}
      schWidth={3.8}
      schPinArrangement={{
        leftSide: [1, 2, 3, 4, 5, 7, 8, 9],
        rightSide: [6, 10, 11, 12, 13, 14],
      }}
      schPinStyle={{
        pin1: { marginBottom: 0.1 },
        pin2: { marginBottom: 0.1 },
        pin3: { marginBottom: 0.1 },
        pin4: { marginBottom: 0.1 },
        pin5: { marginBottom: 0.1 },
        pin7: { marginBottom: 0.1 },
        pin8: { marginBottom: 0.1 },
      }}
      pcbX={17}
      pcbY={-36}
      pcbRotation={90}
    />
    <MicroSdEsdArray
      name="U34"
      schX={21.5}
      schY={-17.7}
      schSectionName="storage"
      pcbX={8}
      pcbY={-36}
    />
    {/* Legacy SD VOHmin=0.75*3.0V=2.25V cannot guarantee the nRF's
        VIHmin=0.7*3.3V=2.31V. U35 translates card A -> MCU B.
        TI SCES515N pp4-6: A VIHmin2.0V at VCCA3.0..3.6V;
        at unspecified intermediate VCCA, VIHmin=0.7*VCCA.
        DIR follows VCCA; either supply at GND isolates both ports.
        R85 defines the card-side input; R97 defines B during isolation. */}
    <SN74LVC1T45DCKR
      name="U35"
      schSectionName="storage"
      schX={18.7}
      schY={-8}
      pcbX={12}
      pcbY={-40}
    />
    {/* Murata X7R +/-10%, 50V, 0402; local bypass for each U35 supply. */}
    <capacitor
      name="C86"
      schSectionName="storage"
      schX={14.1}
      schY={-8}
      schOrientation="vertical"
      capacitance="100nF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM155R71H104KE14D"
      datasheetUrl="https://www.murata.com/en-us/products/productdetail?partno=GRM155R71H104KE14D"
      supplierPartNumbers={{ jlcpcb: ["C77020"] }}
      footprint="0402"
      pcbX={10.1}
      pcbY={-39}
    />
    <capacitor
      name="C87"
      schSectionName="storage"
      schX={23.5}
      schY={-8}
      schOrientation="vertical"
      capacitance="100nF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM155R71H104KE14D"
      datasheetUrl="https://www.murata.com/en-us/products/productdetail?partno=GRM155R71H104KE14D"
      supplierPartNumbers={{ jlcpcb: ["C77020"] }}
      footprint="0402"
      pcbX={13.9}
      pcbY={-39}
    />
    {/* Vishay 20035 Rev2026-04-14 pp2-3: 0402, 1%, 100ppm/K,
        63mW/50V standard operation. At U35 Ioffmax2uA, 100k gives
        <=0.2V nominal on isolated B, below VILmax0.8V at 3.3V.
        Enabled B sees only33uA nominal static pull-down loading. */}
    <resistor
      name="R97"
      schSectionName="storage"
      schX={22}
      schY={-10}
      resistance="100k"
      tolerance="1%"
      manufacturerPartNumber="CRCW0402100KFKED"
      datasheetUrl="https://www.vishay.com/docs/20035/dcrcwe3.pdf"
      footprint="0402"
      pcbX={12}
      pcbY={-42}
    />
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

    {/* Good Display GDEY0213B74 Rev1 (2021-03-17), p29: Si1308EDL.
        Vishay 63399 RevC (2014-10-06), pp1-2: G1/S2/D3, 30V,
        RDS(on) <= 185mOhm at VGS=2.5V; Qg typ1.4nC at 4.5V.
        Use the reference device rather than DMN3067LW's typ4.6nC gate load.
        Custom symbol keeps manufacturer pad numbers, not builtin D1/S2/G3. */}
    <chip
      name="Q1"
      schX={-5.5}
      schY={-11}
      schSectionName="epaper-bias"
      pinLabels={{ pin1: ["gate"], pin2: ["source"], pin3: ["drain"] }}
      manufacturerPartNumber="Si1308EDL-T1-GE3"
      datasheetUrl="https://www.vishay.com/docs/63399/si1308edl.pdf"
      supplierPartNumbers={{ digikey: ["SI1308EDL-T1-GE3CT-ND"] }}
      symbol={
        <symbol>
          <port
            name="gate"
            pinNumber={1}
            direction="left"
            schX={-0.8}
            schY={0}
            schStemLength={0}
          />
          <port
            name="source"
            pinNumber={2}
            direction="down"
            schX={0.3}
            schY={-0.8}
            schStemLength={0}
          />
          <port
            name="drain"
            pinNumber={3}
            direction="up"
            schX={0.3}
            schY={0.8}
            schStemLength={0}
          />
          <schematicpath
            points={[
              { x: -0.8, y: 0 },
              { x: -0.2, y: 0 },
            ]}
          />
          <schematicpath
            points={[
              { x: -0.2, y: -0.35 },
              { x: -0.2, y: 0.35 },
            ]}
          />
          <schematicpath
            points={[
              { x: 0, y: 0.35 },
              { x: 0, y: 0.15 },
            ]}
          />
          <schematicpath
            points={[
              { x: 0, y: 0.1 },
              { x: 0, y: -0.1 },
            ]}
          />
          <schematicpath
            points={[
              { x: 0, y: -0.15 },
              { x: 0, y: -0.35 },
            ]}
          />
          <schematicpath
            points={[
              { x: 0.3, y: 0.8 },
              { x: 0.3, y: 0.25 },
              { x: 0, y: 0.25 },
            ]}
          />
          <schematicpath
            points={[
              { x: 0, y: -0.25 },
              { x: 0.3, y: -0.25 },
              { x: 0.3, y: -0.8 },
            ]}
          />
          <schematicpath
            points={[
              { x: 0.3, y: -0.25 },
              { x: 0.3, y: 0 },
              { x: 0, y: 0 },
              { x: 0.12, y: 0.08 },
              { x: 0.12, y: -0.08 },
              { x: 0, y: 0 },
            ]}
          />
          <schematictext text="Q1" schX={0.8} schY={0.3} fontSize={0.18} />
          <schematictext
            text="Si1308EDL"
            schX={0.9}
            schY={-0.1}
            fontSize={0.16}
          />
        </symbol>
      }
      footprint="sot323"
      pcbX={-3}
      pcbY={-12}
    />
    {/* Murata LQH44PH470MPR# sheet, 2023-06-13, pp1-2:
        47uH +/-20%, Isat750mA at -30% L, Itemp600mA at85C
        (450mA at105C), DCR0.78ohm max. Meets p29's 47uH/500mA
        reference at the panel's 0..50C ambient; verify ripple/temperature. */}
    <inductor
      name="L6"
      schX={-5.5}
      schY={-8.7}
      schSectionName="epaper-bias"
      inductance="47uH"
      maxCurrentRating="600mA"
      manufacturerPartNumber="LQH44PH470MPRL"
      datasheetUrl="https://www.murata.com/en-us/products/productdetail?partno=LQH44PH470MPRL"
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
      schX={3.5}
      schY={-10}
      schSectionName="epaper-bias"
      pcbX={-2}
      pcbY={-18}
    />
    <EpaperChargePumpDiode
      name="D2"
      schX={6.5}
      schY={-12}
      schSectionName="epaper-bias"
      pcbX={3}
      pcbY={-18}
    />
    <EpaperChargePumpDiode
      name="D3"
      schX={-1.5}
      schY={-9.3}
      schSectionName="epaper-bias"
      pcbX={8}
      pcbY={-18}
    />

    {/* Current manufacturer-hosted GDEY0213B74 Rev1 p29 spare-parts
        table requires 0603/0805, 1%, >=50mW resistors. Vishay 20035,
        Rev2026-04-14 pp2-3: R19 0603/100mW/75V; R20 0805/125mW/150V
        in standard operation, both 1%, 100ppm/K. */}
    <resistor
      name="R19"
      schX={-8}
      schY={-13}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      resistance="1M"
      tolerance="1%"
      manufacturerPartNumber="CRCW06031M00FKEA"
      datasheetUrl="https://www.vishay.com/docs/20035/dcrcwe3.pdf"
      footprint="0603"
      pcbX={-4.7}
      pcbY={-15.5}
    />
    <resistor
      name="R20"
      schX={-5.5}
      schY={-13}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      resistance="2.2"
      tolerance="1%"
      manufacturerPartNumber="CRCW08052R20FKEA"
      datasheetUrl="https://www.vishay.com/docs/20035/dcrcwe3.pdf"
      supplierPartNumbers={{ digikey: ["541-2.20CCCT-ND"] }}
      footprint="0805"
      pcbX={-2.4}
      pcbY={-15.5}
    />
    {/* GDEY0213B74 Rev1 p29: C32 input reservoir and C40 flying cap
        are nominal4.7uF; C34-C39/C47/C84 are nominal1uF. All below are
        Murata X7R +/-10%. C33 adds local 100nF/50V X7R bypass.
        C34-C39/C47/C84 use 100V1206 GRM31CR72A105KA01L rather than
        50V0805 GRM21BR71H105KA12L (SimSurfing marks that base EOL-planned).
        SimSurfing, 2026-09-07, 25C/1Vrms typical C-DC curves:
        GRM31CR71H475KA12: ~3.0uF at20V, ~2.6uF at25V;
        GRM31CR72A105KA01: ~0.88uF at20V, ~0.81uF at25V.
        These are graph estimates, NOT minimum effective capacitances.
        Tolerance, temperature, aging, ripple and actual rail/transient bias
        still require measurement; 50V/100V ratings alone prove no margin. */}
    <capacitor
      name="C32"
      schX={-7.4}
      schY={-15.6}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      capacitance="4.7uF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM31CR71H475KA12L"
      datasheetUrl="https://ds.murata.com/simsurfing/mlcc.html?partnumbers=%5B%22GRM31CR71H475KA12%22%5D"
      supplierPartNumbers={{ jlcpcb: ["C77096"] }}
      footprint="1206"
      pcbX={11.2}
      pcbY={-15.3}
    />
    <capacitor
      name="C33"
      schX={-3.9}
      schY={-15.6}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      capacitance="100nF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM155R71H104KE14D"
      datasheetUrl="https://www.murata.com/en-us/products/productdetail?partno=GRM155R71H104KE14D"
      supplierPartNumbers={{ jlcpcb: ["C77020"] }}
      footprint="0402"
      pcbX={7.6}
      pcbY={-15.5}
    />
    <capacitor
      name="C34"
      schX={-7.4}
      schY={-18.3}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="100V"
      manufacturerPartNumber="GRM31CR72A105KA01L"
      datasheetUrl="https://ds.murata.com/simsurfing/mlcc.html?partnumbers=%5B%22GRM31CR72A105KA01%22%5D"
      footprint="1206"
      pcbX={-3.1}
      pcbY={-21}
    />
    <capacitor
      name="C35"
      schX={-3.9}
      schY={-18.3}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="100V"
      manufacturerPartNumber="GRM31CR72A105KA01L"
      datasheetUrl="https://ds.murata.com/simsurfing/mlcc.html?partnumbers=%5B%22GRM31CR72A105KA01%22%5D"
      footprint="1206"
      pcbX={-3.1}
      pcbY={-24}
    />
    <capacitor
      name="C36"
      schX={3.1}
      schY={-15.6}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="100V"
      manufacturerPartNumber="GRM31CR72A105KA01L"
      datasheetUrl="https://ds.murata.com/simsurfing/mlcc.html?partnumbers=%5B%22GRM31CR72A105KA01%22%5D"
      footprint="1206"
      pcbX={0.5}
      pcbY={-24}
    />
    <capacitor
      name="C37"
      schX={3.1}
      schY={-18.3}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="100V"
      manufacturerPartNumber="GRM31CR72A105KA01L"
      datasheetUrl="https://ds.murata.com/simsurfing/mlcc.html?partnumbers=%5B%22GRM31CR72A105KA01%22%5D"
      footprint="1206"
      pcbX={4.1}
      pcbY={-24}
    />
    <capacitor
      name="C38"
      schX={6.6}
      schY={-15.6}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="100V"
      manufacturerPartNumber="GRM31CR72A105KA01L"
      datasheetUrl="https://ds.murata.com/simsurfing/mlcc.html?partnumbers=%5B%22GRM31CR72A105KA01%22%5D"
      footprint="1206"
      pcbX={7.7}
      pcbY={-24}
    />
    <capacitor
      name="C39"
      schX={6.6}
      schY={-18.3}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="100V"
      manufacturerPartNumber="GRM31CR72A105KA01L"
      datasheetUrl="https://ds.murata.com/simsurfing/mlcc.html?partnumbers=%5B%22GRM31CR72A105KA01%22%5D"
      footprint="1206"
      pcbX={11.3}
      pcbY={-24}
    />
    <capacitor
      name="C40"
      schX={-1.5}
      schY={-12}
      schSectionName="epaper-bias"
      capacitance="4.7uF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM31CR71H475KA12L"
      datasheetUrl="https://ds.murata.com/simsurfing/mlcc.html?partnumbers=%5B%22GRM31CR71H475KA12%22%5D"
      supplierPartNumbers={{ jlcpcb: ["C77096"] }}
      footprint="1206"
      pcbX={-2.3}
      pcbY={-28}
    />
    <capacitor
      name="C47"
      schX={-0.4}
      schY={-18.3}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="100V"
      manufacturerPartNumber="GRM31CR72A105KA01L"
      datasheetUrl="https://ds.murata.com/simsurfing/mlcc.html?partnumbers=%5B%22GRM31CR72A105KA01%22%5D"
      footprint="1206"
      pcbX={0.5}
      pcbY={-21}
    />
    <capacitor
      name="C84"
      schX={-0.4}
      schY={-15.6}
      schOrientation="vertical"
      schSectionName="epaper-bias"
      capacitance="1uF"
      maxVoltageRating="100V"
      manufacturerPartNumber="GRM31CR72A105KA01L"
      datasheetUrl="https://ds.murata.com/simsurfing/mlcc.html?partnumbers=%5B%22GRM31CR72A105KA01%22%5D"
      footprint="1206"
      pcbX={4.1}
      pcbY={-21}
    />

    <capacitor
      name="C41"
      schSectionName="gnss"
      schX={-7.8}
      schY={-5.5}
      schOrientation="vertical"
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
      schX={-5.8}
      schY={-5.5}
      schOrientation="vertical"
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
      schX={-3.8}
      schY={-5.5}
      schOrientation="vertical"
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
      schX={-1.8}
      schY={-5.5}
      schOrientation="vertical"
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
      schX={-5}
      schY={1.6}
      pcbX={-13}
      pcbY={12.5}
    />
    <capacitor
      name="C80"
      schSectionName="gnss"
      schX={0.2}
      schY={-5.5}
      schOrientation="vertical"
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
      schX={16}
      schY={-3.5}
      pcbX={8}
      pcbY={-41}
    />
    <capacitor
      name="C81"
      schSectionName="storage"
      schX={12.8}
      schY={-17.9}
      schOrientation="vertical"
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
      schX={-21}
      schY={-9}
      pcbX={8}
      pcbY={-8}
    />
    <netlabel
      net="VPERIPH"
      connectsTo=".U32 > .VCC"
      schX={-23.2}
      schY={-10.2}
      anchorSide="bottom"
    />
    <netlabel
      net="EPD_MOSI"
      connectsTo=".U32 > .INPUT_3"
      schX={-22.65}
      schY={-9.1}
      anchorSide="right"
    />
    <capacitor
      name="C82"
      schSectionName="epaper-interface"
      schX={-14.6}
      schY={-18.5}
      schOrientation="vertical"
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
      schX={-21}
      schY={-18.2}
      noConnect={["OUTPUT_3"]}
      pcbX={8}
      pcbY={-12}
    />
    <netlabel
      net="EPD_DC"
      connectsTo=".U33 > .INPUT_1"
      schX={-22.65}
      schY={-17.9}
      anchorSide="right"
    />
    <capacitor
      name="C83"
      schSectionName="epaper-interface"
      schX={-12.6}
      schY={-18.5}
      schOrientation="vertical"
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
      schX={14.5}
      schY={-17.9}
      schOrientation="vertical"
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
      schX={16.2}
      schY={-17.9}
      schOrientation="vertical"
      capacitance="47uF"
      maxVoltageRating="6.3V"
      manufacturerPartNumber="GRM31CR60J476KE19L"
      supplierPartNumbers={{ jlcpcb: ["C97948"] }}
      footprint="1206"
      pcbX={8}
      pcbY={-31}
    />
    <netlabel
      net="GND"
      connectsTo={[".C81 > .pin2", ".C42 > .pin2", ".C43 > .pin2"]}
      schX={14.5}
      schY={-18.7}
      anchorSide="top"
    />
    <resistor
      name="R80"
      schSectionName="storage"
      schX={14}
      schY={-15.8}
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
      schX={23.6}
      schY={-11.2}
      schOrientation="vertical"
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
      schX={14}
      schY={-11.2}
      schOrientation="vertical"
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
      schX={16.4}
      schY={-11.2}
      schOrientation="vertical"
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
      schX={18.8}
      schY={-11.2}
      schOrientation="vertical"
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
      schX={21.2}
      schY={-11.2}
      schOrientation="vertical"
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
      schX={-5}
      schY={-0.7}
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
      schX={-5}
      schY={-2.2}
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
      schX={-5}
      schY={-3.7}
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
      schX={20.5}
      schY={-5.4}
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
      schX={-22.2}
      schY={-11.3}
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
      schX={-22.2}
      schY={-12.6}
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
      schX={-22.2}
      schY={-13.9}
      resistance="47k"
      manufacturerPartNumber="RC0402FR-0747KL"
      supplierPartNumbers={{ jlcpcb: ["C93943"] }}
      footprint="0402"
      pcbX={0.4}
      pcbY={-8}
    />
    <netlabel
      net="EPD_MOSI"
      connectsTo=".R92 > .pin1"
      schX={-23}
      schY={-13.9}
      anchorSide="right"
    />
    <resistor
      name="R93"
      schSectionName="epaper-interface"
      schX={-22.2}
      schY={-15.2}
      resistance="47k"
      manufacturerPartNumber="RC0402FR-0747KL"
      supplierPartNumbers={{ jlcpcb: ["C93943"] }}
      footprint="0402"
      pcbX={2.6}
      pcbY={-8}
    />
    <netlabel
      net="EPD_DC"
      connectsTo=".R93 > .pin1"
      schX={-23}
      schY={-15.2}
      anchorSide="right"
    />
    <resistor
      name="R94"
      schSectionName="epaper-interface"
      schX={-22.2}
      schY={-16.5}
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
      schX={13.5}
      schY={-5.4}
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
      schX={17}
      schY={-5.4}
      resistance="47k"
      manufacturerPartNumber="RC0402FR-0747KL"
      supplierPartNumbers={{ jlcpcb: ["C93943"] }}
      footprint="0402"
      pcbX={11.2}
      pcbY={-46}
    />
    {/* Off-state contract: GNSS_TX/GNSS_PPS/EPD_BUSY remain direct MCU
        inputs without pulls, including after peripheral-driver drop.
        DAN-F10N R04 pp12-13 forbids driving digital pins with VCC=0;
        GDEY0213B74 Rev1 p9 bounds BUSY to VCI+0.5V (not fail-safe).
        U30-U33 SN74LVC3G34 SCES366L pp1,5 provide partial-power-down
        protection, but Ioff is +/-10uA max, not zero leakage.
        U35 now translates and isolates SD_MISO; R85 stays on SD_MISO_CARD
        pulled to VPERIPH, while R97 defines isolated MCU-side SD_MISO.
        U34 is a rail-less shunt TVS, not isolation. External J7 drivers
        must not contend with U35 or drive unpowered GNSS return pins.
        Keep V3V3 on through peripheral discharge. Measure rail decay and
        leakage with the selected card/panel; no card-specific Ioff is assumed. */}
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

    {/* GDEY0213B74 Rev1 p29 bias topology, verified against the drawing:
        L6: VCI->SW; Q1 D=SW, G=GDR, S=RESE with R20=2.2ohm to GND.
        D3: SW(A)->VGH(K). C40: SW to PUMP_NEG, nominal4.7uF.
        D1: PUMP_NEG(A)->GND(K); D2: VGL(A)->PUMP_NEG(K).
        Each bias reservoir returns to VSS; VPP19, NC1/4 remain open.
        Reference drawing D1/D2 names are opposite our stable D2/D1 refs. */}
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
    <trace from=".U34 > .SD_MISO" to="net.SD_MISO_CARD" />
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
    <trace from=".U35 > .A" to="net.SD_MISO_CARD" />
    <trace from=".U35 > .B" to="net.SD_MISO" />
    <trace
      from=".U35 > .VCCA"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".U35 > .DIR" to="net.VPERIPH" />
    <trace
      from=".U35 > .VCCB"
      to="net.V3V3"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".U35 > .GND" to="net.GND" routingPhaseIndex={4} />
    <trace
      from=".C86 > .pin1"
      to="net.VPERIPH"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".C86 > .pin2" to="net.GND" routingPhaseIndex={4} />
    <trace
      from=".C87 > .pin1"
      to="net.V3V3"
      thickness={peripheralPowerTraceWidth}
    />
    <trace from=".C87 > .pin2" to="net.GND" routingPhaseIndex={4} />
    <trace from=".R97 > .pin1" to="net.SD_MISO" />
    <trace from=".R97 > .pin2" to="net.GND" routingPhaseIndex={4} />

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
    <trace from=".J8 > .DAT0" to="net.SD_MISO_CARD" />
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
    <trace from=".R85 > .pin1" to="net.SD_MISO_CARD" />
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
