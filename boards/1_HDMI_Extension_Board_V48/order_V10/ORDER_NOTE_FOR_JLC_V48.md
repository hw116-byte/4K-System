# HDMI Extension Board V48 · order V10

**Archived.** Use [order V11](../order_V11/ORDER_NOTE_FOR_JLC_V48.md) with the corrected connector origins.

Use this revision as a complete set for a fresh DFM review. Archived placement file. Confirm stack and connector placement with the fabricator.

## Board

- Use HDMI_Extension_Board_V48_Gerbers.zip. SHA-256 10b247cb34d3328493e8d436160942aae357d9f9e49254e55c34f9610927f87b. The ZIP includes 13 Gerber layers, two drill programs, the job file and the impedance request workbook.
- Single board 167.70 × 114.15 mm. Six layers, JLC06161H-2116, 1.6 mm, ENIG, 30° PCIe edge bevel. Finger region finished thickness must be 1.44–1.70 mm. Confirm this separately because 1.60 mm + 10% reaches 1.76 mm. Rails only on left and right with tabs. Keep exposed tests clear, retain all solder mask and paste apertures, and consult before changing widths.
- 1,051 through vias, 175 plated component drills or slots, 13 non-plated holes. Minimum via drill 0.15 mm. Confirm 32 shield slots at the Micro-HDMI connectors and their pin-in-paste windows. See [board remarks](JLC_remarks_PCB.txt).
- Review the eleven line profiles in Required_impedance_control.xlsx. Target differential 85 Ω for PCIe, 90 Ω for USB, 100 Ω for gigabit and LVDS. Use the stated ±10% request and provide proposed stack, etch compensation, coupon location and measured results. RX3_224 between the series capacitors and MC3 uses 0.243/0.257 mm, unlike the other seven 0.270/0.230 mm runs. The worksheet separates these profiles. Short launches deviate locally. Review split references, especially LVDS on L3, JTAG on L6 and the PCIe edge.
- V48 moves R703 to the bottom at X103.425 Y−73.100 in the placement file and pulls PORT_ENABLE up to protected FE_5V, downstream of Q3. BOM unchanged. Use the V48 stencil, CPL, drawings and copper together. Check the stack and assembly preview before manufacture. Verify fault waveforms and the combined current budget on the prototype before system integration.

## Assembly

Use [BOM](HDMI_Extension_Board_V48_BOM.csv), [CPL](HDMI_Extension_Board_V48_CPL.csv), [68 pin-1 checks](HDMI_Extension_Board_V48_Pin1_Table.csv), [drawings](hdmi48_assembly_drawings.zip) and [assembly remarks](JLC_remarks_assembly.txt). Confirm 84 BOM rows and 301 placements on two sides against the preview before production. Retain library placement origins. Check J930 on the bottom, axial orientation of U709, Q3 and D709, intentional 0.85 mm SW1 overhang, all J610–617 shell apertures, and the 0.10 mm stencil request. Do not substitute parts without approval.

Use only the matching custom cable and board. These connectors carry a custom electrical interface. Never connect them to consumer HDMI equipment. Validate port startup and fault current and measure voltage at the cable end before full-load testing.
