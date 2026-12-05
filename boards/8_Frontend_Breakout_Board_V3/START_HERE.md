# Frontend Breakout Board V3 — `/VIN_5V` Power Bottleneck Fix

**Date:** 5 December 2026 · **Status:** Local only (uncommitted, unpushed, not uploaded to JLC; source repo untouched).

## What changed
- Fixed the `0.25 mm` `/VIN_5V` feeder bottleneck found in the 5 Dec review by adding a **`0.40/0.80 mm` through via** at `(81.00, 119.40)` + direct **`0.80 mm` `In2.Cu` tap** `(81.00, 113.66) → (81.00, 119.40)` + **`0.80 mm` `F.Cu` drop & trunk** right to `J1.32` fan-out (widening corner to `0.30 mm`).
- Preserves 100% `J1/J2` 140-pin mating parity with Frontend 14L V20/V21 and 100% JLC BOM/CPL parity (zero BOM changes; 100% in-stock JLC parts).

## Verification (KiCad 10)
- **ERC:** `0` errors, `0` warnings.
- **DRC (`--severity-all --schematic-parity --refill-zones`):** `0` errors, `2` benign inherited J5 silk warnings, `0` unconnected, `0` parity.
- **Order files:** [order_V4](order_V4/) (`_upload.zip` + full `.zip`) + [Frontend_Breakout_V3_KiCad.zip](Frontend_Breakout_V3_KiCad.zip).
