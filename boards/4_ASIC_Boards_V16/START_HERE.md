# ASIC Boards V16 (Top & Bottom) — Clean DRC & Complete PCBWay Order Notes

**Date:** 5 December 2026 · **Status:** Local only (uncommitted, unpushed, not uploaded to PCBWay; V15 preserved).

## What changed from ASIC Boards V15 -> V16 (PCBWay)
1. **Closed `AB-44` to `0` DRC errors & `0` dangling vias on BOTH Top & Bottom:**
   - Removed the 2 unused dangling `FE_RESET` through vias at `(132.400, 78.029)` and `(142.117, 78.023)` (now `400` thru + `126` Top / `125` Bottom `F.Cu–In1` laser vias).
   - Trimmed DNP `J1`'s oversized right-angle header courtyard (`±0.45 mm` around its single pad, zero copper touched) to clear `J4`'s courtyard.
   - Kept all 352 wire-bond fingers (`U01_BCD1`, `U01_BCD2`, no paste, open mask) 100% byte-identical.
2. **Expanded BOM designator ranges for PCBWay's automated BOM parser:**
   - Replaced `C4-C7` and `C50-C63` with explicit comma-separated designators (`33/33` exact parity with CPL on both Top & Bottom).
3. **Upgraded [PCBWay_Order_Notes_V16.txt](fab/PCBWay_Order_Notes_V16.txt) closing `AB-05`, `AB-20`, `AB-31`, `AB-48`:**
   - Explicit **Panelization by Supplier** rules (`≥ 5 mm` rails, `3× 1.0 mm` fiducials on BOTH faces, `4` tooling holes, tab-route `1.6 mm` gap, NO V-score, **tabs ONLY on connector edge `Y = 67.44` away from `J1`, milled/cut not snapped — ZERO tabs/mouse bites on probe edge `Y = 84.472`, east edge `C50/C6/CLKH`, or bond-finger rows**).
   - Explicit **Reflow order & DF40 cleaning** (Bottom `J3` first, Top `J4` second, max 2 reflows, NO wet/ultrasonic cleaning of DF40s, solder mask kept under both dies, non-conductive die attach note).
   - Explicit **4 written pre-fab confirmations for PCBWay** (0.8 mm 10L stack + resin/copper fill for BOTH `0.15 mm` and `0.10 mm` holes; `0.233 mm` min edge-to-edge different-net via spacing; `3 mil` lines + wire-bondable ENEPIG Pd/Au thickness; DF40-span bow limit).

## Verification (KiCad 10)
| Board | DRC Errors | `via_dangling` | Unconn / Parity | Gerbers & Drill Parity | BOM / CPL Parity |
|---|---|---|---|---|---|
| **ASIC Top Board V16** | **0** (3 lib warn) | **0** | **0 / 0** | 21 files, **527/527** hits | **33/33** |
| **ASIC Bottom Board V16** | **0** (3 lib warn) | **0** | **0 / 0** | 21 files, **526/526** hits | **33/33** |

## Still open with vendors / ASIC designer (cannot be solved in CAD alone)
- Written PCBWay confirmation of the 4 items above (`PCBWay_Order_Notes_V16.txt`).
- Written ASIC designer confirmation of the bond diagram, capacitor values (`C19/C26` X5R DC bias at ±8 V), die thickness + bond-loop + probe-base height `< 0.96 mm` (`AB-06`, `AB-18`), and bonding-house acceptance of the `0.1016 mm` / shared fingers (`AB-13`) and encapsulant containment (`AB-14`).
