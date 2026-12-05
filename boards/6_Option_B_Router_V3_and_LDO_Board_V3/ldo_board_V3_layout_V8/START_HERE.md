# Option B LDO Board V3 — Layout V8 (`U7` Edge Clearance Fix, Plan A & Plan B)

**Date:** 5 December 2026 · **Status:** Local only (uncommitted, unpushed, not uploaded to JLC; source repo untouched).

## What changed
- Resolved the P1 mechanical clearance risk where `U7` (`TPS7A2015PDBVR`, 1.45 mm tall) sat only `0.125 mm` from the mated Frontend 14L north edge (`Y = 153.91`):
  - Extended the south board edge (`Edge.Cuts` & plane outlines) by **`+0.80 mm`** (`Y = 157.935 → 158.735`, board now `22.74 × 41.15 mm`).
  - Shifted `U7` south by `+0.80 mm` (`(100.90, 155.76) → (100.90, 156.56)`) and shifted Plan B south-edge test pads `TP21–TP25` south `+0.80 mm`.
  - Updated `CPL_JLC.csv` and `Pin1_Table.csv` `U7` Y coordinate (`-0.800 mm`).
- **New verified clearance to mated Frontend north edge:** **`0.925 mm` courtyard / `1.200 mm` plastic body** (up from `0.125 mm`!).
- Preserves 100% `J1/J2` 140-pin mating parity and zero BOM changes.

## Verification (KiCad 10)
- **Test Pad Plan B (`Test_Pad_Plan_B/`):** ERC `0` err, DRC `0` err (`153` stacked-via warn), `0` unconnected, `0` parity; fresh `order_V3_Plan_B/` + `KiCad.zip`.
- **Test Pad Plan A (`Test_Pad_Plan_A/`):** ERC `0` err, DRC `0` err (`153` stacked-via warn), `0` unconnected, `0` parity; fresh `order_V3_Plan_A/` + `KiCad.zip`.
