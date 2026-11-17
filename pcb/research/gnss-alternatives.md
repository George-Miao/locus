# DAN-F10N replacement options

Historical part comparison, checked on 2026-11-12 UTC.
The later design now uses MAX-F10S-00B and a KYOCERA AVX 9002137 chip antenna.
See [the current GNSS design](max-f10s-antenna.md). The rankings and stock
readings below describe the earlier selection work, not the current BOM.
No part was ordered or reserved during that comparison.

## Recommendation

- **Keep L1/L5 and an integrated antenna:** **LOCOSYS LS2003H-V2** is the
  first compact SMD candidate for a prototype. Its 14 x 9.6 x 2 mm body
  includes the antenna. A retail stock claim and price are now verified,
  but JLC supply is not. It needs a new antenna layout, current allowance,
  and interface review. Use V2, not V3.
- **Keep L1/L5 with verified JLC receiver stock:** use
  **MAX-F10S-00B / C30005563**. It supports 3.3 V I/O and uses u-blox UBX/NMEA.
  It needs a separate L1/L5 antenna. Its small receiver body is not the
  size of the complete GNSS assembly.
- **Reduce cost with an integrated antenna:** use **LC86GLAMD / C5943068**
  as the first candidate. It has good observed supply and a larger patch
  than the other LC86G variants. **It loses L5.** It still needs reflow.
- **Reduce the integrated module width further:** **LC86GAAMD / C21191107**
  has a 16 mm body and almost the same price. It has GPS, Galileo and BeiDou,
  but not GLONASS. It also loses L5 and still has hidden solder pads.
- **Make local solder access easier:** **L86-M33 / C909689** has only 12
  edge pads. It is an older L1-only receiver and needs UART level adaptation.
  Accessible pads do not establish a maker-approved hand-solder process.
- **Keep the existing PCB:** the confirmed hardware-compatible successor is
  **DAN-F10N-01B**. It does not reduce size or soldering difficulty. Immediate
  stock was not verified, and its changed firmware needs a software review.

These rankings are engineering judgments from the sources below. They are
not measured GNSS performance in the Locus case. Except for the DAN successor,
these parts need a new footprint and routing, not a BOM-only substitution.

## Price and supply

Direct JLC component-detail records were checked for the exact order codes.
Prices are USD per module at the 1-9 quantity tier. They exclude antennas,
level-shift parts, assembly, setup, inspection, shipping and tax.

| Exact part | JLC code and source | Unit USD | stockCount | canPresaleNumber |
| --- | --- | ---: | ---: | ---: |
| Current DAN-F10N-00B | [C49114623][a-dan] | 45.6619 | 0 | 0 |
| LC86GLAMD | [C5943068][a-la] | 7.8593 | 675 | 465 |
| LC86GAAMD | [C21191107][a-aa] | 7.8511 | 208 | 140 |
| L86-M33 | [C909689][a-l86] | 8.1651 | 1875 | 1590 |
| SAM-M10Q-00B | [C5443880][a-sam] | 20.0120 | 143 | 121 |
| MAX-F10S-00B | [C30005563][a-max] | 17.3835 | 213 | 208 |
| NEO-F10N-00B | [C21709333][a-neo] | 23.1884 | 5 | 0 |
| LC29HAAMD | [C22403415][a-lc29] | 13.2846 | 81 | 0 |

For these records, overseasStockCount equalled stockCount. Do not add the two
fields. All returned isBuyComponent=1 and minPurchaseNum=1. These fields are
not stock reservations or proof that all reported stock can be allocated to
one assembly order. A zero purchase counter is not proof of zero total stock.

No exact JLC/LCSC stock was verified for DAN-F10N-01B or LOCOSYS LS2003H-V2.
LS2003H-V2 now has a verified retail listing with a price and an in-stock
claim; see its section below. A failed catalogue search is not proof of
no supply.

JLC parts bought for its assembly library are not a source of loose parts for
home soldering. Separate LCSC observations were:

| Exact loose part | LCSC source | Reported stock | Quantity-one USD |
| --- | --- | ---: | ---: |
| LC86GLAMD | [C5943068][l-la] | 217 | 7.9367 |
| L86-M33 | [C909689][l-l86] | 1314 | 8.1810 |
| SAM-M10Q-00B | [C5443880][l-sam] | 131 | 20.2120 |
| MAX-F10S-00B | [C30005563][l-max] | 207 | 17.5601 |

