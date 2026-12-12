# HDMI Extension Board V47 · order V9

Use this revision as a complete set for a fresh DFM review. No order has been placed from this set. Hold for engineering approval of stack, connector placement and power.

## Board

- Use HDMI_Extension_Board_V47_Gerbers.zip. SHA-256 b4b525ce89ce36c4e59c57a8fb70e885abb3e852afafde9235cf88601a7b5c3a. The ZIP includes 13 Gerber layers, two drill programs, the job file and the impedance request workbook.
- Single board 167.70 × 114.15 mm. Six layers, JLC06161H-2116, 1.6 mm, ENIG, 30° PCIe edge bevel. Finger region finished thickness must be 1.44–1.70 mm. Confirm this separately because 1.60 mm + 10% reaches 1.76 mm. Rails only on left and right with tabs. Keep exposed tests clear, retain all solder mask and paste apertures, and consult before changing widths.
- 1,051 through vias, 175 plated component drills or slots, 13 non-plated holes. Minimum via drill 0.15 mm. Confirm 32 shield slots at the Micro-HDMI connectors and their pin-in-paste windows. See [board remarks](JLC_remarks_PCB.txt).
- Review the eleven line profiles in Required_impedance_control.xlsx. Target differential 85 Ω for PCIe, 90 Ω for USB, 100 Ω for gigabit and LVDS. Use the stated ±10% request and provide proposed stack, etch compensation, coupon location and measured results. RX3_224 between the series capacitors and MC3 uses 0.243/0.257 mm, unlike the other seven 0.270/0.230 mm runs. The worksheet separates these profiles. Short launches deviate locally. Review split references, especially LVDS on L3, JTAG on L6 and the PCIe edge.
- V47 widens eight bottom-layer 5 V switch-feed segments and updates the revision legend. V46 part locations, data tracks, mask, paste, edge, lands and drills are unchanged.

## Assembly

Use [BOM](HDMI_Extension_Board_V47_BOM.csv), [CPL](HDMI_Extension_Board_V47_CPL.csv), [68 pin-1 checks](HDMI_Extension_Board_V47_Pin1_Table.csv), [drawings](hdmi47_assembly_drawings.zip) and [assembly remarks](JLC_remarks_assembly.txt). Confirm 84 BOM rows and 301 placements on two sides against the preview before production. Retain library placement origins. Check J930 on the bottom, axial orientation of U709, Q3 and D709, intentional 0.85 mm SW1 overhang, all J610–617 shell apertures, and the 0.10 mm stencil request. Do not substitute parts without approval.

Use only the matching custom cable and board. These connectors carry a custom electrical interface. Never connect them to consumer HDMI equipment. Validate port startup and fault current and measure voltage at the cable end before full-load testing.
