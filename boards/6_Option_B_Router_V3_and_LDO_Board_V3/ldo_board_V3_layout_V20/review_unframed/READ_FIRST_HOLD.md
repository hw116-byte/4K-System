# Option B LDO V3 · layout V20 · schematic V10 · unframed

**Hold fabrication and assembly.** Use this set only for design review. No supplier has approved or received these files.

[Gerbers and Excellon drills](Option_B_LDO_V20_Review_Gerbers.zip) · [BOM](Option_B_LDO_V20_Review_BOM_JLC.csv) · [Placement](Option_B_LDO_V20_Review_CPL_JLC.csv) · [Pin table](Option_B_LDO_V20_Review_Pin1_Table.csv) · [Assembly drawings](Option_B_LDO_V20_Review_assembly_drawings.zip) · [Layers](Option_B_LDO_V20_Review_layers.pdf) · [Schematic](Option_B_LDO_V20_Review_Schematic.pdf) · [Probes](PROBE_MAP.csv)

## Fabrication checks

Confirm the 10-layer 1+8+1 HDI process, 1.60 mm finished board, 35/30 µm nominal outer/inner copper, actual dielectrics and impedance coupons. Confirm filled and copper-capped vias, 0.075 mm annuli and open castellations before authorizing changes. Inspect the supplier's CAM and stack schedule and request an electrical test.

- The outline is 22.690 × 41.101 mm with 13 open 0.60 mm castellations. No frame, tabs or registration features are included. Obtain a panel plan before assembly and regenerate the coordinates and drill audit if the panel origin changes.
- 227 L1–2 and 269 L9–10 laser drills at 0.10 mm. L2–9 has 180 drills at 0.15 mm and 73 at 0.20 mm. Through drilling includes 115 plated 0.15 mm vias and the 13 castellations. There are 255 adjacent stacked pairs at 191 XY points. There is no NPTH data.
- Confirm U3, U4, U5 and U7 use the SOT-23-5 part C2877859. Verify U5/U7 clearance at the Frontend edge and the available bond height over the stacked assembly. Check both 80-pin plugs against the Router V4 sockets.

## Assembly checks

The ZIP contains 21 Gerber and drill files. The BOM has 22 groups for one board. The CPL has 12 top and 79 bottom placements. CPL and pin tables use negative Y. The probe map uses positive-down board Y. Verify the live supplier overlay with the mirrored underside drawing. D11 and D12 use board pad 1 for the cathode, corresponding to library pad 2 on C668860. Confirm bottom rotation 270° for D11 and 0° for D12 and the cathode stripe at (96.800, −154.430) and (102.680, −156.310) mm respectively.

U1 requires the fixed LT3582EUD-12, C670975. Confirm stock and physical markings before assembly. Keep both etched jumpers closed and bare. Leave NT1, test pads and half holes bare. Confirm the reflow process for both sides. All order remarks are drafts.

[Engineering record](../START_HERE.md) · [File hashes](../SHA256SUMS.txt)
