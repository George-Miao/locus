import type { InductorProps } from "@tscircuit/props";

// TI SLUSEC8C Rev C Table 9-1 lists this part for TPS628501/502 at 2.25 MHz.
// Murata DFE252012P page 1 specifies 0.47 uH +/-20%, 5.2 A at 30% inductance
// loss, 4.0 A at 40 C rise, 27 mohm maximum DCR, and -40 to 125 C operation.
// Its recommended land is 2.8 mm overall with a 1.2 mm inner gap and 2.0 mm
// height: two 0.8 x 2.0 mm pads on 2.0 mm centers.
export const DFE252012PD_R47M_P2 = (
  props: Omit<InductorProps, "inductance">,
) => (
  <inductor
    inductance="0.47uH"
    maxCurrentRating="4A"
    manufacturerPartNumber="DFE252012PD-R47M=P2"
    datasheetUrl="https://www.murata.com/-/media/webrenewal/products/inductor/chip/tokoproducts/wirewoundmetalalloychiptype/m_dfe252012pd.ashx?la=en"
    supplierPartNumbers={{
      digikey: ["490-DFE252012PD-R47M=P2CT-ND"],
    }}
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
        <silkscreenrect width="2.7mm" height="2.2mm" strokeWidth="0.15mm" />
      </footprint>
    }
    {...props}
  />
);
