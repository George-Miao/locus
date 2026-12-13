# Larger protected battery packaging basis

Research date: 2026-11-06.

## Recommended pack and CAD space

Use **LiPol LP543450, 3.7 V, 1000 mAh, with PCM and 2-pin JST PHR-2**, as shown in maker drawing **FD_3255_70**, dated 2019-07-18. The drawing specifies 1000 mAh minimum, 1030 mAh typical, a protection circuit, two wires, and no thermistor. Select this complete pack configuration, not a bare cell with the same model code. [1][2]

| Body dimension | Drawing value | Upper limit |
| --- | --- | --- |
| Width | 34 +/-0.5 mm | 34.5 mm |
| Length | 50 +/-1.0 mm | 51.0 mm |
| Thickness | 5.4 +/-0.3 mm | 5.7 mm |

The drawing was read as text and viewed as a drawing. The length dimension covers the body, including its PCM end. The cross-section shows the PCM and tape within the body thickness. Do not add a second PCM length to the 51 mm upper limit. The wires and plug are outside these body limits. [1]

Reserve **35 x 52 x 6.2 mm** for the battery body in CAD, in width x length x thickness order. This exceeds the drawing limits by 0.5 x 1.0 x 0.5 mm in total, not at each side. Keep a **separate 8 mm bottom connector area** and a clear wire path outside the body space. These spaces are design assumptions. The 5.7 mm body limit is 0.2 mm above the preferred 5.5 mm limit. The CAD space is 0.7 mm above it.

The drawing shows red and black UL1571 AWG24 wires. It gives **50 +/-3 mm** from the body end to the plug body. This dimension does not include the plug length. The connector is JST PHR-2. The drawing does not give the plug dimensions, wire bend radius, or lead-exit position tolerance. Confirm the pin order against the selected board connector. [1]

## Plug and lead space for the test boards

The [JST PH drawing](https://www.jst.com/wp-content/uploads/2021/09/ePH.pdf),
page 1, gives a 7.6 mm side-entry header and a 9.6 mm mated length.
The pins are 6.25 mm from the opening. The plug extends about 8.25 mm
from the pin row. At PCB Y=131.45 mm, the old plug reached Y=123.20 mm.
The maximum pack reaches Y=124.25 mm. The two parts overlapped by 1.05 mm.

J101 now faces increasing PCB X. Its pins are at X=86.5 mm, Y=128.4 mm
(positive) and 130.4 mm (ground). The mated space ends at X=95.15 mm.
The 6.6 mm width leaves 1.35 mm to the battery reserve. The notch assumes
a lead exit at case X=12 to 17 mm, on the side of the USB socket. Fit an
insulator between the leads and the shell. Check the actual exit, bend
radius, slack, connector engagement and polarity with an unpowered sample.
The drawing does not specify these tolerances.

## Other packs checked

| Pack | Primary-source body size, width x length x thickness | Decision |
| --- | --- | --- |
| TinyCircuits ASR00012, 1000 mAh | 30 +/-2 x 40 +/-3 x 8 +/-0.5 mm; upper limits 32 x 43 x 8.5 mm | Protected and short enough, but much thicker than the preferred limit. The 2-pin plug is JST SH, not PH. Wire length is 60 +/-5 mm. [3][4, p. 1] |
| Adafruit 258, 1200 mAh | Shop: 34 x 62 x 5 mm. Pack drawing: 35 +/-0.3 x 62 +/-0.3 x 5.0 +/-0.3 mm; upper limits 35.3 x 62.3 x 5.3 mm | Protected, with a 2-pin JST-PH lead, but too long for the requested body limit and separate bottom connector area. The drawing also exceeds the preferred 35 mm width. [5][6, p. 5] |

The TinyCircuits drawing includes the taped protection end in its body length. Its datasheet warns that thickness can increase at high temperature, but gives no numerical growth limit. The Adafruit drawing includes its PCM end and shows a 100 mm lead outside the body. The shop and drawing widths differ; do not use the smaller shop width as a maximum. [4, p. 1][6, p. 5]

## Missing limits

The recommended LiPol drawing gives a complete new-pack body limit, not a lifetime growth limit. It does not state aged-pack dimensions, a cycle-growth allowance, a charged-state thickness condition, or a separate tape-build tolerance. The extra CAD space is not a verified swelling allowance. Do not compress the pouch to make it fit. [1]

Current supply to drawing FD_3255_70 is not confirmed. The maker's 2019 list gives the matching nominal size. A different maker page labels a pack LP543450 but gives 71 x 60 x 3.3 mm and no connector. That page conflicts with the identified drawing. Do not use the model code alone to approve a substitute. Obtain the current complete-pack drawing before a purchase or production release. [1][2][7]

This note sets a provisional CAD space only. It does not prove physical fit, wire routing, battery retention, electrical compatibility, safe charging, or runtime. No pack was bought or charged. No build, test, lint, or formatter was run. The blocked Adafruit 1578 downloads were not retried.

## Primary sources

[1] LiPol Battery Co., Ltd., [LP543450 1000mAh 3.7V with PCM, JST PHR-2](https://www.lipolbattery.com/LiPo-Battery-Datahseet/LiPo_Battery_LP543450_3.7V_1000mAh.pdf). Drawing FD_3255_70, 2019-07-18, one page.

[2] LiPol Battery Co., Ltd., [LiPoly Battery List 2019](https://www.lipolbattery.com/lipoly-battery.html). LP543450 row: 1000 mAh, 50 mm length, 34 mm width, 5.4 mm thickness.

[3] TinyCircuits, [Lithium Ion Polymer Battery 3.7V 1000mAh](https://tinycircuits.com/products/lithium-ion-polymer-battery-3-7v-1000mah). Product description and technical specifications.

[4] TinyCircuits, [ASR00012 1000mAh battery datasheet](https://files.tinycircuits.com/Datasheets/ASR00012_1000mAh.pdf). Revision 1, July 2022. Pack drawing on page 1; protection circuit data on pages 7-8. The product page also links the [current repository copy](https://github.com/TinyCircuits/LaTex-Battery-Datasheets/raw/main/Datasheet_1000mAh.pdf).

[5] Adafruit, [Lithium Ion Polymer Battery - 3.7v 1200mAh, product 258](https://www.adafruit.com/product/258). Product description and technical details.

[6] Shenzhen PKCELL Battery Co., Ltd., [Li-Polymer 503562 1200mAh 3.7V with PCM](https://cdn-shop.adafruit.com/product-files/258/C101-_Li-Polymer_503562_1200mAh_3.7V_with_PCM_APPROVED_8.18.pdf). QA.S.0228, Edition A, 2014-07-28. Pack drawing on page 5.

[7] LiPol Battery Co., Ltd., [High Energy Density LiPo Battery](https://www.lipolbattery.com/Experience-Next-Level-Performance-High-Power-LiPo-Battery.html). Conflicting LP543450 table; not used for the CAD limits.
