# 4K Direct LDO Carrier V7 — Layout V11 (Schematic V10): 12 V Power Switch + L1/L2 Stagger + Clock GND Vias

**Date:** 5 December 2026 · **Status:** Local only (uncommitted, unpushed, not uploaded to JLC, cart `Y38` untouched; source V10 preserved).

## What changed from Layout V10 -> V11
1. **12 V High-Side Power Switch (B.Cu / `L8_BOT_PWR` north edge beside `J3`):**
   - `SW1`: **SHOU HAN `MSK12C02`** (`C431540`, stock `248,928` / orderable `243,775` @ `2026-12-05 09:49:47 CST`, \$0.052) at `(117.50, 27.85)`. Actuator protrudes `0.975 mm` past north board edge (`Y = 25.975`). Slide **EAST (toward `J3`) = ON**, **WEST = OFF** (labeled on BOTH `F.Silkscreen` and `B.Silkscreen`).
   - `Q1`: **UMW `AO4407A`** (`C2841482`, SOP-8 `-30 V / -14 A / 9.5 mΩ @ -10 V`, `V_GS ±25 V`, stock `85,721` / orderable `84,385` @ `2026-12-05 09:49:47 CST`, \$0.114) at `(120.50, 35.00)`. Source (pins 1–3) = `+12V_RAW` (`J3.1` via `2.0 mm` `L1_TOP_SIG` strap + 4× `0.30/0.60 mm` vias); Drain (pins 5–8) = switched `+12V` (solid bar + `L8_BOT_PWR` zone + 4× `0.30/0.60 mm` stitching vias to `L1_TOP_SIG` `+12V` pour).
   - `R35, R36`: **`100 kΩ` 0402** (`C481918`, already on Carrier BOM for `R8/R9`; orderable `468,280`) — forms 1:1 gate divider (`V_GS = -6.0 V` at 12 V, ~11 mΩ `R_DS(on)`).
   - `C71`: **`10 nF 50 V` X7R 0402** (`C15195`, JLC Basic, already on Carrier BOM for `C47/C48`; orderable `5,519,429`) — Miller gate-to-drain capacitor giving `~1.7 ms` soft-start into `C2` (`220 µF`, ~1.5 A gentle inrush).
   - Schematic `Carrier_V7_XEM_Power_USB.kicad_sch` updated with continuous wires, local self-contained symbols/footprints (`Carrier_V7_Local`), and the enclosed **2-item box (`Function:` / `Source / changes:`)** per workspace rules.
2. **Existing JLC private-library parts preserved:** `C2` (`C1881633`), `C6` (`C26404`), `C17/C18` (`C22442494`) remain unchanged in BOM per Howard's note that he already owns them in JLC; verified drop-in public-stock backups (`C4747974`, `C1536`, `C1549`) are listed in [JLC_ORDER_NOTES.txt](order_V1/JLC_ORDER_NOTES.txt).
3. **Signal Integrity Fix #1 (`L1_TOP_SIG ↔ L2_SIG` broadside stagger across 0.071 mm prepreg):**
   - Zero-jog diagonal bundle slides (`L1` 6-track Group A including `BOARD1_CLK`/`BOARD3_CLK` partner lines, `L2` `STIM_EN_SHARED`) + 3 additional diagonal staggers + 25 staggered `L1` horizontal segments.
   - **Face-to-face broadside overlap (`perp ≤ 0.10 mm`):**
     - **Total:** `529.8 mm → 232.6 mm` (**−56.1%**)
     - **Clock lines:** `104.1 mm → 32.8 mm` (**−68.5%**, zero long clock broadside overlaps remain!)
4. **Signal Integrity Fix #2 (Clock return-path stitching):**
   - Added **25** new `0.15/0.36 mm` through-GND vias (`L1–L8`, annular ring `0.105 mm ≥ 0.10 mm` rule, **0 stacked vias**).
   - Clock vias with nearest GND return via `> 2.0 mm`: **`53 → 28` (−47%)**; worst distance `12.49 mm → 9.31 mm`.

## Verification (KiCad 10)
- **ERC:** `0` errors, `0` warnings.
- **DRC (`--severity-all --schematic-parity --refill-zones`):** `0` errors, `0` warnings, `0` unconnected, `0` parity, **`0` stacked vias** (`937` total vias).
- **Order files (`order_V1/`):** 20-file `Carrier_V7_Layout_V11_Gerbers.zip` (`956/956` drill hits: `16` NPTH, `331` PTH, `202` L1-L2, `208` L2-L7, `199` L7-L8), `BOM_JLC.csv` == `CPL_JLC.csv` (**178/178** fitted parts), `Pin1_Table.csv` (37 rows), assembly/layer/schematic PDFs, and SHA-256 verified [Carrier_V7_Layout_V11_KiCad.zip](Carrier_V7_Layout_V11_KiCad.zip).
- **Mating:** `J5/J6` 160/160 pin-identical to V10; `SW1/Q1` sit `22.6 mm` clear of mated `Sim Carrier V2` (zero 3D collision).
- **Pre-payment JLC check:** Visually confirm `Q1` Pin 1 dot at SW corner `(118.025, -36.905)` and `SW1` actuator facing NORTH in JLC's 3D/2D Assembly Preview (EasyEDA library API returned HTTP 403 on 5 Dec).
