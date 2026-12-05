# HDMI Extension Board V44 — 12 V High-Side Power Switch (`2026-12-05`)

Preserved next revision derived from [08_HDMI_Extension_Board_V43_Stocked_18pF](../08_HDMI_Extension_Board_V43_Stocked_18pF/START_HERE.md) (which remains untouched along with V42).

## What changed in V44

- **Added 12 V high-side P-MOSFET power switch** inline between barrel jack `J4.1` (`/+VDCIN_RAW`) and `+VDCIN` (matching the 4K Direct LDO Carrier V11 and 4K Simulator Carrier V2 power switch circuit):
  - **`SW1`** — SHOU HAN `MSK12C02` SPDT SMD slide switch (`C431540`, `243,775` orderable at 2026-12-05 09:49 CST), placed on `L1-Top` at `(98.55, 49.95)` (`rot 180°`) immediately west of `J4`. Actuator knob protrudes `0.85 mm` north past the top board edge (`Y = 47.95`). **Slide EAST (toward `J4`) = ON** (`SW1.1 = DGND`); **slide WEST = OFF** (`SW1.3 = NC`). Four shield tabs tied via 3× `0.30/0.60 mm` vias to `DGND`.
  - **`Q2`** — UMW `AO4407A` `-30 V / -14 A / 9.5 mΩ` SOIC-8 P-MOSFET (`C2841482`, `84,385` orderable at 2026-12-05 09:49 CST), placed on `L1-Top` at `(99.30, 55.60)` (`rot 180°`). Source pins 1–3 receive `/+VDCIN_RAW` via a direct `1.80 mm` `L1-Top` 1 oz copper strap straight from `J4.1` (zero vias); Drain pins 5–8 feed `+VDCIN` via six `0.30/0.60 mm` vias solidly into the single continuous `L4-Power` `+VDCIN` plane.
  - **`R729`, `R730`** — Vishay `CRCW0402100KFKED` `100 kΩ 1% 0402` (`C481918`, already used on the HDMI Extension Board BOM, `468,280` orderable) forming a `Vgs = -6 V` gate divider (`R729` pull-up keeps `Q2` OFF when `SW1` is open).
  - **`C761`** — Samsung `CL05B103KB5NNNC` `10 nF 50 V X7R 0402` (JLC Basic `C15195`, `5,519,429` orderable) across `Q2` Gate–Drain for `~1.7 ms` Miller soft-start (`~1.8 A` peak inrush into `~260 µF`).
- **Surgical local clearance adjustments (0% electrical change):**
  - Shifted `PORT8_5V` vias `(94.50, 50.55/51.15)` south to `(94.50, 52.15/52.80)` along the existing `L6-Bottom` track (with matching `L4-Power` `PORT8_5V` zone tip extension).
  - Flipped `R728.1` `FE_5V` via `(96.60, 54.675)` west to `(95.10, 54.675)` inside the same `L5-GND` `FE_5V` plane.
  - Bent the `L6-Bottom` `Net-(D708-A)` elbow slightly south-east so `SW1`'s west `0.85 mm` NPTH boss clears by `> 0.25 mm`.
  - Updated Top/Bottom silkscreen (`V44   5 DEC 2026`, `HDMI EXTENSION BOARD V44`, `SW1: OFF<- ->ON`) and relocated `J4`/`D708`/`12 V 5 A MAX`/`CENTRE PIN +`/`P8 5V` labels cleanly with zero overlaps.
- **Self-contained local library + 3D models:** `project/libraries/HDMI_Switch_V44.kicad_sym`, `project/libraries/HDMI_Switch_V44.pretty/`, and `project/models/HDMI_Switch_V44/` (`SW_SPDT_MSK12C02_PCM12.step` with `(xyz 0 0.33 0)` offset + `SOIC-8_3.9x4.9mm_P1.27mm.step` + `R_0402` + `C_0402`).
- **Bench verification items:** Measure actual soft-start ramp/inrush (`~1.7 ms` nominal into `~260 µF`), steady-state `Q2` temperature rise at full XEM8310 + 8-Frontend load (`~0.24 W` at `5 A`), and reversed-adapter fault behavior (note `Q2`'s body diode conducts if an inverted 12 V barrel plug is plugged in).

## Verification summary (KiCad 10.0)

| Check | Result | Artifact |
|---|---|---|
| Schematic ERC (`--severity-all`) | **0 errors, 0 warnings** | [HDMI_Extension_Board_V44_ERC.json](checks/HDMI_Extension_Board_V44_ERC.json) |
| PCB DRC (`--severity-all --schematic-parity --refill-zones`) | **0 errors, 0 warnings, 0 unconnected, 0 parity** | [HDMI_Extension_Board_V44_DRC.json](checks/HDMI_Extension_Board_V44_DRC.json) |
| `L4-Power` `+VDCIN` plane | **1 continuous island**, all 6 `+VDCIN` vias inside | Verified via `pcbnew` |
| Drill-hit parity (`PTH` / `NPTH`) | **`1181` PTH / `13` NPTH** (100% board match) | [HDMI_Extension_Board_V44_Gerbers.zip](order_V6/HDMI_Extension_Board_V44_Gerbers.zip) |
| BOM / CPL parity | **`290` BOM == `290` CPL** (100% match) | [BOM](order_V6/HDMI_Extension_Board_V44_BOM.csv) · [CPL](order_V6/HDMI_Extension_Board_V44_CPL.csv) |

## Files to upload to JLCPCB (`order_V6/`)

- **Gerbers + drills + impedance template:** [order_V6/HDMI_Extension_Board_V44_Gerbers.zip](order_V6/HDMI_Extension_Board_V44_Gerbers.zip) (`sha256: 1a0af1efd6d10299…`)
- **BOM:** [order_V6/HDMI_Extension_Board_V44_BOM.csv](order_V6/HDMI_Extension_Board_V44_BOM.csv)
- **CPL:** [order_V6/HDMI_Extension_Board_V44_CPL.csv](order_V6/HDMI_Extension_Board_V44_CPL.csv)
- **Pin-1 check table:** [order_V6/HDMI_Extension_Board_V44_Pin1_Table.csv](order_V6/HDMI_Extension_Board_V44_Pin1_Table.csv)
- **JLC order note & remarks:** [order_V6/ORDER_NOTE_FOR_JLC_V44.md](order_V6/ORDER_NOTE_FOR_JLC_V44.md) · [order_V6/JLC_REMARKS_PASTE.txt](order_V6/JLC_REMARKS_PASTE.txt)
- **Portable KiCad archive:** [HDMI_Extension_Board_V44_KiCad.zip](HDMI_Extension_Board_V44_KiCad.zip) (`sha256: fe1ea1f7162eb5be…`)
