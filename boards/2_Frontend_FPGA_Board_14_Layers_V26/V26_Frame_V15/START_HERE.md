# Frontend FPGA Board V26 · Frame V15 · Schematic V68

**Engineering candidate, 12 December 2026. Hold for qualification.** Use the original 1.50 mm J1/J2 sockets C294854 with C2692097 plugs. The historical KiCad base name is retained for schematic linkage. The board has 14 copper layers.

## Why this revision exists

U5 power-good shares the U4 open-drain line that enables U6 and releases U12 manual reset. [TI TPS74801, section 6.3.2](https://www.ti.com/lit/ds/symlink/tps74801.pdf#page=17) requires a 10 kΩ to 1 MΩ pull-up. V25 had 4.99 kΩ even though its estimated sink current was under 1 mA. V26 fits **R9 and R54 with the same Yageo RC0201FR-0722KL, C474416, 22 kΩ, 1%, 0201**. R3, R19, R22, R38, R43 and R58 remain 4.99 kΩ C273265. No part type was added. Both facing connectors and the voltage-setting resistors are unchanged.

The effective pull-up with U4's typical 440 kΩ is 20.95 kΩ. An independent resistor tolerance and 60 K drift example at 3.476 V gives 0.169 mA into a low line before extra leakage. A 10 µA total sink assumption leaves 0.734 V above the 70% reset threshold at 3.161 V and predicts 0.30 µs to that threshold for 10 pF. At 100 pF the estimate approaches 3 µs. Verify TP49 or TP10 stays low at or below 0.40 V until U4 and U5 are good, then rises cleanly above 70% of VIN_3V3. Measure before attaching a cable or test fixture to the probe pad. Keep TP48 bare when stacked.

## Matched files

- [Bare project](project/Artix_Frontend_8L_V3.kicad_pro) · [Board](project/Artix_Frontend_8L_V3.kicad_pcb) · [Schematic](project/Artix_Frontend_8L_V3.kicad_sch) · [Bare ZIP](Artix_Frontend_14L_V26_Bare_KiCad_Package_V1.zip)
- [Panel](frame_V15/Frontend_14L_V26_Frame_V15.kicad_pcb) · [Panel ZIP](Frontend_14L_V26_Frame_V15_KiCad_Package_V1.zip)
- [Plots and drills](order_frame_V15/Frontend_14L_V26_Frame_V15_Gerbers.zip) · [BOM](order_frame_V15/Frontend_14L_V26_Frame_V15_BOM_JLC.csv) · [CPL](order_frame_V15/Frontend_14L_V26_Frame_V15_CPL_JLC.csv) · [Pin 1](order_frame_V15/Frontend_14L_V26_Frame_V15_Pin1_Table.csv)
- [Fabrication notes](order_frame_V15/JLC_ORDER_NOTES.txt) · [V68 schematic PDF](order_frame_V15/Artix_Frontend_Schematic_V68.pdf) · [Checksums](order_frame_V15/SHA256SUMS.txt)

KiCad 10.0.6 found zero active errors or open connections for saved and refilled bare and panel boards. Bare schematic parity was clean. All 235 net memberships match V25. The 124 bare and 135 panel warnings require the HDI, library, off-centre join and frame copper review. The original U3 PG to U4 EN ERC exclusion remains. All 28 non-silkscreen fabrication files agree with V25 after project and timestamp removal. Both silkscreens identify the new revision. All 2,836 hits match the native panel. The 52 BOM rows cover 169 placements. Placement and 22 pin-1 records remain unchanged, including the J3 library-origin offset. Confirm the plug alignment, four plated-slot paste apertures, nine castellations, via fills, stack clearance, exact lots and production stack with the assembler.

Separate electrical holds include the U5/U6 silicon and headroom, ramp order, XADC, Y2 operation, translated flash startup, JTAG window, input surge, LVDS L8 impedance and stacked seating. The original pin constraints need a 7-series implementation and hardware tests with the intended bitstream.
