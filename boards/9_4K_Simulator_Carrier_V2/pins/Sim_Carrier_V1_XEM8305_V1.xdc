# 4K Simulator Carrier V1 -> Opal Kelly XEM8305 (XCAU15P-2FFVB676E) - pin constraints V1 - DRAFT, not built in Vivado
# Made 4 Dec 2026 by scripts/build_sch.py from the 4K carrier pin table V3 (XEM8305_PIN_TABLE_V3.csv) and PIN_MAP_B_V2.
# This board keeps the 4K carrier copper, so each FPGA ball / MC pin is the one of pin table V3; the line it reaches on the
# 4K carrier is the sister line (ASIC1<->5, 2<->6, 3<->7, 4<->8, BOARD1<->3, STIM_CHIP1<->3, 2<->4, ASIC3_4_TOP<->ASIC7_8_TOP).
# Directions are seen from THIS FPGA: it drives the 88 chip lines (DATA, READ, SYNC, CLK32MHz_Out) and receives the 33 lines
# the 4K carrier drives. Never make a line marked "in" an output: the 4K carrier drives it and there are no series resistors.
# Banks 64/84/85/86 get VCCO = 1.5 V on this board (U2). Outputs at DRIVE 4 / SLEW SLOW like the 4K carrier.
# sim_board1_clk (AF20) and sim_board3_clk (AC22) are NOT clock-capable pins: use CLOCK_DEDICATED_ROUTE FALSE on their nets,
# or clock the simulated data from the module oscillator. Add the FrontPanel host pins from the Opal Kelly sample XDC.

