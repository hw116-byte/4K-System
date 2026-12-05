# 4K Direct Carrier V7 -> Opal Kelly XEM8305 (XCAU15P-2FFVB676E) · pin table V3 (final: candidate C layer plan first + spare-HDGC graft + 24 Nov review fixes) · DRAFT, not built in Vivado
# Made 24 Nov 2026 from pin map B V2 (router J5 = ASIC port J3, J6 = J4 with odd/even pairs swapped) and the Opal Kelly pin list
# (https://pins.opalkelly.com/pin_list/XEM8305, saved 23 Nov). XEM side re-derived from the carrier layout V2 geometry;
# router pins, net names and port names are unchanged from pin table V2. Banks 64/84/85/86 must all get VCCO = 1.5 V on the carrier.
# Each chip's returned 32 MHz clock is on the P side of a GC (bank 64) or HDGC (84/85/86) pair; each chip's 11 lines share one bank.
# Outputs at low drive / slow slew as V6; review after the carrier trace lengths are known.
# Add the FrontPanel host-interface pins separately (Opal Kelly sample XDC).
# Banks 84/85/86 are HD banks: no IDELAY/ISERDES, and an HDGC pin reaches an MMCM/PLL only through a BUFGCE.
# 5 chips capture there (see the bank lines below); run Vivado place/report_io/report_timing before fab.
# Input delays for DATA/SYNC/READ are not set yet (need the ASIC output timing).

# ---- Returned 32 MHz clocks (period 31.25 ns) ----
create_clock -period 31.250 -name asic8_clk32 [get_ports asic8_clk32mhz_out]
create_clock -period 31.250 -name asic5_clk32 [get_ports asic5_clk32mhz_out]
create_clock -period 31.250 -name asic6_clk32 [get_ports asic6_clk32mhz_out]
create_clock -period 31.250 -name asic7_clk32 [get_ports asic7_clk32mhz_out]
create_clock -period 31.250 -name asic1_clk32 [get_ports asic1_clk32mhz_out]
create_clock -period 31.250 -name asic3_clk32 [get_ports asic3_clk32mhz_out]
create_clock -period 31.250 -name asic4_clk32 [get_ports asic4_clk32mhz_out]
create_clock -period 31.250 -name asic2_clk32 [get_ports asic2_clk32mhz_out]

