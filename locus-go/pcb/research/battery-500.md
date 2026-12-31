# Previous 500 mAh battery packaging basis

Research date: 2026-11-05.

This note records the previous battery choice. Use [the larger battery note](battery-larger.md) for the current case. The source facts below are kept for reference.

## Result

Use Adafruit product 1578 as the packaging basis for the 48 x 70 mm case. Keep its protection circuit and 2-pin JST-PH lead. Do not use the removed 59.5 x 78.5 mm pack. This is a packaging choice, not a purchase or charge instruction. There is no runtime guarantee. [1][2]

Reserve **30.5 x 38 x 5.5 mm** for the battery body. Put the lead exit on one 30.5 mm edge. Reserve a separate route and connector pocket outside this body space. Do not count the 100 mm lead or JST plug as part of the body envelope. [2, p. 5]

**Design assumption:** This reserved body space includes an allowance for assembly and possible cycle growth. The maker gives no numerical growth allowance or maximum aged-pack dimensions. Thus, 5.5 mm is not a verified lifetime thickness limit. Do not clamp or compress the pouch to fit this space. Final physical fit needs a current supplied pack and a confirmed growth requirement. [1][2, pp. 3-5]

## Page 5 drawing

The complete five-page PDF was read. Page 5 was also viewed as a rendered drawing. Its header identifies PKCELL Li-Polymer 503035 500mAh 3.7V with PCM, document QA.S.0228, Edition A, valid date 2014-08-21. [2]

| Feature | Drawing value | Upper drawing limit |
| --- | --- | --- |
| Pack width | 30 +/-0.1 mm | 30.1 mm |
| Pack length, including the drawn PCM end | 35 +/-0.1 mm | 35.1 mm |
| Pack thickness | 5.0 +/-0.1 mm | 5.1 mm |
| Lead length | 100 mm | No tolerance given |

The length dimension runs from the bottom of the pouch to the top of the orange PCM end. It is not a cell-only 35 mm length to which a second PCM length must be added. The width and thickness dimensions cover the drawn body, not the loose lead or plug. [2, p. 5]

The PCM is at one short edge. The drawing labels it `1S PCM`, `IC:S-8261AAJMD`, and `MOSFET 8814`. The red and black leads exit near the middle of that edge. Both leads are marked `UL1007 24#`. The plug is marked `JST PH-2P`, with a `Reverse the plug` note. Do not infer electrical polarity from the connector family or a generic PCB footprint. [2, p. 5]

The drawing gives no connector envelope, wire bend radius, exit-position tolerance, PCM-only height, or tape-build tolerance. Do not invent those as maker dimensions. Keep the lead and plug beside the pouch, not trapped beneath it. This routing rule is a design assumption, not a dimension in the drawing.

## Product-page conflict

Adafruit lists 29 x 36 x 4.75 mm, 10.5 g, a 102 mm power lead, and a pre-attached 2-pin JST-PH connector. It states that the pack has protection against overcharge, low voltage, and output shorts. [1]

These dimensions do not match the PDF drawing. Do not replace the page 5 maxima with the smaller shop thickness or width. Conversely, keep the shop's longer 36 mm length in the packaging basis. The combined body envelope from both sources is therefore **30.1 x 36 x 5.1 mm**. The reserved 30.5 x 38 x 5.5 mm space exceeds it by 0.4 x 2 x 0.4 mm in total. These differences are total envelope margins, not clearance at each side. [1][2, p. 5]

Adafruit states that, from 2022-06-10, the end of the JST cable is taped sideways to the top of the battery to prevent accidental rips. The 2014 drawing does not show this change. It does not establish a current taped-wire bulge limit. Leave access for the lead exit and do not force the lead flat against the pouch. [1][2, p. 5]

The PDF title and page headers say 503035. Section 2.2 on page 2 instead says `LP-523334 3.7V 500mAh with PCM`. This is an unresolved source conflict, not proof that the supplied product is a second identified pack. The product page links this exact PDF. Use the explicit drawing and the larger shop length for a provisional packaging basis, not a guaranteed incoming-part specification. [1][2, p. 2]

No alternative pack survey was needed. The explicit drawing is small enough for the requested reserve.

## Charge, cycle, and growth limits

These are source conditions only. No battery is being charged in this work.

- The PDF states nominal 500 mAh and minimum 450 mAh. It gives 3.7 V nominal and 3.0 V discharge cutoff. [2, p. 2]
- Standard charge is 0.2C constant current, then 4.2 V constant voltage, with 0.01C cutoff. At nominal 500 mAh, these are 100 mA and 5 mA. Quick charge is 1C, or 500 mA, with the same voltage and cutoff. [2, p. 2]
- Adafruit says to use a Li-ion/Li-poly CC/CV charger at 500 mA or less. It says these packs have no built-in thermistor. Protection is not a charger. [1]
- The PDF permits charge at 0 to 45 C and discharge at -20 to 60 C. It gives 1C maximum continuous discharge. These limits do not establish safe case temperatures in a finished product. [2, p. 2]
- The stated cycle test uses standard charge, 0.2C discharge to 3.0 V, and a 30-minute rest between charge and discharge. The criterion is more than 500 cycles until discharge capacity is below 60% of nominal capacity. This is not a runtime or swelling guarantee. [2, pp. 2-3]
- Standard tests use new batteries within one week of shipment, with no more than five prior cycles. The default test environment is 20 +/-5 C and 45-85% RH. The drawing does not state a charged-state thickness, an aged thickness, or a cycle-growth factor. [2, pp. 3, 5]
- The PDF warns that performance degrades with time and that misuse can cause electrolyte leakage. Adafruit says not to bend, crush, puncture, or use a damaged pack. The 0.4 mm total thickness margin is an explicit model assumption only. [1][2, pp. 3-4]

## Primary sources

[1] Adafruit, [Lithium Ion Polymer Battery - 3.7v 500mAh, product 1578](https://www.adafruit.com/product/1578). Product description, Technical Details, and Revision History. Read on 2026-11-05.

[2] Shenzhen PKCELL Battery Co., Ltd., [Li-Polymer 503035 500mAh 3.7V with PCM](https://cdn-shop.adafruit.com/product-files/1578/Datasheet.pdf). QA.S.0228, Edition A, 2014-08-21. Pages 1-5; drawing on page 5. Read on 2026-11-05.

## Source-file access

The attempt to save the exact PDF and product HTML under `pcb/reference/battery-500/` was blocked by the active permission classifier. The command only downloaded the two user-named non-executable documents. It did not execute downloaded code. No alternate download route was used. Exact local source files and hashes are not yet available from this agent. The remote documents were read; the PDF drawing and charge table were inspected in the browser.

No builds, tests, lint, formatters, electrical validation, charging, or purchases were performed.
