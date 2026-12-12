# ASIC Top Board · V17

**12 December 2026 · Engineering review only.** Hold for 12 BIT pins and 117 different-net via pairs.

Two ASICs on the top board. V17 restores libraries and corrects schematic wiring and labels.

Keep both dies on hold pending the approved BITL and BITR strap or bond map. The DISC_OUT decision does not cover these pins. The different-net drill web falls to about 0.233 mm. Screened under PCBWay’s 0.30 mm via rule, 117 pairs are short. Seven additional same-net pairs are below a separate 0.20 mm review threshold. Check digital returns over analog fill and VDD_CGEN at both dies.

[Open KiCad project](ASIC_Top_Board_V17/ASIC_Top_Board_V17.kicad_pro) · [Schematic](ASIC_Top_Board_V17/ASIC_Top_Board_V17.kicad_sch) · [Layout](ASIC_Top_Board_V17/ASIC_Top_Board_V17.kicad_pcb) · [Project ZIP](ASIC_Top_Board_V17_KiCad.zip)

[CAM archive](fab_HOLD/ASIC_Top_Board_V17_Gerbers.zip) · [BOM](fab_HOLD/ASIC_Top_Board_V17_BOM.csv) · [Placement](fab_HOLD/ASIC_Top_Board_V17_CPL.csv)

Use only matched files in this folder. Verify the supplier’s production stack, finish, pad orientation, stock and placement preview before any order. Routing checks do not establish electrical performance or physical fit.