# ---- Bank 64 ----
set_property -dict {PACKAGE_PIN Y18  IOSTANDARD LVCMOS15} [get_ports asic5_data1]   ;# MC1.35, router J5.79
set_property -dict {PACKAGE_PIN AD16 IOSTANDARD LVCMOS15} [get_ports asic5_data2]   ;# MC1.36, router J5.77
set_property -dict {PACKAGE_PIN AA18 IOSTANDARD LVCMOS15} [get_ports asic5_data3]   ;# MC1.37, router J5.75
set_property -dict {PACKAGE_PIN AE16 IOSTANDARD LVCMOS15} [get_ports asic5_data4]   ;# MC1.38, router J5.73
set_property -dict {PACKAGE_PIN Y17  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports fe_reset_shared]   ;# MC1.39, router J5.65 J6.66
set_property -dict {PACKAGE_PIN AE17 IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports imp_tst_shared]   ;# MC1.40, router J5.67 J6.68
set_property -dict {PACKAGE_PIN AA17 IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports board3_spi_clk]   ;# MC1.41, router J5.63
set_property -dict {PACKAGE_PIN AF17 IOSTANDARD LVCMOS15} [get_ports asic8_data1]   ;# MC1.42, router J5.26
set_property -dict {PACKAGE_PIN AB17 IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports asic4_spi_dr]   ;# MC1.43, router J6.15
set_property -dict {PACKAGE_PIN AC18 IOSTANDARD LVCMOS15} [get_ports asic8_data2]   ;# MC1.44, router J5.24
set_property -dict {PACKAGE_PIN AC17 IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports board3_spi_latch]   ;# MC1.45, router J5.61
set_property -dict {PACKAGE_PIN AD18 IOSTANDARD LVCMOS15} [get_ports asic8_data3]   ;# MC1.46, router J5.22
set_property -dict {PACKAGE_PIN AA20 IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports stim_chip3_spi_dl]   ;# MC1.47, router J5.59
set_property -dict {PACKAGE_PIN AF18 IOSTANDARD LVCMOS15} [get_ports asic8_data4]   ;# MC1.48, router J5.20
set_property -dict {PACKAGE_PIN AB20 IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports stim_chip3_spi_dr]   ;# MC1.49, router J5.57
set_property -dict {PACKAGE_PIN AF19 IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports asic8_spi_dl]   ;# MC1.50, router J5.18
set_property -dict {PACKAGE_PIN AA19 IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports stim_chip2_spi_dl]   ;# MC1.51, router J6.26
set_property -dict {PACKAGE_PIN AC19 IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports asic8_spi_dr]   ;# MC1.52, router J5.16
set_property -dict {PACKAGE_PIN AB19 IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports stim_chip2_spi_dr]   ;# MC1.53, router J6.24
set_property -dict {PACKAGE_PIN AD19 IOSTANDARD LVCMOS15} [get_ports asic8_sync]   ;# MC1.54, router J5.14
set_property -dict {PACKAGE_PIN Y20  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports stim_clk_shared]   ;# MC1.55, router J5.53 J6.54
set_property -dict {PACKAGE_PIN AD20 IOSTANDARD LVCMOS15} [get_ports asic8_clk32mhz_out]   ;# MC1.56, router J5.12
set_property -dict {PACKAGE_PIN Y21  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports stim_chb_shared]   ;# MC1.57, router J5.49 J6.50
set_property -dict {PACKAGE_PIN AE20 IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports stim_en_shared]   ;# MC1.58, router J5.51 J6.52
set_property -dict {PACKAGE_PIN AC16 IOSTANDARD LVCMOS15} [get_ports asic5_sync]   ;# MC1.59, router J5.47
set_property -dict {PACKAGE_PIN AE18 IOSTANDARD LVCMOS15} [get_ports asic8_data5]   ;# MC1.60, router J5.10
set_property -dict {PACKAGE_PIN AB21 IOSTANDARD LVCMOS15} [get_ports asic5_clk32mhz_out]   ;# MC1.63, router J5.45
set_property -dict {PACKAGE_PIN AB24 IOSTANDARD LVCMOS15} [get_ports asic8_data6]   ;# MC1.64, router J5.8
set_property -dict {PACKAGE_PIN AC21 IOSTANDARD LVCMOS15} [get_ports asic5_data5]   ;# MC1.65, router J5.43
set_property -dict {PACKAGE_PIN AC24 IOSTANDARD LVCMOS15} [get_ports asic8_data7]   ;# MC1.66, router J5.6
set_property -dict {PACKAGE_PIN AD21 IOSTANDARD LVCMOS15} [get_ports asic6_clk32mhz_out]   ;# MC1.67, router J5.19
set_property -dict {PACKAGE_PIN AD24 IOSTANDARD LVCMOS15} [get_ports asic8_data8]   ;# MC1.68, router J5.4
set_property -dict {PACKAGE_PIN AE21 IOSTANDARD LVCMOS15} [get_ports asic5_data6]   ;# MC1.69, router J5.41
set_property -dict {PACKAGE_PIN AD25 IOSTANDARD LVCMOS15} [get_ports asic8_read]   ;# MC1.70, router J5.2
set_property -dict {PACKAGE_PIN AA22 IOSTANDARD LVCMOS15} [get_ports asic5_data7]   ;# MC1.71, router J5.39
set_property -dict {PACKAGE_PIN AC26 IOSTANDARD LVCMOS15} [get_ports asic5_data8]   ;# MC1.72, router J5.37
set_property -dict {PACKAGE_PIN AB22 IOSTANDARD LVCMOS15} [get_ports asic5_read]   ;# MC1.73, router J5.35
set_property -dict {PACKAGE_PIN AD26 IOSTANDARD LVCMOS15} [get_ports asic6_data1]   ;# MC1.74, router J5.33
set_property -dict {PACKAGE_PIN AC22 IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports board1_clk]   ;# MC1.75, router J6.8
set_property -dict {PACKAGE_PIN AF24 IOSTANDARD LVCMOS15} [get_ports asic6_data2]   ;# MC1.76, router J5.31
set_property -dict {PACKAGE_PIN AC23 IOSTANDARD LVCMOS15} [get_ports asic6_data3]   ;# MC1.77, router J5.29
set_property -dict {PACKAGE_PIN AF25 IOSTANDARD LVCMOS15} [get_ports asic6_data4]   ;# MC1.78, router J5.27
set_property -dict {PACKAGE_PIN AD23 IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports stim_chip4_spi_dl]   ;# MC1.79, router J5.25
set_property -dict {PACKAGE_PIN AB25 IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports stim_chip4_spi_dr]   ;# MC1.80, router J5.23
set_property -dict {PACKAGE_PIN AE23 IOSTANDARD LVCMOS15} [get_ports asic6_sync]   ;# MC1.81, router J5.21
set_property -dict {PACKAGE_PIN AB26 IOSTANDARD LVCMOS15} [get_ports asic6_data5]   ;# MC1.82, router J5.17
set_property -dict {PACKAGE_PIN AE22 IOSTANDARD LVCMOS15} [get_ports asic6_data6]   ;# MC1.83, router J5.15
set_property -dict {PACKAGE_PIN AE25 IOSTANDARD LVCMOS15} [get_ports asic6_data7]   ;# MC1.84, router J5.13
set_property -dict {PACKAGE_PIN AF22 IOSTANDARD LVCMOS15} [get_ports asic6_read]   ;# MC1.85, router J5.9
set_property -dict {PACKAGE_PIN AE26 IOSTANDARD LVCMOS15} [get_ports asic6_data8]   ;# MC1.86, router J5.11
set_property -dict {PACKAGE_PIN AF20 IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports board3_clk]   ;# MC1.88, router J5.7

