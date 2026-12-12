# FPGA-LDO A V46 · frame V17 · schematic V52

**Hold fabrication and assembly.** Use this set only for design review. No supplier has approved or received these files.

[Gerbers and Excellon drills](FPGA_LDO_A_V46_Frame_V17_gerbers.zip) · [BOM](FPGA_LDO_A_V46_Frame_V17_BOM_JLC.csv) · [Placement](FPGA_LDO_A_V46_Frame_V17_CPL_JLC.csv) · [Pin table](FPGA_LDO_A_V46_Frame_V17_Pin1_Table.csv) · [Assembly drawings](FPGA_LDO_A_V46_Frame_V17_assembly_drawings.zip) · [Layers](FPGA_LDO_A_V46_Frame_V17_layers.pdf) · [Schematic](FPGA_LDO_A_V46_Frame_V17_schematic.pdf) · [Probes](PROBE_MAP.csv)

## Fabrication checks

Confirm the 10-layer 1+8+1 HDI process, 1.60 mm finished board, 35/30 µm nominal outer/inner copper, actual dielectrics and impedance coupons. Confirm filled and copper-capped vias, 0.075 mm annuli and open castellations before authorizing changes. Inspect the supplier's CAM and stack schedule and request an electrical test.

- One 22.64 × 36.76 mm board inside a 70 × 70 mm frame. Keep four tabs intact. Confirm 15 castellations (N6, S5, E3, W1), 20 breakaway NPTH at 0.60 mm and four tooling NPTH at 2.00 mm.
- 181 L1–2 and 216 L9–10 laser drills at 0.10 mm. L2–9 has 108 drills at 0.15 mm and 65 at 0.20 mm. Through drilling includes 85 plated 0.15 mm vias and 15 open 0.60 mm castellations. There are 145 adjacent stacked pairs at 116 XY points.
- At Excellon X 106.125, Y −140.400 mm, C3.2 has only one 0.15 mm plated through via. Check its fill and cap and confirm that the production files contain no partial-span drills here. Review TP32–TP35 on L1 and L2.
- Verify J7 upright at the south end of its single pad and the top paste reductions on U3, U4, U5 and U7. Verify the X2SON package C2862700 and a suitable thin stencil. Check dry fit against the original 1.50 mm Frontend connectors. Inspect R25 to J2 and leave TP48 free of wires when stacked.

## Assembly checks

The ZIP contains 22 Gerber and drill files. The BOM has 24 groups for one board. The CPL has 29 top and 53 bottom placements. CPL and pin tables use negative Y. The probe map uses positive-down board Y. Verify the live supplier overlay with the mirrored underside drawing. D11 and D12 use board pad 1 for the cathode, corresponding to library pad 2 on C668860. Confirm bottom rotation 270° for D11 and 0° for D12 and the cathode stripe at (96.800, −143.620) and (102.680, −145.500) mm respectively.

U1 requires the fixed LT3582EUD-12, C670975. Confirm stock and physical markings before assembly. Keep both etched jumpers closed and bare. Leave NT1, test pads and half holes bare. Confirm the reflow process for both sides. All order remarks are drafts.

[Engineering record](../START_HERE.md) · [File hashes](../SHA256SUMS.txt)
