import { ABS07_32_768KHZ_9_T } from "../imports/ABS07_32_768KHZ_9_T/ABS07_32_768KHZ_9_T";
import { MDBT50Q_1MV2 } from "../imports/MDBT50Q_1MV2/MDBT50Q_1MV2";
import {
  DevelopmentHeader,
  SideTactileSwitch,
  SwdHeader,
  TactileSwitch,
} from "./parts";

export const McuCircuit = () => (
  <group
    name="MCU"
    pcbX={0}
    pcbY={0}
    schTitle="nRF52840 module"
    schSheetName="Main"
    schX={0}
    schY={0}
    schWidth={32}
    schHeight={32}
    schPadding="1mm"
  >
    <MDBT50Q_1MV2 layer="bottom" name="U5"
    schX={-0.01044}
    schY={13.08803}
    schSectionName="mcu-core"
    pcbX={22}
    pcbY={3}
    pcbRotation={-90} />
    <ABS07_32_768KHZ_9_T layer="bottom" name="X2"
    schX={-5.30044}
    schY={13.41858}
    schSectionName="mcu-core"
    loadCapacitance="9pF"
    pcbX={8.5}
    pcbY={0}
    pcbRotation={90} />
    {/* Raytac 230606 Eagle body is centered at (0,0). U5's body center
        is X=22, Y=3. Local +Y is the chip-antenna end; bottom -90
        degrees points it toward the +X edge. The body ends at X=29.75,
        2.65 mm inside the PCB edge. Keep copper off X=25.95..32.4,
        Y=-3.25..9.25 on all four layers, including the strip between
        Raytac's 30.75 mm reserve end and the finished PCB edge.
        The 1.6 x 1.2 mm module-facing feed clearance is on the bottom
        layer only. */}
    <keepout
      shape="rect"
      pcbX={29.175}
      pcbY={3}
      width="6.45mm"
      height="12.5mm"
      layers={["top", "inner1", "inner2", "bottom"]}
      excludeRefs={[".U5"]}
    />
    <keepout
      shape="rect"
      pcbX={25.35}
      pcbY={1.5}
      width="1.2mm"
      height="1.6mm"
      layers={["bottom"]}
      excludeRefs={[".U5"]}
    />
    {/* J7 sits at the north head, beyond the DAN-F10N 60.2 mm
        layer-change boundary. Its 25.4 +/- 0.35 x 2.54 +/- 0.15 mm body
        stays horizontal and clear of the corner screw holes. J6 remains in
        the uncovered service strip east of the U6 reserve. Both tail fields
        stay inside their body plans. The J6 even-pin row faces U5. */}
    <SwdHeader layer="bottom" name="J6"
    schX={19.5}
    schY={11}
    schSectionName="debug"
    supplierPartNumbers={{
      digikey: ["SAM8798-ND"],
      jlcpcb: ["C19191796"],
    }}
    pcbX={25}
    pcbY={16.75}
    pcbRotation={0} />
    <DevelopmentHeader layer="bottom" name="J7"
    schX={20.5}
    schY={8.8}
    schSectionName="debug"
    pcbX={0}
    pcbY={79}
    pcbRotation={0} />

    <capacitor layer="bottom" name="C19"
    schX={3.974}
    schY={16.34483}
    schSectionName="mcu-core"
    capacitance="10uF"
    maxVoltageRating="25V"
    manufacturerPartNumber="CL21A106KAYNNNE"
    supplierPartNumbers={{ jlcpcb: ["C15850"], digikey: ["1276-2891-1-ND"] }}
    footprint="0805"
    pcbX={12}
    pcbY={7}
    pcbRotation={0} />
    <capacitor layer="bottom" name="C20"
    schX={3.64956}
    schY={11.98803}
    schOrientation="vertical"
    schSectionName="mcu-core"
    capacitance="10uF"
    maxVoltageRating="25V"
    manufacturerPartNumber="CL21A106KAYNNNE"
    supplierPartNumbers={{ jlcpcb: ["C15850"], digikey: ["1276-2891-1-ND"] }}
    footprint="0805"
    pcbX={11.5}
    pcbY={2}
    pcbRotation={0} />
    <netlabel
      net="V3V3"
      connectsTo=".C20 > .pin1"
      schX={3.64956}
      schY={12.58803}
      anchorSide="bottom"
    />
    <netlabel
      net="GND"
      connectsTo=".C20 > .pin2"
      schX={3.64956}
      schY={11.38803}
      anchorSide="top"
    />
    {/* Raytac Rev L p35 retains an external 32.768 kHz crystal in the
        shipped test-code LDO mode. Keep X2 with its 9 pF load network;
        LF oscillator configuration and startup remain firmware concerns. */}
    <capacitor layer="bottom" name="C28"
    schX={-4.02044}
    schY={11.77858}
    schSectionName="mcu-core"
    capacitance="12pF"
    maxVoltageRating="50V"
    manufacturerPartNumber="GRM1555C1H120GA01D"
    supplierPartNumbers={{ jlcpcb: ["C161527"] }}
    footprint="0402"
    pcbX={9.8}
    pcbY={4}
    pcbRotation={180} />
    <capacitor layer="bottom" name="C29"
    schX={-6.75}
    schY={11.6}
    schSectionName="mcu-core"
    capacitance="12pF"
    maxVoltageRating="50V"
    manufacturerPartNumber="GRM1555C1H120GA01D"
    supplierPartNumbers={{ jlcpcb: ["C161527"] }}
    footprint="0402"
    pcbX={9.8}
    pcbY={-3.5}
    pcbRotation={180} />

    <resistor layer="bottom" name="R16"
    schX={6.31956}
    schY={13.74249}
    schSectionName="mcu-core"
    resistance="10k"
    tolerance="1%"
    manufacturerPartNumber="RC0402FR-0710KL"
    supplierPartNumbers={{ jlcpcb: ["C60490"] }}
    footprint="0402"
    pcbX={19.5}
    pcbY={-8.5} />
    <resistor layer="bottom" name="R17"
    schX={4.16956}
    schY={10.01358}
    schSectionName="mcu-core"
    resistance="4.7k"
    tolerance="1%"
    manufacturerPartNumber="RC0402FR-074K7L"
    supplierPartNumbers={{ jlcpcb: ["C105871"] }}
    footprint="0402"
    pcbX={13}
    pcbY={18.5}
    pcbRotation={0} />
    <resistor layer="bottom" name="R18"
    schX={2.48356}
    schY={7.38303}
    schSectionName="mcu-core"
    resistance="4.7k"
    tolerance="1%"
    manufacturerPartNumber="RC0402FR-074K7L"
    supplierPartNumbers={{ jlcpcb: ["C105871"] }}
    footprint="0402"
    pcbX={16}
    pcbY={18.5}
    pcbRotation={0} />
    <netlabel
      net="MCU_RESET"
      connectsTo=".R16 > .pin1"
      schX={5.61956}
      schY={13.74249}
      anchorSide="right"
    />
    <netlabel
      net="V3V3"
      connectsTo=".R16 > .pin2"
      schX={7.01956}
      schY={13.74249}
      anchorSide="left"
    />
    <netlabel
      net="V3V3"
      connectsTo=".R17 > .pin2"
      schX={4.86956}
      schY={10.01358}
      anchorSide="left"
    />
    <TactileSwitch layer="bottom" name="SW2"
    schX={4.30456}
    schY={14.6}
    schSectionName="mcu-core"
    pcbX={9}
    pcbY={-5} />
    <netlabel
      net="MCU_RESET"
      connectsTo=".SW2 > .pin1"
      schX={3.43456}
      schY={14.6}
      anchorSide="right"
    />
    <netlabel
      net="GND"
      connectsTo=".SW2 > .pin2"
      schX={5.17456}
      schY={14.6}
      anchorSide="left"
    />
    <SideTactileSwitch layer="bottom" name="SW3"
    schX={-6.05}
    schY={7.1}
    schSectionName="mcu-core"
    supplierPartNumbers={{ jlcpcb: ["C79149"] }}
    pcbX={-30.5}
    pcbY={-62.4425}
    pcbRotation={-90} />


    {/* Raytac MDBT50Q-1MV2 Rev L pp35,40,42: at V3V3 (<3.6 V),
        power VDD pad 28; leave VDDH 30 and DCCH 31 open. Supply VBUS
        pad 32 from USB 5 V and keep the native USB data pair. The module
        contains the 32 MHz crystal, Reg1 inductor, RF match and antenna. */}
    <trace from=".U5 > .VDD" to="net.V3V3" thickness="0.3mm" />
    <trace from=".U5 > .VBUS" to="net.VBUS_USB" thickness="0.3mm" />
    <trace from=".U5 > .GND_1" to="net.GND" routingPhaseIndex={4} />
    <trace from=".U5 > .GND_2" to="net.GND" routingPhaseIndex={4} />
    <trace from=".U5 > .GND_15" to="net.GND" routingPhaseIndex={4} />
    <trace from=".U5 > .GND_33" to="net.GND" routingPhaseIndex={4} />
    <trace from=".U5 > .GND_55" to="net.GND" routingPhaseIndex={4} />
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

    <trace from=".C19 > .pin1" to="net.VBUS_USB" />
    <trace from=".C19 > .pin2" to="net.GND" routingPhaseIndex={4} />

    <trace
      from=".U5 > .XL1"
      to=".X2 > .pin1"
      thickness="0.2mm"
      maxViaCount={0}
    />
    <trace
      from=".U5 > .XL2"
      to=".X2 > .pin2"
      thickness="0.2mm"
      maxViaCount={0}
    />
    <trace
      from=".C28 > .pin1"
      to=".U5 > .XL1"
      thickness="0.2mm"
      maxViaCount={0}
    />
    <trace from=".C28 > .pin2" to="net.GND" routingPhaseIndex={4} />
    <trace
      from=".C29 > .pin1"
      to=".U5 > .XL2"
      thickness="0.2mm"
      maxViaCount={0}
    />
    <trace from=".C29 > .pin2" to="net.GND" routingPhaseIndex={4} />


    <trace from=".U5 > .RESET" to="net.MCU_RESET" />
    <trace from=".SW3 > .CONTACT_1" to=".U5 > .P1_11" />
    <trace from=".SW3 > .CONTACT_1_DUP" to=".U5 > .P1_11" />
    <trace from=".SW3 > .CONTACT_2" to="net.GND" routingPhaseIndex={4} />
    <trace from=".SW3 > .MOUNT_GND_1" to="net.GND" routingPhaseIndex={4} />
    <trace from=".SW3 > .MOUNT_GND_2" to="net.GND" routingPhaseIndex={4} />

    {/* Raytac Rev L section 2.5: pads 19=P0.26 SDA, 16=P0.27 SCL. */}
    <trace from=".U5 > .P0_26" to="net.I2C_SDA" />
    <trace from=".U5 > .P0_27" to="net.I2C_SCL" />
    <trace from=".R17 > .pin1" to="net.I2C_SDA" />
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
    <trace from=".J6 > .GND1" to="net.GND" routingPhaseIndex={4} />
    <trace from=".J6 > .GND2" to="net.GND" routingPhaseIndex={4} />
    <trace from=".J6 > .GND_DETECT" to="net.GND" routingPhaseIndex={4} />

    <trace from=".J7 > .GND" to="net.GND" routingPhaseIndex={4} />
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
