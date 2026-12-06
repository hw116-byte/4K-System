# Frontend FPGA Board Plan A V22 / Schematic V66 / Test Frame V12

**Date:** 5 Dec 2026 (America/Chicago)
**Base:** [Plan A V20 / Frame V10 (R60 swap)](../07_Frontend_14L_V21_R60_Stocked_Part/START_HERE.md) + [Test Frame Silk Fix V10](../15_Frontend_Test_Frames_Silk_Fix/START_HERE.md) (both preserved untouched)
**Status:** Primary Frontend release (Test Pad Plan A — no half-holes). Bare V22 DRC `0 errors, 150 baseline warnings (0 new), 0 unconnected, 0 parity` (with/without `--refill-zones` and unpacked ZIP); Test Frame V12 DRC `0 errors, 128 baseline warnings (0 new), 0 unconnected` (with/without `--refill-zones` and unpacked ZIP); Schematic V66 ERC matches baseline (`0 warnings`, only the 1 pre-existing `U4.4` `pin_not_driven`). Requires JLC written acceptance of the 14-layer 3-step HDI stack (`JLCH141611Y3-1078`) and filled stacked vias, plus confirmation of `C3215595` (`MP5077GG-Z`, `U10`) private My Parts stock in the cart.

## What Changed in V22 / V66 / Frame V12

1. **External `10 kΩ` Pull-Up `R66` on `PG_AUX_1V8` (Decision 2, Option A):**
   - Added **`R66`** (`10 kΩ 1% 0201`, Yageo `RC0201FR-0710KL`, `C106225`, live JLC stock 3,213,352 orderable at 2026-12-05 19:03 CST — same BOM line as `R57`, so BOM stays at 53 lines) from `PG_AUX_1V8` (`U3.12` / `U4.4` / `TP19`) to `VIN_3V3`.
   - Placed on **`L14-Bottom`** at **`(107.880, -106.800)`** (`rot=0`, identical coordinates on both bare board V22 and Test Frame V12), well clear of `J2`, `TP28`, `TP34`, and `OSC125_P`/`OSC125_N`.
   - Routed `R66.1` (`VIN_3V3`) directly on `L14-Bottom` to `J2.68` (`0` new vias) and `R66.2` (`PG_AUX_1V8`) via one clean stacked microvia + buried `L4-L11` column at `(107.900, -106.350)` (`0` new vias-in-pad) directly west on `L6-Signal` into the existing `PG_AUX_1V8` trunk at `X=104.220`.
   - Added continuous visible wires and updated `U4`'s enclosed 2-item box (`1. Function:` / `2. Source / changes:`) in Schematic V66 citing MPS `MPM3833C Rev 1.0`.
2. **FPGA Ball `T18` (`ASIC6_DATA7`) Kept Unchanged:**
   - Per AMD `UG470` v1.17 Table 2-2 note 3 and Table 2-4 p.24, `DOUT` is high-Z for a single-device bitstream with `DebugBitstream` off (default). Ball `T18` remains `ASIC6_DATA7` with zero pin-map change.
3. **BOM Description Fix for `R60` (Action 5):**
   - Updated `R60` BOM comment from stale `44.2k AC0201FR-0744K2L` to **`44.2k RC0201DR-0744K2L`** matching order code **`C851742`** (live JLC stock 1,797 orderable at 2026-12-05 19:03 CST).
4. **Bare-Board Silkscreen + Frame V12 Silkscreen:**
   - Added bare-board identification (`FE V22` on Top `F.SilkS`; `FRONTEND V22` and `PLAN A 14L` on Bottom `B.SilkS`) and crisp **`J1.1 ▲`** / **`J2.1 ▲`** Pin-1 triangles and labels aligned with `J1.1` (`120.705, -119.370`) and `J2.1` (`103.205, -119.370`) on Bottom `B.SilkS` (all `1.00 mm` height, `0.15 mm` stroke, 0 new DRC warnings, Pin-1 marks visible outside the mated connector housings).
   - Updated frame silkscreen to `FRONTEND FPGA BOARD - TEST FRAME V12 / BOARD 14 LAYERS V22 / SCHEMATIC V66 / 5 DEC 2026` and `FRONTEND TEST FRAME V12 - BOTTOM`.
