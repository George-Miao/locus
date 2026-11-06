import type { FuseProps } from "@tscircuit/props";

export const A_0467002_NRHF = (
  props: Omit<FuseProps, "currentRating" | "voltageRating">,
) => {
  return (
    <fuse
      currentRating="2A"
      voltageRating="32V"
      schShowRatings
      supplierPartNumbers={{
        jlcpcb: ["C187605"],
      }}
      manufacturerPartNumber="0467002.NRHF"
      footprint="smdpads2_p1.5067mm_pw0.8065mm_ph0.864mm_cyw3.294mm_cyh1.77mm"
      cadModel={{
        objUrl:
          "https://modelcdn.tscircuit.com/easyeda_models/assets/C187605.obj?uuid=f9b4c9f684154bb3a64f336476a603d6",
        stepUrl:
          "https://modelcdn.tscircuit.com/easyeda_models/assets/C187605.step?uuid=f9b4c9f684154bb3a64f336476a603d6",
        pcbRotationOffset: 0,
        modelOriginPosition: {
          x: -0.000012700000070253736,
          y: -0.000012700000070253736,
          z: 0,
        },
      }}
      {...props}
    />
  );
};
