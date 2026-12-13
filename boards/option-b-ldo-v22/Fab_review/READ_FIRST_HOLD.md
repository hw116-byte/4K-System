# Option B LDO V22 · fabrication and assembly

**Engineering hold · 13 December 2026.** Resolve the LT3094 input bypass at U10. Check 103 stacked via pairs, 12 partial drill intersections under J6 and 13 castellations. The assembly exceeds the V20 cavity by 10.54 mm.

The project name and platform silk retain V3. Check the V22 layout label and V10 schematic.

## Before release

1. At U10, C1001 has an estimated 1.88 µF of effective capacitance at 12 V from the [typical bias curve](https://product.samsungsem.com/mlcc/CL21A106KAYNNN.do). Even including the full upstream contribution gives about 5.57 µF. Review the [LT3094 input guidance and exceptions on pages 20–21](https://www.analog.com/media/en/technical-documentation/data-sheets/lt3094.pdf#page=20) against the usual 10 µF target. Resolve the bypass design and verify startup, transients and stability under load. These estimates do not demonstrate oscillation. See [capacitor screening estimates](../Checks/bypass_options.csv).

2. A two-capacitor layout trial for U10 displaces JP2 and R22 and interferes with ASIC3_DATA1 through ASIC3_DATA3. A revised layout must preserve the return path. The trial remains outside these production files.

3. Review the process for 103 two-level stacked pairs, filled and capped vias, 12 partial bore intersections at odd J6 pads 33 through 55 and all 13 castellated edge pads. The diagnostic check with ignored categories enabled flags missing courtyards on those 13 pads.

4. Confirm seating, local bow and DF40 stencil apertures. The assembled Option B span is 58.69 mm, exceeding the V20 enclosure cavity by 10.54 mm. Resolve the housing before installation.

5. Recheck availability of C501945 and C670975. The prior five-set screen flagged both. No part substitutions are included.

## Package checks

The Gerber archive contains one board. Never submit the complete multi-board package to CAM. No supplier has approved this candidate. Confirm actual stack, impedance, registration, filled and capped vias, solder mask, paste, bare-board electrical test, panel and placement preview before release.

- 10 copper layers, 732 drill and slot operations, 0 plated slots, 103 stacked pairs and 300 interface pad checks.
- 22 BOM lines for 91 placements, with 12 on top and 79 on the bottom. Review all 16 keyed positions. The CPL and pin table use negative Y. Bottom drawing mirrored. Recheck origins if panelized.
- [Assembly comparison](../Checks/assembly_by_reference.csv) · [Layout review](../Checks/LDO/notes.md) · [Publication checks](../Checks/publication_checks.json).

Board SHA-256 `eed6823ccf6d14a0ddd75ce615ef78bb6a66ceee760a0dad71dfe36002d44127`

CAM SHA-256 `6f43ac20780ec913416dd375f5e6c84554fb1099411e4d716b0519149da05b37`