5. **Legacy Footprints Preserved:** Did NOT bulk-update the 34 inherited footprint-library mismatches.

## Live Stock Check Highlights (2026-12-05 19:03 CST)

- **`C6306422` (`MPM3833CGRH-Z`, `U2,U3,U4,U13,U16`, 5/board):** **902 stock / 894 orderable** (`\$2.3288`).
- **`C3215595` (`MP5077GG-Z`, `U10`, 1/board):** **0 public stock / 0 orderable** — confirm private JLC My Parts inventory in cart before paying.
- **`C851742` (`RC0201DR-0744K2L`, `R60`):** **1,812 stock / 1,797 orderable**.
- **`C106225` (`RC0201FR-0710KL`, `R57,R66`):** **3,710,505 stock / 3,213,352 orderable**.

## Key Files

- Order package (`order_frame_V12_Plan_A/` — 170 placements on 53 BOM lines, 30-file Gerber ZIP):
  - [Frontend_14L_V22_Test_Frame_V12_Gerbers.zip](order_frame_V12_Plan_A/Frontend_14L_V22_Test_Frame_V12_Gerbers.zip)
  - [Frontend_14L_V22_Test_Frame_V12_BOM_JLC.csv](order_frame_V12_Plan_A/Frontend_14L_V22_Test_Frame_V12_BOM_JLC.csv)
  - [Frontend_14L_V22_Test_Frame_V12_CPL_JLC.csv](order_frame_V12_Plan_A/Frontend_14L_V22_Test_Frame_V12_CPL_JLC.csv)
  - [Frontend_14L_V22_Test_Frame_V12_Pin1_Table.csv](order_frame_V12_Plan_A/Frontend_14L_V22_Test_Frame_V12_Pin1_Table.csv)
  - [JLC_ORDER_NOTES.txt](order_frame_V12_Plan_A/JLC_ORDER_NOTES.txt) and [parts_status.csv](order_frame_V12_Plan_A/parts_status.csv)
  - [Artix_Frontend_Schematic_V66_PlanA.pdf](order_frame_V12_Plan_A/Artix_Frontend_Schematic_V66_PlanA.pdf), [assembly_top.pdf](order_frame_V12_Plan_A/Frontend_14L_V22_Test_Frame_V12_assembly_top.pdf), [assembly_bottom.pdf](order_frame_V12_Plan_A/Frontend_14L_V22_Test_Frame_V12_assembly_bottom.pdf), [pin1_top.pdf](order_frame_V12_Plan_A/Frontend_14L_V22_Test_Frame_V12_pin1_top.pdf), [pin1_bottom.pdf](order_frame_V12_Plan_A/Frontend_14L_V22_Test_Frame_V12_pin1_bottom.pdf)
- Portable KiCad ZIPs (both verified unpacked):
  - [Frontend_14L_V22_Test_Frame_V12_KiCad.zip](Frontend_14L_V22_Test_Frame_V12_KiCad.zip)
  - [Artix_Frontend_14L_Plan_A_V22_Frame_V12_Bare_KiCad.zip](Artix_Frontend_14L_Plan_A_V22_Frame_V12_Bare_KiCad.zip)
- Native projects: [project/Artix_Frontend_8L_V3.kicad_pro](project/Artix_Frontend_8L_V3.kicad_pro), [test_frame_V12/Frontend_14L_V22_Test_Frame_V12.kicad_pro](test_frame_V12/Frontend_14L_V22_Test_Frame_V12.kicad_pro)
- Verification outputs: [checks/](checks/), [verify/frame_v12_3d_top.png](verify/frame_v12_3d_top.png), [verify/frame_v12_3d_bottom.png](verify/frame_v12_3d_bottom.png), [verify/bare_v22_3d_bottom_r66_zoom.png](verify/bare_v22_3d_bottom_r66_zoom.png), [verify/bare_v22_3d_bottom_j1j2_pin1_zoom.png](verify/bare_v22_3d_bottom_j1j2_pin1_zoom.png)
- Build & export scripts: [scripts/build_frontend_v22.py](scripts/build_frontend_v22.py), [scripts/export_order_v22.py](scripts/export_order_v22.py)
