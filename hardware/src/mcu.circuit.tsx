import { A_2450AT18A100E } from "../imports/A_2450AT18A100E/A_2450AT18A100E";
import { ABS07_32_768KHZ_9_T } from "../imports/ABS07_32_768KHZ_9_T/ABS07_32_768KHZ_9_T";
import { NRF52840_QIAA_R } from "../imports/NRF52840_QIAA_R/NRF52840_QIAA_R";
import {
  DevelopmentHeader,
  MainCrystal,
  SwdHeader,
  TactileSwitch,
} from "./parts";

export const McuCircuit = () => (
  <group
    name="MCU"
    schTitle="nRF52840"
    schSheetName="Main"
    pcbX={0}
    pcbY={0}
    schX={12}
    schY={19}
    schWidth={32}
    schHeight={32}
    schPadding="1mm"
  >
    <schematicsection name="mcu-core" displayName="nRF52840 Core" />
    <schematicsection name="radio" displayName="2.4 GHz Radio" />
    <schematicsection name="debug" displayName="Programming and Expansion" />

    <NRF52840_QIAA_R
      name="U5"
      schX={-8.76044}
      schY={1.98803}
      schSectionName="mcu-core"
      pcbX={11}
      pcbY={3}
    />
    <MainCrystal
      name="X1"
      schX={-11.61044}
      schY={4.08803}
      schSectionName="mcu-core"
      pcbX={5.2}
      pcbY={4.2}
    />
    <ABS07_32_768KHZ_9_T
      name="X2"
      schX={-14.05044}
      schY={2.31858}
      schSectionName="mcu-core"
      loadCapacitance="9pF"
      pcbX={4.5}
      pcbY={-2.8}
    />
    <A_2450AT18A100E
      name="A1"
      schX={5.62456}
      schY={5.695}
      schSectionName="radio"
      pcbX={21.3}
      pcbY={4.7}
      pcbRotation={90}
    />
    <SwdHeader
      name="J6"
      schX={8.3}
      schY={-0.8}
      schSectionName="debug"
      pcbX={18}
      pcbY={-46.5}
      pcbRotation={180}
    />
    <DevelopmentHeader
      name="J7"
      schX={8.25}
      schY={-4}
      schSectionName="debug"
      pcbX={-5}
      pcbY={-46.5}
    />

    <inductor
      name="L3"
      schX={8.30294}
      schY={8.12709}
      schSectionName="radio"
      inductance="4.7nH"
      maxCurrentRating="300mA"
      manufacturerPartNumber="LQG15HS4N7B02D"
      supplierPartNumbers={{ jlcpcb: ["C162543"] }}
      footprint="0402"
      pcbX={14.9}
      pcbY={8.5}
    />
    <inductor
      name="L4"
      schX={-11.04253}
      schY={5.96641}
      schSectionName="mcu-core"
      inductance="10uH"
      maxCurrentRating="50mA"
      manufacturerPartNumber="LQM18FN100M00D"
      supplierPartNumbers={{ jlcpcb: ["C86083"] }}
      footprint="0603"
      pcbX={9}
      pcbY={-2.7}
    />
    <inductor
      name="L5"
      schX={-11.03728}
      schY={7.72224}
      schSectionName="mcu-core"
      inductance="15nH"
      maxCurrentRating="450mA"
      manufacturerPartNumber="LQG15HS15NJ02D"
      supplierPartNumbers={{ jlcpcb: ["C86059"] }}
      footprint="0402"
      pcbX={11.8}
      pcbY={-2.7}
    />

    <capacitor
      name="C14"
      schX={-6.54044}
      schY={2.45803}
      schSectionName="mcu-core"
      capacitance="100nF"
      maxVoltageRating="16V"
      manufacturerPartNumber="GRM155R71C104KA88D"
      supplierPartNumbers={{ jlcpcb: ["C71629"] }}
      footprint="0402"
      pcbX={14.1}
      pcbY={-2.7}
    />
    <capacitor
      name="C15"
      schX={-10.98044}
      schY={-0.88197}
      schSectionName="mcu-core"
      capacitance="100pF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM1555C1H101JA01D"
      supplierPartNumbers={{ jlcpcb: ["C77177"] }}
      footprint="0402"
      pcbX={8.3}
      pcbY={8.5}
    />
    <capacitor
      name="C16"
      schX={-17.10044}
      schY={4.08803}
      schSectionName="mcu-core"
      capacitance="1uF"
      maxVoltageRating="10V"
      manufacturerPartNumber="GRM188R71A105KA61D"
      supplierPartNumbers={{ jlcpcb: ["C97888"] }}
      footprint="0603"
      pcbX={14}
      pcbY={-4.8}
    />
    <capacitor
      name="C17"
      schX={-15.86044}
      schY={4.08803}
      schSectionName="mcu-core"
      capacitance="47nF"
      maxVoltageRating="16V"
      manufacturerPartNumber="GRM155R71C473KA01D"
      supplierPartNumbers={{ jlcpcb: ["C77012"] }}
      footprint="0402"
      pcbX={10.5}
      pcbY={8.5}
    />
    <capacitor
      name="C18"
      schX={-6.54044}
      schY={0.88803}
      schSectionName="mcu-core"
      capacitance="4.7uF"
      maxVoltageRating="10V"
      manufacturerPartNumber="GRM188Z71A475KE15D"
      supplierPartNumbers={{ jlcpcb: ["C913474"] }}
      footprint="0603"
      pcbX={0.5}
      pcbY={6}
    />
    <capacitor
      name="C19"
      schX={-4.776}
      schY={5.24483}
      schSectionName="mcu-core"
      capacitance="4.7uF"
      maxVoltageRating="10V"
      manufacturerPartNumber="GRM188Z71A475KE15D"
      supplierPartNumbers={{ jlcpcb: ["C913474"] }}
      footprint="0603"
      pcbX={0.5}
      pcbY={4}
    />
    <capacitor
      name="C20"
      schX={-5.10044}
      schY={0.88803}
      schSectionName="mcu-core"
      capacitance="4.7uF"
      maxVoltageRating="10V"
      manufacturerPartNumber="GRM188Z71A475KE15D"
      supplierPartNumbers={{ jlcpcb: ["C913474"] }}
      footprint="0603"
      pcbX={0.5}
      pcbY={2}
    />
    <capacitor
      name="C21"
      schX={-3.86044}
      schY={0.88803}
      schSectionName="mcu-core"
      capacitance="1uF"
      maxVoltageRating="10V"
      manufacturerPartNumber="GRM188R71A105KA61D"
      supplierPartNumbers={{ jlcpcb: ["C97888"] }}
      footprint="0603"
      pcbX={3}
      pcbY={8.5}
    />
    <capacitor
      name="C22"
      schX={-2.62044}
      schY={0.88803}
      schSectionName="mcu-core"
      capacitance="100nF"
      maxVoltageRating="16V"
      manufacturerPartNumber="GRM155R71C104KA88D"
      supplierPartNumbers={{ jlcpcb: ["C71629"] }}
      footprint="0402"
      pcbX={6.1}
      pcbY={8.5}
    />
    <capacitor
      name="C23"
      schX={-1.38044}
      schY={0.88803}
      schSectionName="mcu-core"
      capacitance="100nF"
      maxVoltageRating="16V"
      manufacturerPartNumber="GRM155R71C104KA88D"
      supplierPartNumbers={{ jlcpcb: ["C71629"] }}
      footprint="0402"
      pcbX={4.5}
      pcbY={0}
    />
    <capacitor
      name="C24"
      schX={-0.14044}
      schY={0.88803}
      schSectionName="mcu-core"
      capacitance="100nF"
      maxVoltageRating="16V"
      manufacturerPartNumber="GRM155R71C104KA88D"
      supplierPartNumbers={{ jlcpcb: ["C71629"] }}
      footprint="0402"
      pcbX={3}
      pcbY={-5.5}
    />
    <capacitor
      name="C25"
      schX={1.09956}
      schY={0.88803}
      schSectionName="mcu-core"
      capacitance="100nF"
      maxVoltageRating="16V"
      manufacturerPartNumber="GRM155R71C104KA88D"
      supplierPartNumbers={{ jlcpcb: ["C71629"] }}
      footprint="0402"
      pcbX={2}
      pcbY={0}
    />

    <capacitor
      name="C26"
      schX={-13.68044}
      schY={3.88858}
      schSectionName="mcu-core"
      capacitance="12pF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM1555C1H120GA01D"
      supplierPartNumbers={{ jlcpcb: ["C161527"] }}
      footprint="0402"
      pcbX={5.2}
      pcbY={6.3}
    />
    <capacitor
      name="C27"
      schX={-12.59222}
      schY={5.73803}
      schSectionName="mcu-core"
      capacitance="12pF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM1555C1H120GA01D"
      supplierPartNumbers={{ jlcpcb: ["C161527"] }}
      footprint="0402"
      pcbX={5.2}
      pcbY={2}
    />
    <capacitor
      name="C28"
      schX={-12.77044}
      schY={0.67858}
      schSectionName="mcu-core"
      capacitance="12pF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM1555C1H120GA01D"
      supplierPartNumbers={{ jlcpcb: ["C161527"] }}
      footprint="0402"
      pcbX={0.8}
      pcbY={-2}
    />
    <capacitor
      name="C29"
      schX={-10.98044}
      schY={0.48803}
      schSectionName="mcu-core"
      capacitance="12pF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GRM1555C1H120GA01D"
      supplierPartNumbers={{ jlcpcb: ["C161527"] }}
      footprint="0402"
      pcbX={0.8}
      pcbY={-3.5}
    />
    <capacitor
      name="C30"
      schX={11.30044}
      schY={5.64771}
      schSectionName="radio"
      capacitance="0.8pF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GJM1555C1HR80BB01D"
      supplierPartNumbers={{ digikey: ["490-6080-1-ND"] }}
      footprint="0402"
      pcbX={12.7}
      pcbY={8.5}
    />
    <capacitor
      name="C31"
      schX={10.45538}
      schY={7.95}
      schSectionName="radio"
      capacitance="0.5pF"
      maxVoltageRating="50V"
      manufacturerPartNumber="GJM1555C1HR50BB01D"
      supplierPartNumbers={{ digikey: ["490-6077-1-ND"] }}
      footprint="0402"
      pcbX={15.95}
      pcbY={1.6}
    />
    <capacitor
      name="C60"
      schX={8.53039}
      schY={5.33975}
      schSectionName="radio"
      capacitance="1pF"
      maxVoltageRating="50V"
      manufacturerPartNumber="QSCF500Q1R0B1GV001T"
      supplierPartNumbers={{ digikey: ["712-QSCF500Q1R0B1GV001TCT-ND"] }}
      footprint="0402"
      pcbX={18.1}
      pcbY={1.6}
    />
    <inductor
      name="L10"
      schX={8.97863}
      schY={3.74137}
      schSectionName="radio"
      inductance="2.7nH"
      maxCurrentRating="300mA"
      manufacturerPartNumber="LRC0402CS2N7GV001T"
      supplierPartNumbers={{ digikey: ["712-1415-1-ND"] }}
      footprint="0402"
      pcbX={17.8}
      pcbY={-0.3}
    />
    <inductor
      name="L11"
      schX={7.00201}
      schY={5.29416}
      schSectionName="radio"
      inductance="3.9nH"
      maxCurrentRating="300mA"
      manufacturerPartNumber="LRC0402CS3N9GV001T"
      supplierPartNumbers={{
        digikey: ["712-LRC0402CS3N9GV001TCT-ND"],
      }}
      footprint="0402"
      pcbX={20.3}
      pcbY={1.6}
    />

    <resistor
      name="R16"
      schX={-2.43044}
      schY={2.64249}
      schSectionName="mcu-core"
      resistance="10k"
      tolerance="1%"
      manufacturerPartNumber="RC0402FR-0710KL"
      supplierPartNumbers={{ jlcpcb: ["C60490"] }}
      footprint="0402"
      pcbX={10}
      pcbY={-5.2}
    />
    <resistor
      name="R17"
      schX={-4.58044}
      schY={-1.08642}
      schSectionName="mcu-core"
      resistance="4.7k"
      tolerance="1%"
      manufacturerPartNumber="RC0402FR-074K7L"
      supplierPartNumbers={{ jlcpcb: ["C105871"] }}
      footprint="0402"
      pcbX={5.5}
      pcbY={-5.3}
    />
    <resistor
      name="R18"
      schX={-6.26644}
      schY={-3.71697}
      schSectionName="mcu-core"
      resistance="4.7k"
      tolerance="1%"
      manufacturerPartNumber="RC0402FR-074K7L"
      supplierPartNumbers={{ jlcpcb: ["C105871"] }}
      footprint="0402"
      pcbX={7.7}
      pcbY={-5.3}
    />
    <TactileSwitch
      name="SW2"
      schX={-4.44544}
      schY={2.65803}
      schSectionName="mcu-core"
      pcbX={19.5}
      pcbY={-3.8}
    />
    <TactileSwitch
      name="SW3"
      schX={-11.08044}
      schY={1.91803}
      schSectionName="mcu-core"
      pcbX={-19.5}
      pcbY={-7}
    />

    <trace from=".U5 > .VDD1" to="net.V3V3" thickness="0.3mm" />
    <trace from=".U5 > .VDD2" to="net.V3V3" thickness="0.3mm" />
    <trace from=".U5 > .VDD3" to="net.V3V3" thickness="0.3mm" />
    <trace from=".U5 > .VDD4" to="net.V3V3" thickness="0.3mm" />
    <trace from=".U5 > .VDD5" to="net.V3V3" thickness="0.3mm" />
    <trace from=".U5 > .VDDH" to="net.V3V3" thickness="0.3mm" />
    <trace from=".U5 > .VBUS" to="net.VBUS_USB" thickness="0.3mm" />
    <trace from=".U5 > .VSS" to="net.GND" routingPhaseIndex={2} />
    <trace from=".U5 > .VSS_PA" to="net.GND" routingPhaseIndex={2} />
    <trace from=".U5 > .VSS_EP" to="net.GND" routingPhaseIndex={2} />
    <trace
      from=".U5 > .D_POS"
      to="net.USB_DP"
      thickness="0.2704mm"
      maxViaCount={0}
    />
    <trace
      from=".U5 > .D_NEG"
      to="net.USB_DN"
      thickness="0.2704mm"
      maxViaCount={0}
    />

    <trace from=".U5 > .DEC1" to=".C14 > .pin1" />
    <trace from=".C14 > .pin2" to="net.GND" routingPhaseIndex={2} />
    <trace from=".U5 > .DEC3" to=".C15 > .pin1" />
    <trace from=".C15 > .pin2" to="net.GND" routingPhaseIndex={2} />
    <trace from=".U5 > .DCC" to=".L4 > .pin1" thickness="0.25mm" />
    <trace from=".L4 > .pin2" to=".L5 > .pin1" thickness="0.25mm" />
    <trace from=".L5 > .pin2" to="net.DEC4_6" thickness="0.25mm" />
    <trace from=".U5 > .DEC4" to="net.DEC4_6" thickness="0.25mm" />
    <trace from=".U5 > .DEC6" to="net.DEC4_6" thickness="0.25mm" />
    <trace from=".C16 > .pin1" to="net.DEC4_6" thickness="0.25mm" />
    <trace
      from=".C16 > .pin2"
      to="net.GND"
      routingPhaseIndex={2}
      thickness="0.25mm"
    />
    <trace from=".C17 > .pin1" to="net.DEC4_6" thickness="0.25mm" />
    <trace
      from=".C17 > .pin2"
      to="net.GND"
      routingPhaseIndex={2}
      thickness="0.25mm"
    />
    <trace from=".U5 > .DECUSB" to=".C18 > .pin1" />
    <trace from=".C18 > .pin2" to="net.GND" routingPhaseIndex={2} />
    <trace from=".C19 > .pin1" to="net.VBUS_USB" />
    <trace from=".C19 > .pin2" to="net.GND" routingPhaseIndex={2} />
    <trace from=".C20 > .pin1" to="net.V3V3" />
    <trace from=".C20 > .pin2" to="net.GND" routingPhaseIndex={2} />
    <trace from=".C21 > .pin1" to="net.V3V3" />
    <trace from=".C21 > .pin2" to="net.GND" routingPhaseIndex={2} />
    <trace from=".C22 > .pin1" to="net.V3V3" />
    <trace from=".C22 > .pin2" to="net.GND" routingPhaseIndex={2} />
    <trace from=".C23 > .pin1" to="net.V3V3" />
    <trace from=".C23 > .pin2" to="net.GND" routingPhaseIndex={2} />
    <trace from=".C24 > .pin1" to="net.V3V3" />
    <trace from=".C24 > .pin2" to="net.GND" routingPhaseIndex={2} />
    <trace from=".C25 > .pin1" to="net.V3V3" />
    <trace from=".C25 > .pin2" to="net.GND" routingPhaseIndex={2} />

    <trace from=".U5 > .XC1" to=".X1 > .XI" />
    <trace from=".U5 > .XC2" to=".X1 > .XO" />
    <trace from=".X1 > .CASE1" to="net.GND" routingPhaseIndex={2} />
    <trace from=".X1 > .CASE2" to="net.GND" routingPhaseIndex={2} />
    <trace from=".C26 > .pin1" to=".U5 > .XC1" />
    <trace from=".C26 > .pin2" to="net.GND" routingPhaseIndex={2} />
    <trace from=".C27 > .pin1" to=".U5 > .XC2" />
    <trace from=".C27 > .pin2" to="net.GND" routingPhaseIndex={2} />
    <trace from=".U5 > .XL1" to=".X2 > .pin1" />
    <trace from=".U5 > .XL2" to=".X2 > .pin2" />
    <trace from=".C28 > .pin1" to=".U5 > .XL1" />
    <trace from=".C28 > .pin2" to="net.GND" routingPhaseIndex={2} />
    <trace from=".C29 > .pin1" to=".U5 > .XL2" />
    <trace from=".C29 > .pin2" to="net.GND" routingPhaseIndex={2} />

    {/* JLC04161H-7628 baseline: 50 ohm coated GCPW, W=0.3059 mm, G=0.2032 mm. */}
    <trace
      from=".U5 > .ANT"
      to="net.RF_IN"
      thickness="0.3059mm"
      maxViaCount={0}
    />
    <trace
      from=".C30 > .pin1"
      to="net.RF_IN"
      thickness="0.3059mm"
      maxViaCount={0}
    />
    <trace from=".C30 > .pin2" to="net.GND" routingPhaseIndex={2} />
    <trace
      from=".L3 > .pin1"
      to="net.RF_IN"
      thickness="0.3059mm"
      maxViaCount={0}
    />
    <trace
      from=".L3 > .pin2"
      to="net.RF_ANT"
      thickness="0.3059mm"
      maxViaCount={0}
    />
    <trace
      from=".C31 > .pin1"
      to="net.RF_ANT"
      thickness="0.3059mm"
      maxViaCount={0}
    />
    <trace from=".C31 > .pin2" to="net.GND" routingPhaseIndex={2} />
    <trace
      from=".C60 > .pin1"
      to="net.RF_ANT"
      thickness="0.3059mm"
      maxViaCount={0}
    />
    <trace
      from=".C60 > .pin2"
      to=".L10 > .pin1"
      thickness="0.2mm"
      maxViaCount={0}
    />
    <trace
      from=".C60 > .pin2"
      to=".L11 > .pin1"
      thickness="0.3059mm"
      maxViaCount={0}
    />
    <trace from=".L10 > .pin2" to="net.GND" routingPhaseIndex={2} />
    <trace
      from=".L11 > .pin2"
      to=".A1 > .ANT"
      thickness="0.3059mm"
      maxViaCount={0}
    />

    <trace from=".U5 > .RESET" to="net.MCU_RESET" />
    <trace from=".R16 > .pin1" to="net.MCU_RESET" />
    <trace from=".R16 > .pin2" to="net.V3V3" />
    <trace from=".SW2 > .pin1" to="net.MCU_RESET" />
    <trace from=".SW2 > .pin2" to="net.GND" routingPhaseIndex={2} />
    <trace from=".SW3 > .pin1" to=".U5 > .P1_11" />
    <trace from=".SW3 > .pin2" to="net.GND" routingPhaseIndex={2} />

    <trace from=".U5 > .P0_26" to="net.I2C_SDA" />
    <trace from=".U5 > .P0_27" to="net.I2C_SCL" />
    <trace from=".R17 > .pin1" to="net.I2C_SDA" />
    <trace from=".R17 > .pin2" to="net.V3V3" />
    <trace from=".R18 > .pin1" to="net.I2C_SCL" />
    <trace from=".R18 > .pin2" to="net.V3V3" />

    <trace from=".U5 > .P0_06" to="net.GNSS_RX" />
    <trace from=".U5 > .P0_08" to="net.GNSS_TX" />
    <trace from=".U5 > .P0_11" to="net.GNSS_PPS" />
    <trace from=".U5 > .P0_12" to="net.GNSS_EVENT" />
    <trace from=".U5 > .P0_15" to="net.GNSS_RESET" />

    <trace from=".U5 > .P0_19" to="net.SD_SCK" />
    <trace from=".U5 > .P0_20" to="net.SD_MOSI" />
    <trace from=".U5 > .P0_22" to="net.SD_MISO" />
    <trace from=".U5 > .P0_24" to="net.SD_CS" />
    <trace from=".U5 > .P0_25" to="net.SD_DETECT" />

    <trace from=".U5 > .P0_17" to="net.EPD_SCK" />
    <trace from=".U5 > .P0_21" to="net.EPD_MOSI" />
    <trace from=".U5 > .P0_23" to="net.EPD_CS" />
    <trace from=".U5 > .P0_16" to="net.EPD_DC" />
    <trace from=".U5 > .P0_13" to="net.EPD_RESET" />
    <trace from=".U5 > .P0_14" to="net.EPD_BUSY" />

    <trace from=".U5 > .P0_28" to="net.PMIC_INT" />

    <trace from=".J6 > .VTREF" to="net.V3V3" />
    <trace from=".J6 > .SWDIO" to=".U5 > .SWDIO" />
    <trace from=".J6 > .SWDCLK" to=".U5 > .SWDCLK" />
    <trace from=".J6 > .SWO" to=".U5 > .SWO" />
    <trace from=".J6 > .RESET" to="net.MCU_RESET" />
    <trace from=".J6 > .GND1" to="net.GND" routingPhaseIndex={2} />
    <trace from=".J6 > .GND2" to="net.GND" routingPhaseIndex={2} />
    <trace from=".J6 > .GND_DETECT" to="net.GND" routingPhaseIndex={2} />

    <trace from=".J7 > .GND" to="net.GND" routingPhaseIndex={2} />
    <trace from=".J7 > .3V3" to="net.V3V3" />
    <trace from=".J7 > .UART_TX" to="net.GNSS_TX" />
    <trace from=".J7 > .UART_RX" to="net.GNSS_RX" />
    <trace from=".J7 > .PPS" to="net.GNSS_PPS" />
    <trace from=".J7 > .I2C_SDA" to="net.I2C_SDA" />
    <trace from=".J7 > .I2C_SCL" to="net.I2C_SCL" />
    <trace from=".J7 > .SPI_SCK" to="net.SD_SCK" />
    <trace from=".J7 > .SPI_MOSI" to="net.SD_MOSI" />
    <trace from=".J7 > .SPI_MISO" to="net.SD_MISO" />
  </group>
);
