# Option B LDO V22

**Engineering hold · 13 December 2026.** Resolve the LT3094 input bypass at U10. Check 103 stacked via pairs, 12 partial drill intersections under J6 and 13 castellations. The assembly exceeds the V20 cavity by 10.54 mm. Read the [fabrication and assembly hold](Fab_review/READ_FIRST_HOLD.md) before using these files.

Regulates the ASIC supplies and carries the Frontend FPGA signals through the Option B Router V6. Retain V16 for ASIC6_DATA1 and U12 for ASIC8_DATA1.

The project name and platform silk retain V3. Check the V22 layout label and V10 schematic.

## Changes and files

V22 removes all 63 triple stacks from V21. Stacked pairs drop from 253 to 103, and drill operations from 876 to 732. Three DATA routes on L2 are shorter. ASIC3_DATA4 retains a projected reference gap of 0.629 mm away from transitions.

- [Layout review](Checks/LDO/notes.md) · [Changed routes](Checks/changed_routes.csv) · [121 signal comparisons](Checks/121_signals.csv)
- [KiCad archive](Option_B_LDO_V22_KiCad.zip) · [Open native project](project/Option_B_LDO_V3.kicad_pro) · [Schematic PDF](Fab_review/Option_B_LDO_V22_schematic.pdf)
- [Single-board Gerbers and drills](Fab_review/Option_B_LDO_V22_Gerbers.zip) · [Layers](Fab_review/Option_B_LDO_V22_layers.pdf)
- [BOM](Fab_review/Option_B_LDO_V22_BOM_JLC.csv) · [Placement file](Fab_review/Option_B_LDO_V22_CPL_JLC.csv) · [Pin 1 table](Fab_review/Option_B_LDO_V22_Pin1_Table.csv)
- [Top assembly](Fab_review/Option_B_LDO_V22_assembly_top.pdf) · [Bottom assembly](Fab_review/Option_B_LDO_V22_assembly_bottom.pdf) · [Reference comparison](Checks/assembly_by_reference.csv)
- [Probe map](Fab_review/PROBE_MAP.csv)

## Interface and timing

The [160 router contacts](Interfaces/Router_160_contacts.csv) and [140 Frontend contacts](Interfaces/Frontend_140_contacts.csv) retain the Option B pin map. J5 maps directly and J6 swaps each odd/even pair. On the Frontend, Option B assigns ASIC6_DATA1 to V16 and ASIC8_DATA1 to U12. Option A V50 reverses these two assignments. Check the [V27 stack comparison](Interfaces/stack_contacts.csv) before using a constraints file. The XEM8305 uses its own ball assignments.

The [88 path estimates](Interfaces/Return_paths_88.csv) use the earlier Frontend baseline and the V22, V6 and V17 paired designs. Five Option B DATA offsets exceed 10 mm in magnitude. None do on the direct XEM8305 path. The comparison prioritizes review. Establish the actual timing budget, clock selection, I/O delays and signal integrity separately. [Signal geometry](Interfaces/Signal_summary.csv) describes projected copper coverage.

## Verification scope

KiCad checks on the extracted project found zero active ERC or DRC errors, zero missing connections and zero schematic parity mismatches. Saved and refilled boards have 103 warnings, all from stacked holes. The [nominal CAM check](Checks/cam_summary.csv) found no unexpected opens or shorts in 3,015 probe locations with 732 drill and slot commands. The check accounts for 3 intentional net ties. Verify stackup, parts, assembly, enclosure fit and powered performance before release.

The PCB, Gerber ZIP, BOM, CPL, pin table, assembly and layer PDFs retain their original bytes. Public copies omit names and local project paths from explanatory schematic annotations. The schematic PDF was regenerated. Component values, footprints, selected part codes and exported net endpoints match the reviewed source.

[Publication checks](Checks/publication_checks.json) · [Design audit](Checks/audit.json) · [Drill details](Checks/drills_holes.csv) · [Via and pad intersections](Checks/via_pad_after.csv) · [File hashes](SHA256SUMS.txt)
