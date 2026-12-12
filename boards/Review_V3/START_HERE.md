# V3 stack and power review

**Validation applies to CAD consistency only. HDMI Extension Board V48 is accepted for prototype fabrication. Both ASIC boards remain on hold. Powered integration and physical fit still require measurements.** The [source ledger](board_hashes.csv) identifies all eleven bare designs, two production frames and two pin constraint files. KiCad extraction used the actual candidate files. FE V26 retained 228 of 228 named bare footprint records in Frame V15. A V46 retained 127 of 127 in Frame V17. The comparison included net, footprint, position, side, angle and pin coordinates. Repeat these checks if a board hash changes.

![Frontend V26 opposite A V46 with a close-up of R25, TP48 and J2](fit.png)

## Mezzanine fit

Use the original 1.50 mm [DF40C-70DS socket](https://www.hirose.com/en/product/p/CL0684-4016-5-51) C294854 and [DF40C-70DP plug](https://www.hirose.com/product/p/CL0684-4015-2-51?lang=en) C2692097. With Y increasing down in KiCad, the Frontend maps to A by subtracting its XY from (213.500, 239.570) mm. For B use (213.500, 250.380) mm. Each of the [140 pins per pairing](FE26_contacts.csv) matches by name and number, with the specified 0.185 mm difference in land-row position. This 0.185 mm is a footprint feature, independent of the clearances below.

| Assembly | CAD observation | First article |
|---|---|---|
| FE V26 to A V46 | 29 A top and 123 FE bottom body envelopes. Of 3,565 combinations excluding the two intended mates, 20 overlap in XY and 5 more approach within 0.15 mm per axis. Minimum nominal Z reserve is 0.350 mm. | A combined 0.20 mm loss from bow, seating and joint height leaves 0.150 mm. Measure at both ends. The two allowances are engineering examples. |
| R25 and J2 | R25 ends at Y 118.425. Socket body starts at Y 118.600. Lateral separation is 0.175 mm. TP48 copper envelope projects over R25 by 0.325 mm. | A 0.15 mm relative move leaves just 0.025 mm. Keep TP48 free of solder buildup, wiring and probes while stacked. Verify J7 as well. Its Fab outline clears the FE board edge by 0.580 mm. |
| FE to B V20 or Breakout V5 | No facing courtyard overlap outside the mating connectors. FE C95 to J2 has 0.215 mm courtyard gap on both. | Check connector seating and cable overmold in the actual fixture. |
| B V20 to Router V4 | No facing courtyard overlap. B R4 to Router J5 gives 0.107 mm courtyard gap. | Check this location unpowered. A courtyard gap is a different metric from a package-body gap. |
| 4K V15 to Router V4 | No facing courtyard overlap. Minimum gap 0.330 mm. | Check cable strain relief, module access and fixture support. |
| A V46 to ASIC boards V17 | R28 clears J3 socket body by 0.208 mm. Several projected courtyards overlap but their modeled package bodies separate. | Verify mounting error, die, adhesive, bonds and encapsulation. Leave the optional ASIC J1 ground header unpopulated per CAD. |

[All pairs](A46_FE26_all_pairs.csv) · [25 closest pairs](A46_FE26_near.csv) · [Geometric sensitivity](stack_sensitivity.csv) · [A packages](A46_parts.csv) · [FE packages](FE26_parts.csv) · [17 mating transforms](geometry.csv) · [Courtyards](edge_review.csv) · [ASIC body clearances](asic_clearance.csv)

The FE package coordinates in these tables are projected onto A. Dimensions use component drawing limits where available and conservative screening boxes elsewhere, indicated per row. J7 uses 99 as a tall-part flag outside the FE outline. Negative Z entries in the all-pairs table are meaningful only if the corresponding XY boxes touch. The tests exclude unfitted FE C4, C59 and C89.

## Power and startup

- **HDMI Extension Board V48.** R703 now pulls the shared port enables from protected FE_5V downstream of Q3. U700 power-good still controls all eight enables. Verify input, raw and switched waveforms under dummy load and then startup current sharing before using the full stack. Keep all eight ports below their individual measured limits and the U700 aggregate limit.
- **FE V26.** U2 PG starts U3 and U10. U3 PG starts U4. Hold M15 high through U15 and U13. U13 releases U5. U4 and U5 jointly release U6 and the U12 reset timer. R9 is 22 kΩ C474416 per the [TPS74801 PG requirement](https://www.ti.com/lit/ds/symlink/tps74801.pdf#page=17). U6 PG remains unmonitored. Verify AVTT before configuration. At TP49 or TP10, verify low ≤0.40 V and clean high >70% VIN_3V3. With 10 µA sink, 60 K drift and 440 kΩ internal pull-up, the estimated high margin is 0.734 V and rise to threshold is about 0.30 µs at 10 pF or 2.97 µs at 100 pF. [24 power and reset paths](power_good.csv) · [PG sensitivities](R9_response.csv)
- **Supplies.** FE J2.68–70 carry 3.3 V into A or B. Verify current sharing on each contact. J1.32 feeds only TP10 on A and B. Never power that pad with an attached cable. Keep HDMI disconnected when the Breakout supplies FE. Verify the single 0.30 A contact including inrush and leave USB-C isolated pending attach-current qualification. A, B and 4K each have R16 10 kΩ to ground on FE reset and R19 10 kΩ to ASIC DVDD on CHIP reset. Confirm active polarity and sequencing with the silicon owner. [Nine source paths](supply_contacts.csv)

## Data ownership

- [Eight Type D cables](digital_link.csv) use 152 contacts. FE drives 3/5. Compensate GT polarity once at FE TX0. Extension drives 6/8 and 9/11. Only ports 3–6 have 12/14 dedicated SYNC. Set [XEM8310 VIO1](https://docs.opalkelly.com/xem8310/device-settings/) to 180, cycle power and verify 1.8 V before enabling bank 64. Prevent all drive into unpowered receivers.
- [FE contacts](frontend.csv) match A, B and the Breakout. [160 ASIC routes](asic_contacts.csv) include the internal J6 pair exchange on the router. [208 die signal endpoints](die_ownership.csv) resolve to 121 distinct controller assignments, 88 returns and 33 controls. [Direct 1k carrier](carrier_1k.csv) has 23 mapped J1 signals with J2 unused. Die pad ownership and analog operation still require review.
- [Simulator](simulator.csv) passes 128 signal contacts and eight digital grounds. The other 24 contacts are open. Two ordinary controller images could fight on 33 distinct controls. A complementary upper image must receive the 40 control contacts and drive the 88 returns. Confirm high impedance through startup and resets.

The analysis does not qualify a programmed system, fabrication process, electrical limits, cable, eye, impedance, actual package lot or mounted hardware.