These are separate supplier observations, not quantities to add to JLC stock.
Loose-part supply for LC86GAAMD was not verified. No checkout was completed.

## Integrated antenna choices

### Quectel LC86G

The maker's public 2024 Specification V1.5 gives LA as 18.4 x 18.4 x 6.95 mm
and AA/AB/PA as 16 x 16 x 6.95 mm. All are single-band receivers: L1/E1/B1,
not L1/L5. LA receives GPS, GLONASS, Galileo and BeiDou concurrently. AA lacks
GLONASS; AB lacks BeiDou. PA supports all four but has a maximum 1 Hz update
rate. AA/AB/LA support up to 10 Hz. [q-spec]

There is a mechanical revision difference. A Quectel-authored Hardware Design
V1.5 dated 2025-10-09, available as a public third-party text copy, gives LA
as 18.4 +/-0.2 x 18.4 +/-0.2 x 7.05 +/-0.30 mm. It gives AA/AB/PA as
16 +0.30/-0.15 x 16 +0.30/-0.15 x 7.15 +/-0.30 mm. Thus conservative maximum
body spaces are **18.6 x 18.6 x 7.35 mm for LA** and
**16.3 x 16.3 x 7.45 mm for AA/AB/PA**. Keep the older maker-hosted specification
and the newer mirrored drawing separate. No new case fit was established.
[q-new][q-new-index]

The main supply is 2.55-3.6 V. UART and PPS levels follow VCC, so 3.3 V operation
fits the present MCU voltage domain. **V_BCKP must be powered for startup.**
Unlike the current DAN circuit, it cannot be left open. Quectel permits tying
it to VCC when no separate backup supply is used. Configuration uses PAIR/PQTM,
not UBX. The public specification gives 115200 baud by default. [q-spec][q-old]

All variants have **12 LCC edge pads plus 24 inner LGA ground pads**. The
hidden pads need proper solder joints. LC86G is not an iron-only substitute.
The maker specifies one reflow cycle; fit it after the opposite PCB side has
been reflowed. [q-old][q-new]

LA typical acquisition/tracking current is 35/35 mA at 3.3 V; AA is 32/33 mA.
PA is lower at 12/12 mA, but its JLC record showed stock 10 and purchase counter
4 at USD 10.4452. That does not establish enough allocatable parts for five
boards plus assembly loss. Published in-mode peak currents exclude startup
and mode-change pulses; they do not prove the current 100 mA startup allowance
sufficient. [q-spec][q-new][a-pa]

The maker gives 1.5 m horizontal CEP50 under static test conditions, not a
bound on error near buildings. Losing L5 is a real change in receiver capability.
The antenna also needs ground area, feed-point clearance and enclosure spacing.
The 30 x 30 mm ground-plane guidance fits within the outer PCB dimensions, but
that does not prove a suitable ground area exists at the current module site.
The 3 mm antenna-to-enclosure guidance needs a new check. [q-spec][q-old]

### Quectel L86-M33

Full nominal body: **18.4 x 18.4 x 6.95 mm**. It has **12 edge LCC pads at
2.54 mm pitch**, without the LC86G inner ground array. [INFERENCE] It offers
the easiest iron access in this shortlist on a new PCB with suitable lands.
The maker specifies reflow, not a qualified iron-tip temperature and dwell.
[l86-hw]

It is L1-only, with older receiver technology. The maker quotes less than
2.5 m CEP; this is not a controlled comparison with the other modules.
VCC accepts 3.3 V, but the UART is a **2.8 V domain** and the specified RX high
input range ends at 3.1 V. Do not drive it directly from a 3.3 V MCU output.
It uses PMTK commands and defaults to 9600 baud. [l86-hw]

### u-blox SAM-M10Q-00B

Full nominal body: **15.5 x 15.5 x 6.3 mm**; maximum height 6.8 mm, with lateral
tabs also to be allowed for. It has **20 underside LGA pads**, not accessible
edge joints. It is L1-only despite the u-blox name. [sam-ds]

