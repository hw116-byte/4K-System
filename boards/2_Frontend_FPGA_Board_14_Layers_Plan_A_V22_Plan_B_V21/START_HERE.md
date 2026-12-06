# Frontend FPGA Board · 14 Layers (5 Dec 2026 Final Release)

- **Primary release (order this):** [Plan A · 14 layers V22 · schematic V66 · test frame V12](Plan_A_V22_Frame_V12/START_HERE.md) — adds external `10 kΩ` pull-up `R66` (`C106225`) on `PG_AUX_1V8` to `VIN_3V3`, fixes `R60` BOM description to `RC0201DR-0744K2L` (`C851742`), adds bare-board name/rev (`FE V22` / `FRONTEND V22` / `PLAN A 14L`) and `J1.1`/`J2.1` pin-1 marks, and keeps FPGA ball `T18` (`ASIC6_DATA7`) unchanged per AMD UG470.
- **Do not order now (reference only):** [Plan B · 14 layers V21 · schematic V65 · frame V11](Plan_B_V21_Frame_V11/) — plated edge half holes require JLC confirmation on the 14-layer stack.
- **Shipped XDC pin map:** [pins/Frontend_V57_pins_V4.xdc](pins/Frontend_V57_pins_V4.xdc)
