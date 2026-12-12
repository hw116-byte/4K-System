# Option B LDO V18 · Unframed review files

**Hold fabrication.** This is a 22.690 × 41.101 mm bare outline with 13 castellations. A production frame and panel registration are absent. Obtain board house approval for the complete 10-layer HDI stack, filled and capped in-pad laser and mechanical drills, castellated holes, tabs, finish and two-sided placement before use.

The 21-file Gerber ZIP includes all four populated drill spans. The BOM lists 22 part groups for one board. The placement file contains 12 top and 79 bottom parts. Do not mix these placements with other revisions. CAD Y increases downward. CPL Y uses the opposite sign. Confirm the live placement overlay against the pin table, especially both diode cathodes, regulator pin 1 and all connector rows. Bottom angles use the mirror conversion in this design's JLC placement process.

This candidate preserves the circuit and pinout. C54 and C60 use J5 supply vias and local GND stacks. C56 taps the CGEN plane. Probe TP17 at X 96.77, Y 137.42 mm on the underside with the stack disconnected. Verify loaded rails, startup, transient response, actual connector clearance and transmission-line behavior on hardware.