The module supports 3.3 V VCC/V_IO and UBX/NMEA. Typical continuous tracking
at 3.0 V uses 10 mA VCC plus 2.3 mA V_IO, not just 10 mA. Startup inrush can
reach 100 mA. JLC lists Standard-only/X-ray assembly. Its preferred 50 x 50 mm
ground plane exceeds the 44.2 mm PCB width. This is a lower-power integrated
option, but not a low-cost L1/L5 replacement or an easier hand-solder choice.
[sam-ds][sam-im][j-sam]

## Receiver-only choices that retain L1/L5

### u-blox MAX-F10S-00B

This is the first choice for a dual-band PCB revision. The **18-pin LCC**
receiver is **9.7 x 10.1 x 2.5 mm nominal**. Allow up to 9.8 x 10.7 x 2.7 mm
for its specified maximum body/tab envelope. It uses the F10 platform and
UBX/NMEA, but is a ROM module rather than the DAN's flash module. [max-ds]

For 3.3 V I/O, connect VCC and V_IO to 3.3 V and leave VIO_SEL open. UART
defaults to 9600 baud. Typical acquisition/tracking at 3.0 V is 21/16 mA VCC
plus 3 mA V_IO, or about 24/19 mA total. Startup inrush can reach 100 mA.
External active-antenna current is additional. [max-ds]

It needs a separate **50 ohm L1/L5 antenna** and a new RF feed. A suitable
passive antenna needs no bias power. An active antenna needs its specified
bias supply and feed components. The VCC_RF output is not automatic power
at RF_IN; the RF input has a DC block. No antenna has been selected here.
[max-ds][max-im]

The maker's 1 m result is a static CEP50 test with SBAS, not a guaranteed
urban error bound or RTK accuracy. The dated data sheet also requires a
configuration change to include GPS L5 while that signal is marked unhealthy.
This is a firmware/configuration note, not a claim about current satellite
health. Preserve the firmware and signal settings in any later comparison.
[max-ds]

### Other dual-band receivers

- **NEO-F10N-00B:** 12.2 x 16 x 2.4 mm, 24-pin LCC, flash, 3.3 V UART,
  UBX/NMEA. It needs a separate antenna. It costs more than MAX and the
  observed stock of five leaves little margin for a five-board order.
  [neo-ds][a-neo]
- **LC29HAAMD:** 12.2 x 16 x 2.5 mm, 24 LCC pads. It is the AA standard-precision
  variant, not an RTK part. It needs a separate antenna and powered V_BCKP.
  UART is 2.8 V, with a 3.08 V input ceiling, so it needs level translation
  rather than a direct connection from NINA's 3.3 V output. Its PAIR/PQTM
  configuration also differs from UBX. The saving over MAX is modest after
  this extra circuit work. [lc29-hw][lc29-spec][a-lc29]

A small receiver does not ensure a small complete antenna system. For scale,
the Taoglas GVLB256.A dual-band passive patch is 25 x 25 x 6 mm and uses a
70 x 70 mm reference ground plane. It is not a selected antenna for Locus:
its body does not fit through the current 22 mm square opening. [patch]

## Compact integrated L1/L5 candidate

**LOCOSYS LS2003H-V2** includes a chip antenna in a **14 x 9.6 x 2 mm** body.
It has 31 castellated pad positions. Its signal table gives GPS/QZSS L1+L5,
Galileo E1+E5a, and BeiDou B1I+B2a. This is a receiver and antenna together,
not a receiver-only size. **V3 is different:** its GPS, Galileo and BeiDou
reception is single-band; its L5 band is NavIC only. [ls-page][ls-ds]

### Supply

[A-Radio][ls-retail] lists the exact **LS2003H-V2 at UAH 1,565.00**, marked
in stock, with one module in the package. The retrieved page has a Buy
control. This is a seller stock claim, not an authorized-channel guarantee.
No numeric stock count was shown. Its stated delivery is within Ukraine;
international delivery was not verified. No order was placed.

LOCOSYS and Novitronic list the part, but their public pages offer inquiries
rather than stock or prices. No exact JLC/LCSC C-code was verified.
The retail listing must not be treated as JLC assembly availability.
[ls-page][ls-distributor][ls-retail]