# ---- Bank 64 ----
set_property -dict {PACKAGE_PIN Y18   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic1_data1]  ;# out, MC1.35, 4K carrier J6.80
set_property -dict {PACKAGE_PIN AD16  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic1_data2]  ;# out, MC1.36, 4K carrier J6.78
set_property -dict {PACKAGE_PIN AA18  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic1_data3]  ;# out, MC1.37, 4K carrier J6.76
set_property -dict {PACKAGE_PIN AE16  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic1_data4]  ;# out, MC1.38, 4K carrier J6.74
set_property -dict {PACKAGE_PIN Y17   IOSTANDARD LVCMOS15} [get_ports sim_fe_reset_shared]  ;# in, MC1.39, 4K carrier J5.65 J6.66
set_property -dict {PACKAGE_PIN AE17  IOSTANDARD LVCMOS15} [get_ports sim_imp_tst_shared]  ;# in, MC1.40, 4K carrier J5.67 J6.68
set_property -dict {PACKAGE_PIN AA17  IOSTANDARD LVCMOS15} [get_ports sim_board1_spi_clk]  ;# in, MC1.41, 4K carrier J6.64
set_property -dict {PACKAGE_PIN AF17  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic4_data1]  ;# out, MC1.42, 4K carrier J6.25
set_property -dict {PACKAGE_PIN AB17  IOSTANDARD LVCMOS15} [get_ports sim_asic8_spi_dr]  ;# in, MC1.43, 4K carrier J5.16
set_property -dict {PACKAGE_PIN AC18  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic4_data2]  ;# out, MC1.44, 4K carrier J6.23
set_property -dict {PACKAGE_PIN AC17  IOSTANDARD LVCMOS15} [get_ports sim_board1_spi_latch]  ;# in, MC1.45, 4K carrier J6.62
set_property -dict {PACKAGE_PIN AD18  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic4_data3]  ;# out, MC1.46, 4K carrier J6.21
set_property -dict {PACKAGE_PIN AA20  IOSTANDARD LVCMOS15} [get_ports sim_stim_chip1_spi_dl]  ;# in, MC1.47, 4K carrier J6.60
set_property -dict {PACKAGE_PIN AF18  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic4_data4]  ;# out, MC1.48, 4K carrier J6.19
set_property -dict {PACKAGE_PIN AB20  IOSTANDARD LVCMOS15} [get_ports sim_stim_chip1_spi_dr]  ;# in, MC1.49, 4K carrier J6.58
set_property -dict {PACKAGE_PIN AF19  IOSTANDARD LVCMOS15} [get_ports sim_asic4_spi_dl]  ;# in, MC1.50, 4K carrier J6.17
set_property -dict {PACKAGE_PIN AA19  IOSTANDARD LVCMOS15} [get_ports sim_stim_chip4_spi_dl]  ;# in, MC1.51, 4K carrier J5.25
set_property -dict {PACKAGE_PIN AC19  IOSTANDARD LVCMOS15} [get_ports sim_asic4_spi_dr]  ;# in, MC1.52, 4K carrier J6.15
set_property -dict {PACKAGE_PIN AB19  IOSTANDARD LVCMOS15} [get_ports sim_stim_chip4_spi_dr]  ;# in, MC1.53, 4K carrier J5.23
set_property -dict {PACKAGE_PIN AD19  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic4_sync]  ;# out, MC1.54, 4K carrier J6.13
set_property -dict {PACKAGE_PIN Y20   IOSTANDARD LVCMOS15} [get_ports sim_stim_clk_shared]  ;# in, MC1.55, 4K carrier J5.53 J6.54
set_property -dict {PACKAGE_PIN AD20  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic4_clk32mhz_out]  ;# out, MC1.56, 4K carrier J6.11
set_property -dict {PACKAGE_PIN Y21   IOSTANDARD LVCMOS15} [get_ports sim_stim_chb_shared]  ;# in, MC1.57, 4K carrier J5.49 J6.50
set_property -dict {PACKAGE_PIN AE20  IOSTANDARD LVCMOS15} [get_ports sim_stim_en_shared]  ;# in, MC1.58, 4K carrier J5.51 J6.52
set_property -dict {PACKAGE_PIN AC16  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic1_sync]  ;# out, MC1.59, 4K carrier J6.48
set_property -dict {PACKAGE_PIN AE18  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic4_data5]  ;# out, MC1.60, 4K carrier J6.9
set_property -dict {PACKAGE_PIN AB21  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic1_clk32mhz_out]  ;# out, MC1.63, 4K carrier J6.46
set_property -dict {PACKAGE_PIN AB24  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic4_data6]  ;# out, MC1.64, 4K carrier J6.7
set_property -dict {PACKAGE_PIN AC21  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic1_data5]  ;# out, MC1.65, 4K carrier J6.44
set_property -dict {PACKAGE_PIN AC24  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic4_data7]  ;# out, MC1.66, 4K carrier J6.5
set_property -dict {PACKAGE_PIN AD21  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic2_clk32mhz_out]  ;# out, MC1.67, 4K carrier J6.20
set_property -dict {PACKAGE_PIN AD24  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic4_data8]  ;# out, MC1.68, 4K carrier J6.3
set_property -dict {PACKAGE_PIN AE21  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic1_data6]  ;# out, MC1.69, 4K carrier J6.42
set_property -dict {PACKAGE_PIN AD25  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic4_read]  ;# out, MC1.70, 4K carrier J6.1
set_property -dict {PACKAGE_PIN AA22  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic1_data7]  ;# out, MC1.71, 4K carrier J6.40
set_property -dict {PACKAGE_PIN AC26  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic1_data8]  ;# out, MC1.72, 4K carrier J6.38
set_property -dict {PACKAGE_PIN AB22  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic1_read]  ;# out, MC1.73, 4K carrier J6.36
set_property -dict {PACKAGE_PIN AD26  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic2_data1]  ;# out, MC1.74, 4K carrier J6.34
set_property -dict {PACKAGE_PIN AC22  IOSTANDARD LVCMOS15} [get_ports sim_board3_clk]  ;# in, MC1.75, 4K carrier J5.7
set_property -dict {PACKAGE_PIN AF24  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic2_data2]  ;# out, MC1.76, 4K carrier J6.32
set_property -dict {PACKAGE_PIN AC23  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic2_data3]  ;# out, MC1.77, 4K carrier J6.30
set_property -dict {PACKAGE_PIN AF25  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic2_data4]  ;# out, MC1.78, 4K carrier J6.28
set_property -dict {PACKAGE_PIN AD23  IOSTANDARD LVCMOS15} [get_ports sim_stim_chip2_spi_dl]  ;# in, MC1.79, 4K carrier J6.26
set_property -dict {PACKAGE_PIN AB25  IOSTANDARD LVCMOS15} [get_ports sim_stim_chip2_spi_dr]  ;# in, MC1.80, 4K carrier J6.24
set_property -dict {PACKAGE_PIN AE23  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic2_sync]  ;# out, MC1.81, 4K carrier J6.22
set_property -dict {PACKAGE_PIN AB26  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic2_data5]  ;# out, MC1.82, 4K carrier J6.18
set_property -dict {PACKAGE_PIN AE22  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic2_data6]  ;# out, MC1.83, 4K carrier J6.16
set_property -dict {PACKAGE_PIN AE25  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic2_data7]  ;# out, MC1.84, 4K carrier J6.14
set_property -dict {PACKAGE_PIN AF22  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic2_read]  ;# out, MC1.85, 4K carrier J6.10
set_property -dict {PACKAGE_PIN AE26  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic2_data8]  ;# out, MC1.86, 4K carrier J6.12
set_property -dict {PACKAGE_PIN AF20  IOSTANDARD LVCMOS15} [get_ports sim_board1_clk]  ;# in, MC1.88, 4K carrier J6.8

