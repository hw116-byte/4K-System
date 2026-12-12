# 4K Direct LDO Carrier · V7 · layout V15 · schematic V10

**12 December 2026.** Current design · Verify startup on the bench

Revised solder lands for D11, D12 and D13. The BOM, placements and drills are unchanged.

The MCC pad pitch is now 2.44 mm. The low-current D13 discharge trace uses a local 0.11 mm width. The switch circuit is retained. A fast input transition may turn Q1 on momentarily with SW1 open. Use external isolation and capture startup before attaching other boards. Confirm the 2.5 A jack budget, rail sequence and LT3094 shutdown. The 121 controller assignments match. The longest planar ASIC3 clock-to-data difference reaches 32.49 mm. Check actual timing.

[Open KiCad project](project/4K_Carrier_Layout_V15.kicad_pro) · [Schematic](project/4K_Carrier_Layout_V15.kicad_sch) · [Layout](project/4K_Carrier_Layout_V15.kicad_pcb) · [Project ZIP](4K_Carrier_Layout_V15_KiCad.zip)

[CAM archive](order_V15_HOLD/4K_Carrier_Layout_V15_Gerbers.zip) · [BOM](order_V15_HOLD/4K_Carrier_Layout_V15_BOM_JLC.csv) · [Placement](order_V15_HOLD/4K_Carrier_Layout_V15_CPL_JLC.csv)

Use only matched files in this folder. Verify the supplier’s production stack, finish, pad orientation, stock and placement preview before any order. Routing checks do not establish electrical performance or physical fit.
