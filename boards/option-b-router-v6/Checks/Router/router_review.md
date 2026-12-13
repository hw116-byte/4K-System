# Option B Router V6

The historical `Option_B_Router_V3` project basename is retained. PCB and schematic labels read V6. The seven footprints and 328 pads are unchanged. J5 maps directly and J6 exchanges odd and even pin pairs. Circuit, outline, part selection and rules are unchanged. The schematic changes cover labels and explanatory text only.

## Changes and checks

- Separating 42 stacked centers required relocating 42 buried holes. The CGEN adjustment below moves two additional buried holes. In total, 89 existing holes moved and two were added. J5 uses three offset rows primarily at y = 122.005, 122.555 and 123.105 mm. 39 L5–6 microvias moved within J6 lands. Six GND holes were recentered. Two added AGND stitches at (109.20, 125.35) and (109.20, 126.035) bring the via count from 394 to 396.
- The eastern AGND span runs on L5/L6. A parallel L2 AGND trace at x = 100.183 mm spans y = 117.85–124.50. The new 25.6774 mm² L2 GND shield forms one connected polygon with eight GND via centers. L3 and L4 remain GND.
- Saved and zone-refilled KiCad checks, schematic parity, unrouted checks and ERC report zero findings. An isolated diagnostic run restored all ignored DRC categories and reported zero findings, down from 42 stacked centers and 33 off-center endpoints. No production rules changed.
- Minimum same-layer signal track gap 0.140 → 0.155 mm. Parallel vertical signal runs under 0.20 mm separation total 42.500 → 28.004 mm. Adjacent-layer signal track overlap 3.994 → 3.809 mm². Longest overlapping vertical segment 0.451 → 0.380 mm, total vertical overlap 32.064 → 33.122 mm.
- All 26 unrelated projected L3/L4 openings under signal centerlines removed, totaling 8.183 mm including 4.229 mm under DATA. Openings at own transitions increase 71 → 100, totaling 19.561 → 29.504 mm. L1 track-edge projection at the relocated crossing has only 0.0075 mm nominal margin near ASIC7_DATA7 at (97.583, 123.105). Interlayer registration can change coverage.
- Signal centerlines over adjacent AGND zones 36.862 → 0 mm and over all adjacent AGND copper 39.096 → 0 mm. Full-width overlap with all adjacent AGND copper falls from 3.822 to 0.595 mm². Edge overlap remains at ASIC1_DATA5/6 and ASIC5_DATA5/6.
- DATA route lengths summed across 64 nets including barrel and idealized contact-center paths 658.874 → 660.385 mm. Largest DATA-minus-clock change is 0.1152 mm on ASIC8_DATA8. See router_graph.csv for isolated Router differences. Use the system audit for combined changes.
- Minimum shared-layer drill webs on same/different nets are 0.190/0.300 mm for laser-involved pairs and 0.250/0.3139 mm for mechanical pairs. Last down from 0.3815 mm. HDI registration, fill, plating, via-in-pad and final stack need vendor review.

## DC screen

Using CAD copper polygons with nominal 35/30 µm outer/inner copper, assumed 18 µm via plating, 1.72 × 10⁻⁵ Ω·mm copper and 44 µm mesh gives 9.044 → 8.691 mΩ from J7.1 to J3.42 and 2.745 → 2.632 mΩ to J5.42. Mesh pitches 34 and 55 µm agree on direction. Both DVDD links are unchanged at 13.380 and 3.470 mΩ with 24 µm mesh. Two further CGEN buried vias shifted from (90.85, 113.30) and (90.85, 122.50) to (91.59, 112.08) and (91.25, 123.35). The worst CGEN link J3.1 to J5.1 falls from 3.094 to 3.035 mΩ at 34 µm pitch. J5 to J6 rises from 1.212 to 1.275 mΩ. Mesh pitches 27 and 48 µm confirm the direction. These comparisons assume ideal pads and exclude connectors. They do not establish impedance, fabrication tolerance, timing, operating noise, ground bounce or supply compliance.

### CGEN contact pairs at 34 µm mesh pitch

