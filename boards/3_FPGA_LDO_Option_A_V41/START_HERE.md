# FPGA-LDO PCB · Option A · layout V41 (half-hole test pads)

The board with **15 plated half holes** on its edges for test access, built in break-off frame V12.

- **Board and order files:** [layout V41 · schematic V47 · frame V12](Test_Pad_Plan_B_Layout_V41_Frame_V12/) · board edited 10 Dec 2026, 14:40 CST, frame edited 11 Dec 2026, 08:40 CST. Order files in [order_frame_V12_Plan_B](Test_Pad_Plan_B_Layout_V41_Frame_V12/order_frame_V12_Plan_B/), made 11 Dec 2026; submitted to JLC on 11 Dec 2026 (5 boards, 5 assembled), unpaid, in JLC's file review.
- **What V41 is:** layout V37 with the Gerald review fixes of 10 Dec 2026: the AGND-GND tie NT1 next to Frontend ground pin J2.66, the analog ground and enable copper on layer 2 removed (layers 6 and 8 are unbroken analog-ground planes), R1 removed (the regulators enable from their own inputs), and smaller HDI vias (digital laser 0.10/0.25 mm, buried 0.15/0.30 mm). 10 layers, data only at the two sides, five power lanes on layer 7.
- **Checks:** ERC 0. DRC: 0 unconnected, 0 schematic mismatches; 2 courtyard overlaps at R25 carried over from earlier layouts; 148 stacked-via warnings, expected.
- **Copies:** the [project/](project/) folder and the ZIP and PDF beside it are the board alone as copied on 10 Dec 2026; the board file is the same as the one in the frame folder.
- **Browser view:** [fab review page](../../fab-review/fpga-ldo-a-v41/)

Folder and file names keep `Plan_B` from the time there were two test-pad versions; it means the half-hole board.
