# 4K Direct LDO Carrier V17

**Engineering hold · 13 December 2026.** Resolve U20 input bypass. C42 is unpopulated but both bottom paste openings remain. Check the stencil, C2 polarity, J3 slots, SW1 startup and inrush before release. Read the [fabrication and assembly hold](Fab_review/READ_FIRST_HOLD.md) before using these files.

Routes an XEM8305 through the Option B Router V6 to the ASIC boards. The carrier supplies the ASIC rails directly and has its own FPGA pin map.

The top silk still reads “4K DIRECT LDO CARRIER V7” and “XEM8305 / ROUTER V3”. Identify this board by the bottom “LAYOUT V17” mark. The project basename retains V15 and the schematic is V11.

## Changes and files

V17 revises the input switch circuit, changes the three J3 holes to plated slots and moves C902 by 0.18 mm. It adds 34 buried ground stitches between L2 and L7 and preserves the 121-signal interface.

- [Layout review](Checks/REVIEW.md) · [Changed routes](Checks/changed_routes.csv) · [121 signal comparisons](Checks/121_signals.csv)
- [KiCad archive](4K_Direct_LDO_Carrier_V17_KiCad.zip) · [Open native project](project/4K_Carrier_Layout_V15.kicad_pro) · [Schematic PDF](Fab_review/4K_Direct_LDO_Carrier_V17_schematic.pdf)
- [Single-board Gerbers and drills](Fab_review/4K_Direct_LDO_Carrier_V17_Gerbers.zip) · [Layers](Fab_review/4K_Direct_LDO_Carrier_V17_layers.pdf)
- [BOM](Fab_review/4K_Direct_LDO_Carrier_V17_BOM_JLC.csv) · [Placement file](Fab_review/4K_Direct_LDO_Carrier_V17_CPL_JLC.csv) · [Pin 1 table](Fab_review/4K_Direct_LDO_Carrier_V17_Pin1_Table.csv)
- [Top assembly](Fab_review/4K_Direct_LDO_Carrier_V17_assembly_top.pdf) · [Bottom assembly](Fab_review/4K_Direct_LDO_Carrier_V17_assembly_bottom.pdf) · [Reference comparison](Checks/assembly_by_reference.csv)
- [Draft XEM8305 constraints](4K_Carrier_XEM8305_V3.xdc) · [Switch and inrush model](Checks/Switch/READ_ME.md) · [C42 stencil targets](Checks/C42_stencil.csv)

## Interface and timing

The [160 router contacts](Interfaces/Router_160_contacts.csv) and [140 Frontend contacts](Interfaces/Frontend_140_contacts.csv) retain the Option B pin map. J5 maps directly and J6 swaps each odd/even pair. On the Frontend, Option B assigns ASIC6_DATA1 to V16 and ASIC8_DATA1 to U12. Option A V50 reverses these two assignments. Check the [V27 stack comparison](Interfaces/stack_contacts.csv) before using a constraints file. The XEM8305 uses its own ball assignments.

The [88 path estimates](Interfaces/Return_paths_88.csv) use the earlier Frontend baseline and the V22, V6 and V17 paired designs. Five Option B DATA offsets exceed 10 mm in magnitude. None do on the direct XEM8305 path. The comparison prioritizes review. Establish the actual timing budget, clock selection, I/O delays and signal integrity separately. [Signal geometry](Interfaces/Signal_summary.csv) describes projected copper coverage.

## Verification scope

KiCad checks on the extracted project found zero active ERC or DRC errors, zero missing connections and zero schematic parity mismatches. Saved and refilled boards have 0 warnings. The [nominal CAM check](Checks/cam_summary.csv) found no unexpected opens or shorts in 7,547 probe locations with 1078 drill and slot commands. The check accounts for 3 intentional net ties. Verify stackup, parts, assembly, enclosure fit and powered performance before release.

The PCB, Gerber ZIP, BOM, CPL, pin table, assembly and layer PDFs retain their original bytes. The original KiCad ZIP and schematic PDF are unchanged.

[Publication checks](Checks/publication_checks.json) · [Design audit](Checks/audit.json) · [Drill details](Checks/drills_holes.csv) · [Via and pad intersections](Checks/via_pad_after.csv) · [File hashes](SHA256SUMS.txt)