# ---- Bank 84 ----
set_property -dict {PACKAGE_PIN AF14  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic3_data1]  ;# out, MC1.10, 4K carrier J6.79
set_property -dict {PACKAGE_PIN AA15  IOSTANDARD LVCMOS15} [get_ports sim_board3_spi_latch]  ;# in, MC1.11, 4K carrier J5.61
set_property -dict {PACKAGE_PIN AF15  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic3_data2]  ;# out, MC1.12, 4K carrier J6.77
set_property -dict {PACKAGE_PIN AA14  IOSTANDARD LVCMOS15} [get_ports sim_stim_chip3_spi_dl]  ;# in, MC1.13, 4K carrier J5.59
set_property -dict {PACKAGE_PIN AE13  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic3_data3]  ;# out, MC1.14, 4K carrier J6.75
set_property -dict {PACKAGE_PIN AB14  IOSTANDARD LVCMOS15} [get_ports sim_stim_chip3_spi_dr]  ;# in, MC1.15, 4K carrier J5.57
set_property -dict {PACKAGE_PIN AF13  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic3_data4]  ;# out, MC1.16, 4K carrier J6.73
set_property -dict {PACKAGE_PIN W16   IOSTANDARD LVCMOS15} [get_ports sim_asic7_8_top_spi_clk]  ;# in, MC1.17, 4K carrier J5.72
set_property -dict {PACKAGE_PIN AD15  IOSTANDARD LVCMOS15} [get_ports sim_asic3_4_top_spi_clk]  ;# in, MC1.18, 4K carrier J6.71
set_property -dict {PACKAGE_PIN Y16   IOSTANDARD LVCMOS15} [get_ports sim_asic7_8_top_spi_latch]  ;# in, MC1.19, 4K carrier J5.70
set_property -dict {PACKAGE_PIN AE15  IOSTANDARD LVCMOS15} [get_ports sim_asic3_4_top_spi_latch]  ;# in, MC1.20, 4K carrier J6.69
set_property -dict {PACKAGE_PIN W14   IOSTANDARD LVCMOS15} [get_ports sim_asic7_spi_dl]  ;# in, MC1.21, 4K carrier J5.68
set_property -dict {PACKAGE_PIN AD13  IOSTANDARD LVCMOS15} [get_ports sim_asic3_spi_dl]  ;# in, MC1.22, 4K carrier J6.67
set_property -dict {PACKAGE_PIN W15   IOSTANDARD LVCMOS15} [get_ports sim_asic7_spi_dr]  ;# in, MC1.23, 4K carrier J5.66
set_property -dict {PACKAGE_PIN AD14  IOSTANDARD LVCMOS15} [get_ports sim_asic3_spi_dr]  ;# in, MC1.24, 4K carrier J6.65
set_property -dict {PACKAGE_PIN Y13   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic3_sync]  ;# out, MC1.25, 4K carrier J6.63
set_property -dict {PACKAGE_PIN AC13  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic3_clk32mhz_out]  ;# out, MC1.26, 4K carrier J6.61
set_property -dict {PACKAGE_PIN AA13  IOSTANDARD LVCMOS15} [get_ports sim_chip_reset_shared]  ;# in, MC1.27, 4K carrier J5.71 J6.72
set_property -dict {PACKAGE_PIN AC14  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic3_data5]  ;# out, MC1.28, 4K carrier J6.59
set_property -dict {PACKAGE_PIN W12   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic3_data7]  ;# out, MC1.29, 4K carrier J6.31
set_property -dict {PACKAGE_PIN AB15  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic3_data6]  ;# out, MC1.30, 4K carrier J6.57
set_property -dict {PACKAGE_PIN W13   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic3_data8]  ;# out, MC1.31, 4K carrier J6.29
set_property -dict {PACKAGE_PIN AB16  IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic3_read]  ;# out, MC1.32, 4K carrier J6.27
set_property -dict {PACKAGE_PIN Y15   IOSTANDARD LVCMOS15} [get_ports sim_board3_spi_clk]  ;# in, MC1.9, 4K carrier J5.63

