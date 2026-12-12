# FPGA-LDO A layout V43 · schematic V49 · frame V14

Use the original C294854 sockets and C2692097 plugs. A V43 fits the nominal 1.5 mm spacing in the body model. The revised files supersede A V41 and V42. **Hold fabrication for physical fit, process, supply and electrical review.**

[Native project](project/FPGA_LDO_A_Layout_V43.kicad_pro) · [framed project](frame_V14/FPGA_LDO_A_V43_Frame_V14.kicad_pro) · [manufacturing checklist](order_frame_V14_Plan_B/READ_FIRST_HOLD.md) · [fit study](checks/fit.png) · [signal screen](checks/signal_reference.csv)

## What moved

The previous assembly put up to 1.55 mm of component bodies into 1.50 mm of space before solder. The critical groups faced U5 and U6 on the Frontend. Header choice, net assignments, capacitors and die orientation stay fixed. V43 changes 14 placement rows and one bare pad. Coordinates are KiCad millimetres with Y increasing down.

- U3 and C301/C302 move 5.60 mm in Y. U5 and U7 and their four local capacitors move 2.96 mm. C501 also moves 0.15 mm in X. C54 and C56 move −0.50 mm in Y.
- TP17 and R802 move 1.92 mm together. R3 and R5 shift below the projected oscillator bodies. R25 keeps its V42 position. The layer legend clears the pad windows.
- Of 3,565 opposing body combinations after removing the two mates, 20 intersect in plan and five more fall within a 0.15 mm per-axis allowance. Each leaves at least 0.35 mm vertically before solder. The 0.175 mm lateral R25 to J2 gap and bare TP48 clearance require physical inspection. Verify J7, the enclosure, solder thickness, bow and connector seating on a complete assembly.

## Power, data and drill checks

- Four extended supply and return runs use 0.46 mm copper. The L1 ADC extension is 0.46 mm. [Nearest regulator pin distances](checks/regulators.csv) preserve all local capacitor spacings except U5 CIN, now 1.0934 mm against 1.0614 mm. These straight-line distances exclude vertical and return paths. [All five L7 lanes](checks/rail_lanes.csv) remain contiguous. The C302 ground return removes 0.23741 mm² along the edge of the 1.50 mm REF_VDD lane, leaving about 1.0 mm locally. This is wider than its existing 0.26 mm feed. VDD10 gains 0.04491 mm². Confirm DC loads, startup, noise, chopping and thermal limits on hardware.
- [All 300 interface contacts](checks/interface.csv) and U1–U10 power assignments agree. Only two of 121 digital nets change track geometry. The STIM_CLK and STIM_START pull-down branches gain 3.672 and 3.685 mm. Changed tracks follow ground on L2. A first START trial crossed a 0.60 mm projected plane void and was rerouted. The final 0.025 mm grid projection onto L3/L8 adds no gaps. Across all 2,420.560 planar mm, 34.371 mm miss both fills and 43.978 mm project onto AGND. Revisit ASIC3_DATA7/DATA8 and BOARD1_SPI_LATCH during channel extraction. No driven delay or matched impedance claim follows from this geometry.
- CAD still uses provisional 0.071/0.200 mm dielectric spacings and 35/30 µm copper. The identical isolated 0.10 mm outer and inner conductor cross sections modeled in [the Option B screen](checks/isolated_lines.csv) give about 102 and 76 Ω respectively. Mask, other traces and real pad/via transitions alter these estimates. Require a production stack and coupon results.
- At C3.2 X 106.125 Y −140.400 mm in the Excellon files there is one 0.15 mm plated through via. V41’s L2–9 and L9–10 drills are absent. Both extracted project ZIPs pass saved-file equivalence and native validation. The rejected set still fails the same scan, and [the V43 archive](checks/audit.json) matches all 694 records. The 145 co-location warnings are same-net adjacent-layer joins requiring fab approval. The board and frame have [identical copper inside the outline](checks/identity.json). No unconnected items, parity differences or active ERC/DRC errors. Expanded checks retain seven off-center track endpoints on vias and 15 unboxed half-hole courtyards on the bare board, with 14 more courtyard-free mechanical features on the frame.
- [Assembly readback](checks/readback.json) and [82 placement solutions](checks/assembly_solution.json) use the original component selection. Review the manufacturer’s placement preview, especially the diode cathodes, through via under C3, J7, underside plugs and reduced stencil apertures. No supplier upload was made.