### Required design work

- Supply range is 3.1-4.5 V. V2 current is **60 mA typical / 140 mA maximum**,
  so review the present 100 mA module allowance. V_BCKP must be powered;
  connect it to VCC if there is no separate backup supply.
- UART is nominally 3.3 V, with a 2.18 V specified minimum output-high
  voltage. Check this against the MCU input threshold rather than assume
  a guaranteed direct connection from the nominal voltage alone.
- PPS, EN and several other controls use a **1.8 V domain**. Do not drive
  these inputs with 3.3 V. Translate PPS if the MCU input requires it.
- The motherboard needs the reference RF_OUT-to-RF_IN connection between
  pins 16 and 17. Use the specified 50 ohm RF layout.
- Firmware needs LOCOSYS PAIR configuration rather than u-blox UBX.

The maker suggests a ground-plane width of at least 50 mm. Its optimum
reference plane is 80 x 40 mm; increasing depth beyond 30 mm has little
effect. It also specifies an **8.2 x 6.4 mm all-layer copper/trace void**
under the antenna, with no component on the opposite side of that area.
Keep the antenna at least 1.5 mm from a plastic cover and follow its
separate metal and body-clearance guidance. See sections 8.3-8.4. [ls-ds]

[INFERENCE] The module body is much smaller than DAN-F10N. Placement along
the 66.2 mm PCB edge is a possible starting point for the required antenna
ground width, but this is not a proof of RF performance or complete fit.
It is worth prototyping for a thinner Locus. It is not a drop-in replacement,
and no PCB or case change has been applied. [ls-ds]

## Other integrated L1/L5 boards

Other complete receiver-and-antenna products exist. The following parts are
separate PCB assemblies with connectors or wire pads, not small solder-down
modules like DAN-F10N or LS2003H-V2.

| Exact part | Complete size, mm | Verified dual-band support | Supply observed |
| --- | --- | --- | --- |
| Beitian BR-250 | 25 x 25 x 12.2 | GPS/QZSS L1+L5, Galileo E1+E5a | Maker store, USD 75.88, exact variant available, minimum 1 |
| Navisys GM-M04B | 30 x 30 x 11.8 | GPS/QZSS L1+L5, Galileo E1+E5a | GPSWebShop, USD 89.95, exact Module Only variant available, minimum 1 |
| Skylab SKM89 | 30 x 26 x 8 | Maker explicitly lists GPS on both L1 and L5 | Maker quote/sample route; no verified single-unit price or stock |

Prices exclude shipping and tax. The Beitian and Navisys public product data
were checked for the exact selected variants, rather than general page
"Sold out" or buy-button text. Available variants are not stock reservations.
[br250-store][gmm04-store]

### Beitian BR-250

The maker identifies a B1501N receiver and integrated stacked antenna.
It has a 1.00 mm pitch 4-pin connector and additional solder pads.
Supply is **3.6-5.5 V**, with 30 mA advertised at 5 V. It is not specified
for the present 3.3 V GNSS rail. The public page calls UART "TTL" but does
not give guaranteed input/output thresholds. It advertises NMEA and selected
UBX messages, not complete u-blox configuration compatibility.
Do not confuse BR-250 with the separate BP-250 RTK model. [br250-maker]

The store link contains BR-280 in its path, but the checked choice was
**BR-250, variant 51229177413919**. Its product data gave price=7588,
available=true, and minimum quantity=1. Select that exact variant.
[br250-store]

### Navisys GM-M04B

This board uses AG3335, has a built-in antenna and BMM350 compass, and uses
a 1.0 mm pitch 6-pin connector. The maker gives **3.3-5 V** supply and
**56 mA average tracking**. Maximum/startup current is not given.
The UART electrical table gives a 3.15 V input-high upper value and an
output-high value above 2.1 V, so it does not establish a guaranteed direct
connection to every 3.3 V MCU. Its pin-4 RX description also conflicts with
the pin name. Do not copy that description into a schematic without resolving
the interface. The BMM350 compass is optional for GNSS use. [gmm04-maker]

The checked retail option was **GM-M04B Module Only, variant
49192114127156**, with price=8995, available=true, and minimum quantity=1.
[gmm04-store]

### Skylab SKM89

