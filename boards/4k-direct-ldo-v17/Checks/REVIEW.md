# 4K Direct LDO Carrier V17

## Signal routing

- Reworked the MC1 and ASIC4 return areas, locally changed signal paths and added 34 buried ground stitches between L2 and L7. The 64 DATA nets keep 244 signal vias. Adjacent digital-ground coverage rises from 87.60% to 91.12%. The longest DATA gap excluding intervals touching a same-net via falls from 23.901 mm on ASIC5_DATA7 to 6.317 mm on ASIC5_DATA1 and ASIC5_DATA3. All 121 nets combined still have 564.061 mm in that category. An opening can have a deeper reference.
- BOARD1_CLK improves from 22.307 mm to 0.444 mm on the same measure. STIM_START_SHARED loses a 25.117 mm folded section. The area near MC1 no longer has the prior projected overlap between ASIC5_READ and ASIC6_DATA1. Routing changes benefit coverage while adding about 5 mm total planar DATA length. Use [the signal table](121_signals.csv) for the individual changes.
- At NT1, ASIC5_DATA5–8 retain a 2.20 mm run each on L2 beside the L1 analog return with L3 digital ground on the other side. The AGND copper connects the via row to the tie. Cutting it would reduce analog return copper without removing the underlying analog trace. Check coupling and ground bounce under simultaneous switching.
- Cleared the partial bore intersections at MC2.11, MC2.31, R7.2, TP35 and all three at C902.1. Rerouted the two MC2 transitions, adjusted ground vias and moved C902 by 0.18 mm. The CPL reflects this. Nine duplicate track objects were removed. The remaining two partial intersections lie within the unsoldered net tie geometry at NT1.2. Confirm via filling and test access.

## Input and assembly

[Read the switch model and qualification plan](Switch/READ_ME.md) before power-up. Schematic V11 connects SW1.2 to the gate, adds R37 and C72 and reroutes R36. Five previous pin assignments and four new ones make up the entire electrical change. [Review the independent XML comparison](schematic_comparison.json) and [PCB changes](power_pin_changes.json). The 121-signal interface is unchanged.

- C2 keeps its electrical rating and position. The BOM returns to Panasonic EEEFTE221XAP. Check polarity and the supplier’s orientation. The legacy XAL footprint and PJ102AH library identifiers describe inherited geometry. The fitted parts are XAP and PJ-102A.
- J3 uses three plated slots. Pin centers, 1.00 mm tool and 0.60 mm travel were checked in the read-back drill ZIP. J3, J4 and SW1 retain their inherited CPL origin adjustments. The C2 rotation is based on the board. Check all four in the supplier’s preview.
- Recheck current parts availability, especially MC1, MC2, MC3, U11 and L11/L12. The historical native project basename includes V15. The board title and silk identify layout V17.
