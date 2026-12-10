# FPGA-LDO PCB · Option A · layout V37 (half-hole test pads)

One version only since 10 Dec 2026: the board with **15 plated half holes** on its edges for test access, built in break-off frame V11. The face-pad version (V33 and older) is retired.

- **Board and order files:** [layout V37 · frame V11](Test_Pad_Plan_B_Layout_V37_Frame_V11/) · edited 10 Dec 2026, 07:01 CST. Order files in [order_frame_V11_Plan_B](Test_Pad_Plan_B_Layout_V37_Frame_V11/order_frame_V11_Plan_B/); made 10 Dec 2026, not uploaded to JLC.
- **What V37 is:** 10 layers. Data only at the two sides (layers 1, 2, 9, 10), ground planes on 3 and 5, 3.3 V on 4, analog ground on 6 and 8, five straight power lanes on layer 7. Same parts, connections and pin map as layout V34. V37 = V36 (9 Dec) with the silkscreen tidied.
- **Open before ordering:** JLC has not reviewed this 10-layer stack. R25 sits 0.20 mm from R27 and 0.31 mm from J2's mounting pad (KiCad reports 2 courtyard overlaps). The unpaid JLC order still holds the V24 files.
- **Browser view:** [fab review page](../../fab-review/fpga-ldo-a-v37/)

Folder and file names keep `Plan_B` from the time there were two test-pad versions; it means the half-hole board.
