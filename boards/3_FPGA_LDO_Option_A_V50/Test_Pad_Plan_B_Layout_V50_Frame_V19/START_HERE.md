# FPGA-LDO Option A · V50 DATA · Frame V19

12 December 2026 · **Fabrication review only. Hold for supplier and engineering sign-off.**

1. Read [review findings](REVIEW.md) and [supplier instructions](order_frame_V19_Plan_B/READ_FIRST_HOLD.md).
2. Use [order_frame_V19_Plan_B](order_frame_V19_Plan_B/) for the framed board's Gerbers, drill files, assembly drawings, BOM, CPL and probe map. The complete review archive contains design files as well. Keep it separate from the Gerber upload.
3. Open [FPGA_LDO_A_Layout_V50_KiCad.zip](FPGA_LDO_A_Layout_V50_KiCad.zip) or [FPGA_LDO_A_V50_Frame_V19_KiCad.zip](FPGA_LDO_A_V50_Frame_V19_KiCad.zip) with KiCad 10. The framed project matches the saved copper in the bare project.
4. Use the [64 DATA lanes](DATA_map_V50_V27.csv) and [121 signals](pinout_V50_V27.csv) for this Option A revision. Pairing was reviewed against the V27 layout. This package contains only the Option A board and its frame.

## Two inputs changed

| Logical input | ASIC connector | Frontend connector | FPGA ball | Capture clock |
| --- | --- | --- | --- | --- |
| ASIC6_DATA1 | J3.33 | J1.31 | U12 | ASIC6_CLK32MHz_Out on R16 |
| ASIC8_DATA1 | J3.26 | J1.1 | V16 | ASIC8_CLK32MHz_Out on P15 |

V27 retains the earlier physical labels on these contacts for Option B compatibility. Use the logical map above for this V50 DATA revision. The first V50 pass and V46 use different assignments. Do not apply this map to Option B. Option_A_DATA_only.xdc covers DATA pins only. Review the pin constraints, clock groups, timing and actual mating board before using a bitstream.

## Provenance

The board and frame files have the original PCB bytes. Project filenames and schematic display notes were standardized for the release copies. The exported netlists match the source. Check SHA256SUMS.txt from the root of the expanded package.

- V50 PCB · `7c6d95d40378dd81328d55dc4d117c72921eae8e558c699bfc0b48fa3f14d04c`
- Frame V19 PCB · `3e5ad3196620d2148b3a76e0d2dd21ccbcd7145e41ea53996ab201e5ec9223dc`
- Framed Gerber ZIP · `3f91e2fe4bf84c1daaab5b5b105c9497986e5e765f0eb420e6c3b6256501db47`
