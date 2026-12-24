# Сравнява ширините с премерени на око по въздушната снимка (data/street-manual*.json: [id, парче, ляв ръб, десен ръб])
import json, sys, numpy as np
R = {(r[0], r[1]): r for r in json.load(open('data/street-widths.json'))}; A = {(a['id'], a['k']): a for a in json.load(open('data/raw/gov/axes.json'))} if len(sys.argv) > 2 else {}
HW = dict(motorway=14, trunk=14, primary=12, secondary=10, tertiary=8, unclassified=6, residential=6, living_street=5, service=3.6, pedestrian=7); E = []; O = []; X = []
for i, k, l, r in json.load(open(sys.argv[1])):
    if (i, k) not in R: print('няма', i, k); continue
    q = R[(i, k)]; w = r - l; e = q[3] - w; E.append(e); X.append(q[4] - (l + r) / 2); a = A.get((i, k)); old = 0
    if a: old = a['wt'] or (a['lanes'] * 3.1 if a['lanes'] else HW[a['cls'].replace('_link', '')]); old *= .7 if a['one'] and not a['lanes'] and not a['wt'] and a['cls'] in ('primary', 'secondary', 'tertiary') else 1; O.append(old - w)
    if len(sys.argv) > 2: print(f"{i:13} {k} {a['cls']:12} мярка {w:5.1f} ос {(l+r)/2:5.1f} | сега {q[3]:5.1f} ос {q[4]:5.1f} увер. {q[5]:.2f} | преди {old:.1f} | имот {a['pl']+a['pr']} сгради {a['bl']+a['br_']}")
E = np.array(E); print(f"улици {len(E)}: ширина ср. грешка {abs(E).mean():.2f} м, най-голяма {abs(E).max():.1f}; ос ср. грешка {np.abs(X).mean():.2f}" + (f"; ПРЕДИ {np.abs(O).mean():.2f} м, най-голяма {np.abs(O).max():.1f}" if O else ''))
