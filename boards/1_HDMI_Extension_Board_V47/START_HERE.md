# HDMI Extension Board V47

[Project](project/HDMI_Extension_Board_V47.kicad_pro) · [portable KiCad ZIP](HDMI_Extension_Board_V47_KiCad.zip) · [manufacturing review](order_V9/ORDER_NOTE_FOR_JLC_V47.md)

V47 widens U707's 5 V feed from 0.250 to 0.325 mm and six other switch inputs from 0.300 to 0.450 mm. In an eight-port 0.764 A per-port stress case, the calculated copper drop from Q3 to U707 fell from 22.94 to 22.03 mV. The worst switch remains near 35.9 mV. This test exceeds the 6 A source rating. Review synchronized startup and fault behavior before operating all eight ports. Never attach consumer HDMI equipment.

All 591 schematic net memberships, components, positions, signal routes and drills match V46. Saved and refilled KiCad checks including parity and ERC have zero findings. The order V9 impedance worksheet now separates the 0.243/0.257 mm RX3_224 post-capacitor path. Its estimated 108.5 Ω is close to the 110 Ω upper edge. Confirm fabricated geometry, impedance coupons, PCIe bevel, placement, polarity and all return paths before release.
