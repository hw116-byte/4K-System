# Option B LDO V3 · layout V20 · schematic V10 · unframed

**Hold for manufacturing review and first-article qualification.** All files describe one matched design. The package includes original project libraries and local 3D models. Install the standard KiCad 10 models for remaining packages. Historical references inside the source notes identify design origins. Recheck stock and the placement overlay at the time of release.

[KiCad project](project/Option_B_LDO_V3.kicad_pro) · [Board ZIP](LDO_Layout_V20_Schematic_V10_KiCad.zip) · [Manufacturing checklist](review_unframed/READ_FIRST_HOLD.md) · [Checksums](SHA256SUMS.txt)

The ASIC2_DATA1 path moves 0.34 mm east on L10. Its longest continuous projected gap over the reference drops from 4.00 to 0.56 mm. Its 0.10 mm parallel spacing beside ASIC4_READ now extends 3.16 mm, down from 20.11 mm. Router V4 is unchanged.

D11/D12 now use the [MCC B0540WS-TP land pattern](https://datasheet.lcsc.com/datasheet/pdf/231bf9d51761a20ad69da348e7944c17.pdf#page=1). The local D_SOD-323 pads measure 0.56 × 0.69 mm at 2.44 mm pitch. The fitted part centers and rotations are unchanged. The updated [cathode table](review_unframed/Option_B_LDO_V20_Review_Pin1_Table.csv) shows a 0.020 mm center difference to the archived library model. Verify supplier orientation and physical solder joints.

## Checks

Saved and refilled [KiCad DRC](checks/project_refill.json) and [ERC](checks/project_erc.json) on the extracted ZIPs found zero errors, opens or schematic mismatches. KiCad reported 199 coincident-hole warnings. Independent [drill screening](checks/audit.json) found 255 same-net adjacent stack pairs and no conflicting pairs. The [Gerber readback](checks/readback.json) matched all 877 drill records. CAM approval is still required.

Measure cold startup, current at each 3.3 V contact, negative regulator capacitance and stability, and reverse voltage at shutdown. Verify loaded ASIC rails, clearance, temperature and signal timing before release. The projected return geometry and connector positions do not establish physical fit or electrical performance.