| Contact pair | V5 mΩ | V6 mΩ | Change mΩ |
|---|---:|---:|---:|
| J3.1 – J4.1 | 3.0663 | 2.3298 | -0.7364 |
| J3.1 – J5.1 | 3.0942 | 3.0345 | -0.0597 |
| J3.1 – J6.2 | 2.8902 | 2.6152 | -0.2751 |
| J4.1 – J5.1 | 2.8573 | 2.8193 | -0.0381 |
| J4.1 – J6.2 | 2.5440 | 2.3486 | -0.1954 |
| J5.1 – J6.2 | 1.2125 | 1.2753 | +0.0628 |

All six pairs include the other contacts as floating equipotential terminals. The J5–J6 difference corresponds to roughly 6 µV per 100 mA for that isolated path. Currents in the assembled system depend on the source and load distribution. The per-pair output at all tested pitches is in `dc_pairs.csv`.

## Manufacturing and verification limits

| Span | Count | Nominal hole / land | Annulus | Design rule | Nominal margin |
|---|---:|---|---:|---:|---:|
| L1–L2 and L5–L6 | 180 | 0.10 / 0.26 mm | 0.080 mm | 0.0762 mm | 0.0038 mm |
| L2–L5 | 65 | 0.15 / 0.35 mm | 0.100 mm | 0.100 mm | 0 mm |
| L1–L6 | 151 | 0.15 / 0.35 mm | 0.100 mm | 0.100 mm | 0 mm |

The 0.100 mm rings sit exactly at their nominal rule. The laser rings have 3.8 µm of nominal design-rule headroom. Neither figure represents an as-built process tolerance. Obtain the board shop’s review of plating, drill registration, via-in-pad fill and planarization, the buried-via aspect ratio and the actual dielectric construction before release. The sparsest projected ground margin at the rerouted L1 crossing is an interlayer registration concern separate from drill web and annular ring.

The narrowest different-net mechanical web is between ASIC5_DATA8 at (99.183, 123.080) and ASIC5_DATA7 at (99.583, 123.315) mm. That 0.313923 mm web exceeds the 0.24 mm project rule by 0.073923 mm. The laser-involved minimum on different nets is 0.300 mm. The comparison considers pairs sharing a copper layer. Same-net shared interfaces include buried vias meeting laser vias.

## Reading the measurements

- `changed_nets.csv` lists the 133 nets whose planar segments changed. It counts physical geometry edits, with the logical pin map preserved. `via_changes.csv` gives positions for all relocated and added holes.
- `baseline_openings.csv` and `alternative_openings.csv` project the 121 signal centerlines onto GND on L3 for L1/L2 traces and L4 for L5/L6. An opening containing the same net’s via center is counted as an opening at its own transition. The 7.5 µm margin is specific to the L1 crossing band x = 90–108.8 and y = 121.2–124.05 mm. Inside this band, projected uncovered area for the 0.10 mm signal traces fell from 1.180 mm² to zero.
- `adjacent_zone_exposure.csv` evaluates immediate neighbors L1–L2 and L5–L6 independently of the core GND reference. These planes and the adjacent interleaved signal lanes alter the electromagnetic environment. Neither projected coverage nor reduced overlap is a measured impedance or crosstalk result.
- `data_clock_delta.csv` gives planar copper lengths. `router_graph.csv` includes pad-center attachments and via depth and holds the companion boards at their earlier versions. Length changes alone cannot establish setup and hold margin. Use the combined board review for the selected carrier and LDO pairing.
- The board checks compare the saved copper and a fresh KiCad refill. Schematic ERC uses the project configuration. The additional diagnostic DRC enables ignored board checks on an isolated duplicate. No new production exclusions were introduced.

## Original design fingerprints

The schematic hashes below describe the design review inputs. The [public project checks](../publication_checks.json) and [folder manifest](../../SHA256SUMS.txt) cover the public copies after annotation cleanup.

- V5 PCB `265cb3784f382aac9045a13eb325f7451ca0a8364a15e99dc637cdcfabf0e619`
- V5 schematic `fb75b8c638aa5fc7693edd9fbd8c5326540446ce258e18e6088065cc8a002ba2`
- V6 PCB `99fe4460398e1db1e6f90cb32d39f9edc562bcd03cdfb56803c4677c98c1ae00`
- V6 schematic `c09d6dbfc156e593ce507541eeea97eed166800cc6d8da61fec20489623bda40`
- Both design rule files `10e8043faec638cd5494bc949ae8ad6020620d171212b1c12ea2bf7d55265286`
- Both project settings files `834cf51f600df8eaea25eb633fe8de8dd708c34581dd44ff5a360f0e39d227b8`
