# FPGA-LDO A V46 · frame V17 · schematic V52

**Hold for manufacturing review and first-article qualification.** All files describe one matched design. The package includes original project libraries and local 3D models. Install the standard KiCad 10 models for remaining packages. Historical references inside the source notes identify design origins. Recheck stock and the placement overlay at the time of release.

[KiCad project](project/FPGA_LDO_A_Layout_V46.kicad_pro) · [Board ZIP](FPGA_LDO_A_Layout_V46_KiCad.zip) · [Frame project](frame_V17/FPGA_LDO_A_V46_Frame_V17.kicad_pro) · [Frame ZIP](FPGA_LDO_A_V46_Frame_V17_KiCad.zip) · [Manufacturing checklist](order_frame_V17_Plan_B/READ_FIRST_HOLD.md) · [Checksums](SHA256SUMS.txt)

The L8 return change removes 43.97 mm of digital routes projecting onto analog ground across 20 signals. TP32–TP35 have explicit 0.20 mm bridge tracks on L1 and L2. The [bare and framed copper comparison](checks/identity.json) finds no differences inside the board outline.

D11/D12 now use the [MCC B0540WS-TP land pattern](https://datasheet.lcsc.com/datasheet/pdf/231bf9d51761a20ad69da348e7944c17.pdf#page=1). The local D_SOD-323 pads measure 0.56 × 0.69 mm at 2.44 mm pitch. The fitted part centers and rotations are unchanged. The updated [cathode table](order_frame_V17_Plan_B/FPGA_LDO_A_V46_Frame_V17_Pin1_Table.csv) shows a 0.020 mm center difference to the archived library model. Verify supplier orientation and physical solder joints.

## Checks

Saved and refilled [KiCad DRC](checks/project_refill.json) and [ERC](checks/project_erc.json) on the extracted ZIPs found zero errors, opens or schematic mismatches. KiCad reported 145 coincident-hole warnings. Independent [drill screening](checks/audit.json) found 145 same-net adjacent stack pairs and no conflicting pairs. The [Gerber readback](checks/readback.json) matched all 694 drill records. CAM approval is still required.

Measure cold startup, current at each 3.3 V contact, negative regulator capacitance and stability, and reverse voltage at shutdown. Verify loaded ASIC rails, clearance, temperature and signal timing before release. The projected return geometry and connector positions do not establish physical fit or electrical performance.
