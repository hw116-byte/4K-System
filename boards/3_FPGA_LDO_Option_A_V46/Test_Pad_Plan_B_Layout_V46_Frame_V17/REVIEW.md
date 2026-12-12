# FPGA-LDO PCB · Option A · Layout V46 · schematic V52 · frame V17

**12 December 2026.** Current design · Frame V17 · Verify fit and power

Layer 8 now keeps 20 digital routes off analog ground. TP32–35 have wider connections.

At C3.2 the framed export has a single 0.15 mm through drill at X 106.125, Y −140.400 mm. All 694 drill records match, including 145 same-net stacked joins to review. Eight 0.20 mm bridges connect the edge pads. D11 and D12 use the MCC land pattern. The 1.50 mm stack has 0.350 mm nominal body clearance. Inspect the 0.175 mm R25 to J2 lateral gap and check the LT3094 capacitor margins and shutdown.

[Open KiCad project](project/FPGA_LDO_A_Layout_V46.kicad_pro) · [Schematic](project/FPGA_LDO_A_Layout_V46.kicad_sch) · [Layout](project/FPGA_LDO_A_Layout_V46.kicad_pcb) · [Project ZIP](FPGA_LDO_A_Layout_V46_KiCad.zip)

[CAM archive](order_frame_V17_Plan_B/FPGA_LDO_A_V46_Frame_V17_gerbers.zip) · [BOM](order_frame_V17_Plan_B/FPGA_LDO_A_V46_Frame_V17_BOM_JLC.csv) · [Placement](order_frame_V17_Plan_B/FPGA_LDO_A_V46_Frame_V17_CPL_JLC.csv)

Use only matched files in this folder. Verify the supplier’s production stack, finish, pad orientation, stock and placement preview before any order. Routing checks do not establish electrical performance or physical fit.

[Frame PCB](frame_V17/FPGA_LDO_A_V46_Frame_V17.kicad_pcb) · [Frame archive](FPGA_LDO_A_V46_Frame_V17_KiCad.zip)

[Detailed engineering checks](START_HERE.md) · [Stack fit](../../Review_V3/fit.png)