# ---- Bank 84 ----
set_property -dict {PACKAGE_PIN AF14 IOSTANDARD LVCMOS15} [get_ports asic7_data1]   ;# MC1.10, router J5.80
set_property -dict {PACKAGE_PIN AA15 IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports board1_spi_latch]   ;# MC1.11, router J6.62
set_property -dict {PACKAGE_PIN AF15 IOSTANDARD LVCMOS15} [get_ports asic7_data2]   ;# MC1.12, router J5.78
set_property -dict {PACKAGE_PIN AA14 IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports stim_chip1_spi_dl]   ;# MC1.13, router J6.60
set_property -dict {PACKAGE_PIN AE13 IOSTANDARD LVCMOS15} [get_ports asic7_data3]   ;# MC1.14, router J5.76
set_property -dict {PACKAGE_PIN AB14 IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports stim_chip1_spi_dr]   ;# MC1.15, router J6.58
set_property -dict {PACKAGE_PIN AF13 IOSTANDARD LVCMOS15} [get_ports asic7_data4]   ;# MC1.16, router J5.74
set_property -dict {PACKAGE_PIN W16  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports asic3_4_top_spi_clk]   ;# MC1.17, router J6.71
set_property -dict {PACKAGE_PIN AD15 IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports asic7_8_top_spi_clk]   ;# MC1.18, router J5.72
set_property -dict {PACKAGE_PIN Y16  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports asic3_4_top_spi_latch]   ;# MC1.19, router J6.69
set_property -dict {PACKAGE_PIN AE15 IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports asic7_8_top_spi_latch]   ;# MC1.20, router J5.70
set_property -dict {PACKAGE_PIN W14  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports asic3_spi_dl]   ;# MC1.21, router J6.67
set_property -dict {PACKAGE_PIN AD13 IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports asic7_spi_dl]   ;# MC1.22, router J5.68
set_property -dict {PACKAGE_PIN W15  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports asic3_spi_dr]   ;# MC1.23, router J6.65
set_property -dict {PACKAGE_PIN AD14 IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports asic7_spi_dr]   ;# MC1.24, router J5.66
set_property -dict {PACKAGE_PIN Y13  IOSTANDARD LVCMOS15} [get_ports asic7_sync]   ;# MC1.25, router J5.64
set_property -dict {PACKAGE_PIN AC13 IOSTANDARD LVCMOS15} [get_ports asic7_clk32mhz_out]   ;# MC1.26, router J5.62
set_property -dict {PACKAGE_PIN AA13 IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports chip_reset_shared]   ;# MC1.27, router J5.71 J6.72
set_property -dict {PACKAGE_PIN AC14 IOSTANDARD LVCMOS15} [get_ports asic7_data5]   ;# MC1.28, router J5.60
set_property -dict {PACKAGE_PIN W12  IOSTANDARD LVCMOS15} [get_ports asic7_data7]   ;# MC1.29, router J5.32
set_property -dict {PACKAGE_PIN AB15 IOSTANDARD LVCMOS15} [get_ports asic7_data6]   ;# MC1.30, router J5.58
set_property -dict {PACKAGE_PIN W13  IOSTANDARD LVCMOS15} [get_ports asic7_data8]   ;# MC1.31, router J5.30
set_property -dict {PACKAGE_PIN AB16 IOSTANDARD LVCMOS15} [get_ports asic7_read]   ;# MC1.32, router J5.28
set_property -dict {PACKAGE_PIN Y15  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports board1_spi_clk]   ;# MC1.9, router J6.64

