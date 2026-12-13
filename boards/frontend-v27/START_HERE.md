# Frontend FPGA V27 · Frame V16

**Production hold.** Review the [open fabrication and assembly checks](order_frame_V16/READ_FIRST_HOLD.md) before using these files. This review covers the 12 December 2026 design. Hardware, timing and supplier processes remain unqualified.

## Fabrication and assembly

One 22.59 × 25.42 mm board sits inside a 70 × 70 mm frame. Preserve the tooling, tabs and nine castellations. The 14-layer 3+8+3 HDI design uses a 1.574 mm CAD stack with a nominal finished thickness of 1.6 mm.

| File | Contents |
| --- | --- |
| [Frame V16 Gerbers and drills](order_frame_V16/Frontend_14L_V27_Frame_V16_Gerbers.zip) | 21 artwork files and 9 drills. The bottom paste layer still has six apertures to suppress. |
| [Assembly BOM](order_frame_V16/Frontend_14L_V27_Frame_V16_BOM_JLC.csv) | 52 lines covering all 169 fitted parts |
| [Placement file](order_frame_V16/Frontend_14L_V27_Frame_V16_CPL_JLC.csv) | 44 top and 125 bottom placements with library offsets |
| [Assembly drawings](order_frame_V16/Frontend_14L_V27_Frame_V16_assembly_drawings.zip) | Two views, assembly notes and 22 pin 1 targets |
| [Schematic V68](order_frame_V16/Artix_Frontend_Schematic_V68.pdf) | Single sheet with component properties |

[PCB notes](order_frame_V16/PCB_notes.txt) · [Assembly notes](order_frame_V16/Assembly_notes.txt) · [Assembly audit](checks/assembly_audit.csv) · [Placement changes](checks/CPL_changes.csv)

## Board and interface

Open the [bare KiCad project](project/Artix_Frontend_8L_V3.kicad_pro) or [frame project](frame_V16/Frontend_14L_V27_Frame_V16.kicad_pro) with KiCad 10. The bare project retains its historical filename. The added 3.3 V fill covers 76.66694 mm² on layer 12. [Eighteen stacked connections](checks/VIN_3V3_verified_taps.csv) link it to layer 4. Current sharing and voltage drop need measurement.

For **Option A V50 with Frame V19**, use the [64 input assignments](DATA_map_V50_V27.csv) and [121 signal pinout](pinout_V50_V27.csv). All [140 mating contacts](checks/paired_gerber_contacts.csv) were compared using pad attributes in the artwork.

| Logical Option A input | Physical Frontend label | Contact | FPGA ball | Clock ball |
| --- | --- | --- | --- | --- |
| ASIC6_DATA1 | ASIC8_DATA1 | J1.31 | U12 | R16 |
| ASIC8_DATA1 | ASIC6_DATA1 | J1.1 | V16 | P15 |

Replace the matching DATA lines in a separate Option A constraints set using the [DATA fragment](Option_A_DATA_only.xdc). Keep the base assignments for Option B. Verify clock groups, input delays, built image and timing before capture.

## Verification and provenance

[KiCad 10.0.6 checks](checks/public_validation.json) on the public copies found zero active DRC errors or opens before and after refill. The [bare layout](checks/project_drc.json) has 114 warnings. The [frame](checks/frame_drc.json) has 126, including 59 co-located holes, 33 library differences, 20 off-center tracks and 14 isolated frame fills. [ERC](checks/project_erc.json) retains an exclusion at U4 pin 4. All 235 schematic nets matched the design snapshot. The [2,824 drill and slot records](checks/FE27_drills.csv) matched CAD within 0.0005 mm per axis.

Public copies omit personal annotations and purchase references. Gerbers, drill ZIP contents, BOM, CPL and pin 1 table preserve the original bytes. Regenerating the plots and drills from the public frame reproduced all 30 files apart from timestamps. The regenerated assembly PDFs have identical drawing content with cleaned property popups. The schematic PDF reflects the edited notes.

After extracting the full review ZIP, run the following in its root folder.

~~~sh
shasum -a 256 -c REVIEW_SHA256SUMS.txt
~~~
