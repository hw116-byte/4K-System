# Simulator Routing Board · V2

**12 December 2026 · Engineering review only.** Use complementary firmware. Check reset and backfeed.

Forty added ground vias reduce the largest signal-to-ground via distance from 4.233 to 1.115 mm.

J4 is below J1 and J3 is below J2. All 128 signal vias stay in place. Two normal controller images could contend on 33 control nets. Review the shared reset pull-ups, powered-off I/O and actual bank voltages before connecting the two endpoints. The 192 drills include copper-capped connector vias.

[Open KiCad project](project/Sim_Routing_Board_V2.kicad_pro) · [Schematic](project/Sim_Routing_Board_V2.kicad_sch) · [Layout](project/Sim_Routing_Board_V2.kicad_pcb) · [Project ZIP](Sim_Routing_Board_V2_KiCad.zip)

[CAM archive](order_V2_HOLD/Sim_Routing_Board_V2_Layout_V2_Gerbers.zip) · [BOM](order_V2_HOLD/Sim_Routing_Board_V2_Layout_V2_BOM_JLC.csv) · [Placement](order_V2_HOLD/Sim_Routing_Board_V2_Layout_V2_CPL_JLC.csv)

Use only matched files in this folder. Verify the supplier’s production stack, finish, pad orientation, stock and placement preview before any order. Routing checks do not establish electrical performance or physical fit.