# ---- Bank 85 ----
set_property -dict {PACKAGE_PIN K10  IOSTANDARD LVCMOS15} [get_ports asic1_data1]   ;# MC2.11, router J6.80
set_property -dict {PACKAGE_PIN K9   IOSTANDARD LVCMOS15} [get_ports asic1_data2]   ;# MC2.13, router J6.78
set_property -dict {PACKAGE_PIN J11  IOSTANDARD LVCMOS15} [get_ports asic1_data3]   ;# MC2.15, router J6.76
set_property -dict {PACKAGE_PIN J10  IOSTANDARD LVCMOS15} [get_ports asic1_data4]   ;# MC2.17, router J6.74
set_property -dict {PACKAGE_PIN H9   IOSTANDARD LVCMOS15} [get_ports asic3_data1]   ;# MC2.21, router J6.79
set_property -dict {PACKAGE_PIN H11  IOSTANDARD LVCMOS15} [get_ports asic3_data2]   ;# MC2.23, router J6.77
set_property -dict {PACKAGE_PIN E10  IOSTANDARD LVCMOS15} [get_ports asic3_data3]   ;# MC2.24, router J6.75
set_property -dict {PACKAGE_PIN G11  IOSTANDARD LVCMOS15} [get_ports asic1_sync]   ;# MC2.25, router J6.48
set_property -dict {PACKAGE_PIN D11  IOSTANDARD LVCMOS15} [get_ports asic1_clk32mhz_out]   ;# MC2.26, router J6.46
set_property -dict {PACKAGE_PIN G10  IOSTANDARD LVCMOS15} [get_ports asic3_data4]   ;# MC2.27, router J6.73
set_property -dict {PACKAGE_PIN D10  IOSTANDARD LVCMOS15} [get_ports asic1_data5]   ;# MC2.28, router J6.44
set_property -dict {PACKAGE_PIN G9   IOSTANDARD LVCMOS15} [get_ports asic1_data6]   ;# MC2.29, router J6.42
set_property -dict {PACKAGE_PIN D9   IOSTANDARD LVCMOS15} [get_ports asic1_data7]   ;# MC2.30, router J6.40
set_property -dict {PACKAGE_PIN F10  IOSTANDARD LVCMOS15} [get_ports asic3_clk32mhz_out]   ;# MC2.31, router J6.61
set_property -dict {PACKAGE_PIN C9   IOSTANDARD LVCMOS15} [get_ports asic3_sync]   ;# MC2.32, router J6.63
set_property -dict {PACKAGE_PIN F9   IOSTANDARD LVCMOS15} [get_ports asic3_data6]   ;# MC2.33, router J6.57
set_property -dict {PACKAGE_PIN B9   IOSTANDARD LVCMOS15} [get_ports asic3_data5]   ;# MC2.34, router J6.59
set_property -dict {PACKAGE_PIN A9   IOSTANDARD LVCMOS15} [get_ports asic1_data8]   ;# MC2.36, router J6.38
set_property -dict {PACKAGE_PIN B10  IOSTANDARD LVCMOS15} [get_ports asic1_read]   ;# MC2.38, router J6.36
set_property -dict {PACKAGE_PIN A10  IOSTANDARD LVCMOS15} [get_ports asic3_data7]   ;# MC2.40, router J6.31
set_property -dict {PACKAGE_PIN C11  IOSTANDARD LVCMOS15} [get_ports asic3_data8]   ;# MC2.42, router J6.29
set_property -dict {PACKAGE_PIN B11  IOSTANDARD LVCMOS15} [get_ports asic3_read]   ;# MC2.44, router J6.27

