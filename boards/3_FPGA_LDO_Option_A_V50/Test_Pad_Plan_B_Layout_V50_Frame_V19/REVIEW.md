# Option A V50 · fabrication review

**Hold for supplier review, fit and electrical verification.** See [package contents and pin assignments](START_HERE.md) and [manufacturing details](order_frame_V19_Plan_B/READ_FIRST_HOLD.md).

## Checks on the release copies

- KiCad 10.0.6 · both projects extracted from their published ZIPs. Saved and independently refilled layouts have zero active DRC errors, zero unconnected items and zero schematic parity issues. Both retain 144 co-located-hole warnings under the project rules. Read [native checks](checks/export_checks.json) and [CAM summary](checks/cam_summary.json).
- The saved board and frame have matching copper on all ten layers. The frame preserves all 127 board footprints, 645 board pads, 1,279 track segments and 663 vias. It adds 14 frame footprints. [Saved comparison](checks/identity_matched.json) and [refill comparison](checks/identity_refilled.json) are separate. Independently refilling can change edge copper by up to 0.009824 mm² on one layer. Use the delivered saved fills and recheck after any refill.
- The bare export has 678 drill operations. The framed export adds 24 non-plated holes. All 702 hits matched the design. The X2 attributes matched 249 connector pads and all 121 signal paths at the connectors. [Pin check](checks/cam_pin_check.csv) · [drill readback](checks/readback.json).
- Assembly has 82 placements on 24 BOM lines. The same fitted parts, origins, sides and orientations were verified against the framed and bare layouts. The pin-1 drawings cover 17 keyed placements. Supplier library data came from the existing assembly review. Stock and current library availability remain unconfirmed.

## Before release

1. Obtain the supplier's stack, registration, fill and cap details, returned CAM and placement preview. Review the castellations, tabs, probe access and component tolerances, including U5/U6 and the actual connector stack. Confirm enclosure clearance at J7.
2. Verify the two swapped inputs against the actual Frontend revision. The Frontend V26 fabrication package is a separate design. The V27 routing study does not qualify a V26 assembly. Recalculate timing with package, connector, layer and input delays.
3. Review return paths at TP27, STIM_CLK_SHARED, STIM_EN_SHARED and BOARD1_SPI_CLK. Check the U4.4 PG_AUX_1V8 rule exclusion and the unconnected power-good output on U6.3. Keep startup, reset and brownout tests in the bring-up plan.
4. Measure simultaneous switching, ground bounce, the AGND to digital ground differential, supply transients and data integrity on powered hardware. File checks establish geometry and connectivity only.
