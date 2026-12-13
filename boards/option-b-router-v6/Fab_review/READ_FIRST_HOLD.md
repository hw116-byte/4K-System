# Option B Router V6 · fabrication and assembly

**Engineering hold · 13 December 2026.** J5 has only 7.5 µm of projected margin near ASIC7_DATA7. Confirm layer registration, annular rings, via fill, four DATA crossings and J7 access.

The project name and platform silk retain V3. Check the V6 layout label and V6 schematic.

## Before release

1. At J5 near ASIC7_DATA7 the nominal trace-edge projection has 0.0075 mm margin at (97.583, 123.105) mm. Check registration across layers and review the annular rings, plated via process and pad flatness. The projected margin concerns manufacturing tolerance. Nominal continuity passed.

2. Four DATA trace edges still overlap adjacent AGND in projection. Review ASIC1_DATA5, ASIC1_DATA6, ASIC5_DATA5 and ASIC5_DATA6 for coupling and return current with the intended stackup.

3. Check the two 80-pin interfaces by contact number, especially the odd/even swap at J6. Confirm J7 access, mechanical seating, local bow and actual DF40 stencil apertures.

4. The Option B assembly spans 58.69 mm and exceeds the V20 enclosure cavity by 10.54 mm. Resolve the housing before installation.

## Package checks

The Gerber archive contains one board. Never submit the complete multi-board package to CAM. No supplier has approved this candidate. Confirm actual stack, impedance, registration, filled and capped vias, solder mask, paste, bare-board electrical test, panel and placement preview before release.

- 6 copper layers, 396 drill and slot operations, 0 plated slots, 0 stacked pairs and 320 interface pad checks.
- 4 BOM lines for 6 placements, with 3 on top and 3 on the bottom. Review all 5 keyed positions. The CPL and pin table use negative Y. Bottom drawing mirrored. Recheck origins if panelized.
- [Assembly comparison](../Checks/assembly_by_reference.csv) · [Layout review](../Checks/Router/router_review.md) · [Publication checks](../Checks/publication_checks.json).

Board SHA-256 `99fe4460398e1db1e6f90cb32d39f9edc562bcd03cdfb56803c4677c98c1ae00`

CAM SHA-256 `9cb2498db24a941ec1b05034dca258f9b82c9d6ffc54b1dd05962b7e77a9bcba`
