# Simulator Routing Board V1 (layout V1)

**Date:** 5 December 2026 · **Status:** schematic, layout and JLC order files done. Not ordered. No simulator firmware yet. Not tried on real boards.

Made in place of the 4K Simulator Carrier (Slack, 5 Dec 2026: Newchong asked for a routing board that joins the same carriers on both ends; Howard: "a routing board might be easier and cheaper"). The Simulator Carrier V2 files stay in row 9.

## What it is
A passive 22.69 × 10.47 mm, 4-layer, 1.6 mm board with two 80-pin DF40C sockets on each face (JLC C312960, DF40C-80DS-0.4V(51)) and nothing else.
- **Top face J1, J2:** take the plugs J5, J6 of a 4K Direct LDO Carrier V7, upright. That carrier's FPGA plays the chips.
- **Bottom face J3, J4:** in exactly the places of the Option B router's J5, J6 (0.000 mm). They take either
  1. a second 4K Direct LDO Carrier V7, turned over, or
  2. the Artix-7 headstage: the Option B LDO board V3 (layout V8), with the Frontend FPGA Board beside it as on the head.
- **Joins:** J1.m ↔ J4.m′ and J2.m ↔ J3.m′, where m′ = m+1 for odd m and m−1 for even m (the turned-over board's pin order). One through via in each pad pair, no tracks.
- **Lines:** 128 signal joins (121 different lines; 7 shared lines appear on both connectors), 8 GND contacts. The 24 supply and AGND/AC pins per side are left open, so each board keeps its own supply.
- Net names read `bottomline__topline`, for example `ASIC4_READ__ASIC8_READ`. [pins/Sim_Routing_Board_V1_link_map_V1.csv](pins/Sim_Routing_Board_V1_link_map_V1.csv) lists, for every line, the top board's XEM8305 ball, bank and xdc port, its direction when it plays the chips, the bottom board's ball, and the Frontend contact (pin map V8) for the Artix case.

## Checks (KiCad 10)
- ERC 0. DRC with refill and schematic parity: 0 errors, 0 warnings, 0 unconnected, 0 parity ([checks/](checks/)).
- [checks/verify.json](checks/verify.json): pad-for-pad mate with 4K carrier layout V11 and LDO board layout V8 on both faces (worst 0.185 mm = DF40 socket row offset), 128 lines + 8 GND + 24 open in both pairings, only J5/J6 (and two 0.35 mm tall 0402 resistors on the LDO board, which clear the 1.5 mm gap) under the board.
- Order files in [order_V1/](order_V1/) with the JLC form, remarks and engineer data in [JLC_ORDER_NOTES.txt](order_V1/JLC_ORDER_NOTES.txt). Gerber drill read-back 152/152 vias.

## Still open
- Simulator firmware for the top carrier (drive the 88 chip outputs, read the 40 inputs).
- Board clocks reach the top FPGA on pins that are not clock-capable; fine for a simulator at chip rates, not checked at speed.
- Power both drive boards together: a powered FPGA should not drive an unpowered one.
- JLC to accept filled-and-capped vias in the pads with 0.20 mm holes on 4 layers.
- DF40 is rated for about 30 mating cycles.
- In the Artix case the top carrier's edge is 0.67 mm in plan from the Frontend board's edge.
