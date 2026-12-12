# Frontend Breakout Board V5

[Project](project/Frontend_Breakout_V5.kicad_pro) · [portable KiCad ZIP](Frontend_Breakout_V5_KiCad.zip) · [pin map](Frontend_Breakout_V5_PINS.csv) · [order V6](order_V6/JLC_ORDER_NOTES.txt)

Use one source. Disconnect Micro-HDMI before plugging in local USB or bench power. Frontend J3.19 and J1.32 share VIN_5V. The single J1.32 contact has a 0.30 A rating. Keep the total through that contact within the rating and verify regulator headroom after diode and cable losses. Treat the 3.3 V pins as outputs from the attached Frontend. Use 1.5 V logic and a short ground connection for probing.

V5 widens three 5 V and 24 3.3 V segments. At 0.30 A, the estimated copper drop from J2 to J4 falls from 20.01 to 10.44 mV. D1 to J1.32 falls from 24.77 to 20.26 mV and D4 to J1.32 from 28.44 to 23.92 mV. The results exclude diode, connector and return losses. All 136 net memberships, 140 mapped contacts, data tracks and 515 drill or slot records passed the comparison. New saved and refilled board checks, ERC and parity have zero findings. Verify both 70-pin header origins on the placement preview. No controlled impedance is specified. Avoid long flying leads and qualify the fastest edge with the actual probe before relying on the header waveform.
