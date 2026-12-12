# HDMI Extension Board · V47

**12 December 2026 · Engineering review only.** Review the PCIe bevel, shield slots and full eight-port load.

Wider 5 V feeds at seven port switches. The corrected impedance request separates RX3_224 from the other seven pairs.

U707 now has 0.325 mm feed width. Six other switch inputs use 0.450 mm. At a modeled 0.764 A per port, Q3 to U707 drops 22.03 mV, down from 22.94 mV. RX3_224 uses 0.243 mm width and 0.257 mm gap after coupling. Its modeled 108.5 Ω is close to the upper edge of the 100 Ω ±10% request. Confirm the fabricator’s stack, impedance coupon, and port mapping before powering all channels.

[Open KiCad project](project/HDMI_Extension_Board_V47.kicad_pro) · [Schematic](project/HDMI_Extension_Board_V47.kicad_sch) · [Layout](project/HDMI_Extension_Board_V47.kicad_pcb) · [Project ZIP](HDMI_Extension_Board_V47_KiCad.zip)

[CAM archive](order_V9/HDMI_Extension_Board_V47_Gerbers.zip) · [BOM](order_V9/HDMI_Extension_Board_V47_BOM.csv) · [Placement](order_V9/HDMI_Extension_Board_V47_CPL.csv)

Use only matched files in this folder. Verify the supplier’s production stack, finish, pad orientation, stock and placement preview before any order. Routing checks do not establish electrical performance or physical fit.
