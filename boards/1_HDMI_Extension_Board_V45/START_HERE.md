# HDMI Extension Board V45 (5 V OVP Disconnect + Layout Fixes + Common-Origin Order V7)

**Date:** 5 Dec 2026 (America/Chicago)
**Base:** [V44 (12 V High-Side Power Switch)](../14_HDMI_Extension_Board_V44_Power_Switch/START_HERE.md) (preserved untouched)
**Status:** KiCad 10 ERC 0/0, DRC 0/0/0/0 (both with and without `--refill-zones`, plus unpacked portable ZIP DRC 0/0/0/0), common-origin Gerbers/drills/CPL/Pin-1 verified, EasyEDA library rotations verified (`SW1`, `Q2`, `Q3`, `U709`, `D709`), 3D renders and schematic inspected. Requires JLC written acceptance of card edge, bevel, and 0.15 mm drills plus first-article dummy-load and forced-fault OVP bench verification before powering Frontend heads.

## What Changed in V45

1. **5 V Overvoltage Disconnect (`U709`, `Q3`, `D709`, `R731`–`R735`, `C763`, `TP740`, `TP741` — Decision 1, Option A):**
   - Splits `U700` (`LMR33640` 5 V buck) output into raw `FE_5V_RAW` (test point `TP700` on top) and protected `FE_5V` (test point `TP741` on bottom) feeding all eight port switches `U701`–`U708`.
   - **`U709`** (`LTC4365HTS8#TRPBF`, `C688321`, TSOT-23-8, live JLC stock 2,058 orderable at 2026-12-05 19:03 CST) monitors `FE_5V_RAW` via 3-resistor window divider `R733=47.0 kΩ` (`C25792`), `R734=1.50 kΩ` (`C25867`), `R735=4.75 kΩ` (`C844510`):
     - Nominal OV rising trip: **5.605 V** (worst-case 1% + 1.5% IC tolerance: **5.42–5.79 V**, staying below the 6.0 V abs-max rating of Frontend `MPM3833C` regulators). Recovery: 5.325 V.
     - Nominal UV falling trip: **4.260 V** (rising recovery: 4.473 V).
     - Fault turn-off delay: 1 µs typ / 2 µs max with 50 mA fast gate pull-down; 36 ms recovery timer; open-drain `~FAULT` pulled up by `R732=100 kΩ` (`C481918`) to `TP740`.
   - **`Q3`** (`AO4402`, `C115828`, SOIC-8, 20 V / 20 A, `Rds(on) <= 7.0 mΩ @ Vgs=2.5 V`, `~4.6 mΩ` typ at `LTC4365` 5 V gate drive `ΔVgate = 3.0–4.2 V`, live JLC stock 320 orderable at 2026-12-05 19:03 CST): ~25 mV drop / ~0.12 W at 5 A full 8-head load.
   - **`D709`** (`SMF5.0A`, `C151296`, SOD-123FL, 63,310 orderable): clamps negative inductive kickback on `FE_5V` during fast load disconnect.
   - Placed on `L6-Bottom` (`X=102..136.5, Y=71..78.6`) with dedicated `FE_5V_RAW` / `FE_5V` copper pours and 17 new stitched vias, completely clear of all `L1-Top` `REC_100R` differential lanes.