# ---- Bank 86 ----
set_property -dict {PACKAGE_PIN B14  IOSTANDARD LVCMOS15} [get_ports asic4_data1]   ;# MC2.48, router J6.25
set_property -dict {PACKAGE_PIN F14  IOSTANDARD LVCMOS15} [get_ports asic4_data3]   ;# MC2.49, router J6.21
set_property -dict {PACKAGE_PIN A14  IOSTANDARD LVCMOS15} [get_ports asic4_data2]   ;# MC2.50, router J6.23
set_property -dict {PACKAGE_PIN F13  IOSTANDARD LVCMOS15} [get_ports asic4_data4]   ;# MC2.51, router J6.19
set_property -dict {PACKAGE_PIN A13  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports asic4_spi_dl]   ;# MC2.52, router J6.17
set_property -dict {PACKAGE_PIN G12  IOSTANDARD LVCMOS15} [get_ports asic4_clk32mhz_out]   ;# MC2.53, router J6.11
set_property -dict {PACKAGE_PIN A12  IOSTANDARD LVCMOS15} [get_ports asic4_sync]   ;# MC2.54, router J6.13
set_property -dict {PACKAGE_PIN F12  IOSTANDARD LVCMOS15} [get_ports asic2_data1]   ;# MC2.55, router J6.34
set_property -dict {PACKAGE_PIN C12  IOSTANDARD LVCMOS15} [get_ports asic2_data2]   ;# MC2.56, router J6.32
set_property -dict {PACKAGE_PIN J15  IOSTANDARD LVCMOS15} [get_ports asic2_data4]   ;# MC2.57, router J6.28
set_property -dict {PACKAGE_PIN B12  IOSTANDARD LVCMOS15} [get_ports asic2_data3]   ;# MC2.58, router J6.30
set_property -dict {PACKAGE_PIN J14  IOSTANDARD LVCMOS15} [get_ports asic4_data5]   ;# MC2.59, router J6.9
set_property -dict {PACKAGE_PIN C14  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports stim_start_shared]   ;# MC2.60, router J5.55 J6.56
set_property -dict {PACKAGE_PIN H14  IOSTANDARD LVCMOS15} [get_ports asic4_data6]   ;# MC2.61, router J6.7
set_property -dict {PACKAGE_PIN C13  IOSTANDARD LVCMOS15} [get_ports asic4_data7]   ;# MC2.62, router J6.5
set_property -dict {PACKAGE_PIN G14  IOSTANDARD LVCMOS15} [get_ports asic2_sync]   ;# MC2.63, router J6.22
set_property -dict {PACKAGE_PIN D14  IOSTANDARD LVCMOS15} [get_ports asic2_clk32mhz_out]   ;# MC2.64, router J6.20
set_property -dict {PACKAGE_PIN J13  IOSTANDARD LVCMOS15} [get_ports asic4_data8]   ;# MC2.65, router J6.3
set_property -dict {PACKAGE_PIN D13  IOSTANDARD LVCMOS15} [get_ports asic2_data5]   ;# MC2.66, router J6.18
set_property -dict {PACKAGE_PIN H13  IOSTANDARD LVCMOS15} [get_ports asic2_data7]   ;# MC2.67, router J6.14
set_property -dict {PACKAGE_PIN E13  IOSTANDARD LVCMOS15} [get_ports asic2_data6]   ;# MC2.68, router J6.16
set_property -dict {PACKAGE_PIN J12  IOSTANDARD LVCMOS15} [get_ports asic4_read]   ;# MC2.69, router J6.1
set_property -dict {PACKAGE_PIN E12  IOSTANDARD LVCMOS15} [get_ports asic2_data8]   ;# MC2.70, router J6.12
set_property -dict {PACKAGE_PIN H12  IOSTANDARD LVCMOS15} [get_ports asic2_read]   ;# MC2.71, router J6.10

# Spare I/O: AF23 (MC1.87, bank 64, VRP), J9 (MC2.19, bank 85), E11 (MC2.22, bank 85, HDGC/GC P: kept spare for a later clock)
