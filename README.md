# 4K neural recording system

Current design files, datasheet and overview site for the 4K neural recording system.
The board index identifies the current designs. The earlier site
(HowardWHSrun/FPGA_4K) is offline.

- **Website:** https://hw116-byte.github.io/4K-System/
- [Routing changes · Option A V50 and Frontend V27](https://hw116-byte.github.io/4K-System/routing-changes/) · review decisions, 21 before-and-after comparisons and all 64 data lanes. Open [Option A V50 fabrication files with Frame V19](https://hw116-byte.github.io/4K-System/fab-review/fpga-ldo-a-v50/#files) or download the [complete review ZIP](boards/3_FPGA_LDO_Option_A_V50/FPGA_LDO_A_V50_Frame_V19_Fab_Review.zip). Supplier approval is pending. The Frontend fabrication files remain V26.
- **Datasheet and user guide:** [datasheet/](https://hw116-byte.github.io/4K-System/datasheet/) (web) or [System_Datasheet_V1.pdf](System_Datasheet_V1.pdf)
- **Direct LDO carrier page:** [direct-ldo/](https://hw116-byte.github.io/4K-System/direct-ldo/)
- **Direct LDO carrier datasheet and programming guide** (XEM8305 pin map, XDC, power-up): [direct-ldo/datasheet/](https://hw116-byte.github.io/4K-System/direct-ldo/datasheet/) · [XDC](direct-ldo/datasheet/Direct_LDO_Carrier_V6_XEM8305.xdc)
- **Boards for fab review (schematic + PCB in the browser):** [fab-review/](https://hw116-byte.github.io/4K-System/fab-review/)
- **KiCad projects and fab files:** [boards/](boards/)
- [Complete Option B package](https://hw116-byte.github.io/4K-System/fab-review/option-b/) · [Backend Box V19](https://hw116-byte.github.io/4K-System/backend-box/) · [Mechanical fit findings](backend-box/COMPATIBILITY.md)
- **12 December 2026** · [Board index](boards/START_HERE.md) · [Fit diagram](boards/Review_V3/fit.png) · [KiCad checks](boards/Review_V3/native_results.csv) · [Drill records](boards/Review_V3/coverage.csv)

## Current hardware

HDMI Extension Board V48 is selected for prototype fabrication. The original V3 stack pairs Frontend V26 in frame V15 with Option A V46 in frame V17 or with Router V4 and LDO V20. The original 1.50 mm sockets stay in place. Both ASIC boards remain on hold for bond assignments and drill spacing. Confirm the first article before powered integration.

[Inspect the V3 Option A stack in V19](https://hw116-byte.github.io/4K-System/?focus=box). The 3D system overview places the flat or stepped shell over Frontend V26, FPGA-LDO A V46 and ASIC V17. J7 intersects a lid post and the lowest ASIC J3 overlaps the floor by 0.50 mm in both versions. Option B is 6.89 mm longer than the housing. The [standalone V19 viewer](https://hw116-byte.github.io/4K-System/backend-box/) retains the V7 bench dummy from the [enclosure repository](https://github.com/hw116-byte/backend-box). Both views are for mechanical review.

| Board | Revision | Downloads |
|---|---|---|
| [HDMI Extension Board](https://hw116-byte.github.io/4K-System/fab-review/hdmi-v48/) | V48 | [Project](boards/1_HDMI_Extension_Board_V48/HDMI_Extension_Board_V48_KiCad.zip) · [Notes](boards/1_HDMI_Extension_Board_V48/REVIEW.md) |
| [Frontend FPGA Board](https://hw116-byte.github.io/4K-System/fab-review/frontend-v26/) | V26 · schematic V68 · frame V15 · 1.5 mm | [Project](boards/2_Frontend_FPGA_Board_14_Layers_V26/V26_Frame_V15/Artix_Frontend_14L_V26_Bare_KiCad_Package_V1.zip) · [Notes](boards/2_Frontend_FPGA_Board_14_Layers_V26/V26_Frame_V15/REVIEW.md) |
| [FPGA-LDO PCB · Option A](https://hw116-byte.github.io/4K-System/fab-review/fpga-ldo-a-v50/) | Layout V50 · schematic V52 · frame V19 | [Project](boards/3_FPGA_LDO_Option_A_V50/Test_Pad_Plan_B_Layout_V50_Frame_V19/FPGA_LDO_A_Layout_V50_KiCad.zip) · [Notes](boards/3_FPGA_LDO_Option_A_V50/Test_Pad_Plan_B_Layout_V50_Frame_V19/REVIEW.md) |
| [ASIC Top Board](https://hw116-byte.github.io/4K-System/fab-review/asic-top-v17/) | V17 | [Project](boards/4_ASIC_Boards_V17/ASIC_Top_Board_V17_KiCad.zip) · [Notes](boards/4_ASIC_Boards_V17/Review_ASIC_Top_Board_V17.md) |
| [ASIC Bottom Board](https://hw116-byte.github.io/4K-System/fab-review/asic-bottom-v17/) | V17 | [Project](boards/4_ASIC_Boards_V17/ASIC_Bottom_Board_V17_KiCad.zip) · [Notes](boards/4_ASIC_Boards_V17/Review_ASIC_Bottom_Board_V17.md) |
| [G-chip Direct LDO Carrier](https://hw116-byte.github.io/4K-System/fab-review/g-chip-direct-ldo-v6/) | V6 · BOM metadata V2 | [Project](boards/5_Direct_LDO_Carrier_V6/G_chip_Carrier_V6_KiCad.zip) · [Notes](boards/5_Direct_LDO_Carrier_V6/REVIEW.md) |
| [Option B Router](https://hw116-byte.github.io/4K-System/fab-review/option-b-router-v3-l4/) | V3 · layout V4 · schematic V5 | [Project](boards/6_Option_B_Router_V3_and_LDO_Board_V3/router_V3_layout_V4/Router_Layout_V4_Schematic_V5_KiCad.zip) · [Notes](boards/6_Option_B_Router_V3_and_LDO_Board_V3/router_V3_layout_V4/REVIEW.md) |
| [Option B LDO Board](https://hw116-byte.github.io/4K-System/fab-review/option-b-ldo-v20/) | V3 · layout V20 · schematic V10 | [Project](boards/6_Option_B_Router_V3_and_LDO_Board_V3/ldo_board_V3_layout_V20/LDO_Layout_V20_Schematic_V10_KiCad.zip) · [Notes](boards/6_Option_B_Router_V3_and_LDO_Board_V3/ldo_board_V3_layout_V20/REVIEW.md) |
| [4K Direct LDO Carrier](https://hw116-byte.github.io/4K-System/fab-review/4k-direct-ldo-v7-l15/) | V7 · layout V15 · schematic V10 | [Project](boards/7_4K_Direct_LDO_Carrier_V7_Layout_V15/4K_Carrier_Layout_V15_KiCad.zip) · [Notes](boards/7_4K_Direct_LDO_Carrier_V7_Layout_V15/REVIEW.md) |
| [Frontend Breakout Board](https://hw116-byte.github.io/4K-System/fab-review/frontend-breakout-v5/) | V5 | [Project](boards/8_Frontend_Breakout_Board_V5/Frontend_Breakout_V5_KiCad.zip) · [Notes](boards/8_Frontend_Breakout_Board_V5/REVIEW.md) |
| [Simulator Routing Board](https://hw116-byte.github.io/4K-System/fab-review/simulator-routing-board-v2/) | V2 | [Project](boards/10_Simulator_Routing_Board_V2/Sim_Routing_Board_V2_KiCad.zip) · [Notes](boards/10_Simulator_Routing_Board_V2/REVIEW.md) |

[File hashes](boards/SHA256SUMS.txt) · [V9 printable models](presentation/meetings/2026-11-11-v1/assets/print-models/downloads/Board_3D_Models_All_V9.zip) · [Retired carrier](boards/9_4K_Simulator_Carrier_V2/)

## Earlier updates

- **3 Dec 2026, wireless approach (new):** a Wireless Backpack Board V1 plugs into the head's Micro-HDMI socket in place of the cable and sends the data by Wi-Fi from one rechargeable cell; the head is unchanged and the cable still works. Placed and routed, not ordered, no firmware yet. [Overview](https://hw116-byte.github.io/4K-System/?approach=wireless) · [board page](https://hw116-byte.github.io/4K-System/wireless/) · [files](wireless/)
- **24 Nov 2026 overview update:** HDMI Extension Board V41 (male test pins, 12 V fan header), Option B router V3 + LDO board V3 (placement, routing in progress) on 4 of the 8 head stages, G-chip Direct LDO Carrier V6 and the new 4K Direct LDO Carrier V7 (layout placement), printable models set V5, weekly deck [2026-11-25-v9](presentation/meetings/2026-11-25-v9/)
- **25 Nov 2026 weekly deck V11:** adds test-pad slides: Frontend with face pads and a frame header (V17) vs edge half holes (V18), both with the new 4 × 3 mm flash; FPGA-LDO the same two ways (V24, V26). [Deck](presentation/meetings/2026-11-25-v11/).
- **25 Nov 2026 weekly deck V10:** Option B router V3 routed (layout V1, 6 layers, DRC 0), new schematics for router V3, LDO board V3 and 4K Direct LDO Carrier V7 (schematic V4); LDO board V3 and Carrier V7 routing in progress. [Deck](presentation/meetings/2026-11-25-v10/).
