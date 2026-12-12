# V19 enclosure and Current_V3 · bench fit only

**Neither current stack fits the original V19 arrangement as drawn.** The [V19 reference](https://github.com/hw116-byte/backend-box/blob/1e0fe9b014ffb0caa77f40eadba7dc2daec7e6c4/README.md) retains the historical Option A V7 board positions. Its outer housing measures 25.14 × 51.80 mm. The [viewer geometry](https://github.com/hw116-byte/backend-box/blob/1e0fe9b014ffb0caa77f40eadba7dc2daec7e6c4/v19/model.js) has internal side walls at X ±11.57 and end walls at Y −23.775 and +26.025 mm before supports. Both versions use the same dummy.

| Nominal board outlines | Width × length | Limiting feature |
|---|---|---|
| Frontend V26, Option A V46 and ASIC V17 | 22.64 × 47.05 mm | Upright J7 occupies a rear lid support in both versions. |
| Frontend V26, Option B V20, Router V4 and ASIC V17 | 22.69 × 58.69 mm | PCB span exceeds the outer length by about 6.89 mm and the nominal interior by 8.89 mm. |

## Orientation and interference

With the cable toward negative Y and the ASIC end toward positive Y, map A board millimetres to the box with X = Xpcb − 100.000 and Y = 123.575 − Ypcb. All four A mezzanine centers agree with the [V7 STEP](https://github.com/hw116-byte/backend-box/blob/1e0fe9b014ffb0caa77f40eadba7dc2daec7e6c4/downloads/Board_Stack_Option_A_V7.step) within 0.005 mm per axis. The projected Frontend cable center is X +1.00. Turning the whole box preserves internal clearances. Rotating the boards end for end would exchange the cable and ASIC openings.

A46 specifies J7 C2882892 in its BOM, top placement and pin table. The pad is at (109.200, 144.950) and the 0.50 mm square pin sits 0.95 mm farther south. Its box axis is **(+9.200, −22.325)**. The post covers X 8.60–10.60 and Y −23.00 to −21.00. In the historical stack, the A top mounting plane is near Z 7.73. The 6 mm pin reaches about Z 13.73. The stepped and flat lid supports descend to Z 7.795 and 7.745 respectively. Even without a cable, closing either lid would interfere. The opposite rear support mirrors this position in X.

The B regulator board and router share the J5/J6 datum. Their assembly moves the rear edge to Y −35.16 and Frontend cable center 10.81 mm rearward relative to A. Both use an ASIC board end near Y +23.53. These bounds exclude cable strain relief, solder, component overhang and tolerances.

The V7 dummy also omits the lowest ASIC connector in the alternate clearance study. Both current ASIC BOMs list J3 and J4. V7 models 1.0 mm ASIC boards while V17 CAD specifies 0.8 mm. The historical 0.035 mm strip clearance cannot transfer. Keep the enclosure separate from the hardware release pending a revised model, full insertion and closure check and an unpowered dry fit with actual parts.
