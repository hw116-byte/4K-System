# Option B LDO V22 review

Reviewed against V21 with Frontend, ASIC and Option B Router V5 held fixed in the path model. Rerun across paired boards if the router changes. Numbers are geometry screens in millimetres. They do not establish clock margin, electrical performance or manufacturing approval.

- J5 → J1 at x90–98, y125–139. ASIC8_DATA1, ASIC8_DATA2 and ASIC7_DATA8 now pass through a direct L2 corridor with two L1–2 microvias each. ASIC7_READ and ASIC7_DATA7 reuse freed L1 space. The C54 GND via moved 0.08 mm in both axes under the existing pad.
- J6 at x95–104, y118–127. Staggered ASIC2_DATA3/4 and STIM_CHIP2_SPI_DL escapes and rerouted the L10 group to avoid the buried clearance row. Moved STIM_CHIP1_SPI_DR escape for a cleaner ASIC3_DATA6 reference. Checked actual L3 / L8 filled polygons.
- J1 x89–93, y137–145. Reworked via rows, DATA and latch transitions. J2 x103–110, y118–144. Straightened ASIC1 clock, changed ASIC1_SYNC transition, shortened ASIC3 clock turns and ASIC7 DATA5/6 tails.
- Replaced 63 full-height triple stacks and 24 supply/ground stacks with through vias. No signal double was changed to a through stub. Each replacement retains the buried drill diameter. The 0.20 mm through drill with 0.40 mm lands now occurs at 13 supply/ground sites. Existing LDO zones, connectors and circuitry retained. The 103 remaining two-level stacked sites need fabricator review.
- Drill-to-pad copper screen shows 12 inherited partial bore intersections under J6 odd 33 to 55. The trial that moved the entire row violated clearance to C61/C64 and other nearby routes. Kept four barrels per power contact. Resolved partial overlaps at C51, C64, C60, C302 and J6.63. Via-in-pad fill, plating and flat caps require explicit confirmation. Board settings declare tenting, without specifying fill or caps.
- LDO-only comparison of B offsets above 10 mm drops from seven to five with V5 router fixed. Maximum DATA projection gap away from its own transitions rises from 0.578 to 0.629 mm at ASIC3_DATA4, while total falls 4.668 to 1.787 mm. All remaining DATA gaps are on ASIC3_DATA2/3/4. All eight CLK32 lines retain zero remote gaps. No projected AGND crossing identified on 121 lines.
- Saved and independent refilled files match byte-for-byte. Zero ERC, DRC errors, missing connections or schematic parity issues. All 126 placements and pad nets identical, native project rules unchanged. The optional expanded checks report 13 inherited missing courtyards on castellated edge test pads and no off-center track ends. See summary.json, signal_deltas.csv and Bq21_pad_check.csv.


The V5 router comparison above isolates the LDO changes. See [combined path estimates with Router V6](../../Interfaces/Return_paths_88.csv) for the selected pairing.
