# HDMI Extension Board · V48

**12 December 2026.** Ready for prototype fabrication · Order set V10

R703 now takes the eight port enables from protected 5 V, downstream of Q3.

Use the V48 stencil and placement file. R703 moved to the bottom. Confirm the PCIe bevel, 32 shield slots, pin 1 and impedance profiles in the fabrication preview. These ports carry custom signals and power. Keep consumer HDMI devices disconnected. Before connecting a Frontend, check isolation and startup under a dummy load. Eight upper current limits total 6.17 A against a 6 A converter. Qualify the combined load separately.

[Open KiCad project](project/HDMI_Extension_Board_V48.kicad_pro) · [Schematic](project/HDMI_Extension_Board_V48.kicad_sch) · [Layout](project/HDMI_Extension_Board_V48.kicad_pcb) · [Project ZIP](HDMI_Extension_Board_V48_KiCad.zip)

[CAM archive](order_V10/HDMI_Extension_Board_V48_Gerbers.zip) · [BOM](order_V10/HDMI_Extension_Board_V48_BOM.csv) · [Placement](order_V10/HDMI_Extension_Board_V48_CPL.csv)

Use only matched files in this folder. Verify the supplier’s production stack, finish, pad orientation, stock and placement preview before any order. Routing checks do not establish electrical performance or physical fit.
