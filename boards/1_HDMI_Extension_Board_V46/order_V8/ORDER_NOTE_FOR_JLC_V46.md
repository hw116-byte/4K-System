# JLCPCB order note: HDMI Extension Board V46 (`order_V8`)

Date: 7 December 2026 · board edited 7 Dec 2026, 14:21 CST
Baseline: HDMI Extension Board V45 (`order_V7`, in unpaid order W2026120612227336) → **V46 (`order_V8`)**

## What changed from the V45 files

- **Copper only.** Wider power copper at the 12 V switch Q2 and the 5 V switch Q3: four new pours (top and bottom), the layer-4 12 V area extended under Q2, 22 more 0.3 mm vias, 54 port track pieces widened from 0.5 to 0.8 mm. The two silkscreen version texts now say V46.
- **Same parts at the same places.** BOM, placement file and pin-1 table are byte-identical to the files uploaded for V45 on 5 Dec (the placement file with the 16 connector points restored).
- **So only the Gerber ZIP has to be replaced in the order.** Paste, solder mask and outline layers are identical to V45.

## Counts

- 167.70 × 114.15 mm, 6 copper layers, stack JLC06161H-2116, 1.6 mm, ENIG, PCIe edge with 30° bevel (all as V45).
- 301 parts on 84 BOM lines, both sides (as V45).
- **1,051 vias** (V45: 1,029), 175 plated component holes, **1,226 plated holes** in `PTH.drl` (V45: 1,204), 13 non-plated holes. Smallest via drill 0.15 mm (as V45).
- KiCad 10 rule check with schematic parity, as saved and after a refill: 0 errors, 0 warnings, 0 unconnected, 0 parity. ERC 0.

## Order options and remarks

Unchanged from the 5 Dec order: see `JLC_remarks_PCB.txt` and `JLC_remarks_assembly.txt` (the texts submitted on 5 Dec; they do not name a version). `Required_impedance_control.xlsx` inside the Gerber ZIP is the V45 file.

## Files

`HDMI_Extension_Board_V46_Gerbers.zip` (13 Gerber layers, 2 drill files, job file, impedance sheet) · `_BOM.csv` · `_CPL.csv` · `_Pin1_Table.csv` · `hdmi46_assembly_drawings.zip` · PDFs: schematic, assembly top and bottom, copper layers, drill maps.
