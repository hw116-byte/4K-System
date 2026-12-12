# FPGA-LDO A V43 · Frame V14 · 12 December 2026

**Hold for manufacturing and assembly review.** The V41 drill collision is removed. Do not combine any V41 or V42 drill or placement file with this set. No files have been submitted. [Engineering record](../START_HERE.md) · [Checksums](../SHA256SUMS.txt)

## File selection

- The PCB upload would be [the 22-file Gerber and Excellon ZIP](FPGA_LDO_A_V43_Frame_V14_gerbers.zip). All five drill streams are inside. Do not upload the KiCad project, assembly archive or expanded audit files as fabrication data.
- For double-sided assembly use the matching [BOM](FPGA_LDO_A_V43_Frame_V14_BOM_JLC.csv) and [CPL](FPGA_LDO_A_V43_Frame_V14_CPL_JLC.csv). U3, U5, U7 and 11 other placements changed from V42. R25 remains at X 107.8300, Y −118.1500 mm top at 180°. The two copper jumpers and NT1 are bare. All 82 fitted positions are required.
- [Five assembly references](FPGA_LDO_A_V43_Frame_V14_assembly_drawings.zip) include both assembly views, both pin-1 views and the [orientation table](FPGA_LDO_A_V43_Frame_V14_Pin1_Table.csv). Use these to check the supplier placement preview. The table uses signed Gerber Y. The [probe list](PROBE_MAP.csv) uses positive-down PCB Y. Keep it for bench work.
- Short text for the supplier is saved separately for [PCB](JLC_PCB_remarks.txt) and [assembly](JLC_PCBA_remarks.txt). Drafts only.

## Before authorizing production

1. Review 10 layers, HDI 1+8+1, nominal 1.6 mm, 70 × 70 mm single customer frame with one 22.64 × 36.76 mm board. The earlier request used NP175F-TG170, ENIG 1 µin, 1 oz inner and outer, epoxy-filled and copper-capped vias. Have the shop reconcile the actual stack against the project copper thicknesses of 35 µm outer and 30 µm inner. Require its production-file preview, electrical test and intact tabs.
2. Require 181 L1–2 and 216 L9–10 laser drills at 0.10 mm, 108 buried 0.15 and 65 buried 0.20 on L2–9, 85 through vias at 0.15 mm, 15 open castellations at 0.60, 20 breakaway NPTH at 0.60 and four tooling NPTH at 2.00. Keep the 15 castellations open, including the ground contacts. Confirm the 145 stacked interfaces, 0.075 mm annuli, planar via-in-pad finish and full C3 through-via fill and cap. Check four tab routes, 0.22 mm closest NPTH wall to copper, and N6/S5/E3/W1 half-hole processing at the internal routed board edge.
3. Verify one 0.15 mm PTH and no other drill at X 106.125, Y −140.400 mm. Review C3, J1–J4, J7, D11/D12 and U1–U10 in the placement preview. Confirm diode cathodes against the table, J7 pin at the south end and the top stencil reduction for U3–U5 and U7. Verify U1 is the fixed LT3582EUD-12. Request approval before any CAM or assembly change.
4. Check actual reserved quantities after cancellation. Public stock alone cannot establish that the same parts are still allocated. Do not substitute the programmable converter.
5. Use the original Frontend V25 frame V14 sockets C294854 at J1 and J2 with plugs C2692097 on A V43. Verify 1.5 mm mating height, solder, connector tolerance, bow and registration on a dry assembly. The modeled vertical margin is at least 0.35 mm before solder at projected overlaps. R25 has only 0.175 mm lateral separation from the opposing connector body. Inspect J7 and the cable exits. Verify rails, startup, thermal behavior and timing before use.
