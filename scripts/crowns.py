# Корони на дървета от въздушната снимка (0.5 м): по една точка на корона с истинския ѝ радиус, без сенките на сградите.
# Сянката клони към синьо (2G-R-B < 0), короната е зелена и на сянка. -> data/raw/gov/crowns.i16 [x*4, z*4, r*100, вид: 0 широколистно, 1 вероятно иглолистно, 2 ниски храсти и бурени], crown2.u8 (дял корона на клетка 2 м)
# python -X utf8 scripts/crowns.py            целият град
# python -X utf8 scripts/crowns.py OUT.jpg РАЗМЕР x,z ...   оглед
import json, os, sys, numpy as np; from PIL import Image, ImageDraw; from multiprocessing import Pool
from scipy import ndimage as nd
G = 'data/raw/gov'; I = json.load(open('public/data/index.json', encoding='utf8')); M = json.load(open(G + '/ortho.json')); T = np.array(json.load(open(G + '/grid.json')))
B = lambda x, z: [x * 0 + 1, x / 1e3, z / 1e3, x * x / 1e6, x * z / 1e6, z * z / 1e6, x ** 3 / 1e9, x * x * z / 1e9, x * z * z / 1e9, z ** 3 / 1e9]
Q = np.stack(B(T[:, 0], T[:, 1]), 1); CE = np.linalg.lstsq(Q, T[:, 2], rcond=None)[0]; CN = np.linalg.lstsq(Q, T[:, 3], rcond=None)[0]
W, H = (I['w'] - 1) * I['cell'], (I['h'] - 1) * I['cell']; K, S, P = 2, 256, 28
def ortho(x0, z0, w, h, k):
    X, Z = np.meshgrid(x0 + (np.arange(w * k) + .5) / k + .5, z0 + (np.arange(h * k) + .5) / k + .85); b = B(X, Z); E = sum(c * v for c, v in zip(CE, b)); N = sum(c * v for c, v in zip(CN, b))
    o = np.full(X.shape + (3,), 200, np.uint8); s = M['s']; i = ((E - M['e0']) // s).astype(int); j = ((N - M['n0']) // s).astype(int); r = M['px'] / s
    for a in np.unique(i):
        for c in np.unique(j):
            f = f"{G}/ortho/{M['e0'] + a * s}_{M['n0'] + c * s}.jpg"; m = (i == a) & (j == c)
            if not m.any() or not os.path.exists(f): continue
            im = Image.open(f).convert('RGB'); q = im.width // 512 if k <= 2 else 1; A = np.asarray(im.resize((im.width // q, im.height // q), Image.BOX) if q > 1 else im); e = r / q
            o[m] = A[np.clip(((M['n0'] + c * s + s - N[m]) * e).astype(int), 0, len(A) - 1), np.clip(((E[m] - M['e0'] - a * s) * e).astype(int), 0, len(A) - 1)]
    return o
def mask(x0, z0, w, h):
    a = ortho(x0, z0, w, h, K).astype(np.float32); a = np.stack([nd.gaussian_filter(a[..., c], 1.4) for c in range(3)], -1); L = a.mean(-1); g = (2 * a[..., 1] - a[..., 0] - a[..., 2]) / (a.sum(-1) + 1)
    sd = np.sqrt(np.maximum(0, nd.uniform_filter(L * L, 9) - nd.uniform_filter(L, 9) ** 2)); big = nd.gaussian_filter(L, 5)
    m = (g > .013) & (L < 140) & (a[..., 2] - a[..., 1] < 21) & (a[..., 1] - a[..., 0] > 9) & ((sd > 5) | (big < 104))
    disc = lambda r: np.hypot(*np.mgrid[-r:r + 1, -r:r + 1]) <= r + .3
    m = nd.binary_opening(nd.binary_closing(m, disc(2)), disc(2)); hole, n = nd.label(~m); 
    if n: sz = np.bincount(hole.ravel()); m |= (sz < 14)[hole] & (hole > 0)
    lab, n = nd.label(m)
    if n: sz = np.bincount(lab.ravel()); m &= (sz >= 26)[lab]
    return m, a, L
def crowns(x0, z0, w, h):
    m, a, L = mask(x0, z0, w, h)
    dt = nd.distance_transform_edt(np.pad(m, 1))[1:-1, 1:-1] / K
    # масивите се делят по осветените върхове: върхът е по-светъл от седловината между короните
    top = nd.gaussian_filter(L, 3.2); top = (top - nd.gaussian_filter(L, 11)); v, u = np.nonzero(dt >= 1.15); R = np.random.default_rng(int(abs(x0 * 7 + z0 * 13)) + 5); cap = 4.3 + 2.4 * nd.gaussian_filter(R.random(m.shape), 14, mode='wrap') * 1.0
    r = np.minimum(dt[v, u], cap[v, u] + .6); sc = r + np.clip(top[v, u], -8, 12) * .07; o = np.argsort(-sc); T2, cell = [], {}
    for q in o:
        x, z, rr = u[q] / K, v[q] / K, r[q]; cx, cz = int(x // 8), int(z // 8); ok = True
        for i in (-1, 0, 1):
            for j in (-1, 0, 1):
                for t in cell.get((cx + i, cz + j), ()):
                    if (t[0] - x) ** 2 + (t[1] - z) ** 2 < ((1.3 if rr < .55 * t[2] else 1.05 if rr < .72 * t[2] else .84) * (t[2] + rr)) ** 2: ok = False; break
                if not ok: break
            if not ok: break
        if ok: t = (x, z, rr); T2.append(t); cell.setdefault((cx, cz), []).append(t)
    # високото хвърля сянка: край истинско дърво има тъмно петно, при бурени и ниски храсти няма. Иглолистните не личат сигурно, затова се приемат само малки, тъмни и синкави корони
    g1 = nd.gaussian_filter(L, 1.); vg = nd.uniform_filter(m.astype(np.float32), 41); hh, ww = L.shape; yy, xx = np.mgrid[-24:25, -24:25]; D0 = np.hypot(xx, yy); O = []
    for x, z, r in T2:
        i, j = int(x * K), int(z * K); k = 0
        if r >= 1.5 and 24 <= i < ww - 24 and 24 <= j < hh - 24:
            w = (slice(j - 24, j + 25), slice(i - 24, i + 25)); c = D0 < r * K; lo = np.percentile(g1[w][D0 < (r + 1.5) * K], 8); C = a[w][c].mean(0)
            if lo > (95 if r > 2.2 else 90) and C.mean() > 96 and vg[j, i] > .3 and g1[w][c].std() < (9.4 if r > 2.2 else 13.5):
                e = (D0 < (r + 4) * K) & (D0 > r * .7 * K) & (xx + yy < -.35 * r * K) & (~m[w] | (g1[w] < 70)); k = 0 if e.sum() > 8 and np.percentile(g1[w][e], 12) < 95 else 2 # сянката пада на северозапад
            elif r < 3.4 and C.mean() < 92 and C[1] - C[0] < 21 and C[2] - C[1] > 5 and vg[j, i] < .75: k = 1
        O.append((x0 + x, z0 + z, r * 1.16, k))
    return m, O
def job(ij):
    x0, z0 = I['ox'] + ij[0] * S, I['oz'] + ij[1] * S; m, t = crowns(x0 - P, z0 - P, S + 2 * P, S + 2 * P); c = m[P * K:-P * K, P * K:-P * K].reshape(S // 2, 4, S // 2, 4).mean((1, 3))
    return ij, (c * 255).astype(np.uint8), [q for q in t if x0 <= q[0] < x0 + S and z0 <= q[1] < z0 + S]
if __name__ == '__main__':
    if len(sys.argv) > 3:
        s = int(sys.argv[2]); rows = []
        for a in sys.argv[3:]:
            x, z = map(float, a.split(',')); m, t = crowns(x - s / 2, z - s / 2, s, s); im = Image.fromarray(ortho(x - s / 2, z - s / 2, s, s, 4)); i2 = im.copy(); d = ImageDraw.Draw(i2)
            for q in t: u, v, r = (q[0] - x + s / 2) * 4, (q[1] - z + s / 2) * 4, q[2] * 4; d.ellipse([u - r, v - r, u + r, v + r], outline=[(255, 60, 60), (0, 255, 255), (255, 220, 0)][q[3]], width=2)
            print(a, len(t)); rows.append(np.concatenate([np.asarray(im), np.asarray(i2)], 1))
        Image.fromarray(np.concatenate(rows, 0)).save(sys.argv[1], quality=88)
    else:
        C = np.zeros((H // 2, W // 2), np.uint8); A = []
        with Pool(10) as p:
            for (i, j), c, t in p.imap_unordered(job, [(i, j) for i in range(W // S) for j in range(H // S)]): C[j * S // 2:(j + 1) * S // 2, i * S // 2:(i + 1) * S // 2] = c; A += t
        A.sort(); np.array([[round(x * 4), round(z * 4), round(r * 100), k] for x, z, r, k in A], np.int16).tofile(G + '/crowns.i16'); C.tofile(G + '/crown2.u8'); r = np.array([q[2] for q in A]); print('корони', len(A), 'вид', np.bincount([q[3] for q in A]), 'радиус', np.percentile(r, [5, 25, 50, 75, 95]).round(1), 'покритие', (C > 127).mean().round(3))
