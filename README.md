# Neural Hardware

[Explore the system](https://hw116-byte.github.io/4K-System/) · [Hardware library](https://hw116-byte.github.io/4K-System/reference/) · [Handbook PDF](https://hw116-byte.github.io/4K-System/reference/files/Hardware-Handbook-V2.pdf) · [Downloads](https://hw116-byte.github.io/4K-System/reference/downloads/)

## Hardware guide V2 · 31 December 2026

[Compare eight designs](https://hw116-byte.github.io/4K-System/systems/) or open the [connection guide](https://hw116-byte.github.io/4K-System/reference/pins/). Each design has separate views for the assembly, connections, specifications and downloads. A two-page PDF describes each design. The 62-page handbook includes 37 individual hardware sheets and a fillable bench record.

| Design | Capacity | What distinguishes it |
| --- | --- | --- |
| [4K Headstage A](https://hw116-byte.github.io/4K-System/systems/4k-a/) | 4,096 channels | Integrated V51 power and routing |
| [4K Headstage B](https://hw116-byte.github.io/4K-System/systems/4k-b/) | 4,096 channels | V22 power board with V6 router |
| [Three-site](https://hw116-byte.github.io/4K-System/systems/three-site/) | 1,536 channels | Three V4 flex branches with one PCB 512 each |
| [Direct 512](https://hw116-byte.github.io/4K-System/systems/direct-512/) | 512 channels | One G-chip on the XEM8305 bench platform |
| [Direct 4K](https://hw116-byte.github.io/4K-System/systems/direct-4k/) | 4,096 channels | XEM8305, V18 carrier and V6 router |
| [Wireless 2K](https://hw116-byte.github.io/4K-System/systems/wireless-2k/) | 2,048 channels | Two chip cards. Logic board routing remains open |
| [4K Backpack](https://hw116-byte.github.io/4K-System/systems/4k-backpack/) | Accessory | Alternative link to a separate head |
| [NR22](https://hw116-byte.github.io/4K-System/systems/nr22/) | 4,096 inputs | Four recorder dies and one digital processor |

The three 4K G-chip configurations each use four dual-chip ASIC boards. Channel counts describe the designs. Confirm the revision on each board and use the linked evidence to distinguish CAD inspection from bench validation.

### Explore the assemblies in 3D

[4K Headstage A](https://hw116-byte.github.io/4K-System/systems/4k-a/3d/) · [4K Headstage B](https://hw116-byte.github.io/4K-System/systems/4k-b/3d/) · [Three-site](https://hw116-byte.github.io/4K-System/systems/three-site/3d/) · [Direct 4K](https://hw116-byte.github.io/4K-System/systems/direct-4k/3d/) · [Direct 512](https://hw116-byte.github.io/4K-System/systems/direct-512/3d/) · [Wireless 2K](https://hw116-byte.github.io/4K-System/systems/wireless-2k/3d/)

Choose **Separate** to see the inner boards. Select a PCB to check its revision, mating connectors, drawings and layout. For the XEM8310 designs, follow the dedicated Type D cable from P3 (J612) on HDMI Extension Board V48 to J3 on Frontend FPGA V29.

### Follow a signal in website V4

- Open the [signal map](https://hw116-byte.github.io/4K-System/reference/pins/#signal-map) to choose an assembly, device and D1–D8 or READ. Select a contact to see its position. **Trace in 3D** shows the boards on the path. **Layout** highlights the named net in the native PCB. **Print map** puts the selected path and the complete controller pin table on one page.
- [Compare A and B](https://hw116-byte.github.io/4K-System/systems/?left=a&right=b&chip=8&line=D1#signal-comparison) to see why the two D1 assignments differ. [Frontend J1.1](https://hw116-byte.github.io/4K-System/reference/frontend/?find=J1.1&list=pins&detail=pin#contacts) is labeled ASIC6_DATA1 on V29. It reaches ASIC 8 D1 through V51 in A and ASIC 6 D1 through V22 and V6 in B.
- Press **/** to search the catalog. A device query such as **ASIC 8 D1** finds system assignments. A printed net such as **ASIC8_DATA1** finds board layouts.

The models use nominal CAD positions. The XEM8310 is simplified. Direct views omit the XEM8305. Cable routing, flex bends and separated spacing are illustrative. Bonded chips and probes are omitted. Three-site V5 is a proposed assembly, and the Wireless 2K logic board has 22 open connections. Verify fit, continuity and electrical performance on hardware.

### Further review

- [Three sites](https://hw116-byte.github.io/4K-System/three-site/) pairs the Frontend V29 with three single-chip carriers. V5 is a proposed LDO layout. The [power estimate](https://hw116-byte.github.io/4K-System/three-site/power.html) still needs bench measurements.
- [Connector lookup](https://hw116-byte.github.io/4K-System/reference/pins/) compares pin assignments between heads. The [offline library](https://hw116-byte.github.io/4K-System/reference/files/Hardware-Library-V2.zip) includes the handbook, individual sheets, searchable tables and a fillable bench record.
- [Backend Box V21](https://hw116-byte.github.io/4K-System/reference/case/?face=3d&split=1) shows six separate parts. Its PCB is a fit mockup. Confirm the enclosure against a physical assembly before use.
- [FPGA first run](https://hw116-byte.github.io/4K-System/reference/first-run/) starts with an offline check, then the bare XEM8310-AU25P. Keep the LDO, chip boards and loads disconnected. The V29 receiver image is experimental. No hardware validation, acquisition or stimulation is included in the diagnostic kit.
- [Earlier designs](https://hw116-byte.github.io/4K-System/reference/archive/) preserves the engineering reviews, original drawings and system viewer. Older packages apply only to their named revisions.

## Archived review · 13 December 2026

[System viewer](https://hw116-byte.github.io/4K-System/system.html) · [Board library](https://hw116-byte.github.io/4K-System/fab-review/) · [Engineering review](https://hw116-byte.github.io/4K-System/fab-review/checks/) · [121-signal lookup](https://hw116-byte.github.io/4K-System/fab-review/checks/#signals) · [Datasheet](https://hw116-byte.github.io/4K-System/datasheet/) · [Download manifest](boards/Review_V4/packages.csv)

**Engineering review only.** Verify the stack, stencil, placement and powered behavior before release. The table below lists the packages as of 13 December. Follow the hardware guide above for later revisions.

- HDMI Extension Board V48 uses order set V11. Use the new placement file and the [77 pin checks](boards/1_HDMI_Extension_Board_V48/order_V11/HDMI_Extension_Board_V48_Pin1_Table.csv). [Nine connector origins](boards/Review_V4/HDMI_V11_changes.csv) changed. The PCB, Gerbers, BOM and all rotations are unchanged.
- [Frontend V27 / Frame V16 and Option A V50 / Frame V19](https://hw116-byte.github.io/4K-System/routing-changes/) use the [V50 assignment table](boards/frontend-v27/pinout_V50_V27.csv) for Option A only.
- [Option B](https://hw116-byte.github.io/4K-System/fab-review/option-b/) keeps the baseline pin map. The [carrier comparison](https://hw116-byte.github.io/4K-System/fab-review/option-b/changes/) covers the separate XEM8305 path.

|Board|Schematic|Project|Gerbers|Parts|Placement|
|---|---|---|---|---|---|
|[HDMI Extension Board V48](https://hw116-byte.github.io/4K-System/fab-review/hdmi-v48/#files)|[PDF](fab-review/hdmi-v48/schematic.pdf)|[KiCad](boards/1_HDMI_Extension_Board_V48/HDMI_Extension_Board_V48_KiCad.zip)|[Gerbers](boards/1_HDMI_Extension_Board_V48/order_V11/HDMI_Extension_Board_V48_Gerbers.zip)|[BOM](boards/1_HDMI_Extension_Board_V48/order_V11/HDMI_Extension_Board_V48_BOM.csv)|[CPL](boards/1_HDMI_Extension_Board_V48/order_V11/HDMI_Extension_Board_V48_CPL_V11.csv)|
|[Frontend FPGA Board V27](https://hw116-byte.github.io/4K-System/fab-review/frontend-v27/#files)|[PDF](fab-review/frontend-v27/schematic.pdf)|[KiCad](boards/frontend-v27/Frontend_14L_V27_KiCad.zip)|[Gerbers](boards/frontend-v27/order_frame_V16/Frontend_14L_V27_Frame_V16_Gerbers.zip)|[BOM](boards/frontend-v27/order_frame_V16/Frontend_14L_V27_Frame_V16_BOM_JLC.csv)|[CPL](boards/frontend-v27/order_frame_V16/Frontend_14L_V27_Frame_V16_CPL_JLC.csv)|
|[Option A V50](https://hw116-byte.github.io/4K-System/fab-review/fpga-ldo-a-v50/#files)|[PDF](fab-review/fpga-ldo-a-v50/schematic.pdf)|[KiCad](boards/3_FPGA_LDO_Option_A_V50/Test_Pad_Plan_B_Layout_V50_Frame_V19/FPGA_LDO_A_Layout_V50_KiCad.zip)|[Gerbers](boards/3_FPGA_LDO_Option_A_V50/Test_Pad_Plan_B_Layout_V50_Frame_V19/order_frame_V19_Plan_B/FPGA_LDO_A_V50_Frame_V19_gerbers.zip)|[BOM](boards/3_FPGA_LDO_Option_A_V50/Test_Pad_Plan_B_Layout_V50_Frame_V19/order_frame_V19_Plan_B/FPGA_LDO_A_V50_Frame_V19_BOM_JLC.csv)|[CPL](boards/3_FPGA_LDO_Option_A_V50/Test_Pad_Plan_B_Layout_V50_Frame_V19/order_frame_V19_Plan_B/FPGA_LDO_A_V50_Frame_V19_CPL_JLC.csv)|
|[Option B Router V6](https://hw116-byte.github.io/4K-System/fab-review/option-b-router-v6/#files)|[PDF](fab-review/option-b-router-v6/schematic.pdf)|[KiCad](boards/option-b-router-v6/Option_B_Router_V6_KiCad.zip)|[Gerbers](boards/option-b-router-v6/Fab_review/Option_B_Router_V6_Gerbers.zip)|[BOM](boards/option-b-router-v6/Fab_review/Option_B_Router_V6_BOM_JLC.csv)|[CPL](boards/option-b-router-v6/Fab_review/Option_B_Router_V6_CPL_JLC.csv)|
|[Option B LDO V22](https://hw116-byte.github.io/4K-System/fab-review/option-b-ldo-v22/#files)|[PDF](fab-review/option-b-ldo-v22/schematic.pdf)|[KiCad](boards/option-b-ldo-v22/Option_B_LDO_V22_KiCad.zip)|[Gerbers](boards/option-b-ldo-v22/Fab_review/Option_B_LDO_V22_Gerbers.zip)|[BOM](boards/option-b-ldo-v22/Fab_review/Option_B_LDO_V22_BOM_JLC.csv)|[CPL](boards/option-b-ldo-v22/Fab_review/Option_B_LDO_V22_CPL_JLC.csv)|
|[4K Direct LDO Carrier V17](https://hw116-byte.github.io/4K-System/fab-review/4k-direct-ldo-v17/#files)|[PDF](fab-review/4k-direct-ldo-v17/schematic.pdf)|[KiCad](boards/4k-direct-ldo-v17/4K_Direct_LDO_Carrier_V17_KiCad.zip)|[Gerbers](boards/4k-direct-ldo-v17/Fab_review/4K_Direct_LDO_Carrier_V17_Gerbers.zip)|[BOM](boards/4k-direct-ldo-v17/Fab_review/4K_Direct_LDO_Carrier_V17_BOM_JLC.csv)|[CPL](boards/4k-direct-ldo-v17/Fab_review/4K_Direct_LDO_Carrier_V17_CPL_JLC.csv)|
|[ASIC Top V17](https://hw116-byte.github.io/4K-System/fab-review/asic-top-v17/#files)|[PDF](fab-review/asic-top-v17/schematic.pdf)|[KiCad](boards/4_ASIC_Boards_V17/ASIC_Top_Board_V17_KiCad.zip)|[Gerbers](boards/4_ASIC_Boards_V17/fab_HOLD/ASIC_Top_Board_V17_Gerbers.zip)|[BOM](boards/4_ASIC_Boards_V17/fab_HOLD/ASIC_Top_Board_V17_BOM.csv)|[CPL](boards/4_ASIC_Boards_V17/fab_HOLD/ASIC_Top_Board_V17_CPL.csv)|
|[ASIC Bottom V17](https://hw116-byte.github.io/4K-System/fab-review/asic-bottom-v17/#files)|[PDF](fab-review/asic-bottom-v17/schematic.pdf)|[KiCad](boards/4_ASIC_Boards_V17/ASIC_Bottom_Board_V17_KiCad.zip)|[Gerbers](boards/4_ASIC_Boards_V17/fab_HOLD/ASIC_Bottom_Board_V17_Gerbers.zip)|[BOM](boards/4_ASIC_Boards_V17/fab_HOLD/ASIC_Bottom_Board_V17_BOM.csv)|[CPL](boards/4_ASIC_Boards_V17/fab_HOLD/ASIC_Bottom_Board_V17_CPL.csv)|
|[G-chip Direct LDO Carrier V6](https://hw116-byte.github.io/4K-System/fab-review/g-chip-direct-ldo-v6/#files)|[PDF](fab-review/g-chip-direct-ldo-v6/schematic.pdf)|[KiCad](boards/5_Direct_LDO_Carrier_V6/G_chip_Carrier_V6_KiCad.zip)|[Gerbers](boards/5_Direct_LDO_Carrier_V6/uploads/Carrier_V6_PCB_Gerbers.zip)|[BOM](boards/5_Direct_LDO_Carrier_V6/uploads/Carrier_V6_Assembly_BOM.csv)|[CPL](boards/5_Direct_LDO_Carrier_V6/uploads/Carrier_V6_JLC_CPL.csv)|
|[Frontend Breakout V5](https://hw116-byte.github.io/4K-System/fab-review/frontend-breakout-v5/#files)|[PDF](fab-review/frontend-breakout-v5/schematic.pdf)|[KiCad](boards/8_Frontend_Breakout_Board_V5/Frontend_Breakout_V5_KiCad.zip)|[Gerbers](boards/8_Frontend_Breakout_Board_V5/order_V6/Frontend_Breakout_V5_Gerbers_Drill_upload.zip)|[BOM](boards/8_Frontend_Breakout_Board_V5/order_V6/Frontend_Breakout_V5_BOM_JLC.csv)|[CPL](boards/8_Frontend_Breakout_Board_V5/order_V6/Frontend_Breakout_V5_CPL_JLC.csv)|
|[Simulator Routing Board V2](https://hw116-byte.github.io/4K-System/fab-review/simulator-routing-board-v2/#files)|[PDF](fab-review/simulator-routing-board-v2/schematic.pdf)|[KiCad](boards/10_Simulator_Routing_Board_V2/Sim_Routing_Board_V2_KiCad.zip)|[Gerbers](boards/10_Simulator_Routing_Board_V2/order_V2_HOLD/Sim_Routing_Board_V2_Layout_V2_Gerbers.zip)|[BOM](boards/10_Simulator_Routing_Board_V2/order_V2_HOLD/Sim_Routing_Board_V2_Layout_V2_BOM_JLC.csv)|[CPL](boards/10_Simulator_Routing_Board_V2/order_V2_HOLD/Sim_Routing_Board_V2_Layout_V2_CPL_JLC.csv)|

[Board file checksums](boards/SHA256SUMS.txt) · [G-chip carrier](https://hw116-byte.github.io/4K-System/direct-ldo/) · [Historical enclosure](https://hw116-byte.github.io/4K-System/backend-box/) · [Historical datasheet PDF](System_Datasheet_V1.pdf)

## Earlier updates

- **3 Dec 2026, wireless approach (new):** a Wireless Backpack Board V1 plugs into the head's Micro-HDMI socket in place of the cable and sends the data by Wi-Fi from one rechargeable cell; the head is unchanged and the cable still works. Placed and routed, not ordered, no firmware yet. [Overview](https://hw116-byte.github.io/4K-System/?approach=wireless) · [board page](https://hw116-byte.github.io/4K-System/wireless/) · [files](wireless/)
- **24 Nov 2026 overview update:** HDMI Extension Board V41 (male test pins, 12 V fan header), Option B router V3 + LDO board V3 (placement, routing in progress) on 4 of the 8 head stages, G-chip Direct LDO Carrier V6 and the new 4K Direct LDO Carrier V7 (layout placement), printable models set V5, weekly deck [2026-11-25-v9](presentation/meetings/2026-11-25-v9/)
- **25 Nov 2026 weekly deck V11:** adds test-pad slides: Frontend with face pads and a frame header (V17) vs edge half holes (V18), both with the new 4 × 3 mm flash; FPGA-LDO the same two ways (V24, V26). [Deck](presentation/meetings/2026-11-25-v11/).
- **25 Nov 2026 weekly deck V10:** Option B router V3 routed (layout V1, 6 layers, DRC 0), new schematics for router V3, LDO board V3 and 4K Direct LDO Carrier V7 (schematic V4); LDO board V3 and Carrier V7 routing in progress. [Deck](presentation/meetings/2026-11-25-v10/).
