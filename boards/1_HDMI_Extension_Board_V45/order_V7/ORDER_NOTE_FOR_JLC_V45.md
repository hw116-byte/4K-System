# JLCPCB Order Note — HDMI Extension Board V45 (`order_V7`)

Date: 5 December 2026
Baseline: HDMI Extension Board V44 (`order_V6`, preserved untouched) -> **V45 (`order_V7`)**

## What changed in V45
1. **5 V Overvoltage Disconnect ahead of port switches `U701`–`U708` (Decision 1, Option A):**
   - Split `U700` output to `FE_5V_RAW` feeding Analog Devices **`U709` `LTC4365HTS8#TRPBF`** (`C688321`, TSOT-23-8) + Alpha & Omega **`Q3` `AO4402`** (`C115828`, SOIC-8, 20 V / 20 A, `<=7 mOhm @ Vgs=2.5 V`, ~25 mV drop / 0.125 W at 5 A) + Littelfuse **`D709` `SMF5.0A`** (`C151296`, SOD-123FL inductive kick clamp on protected `FE_5V`).
   - 3-resistor window divider (`R733=47.0k C25792`, `R734=1.50k C25867`, `R735=4.75k C844510`): **`V_OV` rising = 5.605 V** (worst-case 5.42–5.79 V, safely below 6.0 V Frontend `MPM3833C` abs max and 6.5 V `TPS2553` max); `V_UV` falling = 4.260 V (rising 4.473 V). Disconnect time `<2.5 us`.
   - Test points: `TP700` (`FE_5V_RAW`, top), `TP740` (`5V_OVP_FLT`, bottom), `TP741` (`FE_5V_PROT`, bottom).
2. **`Q2` Gate-to-Source capacitor `C762` (`100 nF 50 V X7R 0402`, `C307331`):** placed on `L6-Bottom` across `/+VDCIN_SW_GATE` and `/+VDCIN_RAW` so `Cgs/(Cgs+Cgd)=91%` keeps `Q2` off on live 12 V adapter plug-in with `SW1` already ON before the Miller soft-start ramp.
3. **`HOST_TDO` `1 kOhm` series resistor `R510` (`C11702`, 0402 Basic):** inline between `U602.5` (`/HOST_TDO_DRV`) and `HOST_TDO` (`U501.15`, `R509`, `TP732`), limiting USB reset/suspend contention to 3.3 mA while keeping `V_OL = 0.30 V`.
4. **Wider ground lands on all 16 ESD arrays (`U801`–`U816`, `TPD4E02B04DQAR`):** `HDMI_OVP_V45:USON-10_2.5x1.0mm_P0.5mm_TI_DQA` widens pins 3 & 8 to `0.35 x 0.565 mm` (inside TI `0.35–0.45 mm` lead spec) and replaces `-0.04 mm` paste shrink with `-5%` ratio (`+51%` wider ground paste aperture); signal pads `0.22 x 0.565 mm`.
5. **Relocated distant `FT232H` (`U501`) supply capacitors closer:** `C508`, `C511`, `C512` moved directly beneath `U501` (`1.8–2.1 mm` from pins vs `9.0–16.4 mm` in V44); `C501` moved to `L1-Top` immediately north of `U501.40` (`3.9 mm`); `C500` shifted `2.2 mm` closer.
6. **Common-origin order files (Action 4) & live-library-verified CPL rotations:** Gerbers, drills, CPL, and Pin-1 table all share the exact KiCad absolute coordinate frame (`X=[64.65..232.35]`, `Y=[-162.08..-47.93]`). `SW1`, `Q2`, `Q3`, `U709`, `D709` CPL angles are verified against live EasyEDA/JLC footprints; `J4.1` is corrected to `/+VDCIN_RAW`.

## Verified Board & Order Counts
- **Dimensions:** `167.70 x 114.15 mm`, **6 copper layers** (`JLC06161H-2116`), **1.6 mm** finished thickness (confirm 1.44–1.70 mm PCIe card-edge spec).
- **Surface finish:** ENIG (required for PCIe gold fingers + 30° bevel on card edge).
- **Fitted parts:** **301 parts** on **84 BOM lines** (including **5** fitted 2.00 mm headers `J900, J901, J902, J910, J911`; 100% BOM == CPL parity).
- **Holes & vias:** **1029 vias**, **175 PTH component holes** (**1204 total plated holes** in `PTH.drl`), **13 non-plated holes** (`NPTH.drl`). Minimum via drill **`0.15 mm`** (confirm JLC acceptance).
- **Checks (KiCad 10.0):** ERC **0 errors, 0 warnings**; DRC (`--severity-all --schematic-parity --refill-zones` and without refill) **0 errors, 0 warnings, 0 unconnected, 0 parity**.

## JLCPCB Order Options
- Layers: 6 | Stackup: `JLC06161H-2116` | Impedance Control: **Yes** (see `Required_impedance_control.xlsx` inside `Gerbers.zip`)
- Thickness: `1.6 mm` | Surface Finish: `ENIG` | Gold Fingers: **Yes, 30° chamfered** (PCIe x8 card edge on south edge)
- Via Covering: Tented / Plugged per JLC 6L standard | Min Via Hole: `0.15 mm` | Min Trace/Space: `3.5 mil / 3.5 mil` (`0.09 mm`)
- Assembly: **Both Sides** (Top & Bottom), default build **2 sets** (or 5 per order preference). Confirm `SW1`, `Q2`, `Q3`, `U709`, `D709`, and `J930` pin 1 (`X=134.60 Y=-51.20`) in JLC's 3D/2D preview before payment.
