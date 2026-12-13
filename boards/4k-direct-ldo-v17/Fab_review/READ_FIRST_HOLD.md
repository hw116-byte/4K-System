# 4K Direct LDO Carrier V17 · fabrication and assembly

**Engineering hold · 13 December 2026.** Resolve U20 input bypass. C42 is unpopulated but both bottom paste openings remain. Check the stencil, C2 polarity, J3 slots, SW1 startup and inrush before release.

The top silk still reads “4K DIRECT LDO CARRIER V7” and “XEM8305 / ROUTER V3”. Identify this board by the bottom “LAYOUT V17” mark. The project basename retains V15 and the schematic is V11.

## Before release

1. At U20, C1001 has an estimated 1.88 µF of effective capacitance at 12 V from the [typical bias curve](https://product.samsungsem.com/mlcc/CL21A106KAYNNN.do). Even including the full upstream contribution gives about 5.57 µF. Review the [LT3094 input guidance and exceptions on pages 20–21](https://www.analog.com/media/en/technical-documentation/data-sheets/lt3094.pdf#page=20) against the usual 10 µF target. Resolve the bypass design and verify startup, transients and stability under load. These estimates do not demonstrate oscillation. See [capacitor screening estimates](../Checks/bypass_options.csv).

2. The U20 layout trial has room for two additional 1206 capacitors with a revised 3.3 V pour and two new ground microvias. No such copper or component changes are in this package.

3. C42 is DNP and absent from both BOM and CPL. If it stays unpopulated, remove its two bottom paste openings from the stencil. See [both C42 targets](../Checks/C42_stencil.csv) in KiCad and Gerber coordinates. The supplied Gerber ZIP still contains these openings.

4. Check C2 polarity and its fitted Panasonic EEEFTE221XAP part. Confirm the three J3 plated slots (1.00 mm tool and 0.60 mm travel), fit of PJ-102A, and origins and rotations of J3, J4 and SW1. Verify U8 installation and EEPROM programming.

5. Review SW1, R37 and C72 in the [switch model](../Checks/Switch/READ_ME.md). The 500 µF example predicts 3.11 A peak. Verify jack and switch pulse ratings, actual inrush, surge and reverse protection, OFF state and startup before applying power.

6. Confirm module and cable clearance, rail sequence, bank voltages and the draft XEM8305 pin constraints. Recheck availability of C501945, C670975, C3642350 and C3652484. No substitutions are included.

## Package checks

The Gerber archive contains one board. Never submit the complete multi-board package to CAM. No supplier has approved this candidate. Confirm actual stack, impedance, registration, filled and capped vias, solder mask, paste, bare-board electrical test, panel and placement preview before release.

- 8 copper layers, 1078 drill and slot operations, 3 plated slots, 0 stacked pairs and 340 interface pad checks.
- 65 BOM lines for 180 placements, with 27 on top and 153 on the bottom. Review all 37 keyed positions. The CPL and pin table use negative Y. Bottom drawing mirrored. Recheck origins if panelized.
- [Assembly comparison](../Checks/assembly_by_reference.csv) · [Layout review](../Checks/REVIEW.md) · [Publication checks](../Checks/publication_checks.json).

Board SHA-256 `7cef6dd8d5d4d2cefb851f7d017600177a4fcd5d2bd2d32310a01ab9570de8f7`

CAM SHA-256 `c4993d5bf95e3519feae2d213958e657dab59b71d098a95e8a9ce7f0f37058e8`
