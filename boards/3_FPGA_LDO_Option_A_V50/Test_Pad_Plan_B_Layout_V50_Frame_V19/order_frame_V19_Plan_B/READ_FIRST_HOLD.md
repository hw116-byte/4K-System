# V50 DATA · Frame V19 · supplier review

**Hold. Obtain engineering approval of returned CAM and assembly preview before production.** Do not mix V46, Frame V17 or first-pass V50 files with this set.

## PCB

Use `FPGA_LDO_A_V50_Frame_V19_gerbers.zip` for framed CAM review. The ZIP contains 17 plots and five drill files. Use the saved zones. The layers PDF is a visual aid. Keep the 70 × 70 mm no-header frame and all four tabs intact. Review all 15 castellations as open plated half-holes. C3 pad 2 has a single 0.15 mm through via.

Request a 10-layer, 1.60 mm 1+8+1 HDI stack. Confirm laser registration, via-in-pad filling, flat caps, edge plating and the 144 adjacent stacked pairs at 114 locations. Include the two new V50 L1–L2 laser vias. The KiCad defaults alone do not specify production fill and cap. Require written confirmation of filled vias with flat copper caps under pads. Confirm the 0.075 mm annuli, mask registration and plating at the west TP46 castellation. Request the actual stack, impedance coupon results and electrical test. Review solder mask and stencil openings before proceeding.

| Span | Drill diameters and hit counts |
| --- | --- |
| L1–L2 laser | 0.10 mm × 191 |
| L2–L9 buried | 0.15 mm × 108 and 0.20 mm × 63 |
| L9–L10 laser | 0.10 mm × 216 |
| Plated through | 0.15 mm × 85 and 0.60 mm × 15 |
| Non-plated through | 0.60 mm × 20 and 2.00 mm × 4 |

Total 702 hits and zero slots. See JLC_PCB_remarks.txt.

## Assembly

Use `FPGA_LDO_A_V50_Frame_V19_BOM_JLC.csv` and `FPGA_LDO_A_V50_Frame_V19_CPL_JLC.csv` together. Check 29 top and 53 bottom placements against the drawings and Pin1_Table.csv. Use PROBE_MAP.csv for the 59 test points. Confirm part availability and paste before release.

- Inspect J4 against the actual supplier model. The previous library comparison had up to 0.220 mm pad-center difference. Verify connector alignment and orientation on both sides.
- Match D11 and D12 cathodes to board pad 1, supplier library pad 2. Keep the supplied CPL rotations. J7 must stand upright at the south end.
- Check X2SON stencil coverage. Use the fixed U1 LT3582EUD-12. Leave JP1, JP2, NT1 and test pads unpopulated. NT1 is a copper net tie. See JLC_PCBA_remarks.txt.
