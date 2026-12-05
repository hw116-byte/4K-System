# 4K Simulator Carrier V2 (Layout V2): 12 V Power Switch + L1/L2 Stagger + Clock GND Vias

**Date:** 5 December 2026 · **Status:** Local only (uncommitted, unpushed, not uploaded to JLC, cart `Y39` untouched; source V1 preserved).

## What changed from Simulator Carrier V1 -> V2
1. **Identical 12 V High-Side Power Switch on `L8_BOT_PWR` north edge beside `J3`:**
   - `SW1` (`MSK12C02`, `C431540`) + `Q1` (`AO4407A`, `C2841482`) + `R35/R36` (`100 kΩ`, `C481918`, already in BOM) + `C71` (`10 nF 50 V` JLC Basic, `C15195`), ~1.7 ms Miller soft-start, `OFF`/`ON` silkscreen on BOTH faces.
   - Preserves Howard's existing JLC private-library parts (`C2`, `C6`, `C17/C18`; drop-in backups listed in [JLC_ORDER_NOTES.txt](order_V1/JLC_ORDER_NOTES.txt)).
2. **Signal Integrity Fix #1 (`L1_TOP_SIG ↔ L2_SIG` broadside stagger):**
   - **Face-to-face broadside overlap (`perp ≤ 0.10 mm`):**
     - **Total:** `472.5 mm → 174.1 mm` (**−63.2%**)
     - **Clock lines:** `98.3 mm → 26.9 mm` (**−72.6%**)
3. **Signal Integrity Fix #2 (Clock return-path stitching):**
   - Added **28** new `0.15/0.36 mm` through-GND vias (`L1–L8`, **0 stacked vias**).
   - Clock vias `> 2.0 mm` from GND return via: **`51 → 24` (−53%)**; worst distance `12.49 mm → 8.56 mm`.

## Verification (KiCad 10)
- **ERC:** `0` errors, `0` warnings.
- **DRC (`--severity-all --schematic-parity --refill-zones`):** `0` errors, `0` warnings, `0` unconnected, `0` parity, **`0` stacked vias** (`779` total vias).
- **Order files (`order_V1/`):** 20-file `Sim_Carrier_V2_Layout_V2_Gerbers.zip` (`798/798` drill hits: `16` NPTH, `297` PTH, `175` L1-L2, `197` L2-L7, `113` L7-L8), `BOM_JLC.csv` == `CPL_JLC.csv` (**87/87** fitted parts), `Pin1_Table.csv` (23 rows), PDFs, and SHA-256 verified [Sim_Carrier_V2_Layout_V2_KiCad.zip](Sim_Carrier_V2_Layout_V2_KiCad.zip).
- **Mating with Carrier V11:** `J5/J6` 160/160 pin-identical to Sim V1; when mated face-to-face, `Sim V2` and `Carrier V11` extend in opposite directions from `J5/J6`, leaving both `SW1` switches `22.6 mm` outside the opposite board (0 collision, both switches accessible while mated).
- **Pre-payment JLC check:** Visually confirm `Q1` Pin 1 dot and `SW1` actuator pointing NORTH in JLC's 3D/2D preview.
