# 4K Direct LDO Carrier · V7 · layout V14

**12 December 2026 · Engineering review only.** Check the jack, +3.3 V fill, rail sequencing and data timing.

Eleven wider supply segments reduce series resistance on four stimulation feeds. J3 is PJ-102A.

The wider runs span 26.154 mm and leave the 996 vias in place. A coarse DC model estimates 6.65 to 6.75 mΩ for the adjacent 3.3 V path after the fill change. USB uses 0.115 mm traces with about 0.171 mm actual gap. The local model spans 87.5 to 90.7 Ω. ASIC3 data to clock planar difference reaches 32.49 mm. Require endpoint timing and the complete return path before tuning.

[Open KiCad project](project/4K_Carrier_Layout_V14.kicad_pro) · [Schematic](project/4K_Carrier_Layout_V14.kicad_sch) · [Layout](project/4K_Carrier_Layout_V14.kicad_pcb) · [Project ZIP](4K_Carrier_Layout_V14_KiCad.zip)

[CAM archive](order_V14_HOLD/4K_Carrier_Layout_V14_Gerbers.zip) · [BOM](order_V14_HOLD/4K_Carrier_Layout_V14_BOM_JLC.csv) · [Placement](order_V14_HOLD/4K_Carrier_Layout_V14_CPL_JLC.csv)

Use only matched files in this folder. Verify the supplier’s production stack, finish, pad orientation, stock and placement preview before any order. Routing checks do not establish electrical performance or physical fit.
