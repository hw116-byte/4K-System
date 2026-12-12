# Frontend FPGA Board · V26 · schematic V68 · frame V15 · 1.5 mm

**12 December 2026.** Current design · Check stack and first article

R9 is now 22 kΩ for power-good sequencing. Both original 1.50 mm sockets stay in place.

R9 uses the same 0201 part as R54. The shared U4 and U5 power-good signal starts U6 and releases the reset supervisor. The design retains the U6 monitoring arrangement and 1.40 V preregulator. On first power-up, measure U6 output and TP49. Check the L8 LVDS pair against the actual 100 Ω stack. The model gives 89.4 Ω. Use C294854 sockets and C2692097 plugs. Keep TP48 bare and check J3 paste, castellations and 14-layer HDI fabrication.

[Open KiCad project](project/Artix_Frontend_8L_V3.kicad_pro) · [Schematic](project/Artix_Frontend_8L_V3.kicad_sch) · [Layout](project/Artix_Frontend_8L_V3.kicad_pcb) · [Project ZIP](Artix_Frontend_14L_V26_Bare_KiCad_Package_V1.zip)

[CAM archive](order_frame_V15/Frontend_14L_V26_Frame_V15_Gerbers.zip) · [BOM](order_frame_V15/Frontend_14L_V26_Frame_V15_BOM_JLC.csv) · [Placement](order_frame_V15/Frontend_14L_V26_Frame_V15_CPL_JLC.csv)

Use only matched files in this folder. Verify the supplier’s production stack, finish, pad orientation, stock and placement preview before any order. Routing checks do not establish electrical performance or physical fit.

[Frame PCB](frame_V15/Frontend_14L_V26_Frame_V15.kicad_pcb) · [Frame archive](Frontend_14L_V26_Frame_V15_KiCad_Package_V1.zip)
