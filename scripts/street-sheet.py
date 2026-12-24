# Изрезки от въздушната снимка за премерване на ширини на око: улицата е хоризонтална, деленията са през 1 м (дълги през 5 м).
import json, sys, random, numpy as np, importlib.util
from PIL import Image, ImageDraw, ImageFont
sp = importlib.util.spec_from_file_location('sw', 'scripts/street-widths.py'); sw = importlib.util.module_from_spec(sp); sp.loader.exec_module(sw)
A = json.load(open(sw.G + '/axes.json')); random.seed(int(sys.argv[1])); F = ImageFont.truetype('arial.ttf', 17)
reg = lambda a: (int((a['s'][0][0] + 3584) // 1800), int((a['s'][0][1] + 2560) // 1550)); pool = {}; random.shuffle(A)
for a in A:
    x, z = a['s'][len(a['s']) // 2][:2]
    if abs(x) > 3570 or z < -2546 or z > 3570: continue # извън рамката на модела
    if len(a['s']) < 45 or a['br'] or a['cls'] == 'service' or a['cls'].endswith('_link'): continue
    if sw.prof(a)[2][48:73].mean() > (.62 if len(sys.argv) < 4 else .8): pool.setdefault((a['cls'] if a['cls'] in ('primary', 'secondary', 'tertiary', 'pedestrian') else 'местна', reg(a)), []).append(a)
    if sum(map(len, pool.values())) > 900: break
ks = [k for k in sorted(pool) if len(sys.argv) < 4 or sys.argv[3] == 'дял' or k[0] in sys.argv[3].split(',')]; random.shuffle(ks); sel = []; used = set(m[0] for f in sys.argv[4:] for m in json.load(open(f)))
if len(sys.argv) > 3 and sys.argv[3] == 'дял': # случайни според броя парчета в града
    al = [a for k in pool for a in pool[k] if a['id'] not in used]; random.shuffle(al)
    for a in al:
        if a['id'] not in used and len(sel) < 48: used.add(a['id']); sel.append(a)
while len(sel) < 48:
    for k in ks:
        q = [a for a in pool[k] if a['id'] not in used]
        if q and len(sel) < 48: a = random.choice(q); used.add(a['id']); sel.append(a)
json.dump([[a['id'], a['k']] for a in sel], open(sys.argv[2] + '/sel.json', 'w')); P = 11
for pg in range(6):
    im = Image.new('RGB', (2 * 560, 4 * 385), 'white'); d = ImageDraw.Draw(im)
    for n in range(8):
        i = pg * 8 + n; a = sel[i]; s = np.array(a['s']); m = len(s) // 2; c = s[m]; X, Y = np.meshgrid(np.arange(0, 48 * P) / P - 24, np.arange(0, 32 * P) / P - 16); u = s[max(0, m - 12):m + 12, 2:4].mean(0); u /= np.linalg.norm(u); q = Image.fromarray(sw.sample(c[0] + X * u[0] - Y * u[1], c[1] + X * u[1] + Y * u[0]))
        ox, oy = (n % 2) * 560 + 30, (n // 2) * 385 + 25; im.paste(q, (ox, oy)); d.text((ox, oy - 21), f"{i + 1}  {a['cls']}", fill='black', font=F)
        for v in range(-16, 17): y = oy + (v + 16) * P; w = 10 if v % 5 else 24; d.line((ox, y, ox + w, y), fill='red', width=2); d.line((ox + 48 * P - w, y, ox + 48 * P, y), fill='red', width=2); (v % 5 == 0) and d.text((ox - 28, y - 9), str(v), fill='red', font=F)
    im.save(f'{sys.argv[2]}/sheet{pg}.jpg', quality=88)
