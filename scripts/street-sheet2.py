# Изрезки за нова честна проверка на ширините: само улици, които не са участвали в обучението и са на поне 60 м от такива. Улицата е хоризонтална, деленията са през 1 м.
# TRAIN=1 ... data/street-check-2.json: улици за учене, на поне 60 м от проверочните.
# python scripts/street-sheet2.py ЗЪРНО ПАПКА БРОЙ  -> ПАПКА/sel.json и ПАПКА/s*.jpg (стойността от модела нарочно не се показва)
import json, os, sys, random, numpy as np, importlib.util
from PIL import Image, ImageDraw, ImageFont
sp = importlib.util.spec_from_file_location('sw', 'scripts/street-widths.py'); sw = importlib.util.module_from_spec(sp); sp.loader.exec_module(sw)
A = json.load(open(sw.G + '/axes.json')); random.seed(int(sys.argv[1])); out = sys.argv[2]; N = int(sys.argv[3]); F = ImageFont.truetype('arial.ttf', 16)
used = {(m[0], m[1]) for f in ('manual-tune', 'manual-check', 'manual-3', 'manual-4', 'test') for m in json.load(open(f'data/street-{f}.json'))} | {(o['id'], o['part']) for o in json.load(open('data/street-check-new.json', encoding='utf8'))['измерени']} | {(m[0], m[1]) for m in json.load(open('data/street-fixes.json', encoding='utf8')).get('meas', [])}
for f in sys.argv[4:]: used |= {(o['id'], o['k']) for o in json.load(open(f, encoding='utf8'))['измерени']}
ids = {u[0] for u in used} | set(json.load(open(os.environ['SKIP'])) if 'SKIP' in os.environ else []); far = {(o['id'], o['k']) for f in sys.argv[4:] for o in json.load(open(f, encoding='utf8'))['измерени']} if os.environ.get('TRAIN') else used; T = np.concatenate([np.array(a['s'])[::4, :2] for a in A if (a['id'], a['k']) in far]); names = {a.get('name') for a in A if a['id'] in ids and a.get('name')}
random.shuffle(A); sel, pts, seen, tried = [], [], set(), 0
for a in A: # разбъркани; спира, щом се съберат достатъчно
    s = np.array(a['s']); c = s[len(s) // 2][:2]; nm = a.get('name') or a['id']
    if abs(c[0]) > 3560 or c[1] < -2540 or c[1] > 3560 or a['id'] in ids or nm in seen or a['id'] in seen or len(s) < 30 or a['br'] or a['cls'] == 'service' or a['cls'].endswith('_link'): continue
    if any(np.hypot(*(c - p)) < 90 for p in pts) or min(np.hypot(T[:, 0] - q[0], T[:, 1] - q[1]).min() for q in s[::6]) < 60: continue
    tried += 1; m = len(s) // 2; u = s[max(0, m - 10):m + 10, 2:4].mean(0); u /= np.linalg.norm(u); X, Y = np.meshgrid(np.arange(-17.5, 17.5, .5), np.arange(-7, 7.1, .5)); q = sw.sample(c[0] + X * u[0] - Y * u[1], c[1] + X * u[1] + Y * u[0]).astype(float); L = q.mean(-1); ex = (2 * q[..., 1] - q[..., 0] - q[..., 2]) / (q.sum(-1) + 1)
    if a['cls'] == 'pedestrian' or ((L < 95) & (q[..., 2] - q[..., 0] > 12) | (ex > .03)).mean() > .07: continue # ръбовете трябва да се виждат: без корони и сенки до 7 м от оста
    seen |= {nm, a['id']}; pts.append(c); sel.append(a)
    if len(sel) == N: break
print('прегледани', tried, 'избрани', len(sel))
json.dump([[a['id'], a['k'], round(float(p[0]), 1), round(float(p[1]), 1), a['cls'], a.get('name')] for a, p in zip(sel, pts)], open(out + '/sel.json', 'w'), ensure_ascii=False); P = 14; H = 10; W = 26; CW, CH = W * P + 46, 2 * H * P + 26
for pg in range((len(sel) + 11) // 12): # по 12 на лист: 26 м по дължина, 10 м на всяка страна
    im = Image.new('RGB', (3 * CW, 4 * CH), 'white'); d = ImageDraw.Draw(im)
    for n in range(12):
        i = pg * 12 + n
        if i >= len(sel): break
        a = sel[i]; s = np.array(a['s']); m = len(s) // 2; c = s[m]; u = s[max(0, m - 10):m + 10, 2:4].mean(0); u /= np.linalg.norm(u); X, Y = np.meshgrid(np.arange(0, W * P) / P - W / 2, np.arange(0, 2 * H * P) / P - H); q = Image.fromarray(sw.sample(c[0] + X * u[0] - Y * u[1], c[1] + X * u[1] + Y * u[0]))
        ox, oy = (n % 3) * CW + 30, (n // 3) * CH + 20; im.paste(q, (ox, oy)); d.text((ox, oy - 19), f'{i + 1}  {a["cls"]}', fill='black', font=F)
        for v in range(-H, H + 1): y = oy + (v + H) * P; w = 6 if v % 5 else 16; d.line((ox, y, ox + w, y), fill='red'); d.line((ox + W * P - w, y, ox + W * P, y), fill='red'); (v % 2 == 0) and d.text((ox - 26, y - 9), str(v), fill='red', font=F); (v % 2 == 0) and d.line((ox + W * P // 2 - 5, y, ox + W * P // 2 + 5, y), fill='red')
    im.save(f'{out}/s{pg}.jpg', quality=92)
