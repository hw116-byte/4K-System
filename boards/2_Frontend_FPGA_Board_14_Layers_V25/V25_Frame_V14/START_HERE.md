# Frontend FPGA Board · V25 · schematic V67 · frame V14 · 1.5 mm

**12 December 2026 · Engineering review only.** Confirm HDI construction, J3 paste, sequencing and JTAG.

Original 1.5 mm J1/J2 sockets. The 14-layer board retains the 32 power vias added in V25.

Use C294854 at both underside sockets with C2692097 plugs. Keep TP48 bare when stacked. Check U3 PG to U4 EN and R66 under load. The inherited power-good ERC exclusion remains visible. Four plated J3 slots need top paste. Review the 14 frame copper islands and 27 off-center via entries. Verify the 0.080 mm inner traces and JTAG return over L4 power islands, including the 9.956 mm TCK run on L5.

[Open KiCad project](project/Artix_Frontend_8L_V3.kicad_pro) · [Schematic](project/Artix_Frontend_8L_V3.kicad_sch) · [Layout](project/Artix_Frontend_8L_V3.kicad_pcb) · [Project ZIP](Artix_Frontend_14L_V25_Bare_KiCad_Package_V2.zip)

[CAM archive](order_frame_V14/Frontend_14L_V25_Frame_V14_Gerbers.zip) · [BOM](order_frame_V14/Frontend_14L_V25_Frame_V14_BOM_JLC.csv) · [Placement](order_frame_V14/Frontend_14L_V25_Frame_V14_CPL_JLC.csv)

Use only matched files in this folder. Verify the supplier’s production stack, finish, pad orientation, stock and placement preview before any order. Routing checks do not establish electrical performance or physical fit.

[Frame PCB](frame_V14/Frontend_14L_V25_Frame_V14.kicad_pcb) · [Frame archive](Frontend_14L_V25_Frame_V14_KiCad_Package_V2.zip)
