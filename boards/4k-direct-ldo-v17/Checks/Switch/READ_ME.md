# Carrier V17 input circuit

**Engineering hold.** SW1 controls a semiconductor load switch. It does not provide galvanic isolation. The insertion pulse is smaller in the model. Power, thermal and fault protections require independent validation.

## What changed

J3.1 supplies RAW. Q1 pins 1–3 are the source, pin 4 the gate, pins 5–8 the switched rail. R35 remains 100 kΩ gate to source. C71 remains 10 nF gate to drain. C72 adds 220 nF from source to gate. The switch common now goes straight to the gate. With pin 1 selected, R37 adds a 5.1 kΩ pull to RAW. With pin 3 selected, R36 pulls toward ground through 100 kΩ. R35 remains effective while the slider is between contacts. The shield remains grounded. A simultaneous closure still has series resistance in each branch. Check the actuator and both end positions on actual hardware.

At 12 V, the unloaded final ON divider gives VGS ≈ −6 V and 60 µA divider current. Final OFF tends to VGS = 0 V. For a fixed drain, effective OFF time constant is about 1.13 ms through 100 kΩ in parallel with 5.1 kΩ. During a contact gap it rises to 23.2 ms. Simultaneous closure gives a static gate excursion of about 0.56 V. Neither contact opening nor a charged output guarantees immediate isolation. Verify the load discharges and does not backfeed unpowered rails.

## What the numbers mean

[UMW AO4407A electrical characteristics, page 3](https://www.umw-ic.com/static/pdf/c82599e543718fd511fbfab30975c6a2.pdf) give typical Ciss = 2.05 nF and Crss = 0.30 nF at the specified test conditions. The 1.3–2.3 V threshold magnitude is at 250 µA. It is a screening reference. Leakage and behavior below threshold are outside this model. See [the exact Q1 selection](https://www.lcsc.com/product-detail/C2841482.html), [SW1](https://www.lcsc.com/product-detail/C431540.html), [C72](https://product.samsungsem.com/mlcc/CL10B224KA8NNN.do) and [R37](https://www.vishay.com/docs/20035/dcrcwe3.pdf).

For the OFF calculation hold the drain at 0 V. Let G = C71 + Crss, S = C72 + Ciss − Crss and τ = Rpullup × (G + S). For an input ramp of duration T, the peak gate excursion is 12 × G/(G + S) × (τ/T) × (1 − exp(−T/τ)). The last two factors approach one for an ideal step. This screen overestimates some pulses once the output moves. There is no source inductance or overshoot.

| Test | V16 | V17 |
| --- | ---: | ---: |
| 12 V step, nominal capacitors, fixed drain, absolute gate excursion | 10.26 V | 0.53 V |
| Command ON at stable 12 V, 242.2 µF, time to 90% | 1.78 ms | 6.93 ms |
| Same illustrative case, peak channel current | 1.75 A | 1.67 A |

- [OFF envelope](off_envelope.csv) varies the contact state, resistance, C71, effective C72, parasitics and rise time. At 110 nF effective C72 the maximum is 1.134 V. At 88 nF the worst is 1.381 V. Confirm actual capacitance over bias, aging, temperature and tolerance. The sweep gives neither a failure probability nor guaranteed corners.
- [Load model](capacitive_load.csv) and [traces](examples.csv) include a simplified moving drain with no other load. The script uses u = Vs − Vg, k = G/(G+S), q = k(Vs−Vout) − u and integrates Cload × dVout/dt = I. The gate current balance uses R35 and the selected switch resistor. I is limited by the minimum of the positive voltage drop divided by 18.5 mΩ, β × max(u − threshold, 0)² and a numerical ceiling. At nominal β = 8 A/V², threshold 1.8 V, ceiling 12 A and 242.2 µF, the model dissipates around 17.4 mJ in Q1 during an ON command. The ceiling is an assumption, never a recommended supply setting.
- **Load sensitivity matters.** The 500 µF example predicts a peak of 3.11 A. That exceeds the jack’s continuous rating. Check allowable transient current, pulse duration and device safe operating area using the actual load and supply. The simulator's voltage and current values are illustrative. It omits body-diode and reverse-current behavior, bias-dependent capacitances, cable effects, thermal feedback, converter startup and XEM load.

## Parts and assembly

[Same Sky PJ-102A, page 2](https://www.sameskydevices.com/product/resource/pj-102a.pdf) specifies the jack footprint. The three V17 plated slots use a 1.00 mm tool and a 0.60 mm center travel. Tabs 1 and 2 run horizontally in board coordinates, tab 3 vertically. The 2.60 mm land sizes and centers are retained. The legacy PJ102AH library name and illustrative model do not select the purchase part. Use C20518877. Confirm lead fit, solder fill, insertion clearance and operation within the 2.5 A jack rating.

C2 returns from [Panasonic EEEFTE221XAL](https://industrial.panasonic.com/ww/products/pt/aluminum-cap-smd/models/EEEFTE221XAL) to [EEEFTE221XAP](https://industrial.panasonic.com/ww/products/pt/aluminum-cap-smd/models/EEEFTE221XAP), matching 220 µF, 25 V, 6.3 × 7.7 mm, 600 mA ripple and 160 mΩ maximum ESR at 100 kHz. XAP is standard FT while XAL is FT HF. Check assembly chemistry, reflow, clearance and polarity. The retained XAL footprint identifier describes the original library land pattern. Pin 1 is positive, on switched 12 V. Supplier pick rotation must be reverified.

## Before connecting anything downstream

Review the regulated input, protection and limits first. The [SMBJ15A](https://www.littelfuse.com/products/overvoltage-protection/tvs-diodes/surface-mount/smbj/smbj15a) is downstream of Q1. Its surge clamp can exceed the [TPS54429E input limit](https://www.ti.com/lit/ds/symlink/tps54429e.pdf). There is no demonstrated reverse-polarity, fuse or surge protection. Do not assume fault tolerance. Establish the combined [XEM8305 power envelope](https://docs.opalkelly.com/xem8305/powering-the-xem8305/) and carrier demand first.

Use an independently protected and current-limited engineering fixture with an inert representative load. Record J3 input, gate relative to source, switched rail, input current and heat for OFF insertion, selected ON, both slider transitions, repeated cycles, brownout, discharge and contact bounce. Check the actual source rise-time limits. Require the OFF rail to remain below all downstream startup thresholds with margin, clean intentional startup and shutdown, and currents, temperatures and pulse energy within approved limits. Keep the XEM and ASICs disconnected until the results are reviewed.

