# 4K neural recording system

Current design files, datasheet and overview site for the 4K neural recording system.
This repository holds only the latest version of each board. The earlier site
(HowardWHSrun/FPGA_4K) is offline.

- **Website:** https://hw116-byte.github.io/4K-System/
- **Datasheet and user guide:** [datasheet/](https://hw116-byte.github.io/4K-System/datasheet/) (web) or [System_Datasheet_V1.pdf](System_Datasheet_V1.pdf)
- **Direct LDO carrier page:** [direct-ldo/](https://hw116-byte.github.io/4K-System/direct-ldo/)
- **Direct LDO carrier datasheet and programming guide** (XEM8305 pin map, XDC, power-up): [direct-ldo/datasheet/](https://hw116-byte.github.io/4K-System/direct-ldo/datasheet/) · [XDC](direct-ldo/datasheet/Direct_LDO_Carrier_V6_XEM8305.xdc)
- **Boards for fab review (schematic + PCB in the browser):** [fab-review/](https://hw116-byte.github.io/4K-System/fab-review/)
- **KiCad projects and fab files:** [boards/](boards/)
- **11 Dec 2026:** FPGA-LDO A **layout V41** (frame V12, order files made, submitted to JLC), Option B LDO board **layout V16** (no order files yet) and 4K Direct LDO Carrier **layout V13** (J3 = PJ-102A, no order files) are on the site.
- **10 Dec 2026: half-hole test pads only.** One version of each head-stage board, with plated half holes on the board edge for test access: Frontend **14 layers V25**, FPGA-LDO A **layout V37** (10 layers, clear power lanes, frame V11), Option B LDO board V3 **layout V12** (10 layers). The face-pad versions and their pages were removed; old page addresses lead to the current board. Order files are made for all three; none is uploaded.
- **5 Dec 2026 final fabrication release:** HDMI Extension Board **V45** (`order_V7`: 5 V OVP disconnect `U709 LTC4365` + `Q3 AO4402` + `D709`, `R510`, `C762`, wider ESD ground pads, closer `FT232H` caps, common-origin order files), Frontend **V22 / Test Frame V12** (since replaced by V23; `R66` 10 kΩ `PG_AUX_1V8` pull-up, `R60` BOM fix, bare-board silkscreen, ball `T18` kept), ASIC boards **V16** (archived Gerbers unchanged, order note corrected to 400 through vias & drill-edge spacing), Option B LDO board V3 layout V8 (notes fixed), 4K Direct LDO Carrier V7 layout V11 & 4K Simulator Carrier V2 (reconciled notes + EasyEDA-verified `SW1`/`Q1` CPL), Frontend Breakout Board V3 (2× 0.40 mm vias noted), and Simulator Routing Board V1 (all 256 XEM8305 ball entries rebuilt and copper-verified against Carrier V7). Overview cards, board pages, 3D views and fab review pages now show these revisions.
- **3 Dec 2026, wireless approach (new):** a Wireless Backpack Board V1 plugs into the head's Micro-HDMI socket in place of the cable and sends the data by Wi-Fi from one rechargeable cell; the head is unchanged and the cable still works. Placed and routed, not ordered, no firmware yet. [Overview](https://hw116-byte.github.io/4K-System/?approach=wireless) · [board page](https://hw116-byte.github.io/4K-System/wireless/) · [files](wireless/)
- **24 Nov 2026 overview update:** HDMI Extension Board V41 (male test pins, 12 V fan header), Option B router V3 + LDO board V3 (placement, routing in progress) on 4 of the 8 head stages, G-chip Direct LDO Carrier V6 and the new 4K Direct LDO Carrier V7 (layout placement), printable models set V5, weekly deck [2026-11-25-v9](presentation/meetings/2026-11-25-v9/)
- **25 Nov 2026 weekly deck V11:** adds test-pad slides: Frontend with face pads and a frame header (V17) vs edge half holes (V18), both with the new 4 × 3 mm flash; FPGA-LDO the same two ways (V24, V26). [Deck](presentation/meetings/2026-11-25-v11/).
- **25 Nov 2026 weekly deck V10:** Option B router V3 routed (layout V1, 6 layers, DRC 0), new schematics for router V3, LDO board V3 and 4K Direct LDO Carrier V7 (schematic V4); LDO board V3 and Carrier V7 routing in progress. [Deck](presentation/meetings/2026-11-25-v10/).

## Boards

**Review page: [Boards for fab review](https://hw116-byte.github.io/4K-System/fab-review/)** opens every board's native KiCad schematic
(all sheets) and PCB in the browser, with the parts list and every file.

`boards/` holds the latest version of every board with its order files.
Its [START_HERE.md](boards/START_HERE.md) lists versions, order files and open points per board.

| Folder | Board | Version |
|---|---|---|
| [1_HDMI_Extension_Board_V46](boards/1_HDMI_Extension_Board_V46) | HDMI Extension Board | V46 · order_V8 |
| [2_Frontend_FPGA_Board_14_Layers_V25](boards/2_Frontend_FPGA_Board_14_Layers_V25) | Frontend FPGA Board (half-hole test pads) | 14 layers V25 + frame V14 |
| [3_FPGA_LDO_Option_A_V41](boards/3_FPGA_LDO_Option_A_V41) | FPGA-LDO PCB Option A (half-hole test pads) | layout V41 + frame V12 (10 layers) |
| [4_ASIC_Boards_V16](boards/4_ASIC_Boards_V16) | ASIC top and bottom boards (PCBWay) | V16 |
| [5_Direct_LDO_Carrier_V6](boards/5_Direct_LDO_Carrier_V6) | G-chip Direct LDO Carrier (built) | V6 |
| [6_Option_B_Router_V3_and_LDO_Board_V3](boards/6_Option_B_Router_V3_and_LDO_Board_V3) | Option B router and LDO board (half-hole test pads) | router V3 layout V4 · LDO board V3 layout V16 (10 layers) |
| [7_4K_Direct_LDO_Carrier_V7_Layout_V11](boards/7_4K_Direct_LDO_Carrier_V7_Layout_V11) | 4K Direct LDO Carrier | V7 · layout V13 (newest, J3 = PJ-102A, no order files) · layout V12 (order files) · layout V11 |
| [8_Frontend_Breakout_Board_V3](boards/8_Frontend_Breakout_Board_V3) | Frontend Breakout Board | V3 · order_V4 |
| [9_4K_Simulator_Carrier_V2](boards/9_4K_Simulator_Carrier_V2) | 4K Simulator Carrier | V2 · layout V2 · order_V1 |
| [10_Simulator_Routing_Board_V1](boards/10_Simulator_Routing_Board_V1) | Simulator Routing Board (in place of the Simulator Carrier) | V1 · layout V1 · order_V1 |

Each folder has the KiCad project, a schematic PDF, a KiCad ZIP and the
fab/assembly files (Gerbers, BOM, placement). Open the `.kicad_pro` file with
**KiCad 10**; libraries and 3D models are inside each project.

The fab-review pages read the files in `boards/` directly. Since 5 Dec 2026 the overview page's cards,
board pages and 3D views use the same revisions. Not refreshed: the datasheet text, the 19 Nov design
review comments and the printable head-fit models (set V5, 24 Nov).