2. **`Q2` Gate-to-Source Capacitor (`C762`):** Added `100 nF 50 V 0402` (`C307331`, Basic, 15.6M orderable) directly on `L6-Bottom` at `(97.80, 57.78)` across `/+VDCIN_SW_GATE` and `/+VDCIN_RAW` beneath `Q2`.
3. **`HOST_TDO` Series Resistor (`R510`):** Spliced `1.00 kΩ 1% 0402` (`C11702`, Basic, 21.9M orderable) inline on `L1-Top` at `(156.20, 66.15)` between `U602.5` (`/HOST_TDO_DRV`) and `HOST_TDO`.
4. **Wider ESD Array Ground Lands (`U801`–`U816`):** Replaced `USON-10_2.5x1.0mm_P0.5mm` on all 16 `TPD4E02B04DQAR` arrays with `HDMI_OVP_V45:USON-10_2.5x1.0mm_P0.5mm_TI_DQA` (`0.35 × 0.565 mm` ground pads 3 & 8 inside TI `DQA0010A` 0.35–0.45 mm lead width; `-5%` paste ratio giving +51% wider ground paste with 0 DRC waivers).
5. **Closer `FT232H` (`U501`) Decoupling Capacitors:** Relocated `C508`, `C511`, `C512` directly beneath `U501` (`1.8–2.1 mm` vs `9.0–16.4 mm`); flipped `C501` to `L1-Top` (`3.9 mm` from `U501.40`) and shifted `C500` closer.
6. **Common-Origin Order Files (`order_V7/`, Action 4):** Exported Gerbers and drills with absolute origin matching CPL and Pin-1 table (`<0.05 mm` Edge_Cuts parity), corrected Pin-1 table (`J4.1 = /+VDCIN_RAW`, `SW1` at `180°` with `dY=-0.421 mm`, `Q2`/`Q3`/`U709`/`D709` EasyEDA-verified), and accurate counts (`301` fitted parts on `84` BOM lines, `1,029` vias, `1,204` PTH hits, `13` NPTH hits, five fitted 2.00 mm headers).

## Key Files

- Order package (`order_V7/`):
  - [HDMI_Extension_Board_V45_Gerbers.zip](order_V7/HDMI_Extension_Board_V45_Gerbers.zip)
  - [HDMI_Extension_Board_V45_BOM.csv](order_V7/HDMI_Extension_Board_V45_BOM.csv)
  - [HDMI_Extension_Board_V45_CPL.csv](order_V7/HDMI_Extension_Board_V45_CPL.csv)
  - [HDMI_Extension_Board_V45_Pin1_Table.csv](order_V7/HDMI_Extension_Board_V45_Pin1_Table.csv)
  - [ORDER_NOTE_FOR_JLC_V45.md](order_V7/ORDER_NOTE_FOR_JLC_V45.md) and [JLC_REMARKS_PASTE.txt](order_V7/JLC_REMARKS_PASTE.txt)
  - [parts_status.csv](order_V7/parts_status.csv)
  - [HDMI_Extension_Board_V45_schematic.pdf](order_V7/HDMI_Extension_Board_V45_schematic.pdf), [assembly_top.pdf](order_V7/HDMI_Extension_Board_V45_assembly_top.pdf), [assembly_bottom.pdf](order_V7/HDMI_Extension_Board_V45_assembly_bottom.pdf), [layers.pdf](order_V7/HDMI_Extension_Board_V45_layers.pdf)
- Self-contained portable KiCad ZIP (verified unpacked DRC 0/0/0/0): [HDMI_Extension_Board_V45_KiCad.zip](HDMI_Extension_Board_V45_KiCad.zip)
- Native project: [project/HDMI_Extension_Board_V45.kicad_pro](project/HDMI_Extension_Board_V45.kicad_pro)
- Verification outputs: [checks/HDMI_Extension_Board_V45_ERC.json](checks/HDMI_Extension_Board_V45_ERC.json), [checks/HDMI_Extension_Board_V45_DRC.json](checks/HDMI_Extension_Board_V45_DRC.json), [checks/HDMI_Extension_Board_V45_unpacked_DRC.json](checks/HDMI_Extension_Board_V45_unpacked_DRC.json), [verify/drc_no_refill.json](verify/drc_no_refill.json), [verify/hdmi_v45_3d_top.png](verify/hdmi_v45_3d_top.png), [verify/hdmi_v45_3d_bottom.png](verify/hdmi_v45_3d_bottom.png)
- Build & export scripts: [scripts/build_hdmi_v45.py](scripts/build_hdmi_v45.py), [scripts/export_order_v45.py](scripts/export_order_v45.py)
