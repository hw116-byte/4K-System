# Frontend 14L — Plan B V21 (Frame V11) & Plan A V20 (Frame V10) — R60 Public-Stock Backup

**Date:** 5 December 2026 · **Status:** Local only (uncommitted, unpushed, not uploaded to JLC; source repo untouched).

> **Note on Howard's JLC private parts library:** Because Howard already holds `R60` (`C226551`) in his JLC private parts library, existing `Plan B V20` / `Plan A V19` can still be ordered directly from private stock. This revision is kept as a drop-in public-stock backup if `C226551` ever runs short.

## What changed
- Swapped `R60` (`44.2 kΩ` 0201 `U3` buck feedback resistor) from out-of-stock/presale `C226551` (ord −24) to in-stock **`C851742`** (`Yageo RC0201DR-0744K2L`, 44.2 kΩ ±0.5%, 0201, identical footprint; live JLC stock `1,832` / orderable `1,816` @ `2026-12-05 09:49:47 CST`).
- Zero copper, netlist, pinout, or placement changes.

## Verification (KiCad 10)
| Config | ERC | DRC (bare) | DRC (frame) | Unconn / Parity | Order package |
|---|---|---|---|---|---|
| **Plan B V21 / Frame V11** | 0 err (1 excl `U4.4`) | 0 err (142 warn) | 0 err (152 warn) | 0 / 0 | `Plan_B_V21_Frame_V11/order_frame_V11_Plan_B/` + `KiCad.zip` |
| **Plan A V20 / Frame V10** | 0 err (1 excl `U4.4`) | 0 err (150 warn) | 0 err (128 warn) | 0 / 0 | `Plan_A_V20_Frame_V10/order_frame_V10_Plan_A/` + `KiCad.zip` |