# ---- Bank 85 ----
set_property -dict {PACKAGE_PIN K10   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic5_data1]  ;# out, MC2.11, 4K carrier J5.79
set_property -dict {PACKAGE_PIN K9    IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic5_data2]  ;# out, MC2.13, 4K carrier J5.77
set_property -dict {PACKAGE_PIN J11   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic5_data3]  ;# out, MC2.15, 4K carrier J5.75
set_property -dict {PACKAGE_PIN J10   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic5_data4]  ;# out, MC2.17, 4K carrier J5.73
set_property -dict {PACKAGE_PIN H9    IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic7_data1]  ;# out, MC2.21, 4K carrier J5.80
set_property -dict {PACKAGE_PIN H11   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic7_data2]  ;# out, MC2.23, 4K carrier J5.78
set_property -dict {PACKAGE_PIN E10   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic7_data3]  ;# out, MC2.24, 4K carrier J5.76
set_property -dict {PACKAGE_PIN G11   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic5_sync]  ;# out, MC2.25, 4K carrier J5.47
set_property -dict {PACKAGE_PIN D11   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic5_clk32mhz_out]  ;# out, MC2.26, 4K carrier J5.45
set_property -dict {PACKAGE_PIN G10   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic7_data4]  ;# out, MC2.27, 4K carrier J5.74
set_property -dict {PACKAGE_PIN D10   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic5_data5]  ;# out, MC2.28, 4K carrier J5.43
set_property -dict {PACKAGE_PIN G9    IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic5_data6]  ;# out, MC2.29, 4K carrier J5.41
set_property -dict {PACKAGE_PIN D9    IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic5_data7]  ;# out, MC2.30, 4K carrier J5.39
set_property -dict {PACKAGE_PIN F10   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic7_clk32mhz_out]  ;# out, MC2.31, 4K carrier J5.62
set_property -dict {PACKAGE_PIN C9    IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic7_sync]  ;# out, MC2.32, 4K carrier J5.64
set_property -dict {PACKAGE_PIN F9    IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic7_data6]  ;# out, MC2.33, 4K carrier J5.58
set_property -dict {PACKAGE_PIN B9    IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic7_data5]  ;# out, MC2.34, 4K carrier J5.60
set_property -dict {PACKAGE_PIN A9    IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic5_data8]  ;# out, MC2.36, 4K carrier J5.37
set_property -dict {PACKAGE_PIN B10   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic5_read]  ;# out, MC2.38, 4K carrier J5.35
set_property -dict {PACKAGE_PIN A10   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic7_data7]  ;# out, MC2.40, 4K carrier J5.32
set_property -dict {PACKAGE_PIN C11   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic7_data8]  ;# out, MC2.42, 4K carrier J5.30
set_property -dict {PACKAGE_PIN B11   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic7_read]  ;# out, MC2.44, 4K carrier J5.28

