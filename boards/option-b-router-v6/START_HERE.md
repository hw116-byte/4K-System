# Option B Router V6

**Engineering hold · 13 December 2026.** J5 has only 7.5 µm of projected margin near ASIC7_DATA7. Confirm layer registration, annular rings, via fill, four DATA crossings and J7 access. Read the [fabrication and assembly hold](Fab_review/READ_FIRST_HOLD.md) before using these files.

Connects either the Option B LDO or the 4K carrier to the ASIC boards. J5 maps straight through. J6 swaps adjacent odd and even pins.

The project name and platform silk retain V3. Check the V6 layout label and V6 schematic.

## Changes and files

V6 separates all 42 stacked pairs from V5, corrects 33 off-center track ends and removes 26 unrelated openings from the reference-plane projection. Two additional AGND stitches and a digital ground shield change the return paths.

- [Layout review](Checks/Router/router_review.md) · [Changed routes](Checks/changed_routes.csv) · [121 signal comparisons](Checks/121_signals.csv)
- [KiCad archive](Option_B_Router_V6_KiCad.zip) · [Open native project](project/Option_B_Router_V3.kicad_pro) · [Schematic PDF](Fab_review/Option_B_Router_V6_schematic.pdf)
- [Single-board Gerbers and drills](Fab_review/Option_B_Router_V6_Gerbers.zip) · [Layers](Fab_review/Option_B_Router_V6_layers.pdf)
- [BOM](Fab_review/Option_B_Router_V6_BOM_JLC.csv) · [Placement file](Fab_review/Option_B_Router_V6_CPL_JLC.csv) · [Pin 1 table](Fab_review/Option_B_Router_V6_Pin1_Table.csv)
- [Top assembly](Fab_review/Option_B_Router_V6_assembly_top.pdf) · [Bottom assembly](Fab_review/Option_B_Router_V6_assembly_bottom.pdf) · [Reference comparison](Checks/assembly_by_reference.csv)

## Interface and timing

The [160 router contacts](Interfaces/Router_160_contacts.csv) and [140 Frontend contacts](Interfaces/Frontend_140_contacts.csv) retain the Option B pin map. J5 maps directly and J6 swaps each odd/even pair. On the Frontend, Option B assigns ASIC6_DATA1 to V16 and ASIC8_DATA1 to U12. Option A V50 reverses these two assignments. Check the [V27 stack comparison](Interfaces/stack_contacts.csv) before using a constraints file. The XEM8305 uses its own ball assignments.

The [88 path estimates](Interfaces/Return_paths_88.csv) use the earlier Frontend baseline and the V22, V6 and V17 paired designs. Five Option B DATA offsets exceed 10 mm in magnitude. None do on the direct XEM8305 path. The comparison prioritizes review. Establish the actual timing budget, clock selection, I/O delays and signal integrity separately. [Signal geometry](Interfaces/Signal_summary.csv) describes projected copper coverage.

## Verification scope

KiCad checks on the extracted project found zero active ERC or DRC errors, zero missing connections and zero schematic parity mismatches. Saved and refilled boards have 0 warnings. The [nominal CAM check](Checks/cam_summary.csv) found no unexpected opens or shorts in 1,832 probe locations with 396 drill and slot commands. The check accounts for 0 intentional net ties. Verify stackup, parts, assembly, enclosure fit and powered performance before release.

The PCB, Gerber ZIP, BOM, CPL, pin table, assembly and layer PDFs retain their original bytes. Public copies omit names and local project paths from explanatory schematic annotations. The schematic PDF was regenerated. Component values, footprints, selected part codes and exported net endpoints match the reviewed source.

[Publication checks](Checks/publication_checks.json) · [Design audit](Checks/audit.json) · [Drill details](Checks/drills_holes.csv) · [Via and pad intersections](Checks/via_pad_after.csv) · [File hashes](SHA256SUMS.txt)