The maker sheet specifies an integrated stacked ceramic antenna and
**3.3-5.5 V** supply. Its current figures and serial-interface prose are
not fully consistent. It is a real GPS L1/L5 board, but its electrical
interface and supply need a separate review before design-in.
No one-piece price or stock was verified. [skm89]

### Fit and selection

All three complete assemblies exceed the current 21.2 mm square GNSS
reserve and the 22 mm opening. A body smaller than the main PCB is not
proof that it fits between the display, battery, case and other parts.
These choices need new mounting, power, interface and case work.
**LS2003H-V2 remains the first compact integrated-antenna candidate for
a thinner custom PCB.** BR-250 is a practical larger bench-sample option.

## Quectel L89: integrated antenna, but different L5 support

**L89 R2.0 / L89HA-S90** has integrated patch and chip antennas in a
26.4 x 18.4 x 6.8 mm body. It is a dual-band module, but its L5 reception is
**NavIC only**. GPS/QZSS use L1, Galileo uses E1, and BeiDou uses B1I.
It does not retain the GPS L5, Galileo E5a, or BeiDou B2a reception of DAN-F10N.
The exact signal table and a Quectel support reply both state this limit.
Do not select it from the words "L1 + L5" alone. [l89-spec][l89-support]

The R2.0 sheet gives a 3.1-4.3 V supply, nominal 3.0 V I/O, and 32 mA
typical acquisition/tracking current at 3.3 V. The original L89-S90 uses
a different chipset and protocol; do not mix its data with L89HA-S90.
The body also exceeds the current 22 mm opening in one direction.
[l89-spec][l89-support]

The exact **L89HA-S90 / C6216499** JLC record returned stockCount=0,
canPresaleNumber=0 and isBuyComponent=0. Its reason is
"This product is no longer manufactured." That is the supplier's status,
not a separately verified maker discontinuation notice. LCSC also showed
zero stock. This is not a recommended new-design choice for Locus.
[a-l89][l-l89]

## Keeping the current PCB

The maker PCN dated 2026-10-30 explicitly states that **DAN-F10N-01B is
electrically and physically identical to DAN-F10N-00B**. Firmware changes from
SPG 6.00 to SPG 7.01. The protection-level function is removed, and position
and power functions change. The old module can also be updated. [dan-pcn]

Samples and initial production are scheduled for the end of November 2026.
The old part's last-time-buy date is 2027-01-31; its estimated last shipment
is 2027-04-30. No exact, immediately stocked JLC/LCSC -01B route was established.
DigiKey and Avnet were indexed, but direct page reads failed, so their indexed
prices and quantities are not treated as verified live quotes. [dan-pcn]

This successor retains the same size and 100 physical solder lands. It does
not solve local soldering difficulty. No substitution is applied by this report.

## Changes needed if another family is selected

1. Replace U201's symbol, footprint and pin mapping. Keep the NINA UART/PPS/reset
   signal functions where the new part supports them; do not keep DAN pin numbers.
2. Apply the new VCC, I/O, V_BCKP, reset and startup requirements. LC86G and LC29H
   require powered backup pins; the existing DAN backup pin is left open.
3. Add antenna, RF and bias circuits if required. Check the complete supply load.
4. Change the host configuration commands, default baud rate and power sequence.
5. Update the case opening/support and antenna layout where needed. Smaller
   package dimensions alone do not prove an unchanged case fit.
6. Re-run native ERC/DRC and assembly checks, then issue a new matched set of
   Gerbers, BOM, CPL and 3D exports. Do not mix the new BOM with old DAN pads.

## Sources and limits

Manufacturer data sheets and manuals control electrical and mechanical facts.
JLC/LCSC records control only the dated supplier observations. No RF, powered
hardware, reflow, case-fit or firmware test was performed in this research.
The LOCOSYS detailed sheet is a manufacturer-authored distributor copy. The
newer LC86G hardware guide is a manufacturer-authored third-party copy, clearly
separated above from the older maker-hosted documents.