# ---- Bank 86 ----
set_property -dict {PACKAGE_PIN B14   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic8_data1]  ;# out, MC2.48, 4K carrier J5.26
set_property -dict {PACKAGE_PIN F14   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic8_data3]  ;# out, MC2.49, 4K carrier J5.22
set_property -dict {PACKAGE_PIN A14   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic8_data2]  ;# out, MC2.50, 4K carrier J5.24
set_property -dict {PACKAGE_PIN F13   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic8_data4]  ;# out, MC2.51, 4K carrier J5.20
set_property -dict {PACKAGE_PIN A13   IOSTANDARD LVCMOS15} [get_ports sim_asic8_spi_dl]  ;# in, MC2.52, 4K carrier J5.18
set_property -dict {PACKAGE_PIN G12   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic8_clk32mhz_out]  ;# out, MC2.53, 4K carrier J5.12
set_property -dict {PACKAGE_PIN A12   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic8_sync]  ;# out, MC2.54, 4K carrier J5.14
set_property -dict {PACKAGE_PIN F12   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic6_data1]  ;# out, MC2.55, 4K carrier J5.33
set_property -dict {PACKAGE_PIN C12   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic6_data2]  ;# out, MC2.56, 4K carrier J5.31
set_property -dict {PACKAGE_PIN J15   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic6_data4]  ;# out, MC2.57, 4K carrier J5.27
set_property -dict {PACKAGE_PIN B12   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic6_data3]  ;# out, MC2.58, 4K carrier J5.29
set_property -dict {PACKAGE_PIN J14   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic8_data5]  ;# out, MC2.59, 4K carrier J5.10
set_property -dict {PACKAGE_PIN C14   IOSTANDARD LVCMOS15} [get_ports sim_stim_start_shared]  ;# in, MC2.60, 4K carrier J5.55 J6.56
set_property -dict {PACKAGE_PIN H14   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic8_data6]  ;# out, MC2.61, 4K carrier J5.8
set_property -dict {PACKAGE_PIN C13   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic8_data7]  ;# out, MC2.62, 4K carrier J5.6
set_property -dict {PACKAGE_PIN G14   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic6_sync]  ;# out, MC2.63, 4K carrier J5.21
set_property -dict {PACKAGE_PIN D14   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic6_clk32mhz_out]  ;# out, MC2.64, 4K carrier J5.19
set_property -dict {PACKAGE_PIN J13   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic8_data8]  ;# out, MC2.65, 4K carrier J5.4
set_property -dict {PACKAGE_PIN D13   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic6_data5]  ;# out, MC2.66, 4K carrier J5.17
set_property -dict {PACKAGE_PIN H13   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic6_data7]  ;# out, MC2.67, 4K carrier J5.13
set_property -dict {PACKAGE_PIN E13   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic6_data6]  ;# out, MC2.68, 4K carrier J5.15
set_property -dict {PACKAGE_PIN J12   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic8_read]  ;# out, MC2.69, 4K carrier J5.2
set_property -dict {PACKAGE_PIN E12   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic6_data8]  ;# out, MC2.70, 4K carrier J5.11
set_property -dict {PACKAGE_PIN H12   IOSTANDARD LVCMOS15 DRIVE 4 SLEW SLOW} [get_ports sim_asic6_read]  ;# out, MC2.71, 4K carrier J5.9
