# 4K neural recording system

Current design files, datasheet and overview site for the 4K neural recording system.
The board index identifies the current designs. The earlier site
(HowardWHSrun/FPGA_4K) is offline.

- **Website:** https://hw116-byte.github.io/4K-System/
- **Datasheet and user guide:** [datasheet/](https://hw116-byte.github.io/4K-System/datasheet/) (web) or [System_Datasheet_V1.pdf](System_Datasheet_V1.pdf)
- **Direct LDO carrier page:** [direct-ldo/](https://hw116-byte.github.io/4K-System/direct-ldo/)
- **Direct LDO carrier datasheet and programming guide** (XEM8305 pin map, XDC, power-up): [direct-ldo/datasheet/](https://hw116-byte.github.io/4K-System/direct-ldo/datasheet/) · [XDC](direct-ldo/datasheet/Direct_LDO_Carrier_V6_XEM8305.xdc)
- **Boards for fab review (schematic + PCB in the browser):** [fab-review/](https://hw116-byte.github.io/4K-System/fab-review/)
- **KiCad projects and fab files:** [boards/](boards/)
- **12 December 2026** · [Board index and review findings](boards/START_HERE.md) · [Fit comparison](boards/Review_V2/fit.png) · [Native checks](boards/Review_V2/native_results.csv) · [Drill coverage](boards/Review_V2/coverage.csv)
- **Fabrication on hold** · Use A layout V43 in frame V14 with Frontend V25 in frame V14 and the original 1.5 mm sockets. The previous V41 order was cancelled. Resolve assembly fit, HDI processing, ASIC bonds and drill spacing, power, sourcing and timing before authorizing a build.

## Boards

The 11 active designs below were checked from the same local set that supplies the browser viewers. The 4K Simulator Carrier is retained as historical documentation. Older guides, meeting illustrations and the V1 system PDF reflect the revisions they identify.

| Board | Revision | Downloads |
|---|---|---|
| [HDMI Extension Board](https://hw116-byte.github.io/4K-System/fab-review/hdmi-v47/) | V47 | [Project](boards/1_HDMI_Extension_Board_V47/HDMI_Extension_Board_V47_KiCad.zip) · [Notes](boards/1_HDMI_Extension_Board_V47/REVIEW.md) |
| [Frontend FPGA Board](https://hw116-byte.github.io/4K-System/fab-review/frontend-v25/) | V25 · schematic V67 · frame V14 · 1.5 mm | [Project](boards/2_Frontend_FPGA_Board_14_Layers_V25/V25_Frame_V14/Artix_Frontend_14L_V25_Bare_KiCad_Package_V2.zip) · [Notes](boards/2_Frontend_FPGA_Board_14_Layers_V25/V25_Frame_V14/REVIEW.md) |
| [FPGA-LDO PCB · Option A](https://hw116-byte.github.io/4K-System/fab-review/fpga-ldo-a-v43/) | Layout V43 · schematic V49 · frame V14 | [Project](boards/3_FPGA_LDO_Option_A_V43/Test_Pad_Plan_B_Layout_V43_Frame_V14/FPGA_LDO_A_Layout_V43_KiCad.zip) · [Notes](boards/3_FPGA_LDO_Option_A_V43/Test_Pad_Plan_B_Layout_V43_Frame_V14/REVIEW.md) |
| [ASIC Top Board](https://hw116-byte.github.io/4K-System/fab-review/asic-top-v17/) | V17 | [Project](boards/4_ASIC_Boards_V17/ASIC_Top_Board_V17_KiCad.zip) · [Notes](boards/4_ASIC_Boards_V17/Review_ASIC_Top_Board_V17.md) |
| [ASIC Bottom Board](https://hw116-byte.github.io/4K-System/fab-review/asic-bottom-v17/) | V17 | [Project](boards/4_ASIC_Boards_V17/ASIC_Bottom_Board_V17_KiCad.zip) · [Notes](boards/4_ASIC_Boards_V17/Review_ASIC_Bottom_Board_V17.md) |
| [G-chip Direct LDO Carrier](https://hw116-byte.github.io/4K-System/fab-review/g-chip-direct-ldo-v6/) | V6 · BOM metadata V2 | [Project](boards/5_Direct_LDO_Carrier_V6/G_chip_Carrier_V6_KiCad.zip) · [Notes](boards/5_Direct_LDO_Carrier_V6/REVIEW.md) |
| [Option B Router](https://hw116-byte.github.io/4K-System/fab-review/option-b-router-v3-l4/) | V3 · layout V4 · schematic V5 | [Project](boards/6_Option_B_Router_V3_and_LDO_Board_V3/router_V3_layout_V4/Router_Layout_V4_Schematic_V5_KiCad.zip) · [Notes](boards/6_Option_B_Router_V3_and_LDO_Board_V3/router_V3_layout_V4/REVIEW.md) |
| [Option B LDO Board](https://hw116-byte.github.io/4K-System/fab-review/option-b-ldo-v18/) | V3 · layout V18 · schematic V8 | [Project](boards/6_Option_B_Router_V3_and_LDO_Board_V3/ldo_board_V3_layout_V18/LDO_Layout_V18_Schematic_V8_KiCad.zip) · [Notes](boards/6_Option_B_Router_V3_and_LDO_Board_V3/ldo_board_V3_layout_V18/REVIEW.md) |
| [4K Direct LDO Carrier](https://hw116-byte.github.io/4K-System/fab-review/4k-direct-ldo-v7-l14/) | V7 · layout V14 | [Project](boards/7_4K_Direct_LDO_Carrier_V7_Layout_V14/4K_Carrier_Layout_V14_KiCad.zip) · [Notes](boards/7_4K_Direct_LDO_Carrier_V7_Layout_V14/REVIEW.md) |
| [Frontend Breakout Board](https://hw116-byte.github.io/4K-System/fab-review/frontend-breakout-v5/) | V5 | [Project](boards/8_Frontend_Breakout_Board_V5/Frontend_Breakout_V5_KiCad.zip) · [Notes](boards/8_Frontend_Breakout_Board_V5/REVIEW.md) |
| [Simulator Routing Board](https://hw116-byte.github.io/4K-System/fab-review/simulator-routing-board-v2/) | V2 | [Project](boards/10_Simulator_Routing_Board_V2/Sim_Routing_Board_V2_KiCad.zip) · [Notes](boards/10_Simulator_Routing_Board_V2/REVIEW.md) |

[File hashes](boards/SHA256SUMS.txt) · [V8 printable models](presentation/meetings/2026-11-11-v1/assets/print-models/downloads/Board_3D_Models_All_V8.zip) · [Retired carrier](boards/9_4K_Simulator_Carrier_V2/)

## Earlier updates

- **3 Dec 2026, wireless approach (new):** a Wireless Backpack Board V1 plugs into the head's Micro-HDMI socket in place of the cable and sends the data by Wi-Fi from one rechargeable cell; the head is unchanged and the cable still works. Placed and routed, not ordered, no firmware yet. [Overview](https://hw116-byte.github.io/4K-System/?approach=wireless) · [board page](https://hw116-byte.github.io/4K-System/wireless/) · [files](wireless/)
- **24 Nov 2026 overview update:** HDMI Extension Board V41 (male test pins, 12 V fan header), Option B router V3 + LDO board V3 (placement, routing in progress) on 4 of the 8 head stages, G-chip Direct LDO Carrier V6 and the new 4K Direct LDO Carrier V7 (layout placement), printable models set V5, weekly deck [2026-11-25-v9](presentation/meetings/2026-11-25-v9/)
- **25 Nov 2026 weekly deck V11:** adds test-pad slides: Frontend with face pads and a frame header (V17) vs edge half holes (V18), both with the new 4 × 3 mm flash; FPGA-LDO the same two ways (V24, V26). [Deck](presentation/meetings/2026-11-25-v11/).
- **25 Nov 2026 weekly deck V10:** Option B router V3 routed (layout V1, 6 layers, DRC 0), new schematics for router V3, LDO board V3 and 4K Direct LDO Carrier V7 (schematic V4); LDO board V3 and Carrier V7 routing in progress. [Deck](presentation/meetings/2026-11-25-v10/).
