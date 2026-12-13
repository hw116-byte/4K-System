# Frontend FPGA V27 · Production hold

## Resolve before fabrication

- At J3, two adjacent GND laser spans meet on layer 2. The projected hole edges are only **0.028062 mm** apart against the **0.13 mm** nominal screen in the [JLCPCB HDI table](https://jlcpcb.com/help/article/hdi-pcb-capabilities-faq). Require a written decision on the exact L1–L2 and L2–L3 drills in [PCB notes](PCB_notes.txt). Confirm registration, via fill, caps, the 29 full stacks, castellations and 100 Ω differential routing on L1, L8, L10 and L12.
- **Suppress all six bottom stencil apertures at C4, C59 and C89.** These unfitted parts still have paste in the archived plots. Check the actual stencil. Leave U7 center bars free of paste. Confirm four J3 shield slots, U1 orientation and U5/U6 spacing in the assembly preview.
- The C563878 connector placement origin differs by 0.4485 mm in local coordinates between Frontend J3 and the HDMI Extension Board connectors. Overlay the machine library on all 19 signal contacts and four slots. Preserve the existing CPL offsets pending that check.
- Confirm the TPS74801DRCR lot codes for U5 and U6. The [tolerance calculation](../checks/feedback.csv) puts U5 at up to 1.0322 V on a legacy DLN lot, above the 1.030 V recommended MGTAVCC maximum. Require RFB or resolve the margin. See the [TI datasheet](https://www.ti.com/lit/ds/symlink/tps74801.pdf) and [AMD DS181](https://docs.amd.com/v/u/en-US/ds181_Artix_7_Data_Sheet).

## Verify on an isolated prototype

- Measure TP7 under load and across temperature. The [estimated U6 headroom](../checks/conditions.csv) drops to 135 mV at a legacy corner. Check TP16, TP7 and TP8 under transceiver load and before reset releases at TP28.
- Y2 may drive T14 before U4 establishes bank 14 power. Resolve the U4 pin 4 ERC exclusion and capture TP44, TP52 and TP54 at startup, shutdown and restart. Confirm clock drive and enable timing.
- Check AUX, TP10, TP28, INIT_B and DONE through slow ramps and brownouts. Verify SPI x1 boot, powered stacking, bypass capacitance under bias, rail stability and DATA timing with the intended image. The linked calculations are estimates.
