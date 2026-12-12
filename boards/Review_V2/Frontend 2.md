# Frontend fabrication review · 12 December 2026

**Engineering review candidates.** Use HDMI Extension Board V47, Frontend 14-layer V25 frame V14 with the original 1.50 mm sockets, and Frontend Breakout V5. Confirm stack, assembly preview, actual load, startup and signal integrity before release.

| Board | Power first | Data and impedance |
|---|---|---|
| HDMI Extension Board V47 | Eight switch-input traces widened. At 0.764 A per port the estimated Q3–U707 drop falls from 22.94 to 22.03 mV. That 6.112 A stress case exceeds the regulator's 6 A rating. Validate startup, fault behavior and temperature. | All eight gigabit RX legs to their capacitors have zero signal vias, 0.0204 mm P/N difference and continuous sampled L2 ground. Estimates are 103.7 Ω on the cable side and 101.6 Ω after seven capacitor pairs. The eighth, RX3_224, reaches 108.5 Ω. The revised worksheet requests separate verification. Review PCIe edge and LVDS/JTAG returns. |
| Frontend FPGA V25 | At 0.63 A the cable input copper drop to U16 is about 10 mV. At 2.3 A the separate 3.3 V stress calculation predicts 15.5–15.8 mV to the worst load. Verify the real combined budget. | Both TX0 legs measure 12.3783 mm with no via or sampled ground gap. Estimate 102.3 Ω differential. LVDS estimates of 89.4 Ω on L8 and 92.6 Ω on L10 warrant explicit supplier review. SYNC_N includes a 1.857 mm L12 excursion. Confirm the full channel and polarity. |
| Frontend Breakout V5 | Widened 27 supply segments. At 0.30 A the estimated J2–J4 drop falls from 20.01 to 10.44 mV. D1–J1.32 falls to 20.26 mV and D4–J1.32 to 23.92 mV. | No controlled impedance is specified. A clock route reaches 63.14 mm. Use short probes and verify the actual edge rate and termination. Disconnect Micro-HDMI before any local power. Keep J1.32 within 0.30 A. |

Native checks found no open nets or parity mismatches. HDMI and Breakout have clean saved and refilled checks. Frontend retains 124 board warnings and an explicit ERC exclusion for the passive pull-up enabling U4. Confirm the seven-span HDI process, filled via-in-pad, component seating and sequencing. The two revised order sets match 1,239 and 515 CAD drill or slot records respectively. Check all fabrication data with the manufacturer.

Copper estimates exclude cable, contact, regulator and return-path losses. The impedance figures are idealized two-dimensional field estimates with representative stack data. They do not establish manufactured impedance, eye opening, crosstalk or timing. The Micro-HDMI interface is custom. Never connect consumer HDMI equipment.