[q-spec]: https://www.quectel.com/content/uploads/2024/03/Quectel_LC86G_Series_GNSS_Specification_V1.5.pdf?wpId=125246
[q-old]: https://quectel.com/content/uploads/2024/02/Quectel_LC86G_Series_Hardware_Design_V1.1.pdf
[q-new]: https://www.scribd.com/document/1071856794/Quectel-Lc86g-Series-Hardware-Design-v1-5
[q-new-index]: https://www.quectel.com/download/quectel_lc86g_series_hardware_design_v1-5/
[l86-hw]: https://quectel.com/content/uploads/2021/03/Quectel_L86_Hardware_Design_V1.3.pdf
[sam-ds]: https://content.u-blox.com/sites/default/files/documents/SAM-M10Q_DataSheet_UBX-22013293.pdf
[sam-im]: https://content.u-blox.com/sites/default/files/documents/SAM-M10Q_IntegrationManual_UBX-22020019.pdf
[max-ds]: https://content.u-blox.com/sites/default/files/documents/MAX-F10S_DataSheet_UBXDOC-963802114-12732.pdf
[max-im]: https://content.u-blox.com/sites/default/files/documents/MAX-F10S_IntegrationManual_UBXDOC-963802114-12892.pdf
[neo-ds]: https://content.u-blox.com/sites/default/files/documents/NEO-F10N_DataSheet_UBX-23002117.pdf
[lc29-hw]: https://forums.quectel.com/uploads/short-url/u7fE3GaEAynRmZ3J7ihhjXrwxTF.pdf
[lc29-spec]: https://www.quectel.com/blog/document/gnss-lc29h-series/
[ls-page]: https://www.locosystech.com/en/product/L1-L5-smart-antenna-module-ls20030h_vx.html
[ls-ds]: https://www.novitronic.com/Datenbl%C3%A4tter/Filter%2C%20Quarze%2C%20Antennen%2C%20Funkmodule%2C%20NFC%2C%20WPC/LS2003H-Vx_datasheet_v1.0.pdf
[dan-pcn]: https://content.u-blox.com/sites/default/files/documents/DAN-F10N-00B-SPG701_PCN_UBXDOC-304424225-21037.pdf
[patch]: https://www.taoglas.com/product/gvlb256-a-multiband-gnss-single-feed-stacked-patch-covering-l1-l5/
[a-dan]: https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C49114623
[a-la]: https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C5943068
[a-aa]: https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C21191107
[a-pa]: https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C21779138
[a-l86]: https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C909689
[a-sam]: https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C5443880
[a-max]: https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C30005563
[a-neo]: https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C21709333
[a-lc29]: https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C22403415
[j-sam]: https://jlcpcb.com/partdetail/UBLOX-SAM_M10Q00B/C5443880
[l-la]: https://www.lcsc.com/product-detail/C5943068.html
[l-l86]: https://www.lcsc.com/product-detail/C909689.html
[l-sam]: https://www.lcsc.com/product-detail/gnss-modules_u-blox-sam-m10q-00b_C5443880.html
[l-max]: https://www.lcsc.com/product-image/C30005563.html
[l89-spec]: https://www.quectel.com/content/uploads/2024/03/Quectel_L89_R2.0_GNSS_Specification_V1.2-1.pdf
[l89-support]: https://forums.quectel.com/t/problem-with-pstm-commands-for-l89ha-gnss-module/48222
[a-l89]: https://cart.jlcpcb.com/shoppingCart/smtGood/getComponentDetail?componentCode=C6216499
[l-l89]: https://www.lcsc.com/product-image/C6216499.html
[ls-retail]: https://a-radio.com.ua/modul-ls2003h-v2/
[ls-distributor]: https://www.novitronic.com/en/product-categories/wireless-modules-gps-and-gnss/gnss/ls2003h-v2
[br250-maker]: https://www.beitian.com/sys-pd/2416.html
[br250-store]: https://store.beitian.com/products/beitian-br-280-dual-frequency-multi-mode-single-beidou-gps-sub-meter-gnss-positioning-module-with-compass?variant=51229177413919
[gmm04-maker]: https://www.navisys.com.tw/assets/img/portfolio/GPS/GMM04/flyer.pdf
[gmm04-store]: https://gpswebshop.com/products/navisys-gm-m04b?variant=49192114127156
[skm89]: https://www.skylabmodule.com/wp-content/uploads/2022/07/SKM89.pdf
