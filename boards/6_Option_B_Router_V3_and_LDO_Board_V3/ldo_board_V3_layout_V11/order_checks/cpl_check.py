# cpl_check.py BOARD CPL.csv BOM.csv : every CPL row against the board (side, X, -Y); BOM designators = CPL rows = fitted parts
import pcbnew, sys, csv
b = pcbnew.LoadBoard(sys.argv[1]); mm = pcbnew.ToMM
fps = {f.GetReference(): f for f in b.GetFootprints()}
rows = list(csv.reader(open(sys.argv[2])))
hdr, rows = rows[0], rows[1:]
bad = 0; top = bot = 0; seen = set()
for r in rows:
    ref, x, y, side, rot = r[0], float(r[1].replace('mm','')), float(r[2].replace('mm','')), r[3], float(r[4])
    f = fps.get(ref); seen.add(ref)
    if f is None: print('  NOT ON BOARD', ref); bad += 1; continue
    s = 'Bottom' if f.IsFlipped() else 'Top'
    top += s == 'Top'; bot += s == 'Bottom'
    # body centre can differ from the footprint origin; report distance from the origin
    dx, dy = x - mm(f.GetPosition().x), y + mm(f.GetPosition().y)
    if s != side: print('  SIDE', ref, side, s); bad += 1
    if abs(dx) > 0.001 or abs(dy) > 0.001: print('  offset from footprint origin', ref, round(dx,3), round(dy,3), f.GetFPID().GetUniStringLibId())
fitted = {r for r, f in fps.items() if not f.IsDNP() and not f.IsExcludedFromPosFiles() and not f.IsExcludedFromBOM() and not (f.GetAttributes() & pcbnew.FP_BOARD_ONLY)}
print('CPL rows', len(rows), 'top', top, 'bottom', bot, '| fitted on board', len(fitted), '| in CPL not fitted', sorted(seen - fitted), '| fitted not in CPL', sorted(fitted - seen))
bom = list(csv.reader(open(sys.argv[3])))[1:]
des = [d.strip() for r in bom for d in r[1].split(',')]
print('BOM lines', len(bom), 'designators', len(des), 'unique', len(set(des)), '| = CPL set', set(des) == seen, '| lines without C-number', [r[0] for r in bom if not r[3].strip().startswith('C')])
print('bad', bad)
