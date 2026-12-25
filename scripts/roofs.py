# Покриви и височини на сградите от въздушната снимка 2024 -> data/roofs.json: {id: [вид, материал, цвят, височина до стрехата или null]}
# вид 0 плосък, 1 четирискатен, 2 двускатен; материал t керемиди, m ламарина, f мембрана или битум.
# Скатът се познава по светлината: страната към слънцето е по-светла и границата е по билото. Височината е от дължината на сянката.
# python -X utf8 scripts/roofs.py      (след build.mjs; чете очертанията от public/data)
import json, os, struct, sys, numpy as np; from multiprocessing import Pool; from PIL import Image, ImageDraw; from scipy import ndimage as nd
sys.path.insert(0, 'scripts'); from crowns import ortho, I, W, H, G
OX, OZ, AZ, COT = I['ox'], I['oz'], 292, .76  # посока на сянката и дължината ѝ за 1 м височина; проверени по 1100 блока и по сградите с height в OSM
SUN = np.array([-np.sin(np.radians(AZ)), np.cos(np.radians(AZ))])
def load():
    out = []
    for i, j in [t[:2] for t in I['tiles']]:
        b = open(f'public/data/tiles/{i}_{j}.bin', 'rb').read(); n = struct.unpack('<I', b[:4])[0]; J = json.loads(b[4:4 + n]); d = np.frombuffer(b[4 + n:], '<i4'); o = 0; X, Z = OX + i * 256 + 128, OZ + j * 256 + 128
        for q in J['b']:
            R = []
            for k in q['n']: R.append(d[o:o + 2 * k].reshape(-1, 2) / 50 + [X, Z]); o += 2 * k
            o += q['k'] * 3
            for p in q.get('ps', []): o += p['n'] * 2
            out.append((q['i'], R, q['lv'], q['a'], 1 if q.get('open') else 0))
    return out
B = load()
def occupancy():
    im = Image.new('I', (W, H), 0); d = ImageDraw.Draw(im)
    for k, b in enumerate(B):
        if not b[4]: d.polygon([tuple(p) for p in b[1][0] - [OX, OZ]], fill=k + 1)
    return np.asarray(im)
def shadow(b, occ, L, veg):
    a = np.radians(AZ); dx, dz = np.sin(a), -np.cos(a); t = np.arange(1, 75, .5); o = []; r = b[1][0]
    for k in range(len(r)):
        p, q = r[k], r[(k + 1) % len(r)]; l = np.hypot(*(q - p))
        if l < 3 or ((q[1] - p[1]) * dx - (q[0] - p[0]) * dz) / l < .35: continue
        for s in np.arange(1.2, l - 1, 1.):
            x, z = p + (q - p) * s / l; u = np.floor(x + dx * t - OX).astype(int); v = np.floor(z + dz * t - OZ).astype(int)
            if u.min() < 0 or v.min() < 0 or u.max() >= W or v.max() >= H: continue
            c = L[v, u]; lit = c > 118; run = lit[:-3] & lit[1:-2] & lit[2:-1] & lit[3:]; e = int(np.argmax(run)) if run.any() else -1
            if e < 3 or (occ[v, u][:e + 3] > 0).any(): continue
            g = veg[v, u] > 90
            if g[max(0, e - 4):e + 4].any() or g[:e].mean() > .25 or (c[:e] < 100).mean() < .8: continue
            o.append(t[e])
    return round(float(np.median(o)) / COT, 1) if len(o) >= 8 and np.subtract(*np.percentile(o, [75, 25])) < 2.6 else None
def clear(c): return np.clip((np.asarray(c, float) - [15, 32, 50]) * [1.06, 1.14, 1.24], 6, 245)  # без синкавата мъгла на снимката
def lean(r, lv):  # високите сгради са наклонени на снимката, а кадастърът е изместен до няколко метра: покривът се намира по ръбовете си
    m = min(9, 3 + 1.4 * lv); lo, hi = r.min(0) - m - 2, r.max(0) + m + 2; w, h = np.ceil(hi - lo).astype(int); a = ortho(lo[0], lo[1], int(w), int(h), 2).astype(np.float32); a = nd.gaussian_filter(a, (1, 1, 0)); g = sum(np.hypot(nd.sobel(a[..., c], 0), nd.sobel(a[..., c], 1)) for c in range(3)); g = np.minimum(g, 260); q = np.roll(r, -1, 0); n = np.maximum(1, np.hypot(*(q - r).T).astype(int) * 2); P = np.concatenate([p + (e - p) * (np.arange(k) + .5)[:, None] / k for p, e, k in zip(r, q, n)]); best = (-1, 0, 0)
    for dx in np.arange(-m, m + .1, .5):
        for dz in np.arange(-m, m + .1, .5):
            if np.hypot(dx, dz) > m: continue
            u = ((P + [dx, dz] - lo) * 2).astype(int); v = g[u[:, 1], u[:, 0]].mean() * (1 - .02 * np.hypot(dx, dz))
            if v > best[0]: best = (v, dx, dz)
    u = ((P + best[1:] - lo) * 2).astype(int); im = Image.new('L', a.shape[1::-1]); ImageDraw.Draw(im).polygon([tuple(p) for p in (r + best[1:] - lo) * 2], fill=1); M = np.asarray(im) > 0; In = nd.binary_erosion(M, iterations=2); Ou = nd.binary_dilation(M, iterations=6) & ~nd.binary_dilation(M, iterations=2); Ou = Ou if Ou.any() else ~M; e = float((g[u[:, 1], u[:, 0]] > 70).mean()); gi = float(np.median(g[In])) if In.any() else 0; c = float(np.abs(np.median(a[In], 0) - np.median(a[Ou], 0)).sum()) if In.any() else 99
    return np.array(best[1:]), (round(e, 2), round(gi), round(c), round(float(best[0])))
def one(b, dbg=False):
    if b[3] < 10 or (b[1][0].max(0) - b[1][0].min(0)).max() > 420: return None
    sh, ex = lean(b[1][0], b[2]) if b[3] > 30 else (np.zeros(2), (1, 0, 99, 99)); b = (b[0], [q + sh for q in b[1]], *b[2:]); r = b[1][0]; lo, hi = r.min(0) - 2, r.max(0) + 2; w, h = np.ceil(hi - lo).astype(int)
    if max(w, h) > 420 or b[3] < 10: return None
    k = 4 if max(w, h) < 90 else 2; a = ortho(lo[0], lo[1], int(w), int(h), k).astype(np.float32); m = Image.new('L', (w * k, h * k)); d = ImageDraw.Draw(m); d.polygon([tuple(p) for p in (r - lo) * k], fill=1)
    for q in b[1][1:]: d.polygon([tuple(p) for p in (q - lo) * k], fill=0)
    M = np.asarray(m) > 0; L = a.mean(-1); gr = (2 * a[..., 1] - a[..., 0] - a[..., 2]) / (a.sum(-1) + 1); ok = M & (L > 78) & ~((gr > .02) & (L < 135))
    if ok.sum() < max(40, M.sum() * .22): return [0, '', None]
    yy, xx = np.nonzero(ok); C = a[yy, xx]; X = np.stack([xx / k + lo[0], yy / k + lo[1]], -1); l = L[yy, xx]
    c0 = np.median(C, 0); cl = clear(c0)
    # главна ос: най-дългата посока на стените
    e = np.roll(r, -1, 0) - r; n = np.hypot(e[:, 0], e[:, 1]); an = np.arctan2(e[:, 1], e[:, 0]); best = None; base = np.angle((n * np.exp(4j * an)).sum()) / 4
    for th in (base, base + np.pi / 2):
        u = np.array([np.cos(th), np.sin(th)]); v = np.array([-u[1], u[0]]); s = X @ v; t = X @ u; s0, s1 = np.percentile(s, [1, 99]); t0, t1 = np.percentile(t, [1, 99]); wd, ln = s1 - s0, t1 - t0
        if wd < 3.5 or ln < wd * .8: continue
        fs = (s - s0) / wd; ft = (t - t0); core = (ft > .28 * wd) & (ft < ln - .28 * wd) if ln > wd * 1.05 else np.abs(ft - ln / 2) < ln * .22; core &= (fs > .06) & (fs < .94)
        if core.sum() < 30: continue
        y = np.log(np.maximum(l[core], 20)); f = fs[core]; y = np.clip(y, *np.percentile(y, [4, 96])); tot = y.var() + 1e-5
        for sp in np.arange(.34, .67, .04):
            A, D = y[f < sp], y[f >= sp]
            if min(len(A), len(D)) < 12: continue
            df = D.mean() - A.mean(); r2 = (len(A) * (A.mean() - y.mean()) ** 2 + len(D) * (D.mean() - y.mean()) ** 2) / len(y) / tot; sg = np.sign(df) * np.sign(v @ SUN)
            # вътре в скатовете светлината е равна: иначе е петно или сянка, а не било
            q = min(1, abs(df) / .1); z = r2 * q * (1 if sg > 0 else 0) * (1.1 if ln > wd * 1.25 else 1)
            if best is None or z > best[0]: best = (z, abs(df), r2, sp, u, v, s0, wd, t0, ln, df)
    # четирискатен модел за всяка форма: всяка точка принадлежи на ската към най-близката стена
    q = np.linspace(0, len(X) - 1, min(len(X), 2500)).astype(int); P_, y = X[q], np.log(np.maximum(l[q], 20)); y = np.clip(y, *np.percentile(y, [4, 96])); E2 = np.roll(r, -1, 0); D2 = np.full(len(q), 1e9); pr = np.zeros(len(q))
    for p0, p1 in zip(r, E2):
        ev = p1 - p0; le = np.hypot(*ev)
        if le < 1: continue
        tt = np.clip(((P_ - p0) @ ev) / le ** 2, 0, 1); dd = np.hypot(*(P_ - p0 - tt[:, None] * ev).T); i_ = dd < D2 - 1e-6; D2[i_] = dd[i_]; pr[i_] = np.array([ev[1], -ev[0]]) @ SUN / le
    hz = ha = 0
    if pr.std() > .05: sl, _ = np.polyfit(pr, y, 1); cr = np.corrcoef(pr, y)[0, 1]; ha = 2 * sl * .7; hz = cr ** 2 * min(1, max(0, ha) / .1)
    red = cl[0] - cl[2] > 26 and cl[0] > cl[1] * 1.14; mauve = not red and cl[0] > cl[1] * 1.125 and cl.mean() < 178 and b[2] < 7
    if dbg: print(b[0][:14], b[2], round(b[3]), 'РЪБ', ex, 'цвят', cl.round(), [round(float(q), 3) for q in (best or (0, 0, 0, 0))[:4]], 'шатра', round(float(hz), 3), round(float(ha), 3))
    blk = b[2] >= 5 or len(r) > 12; warm = cl[0] > cl[2] * 1.12 and b[2] < 7
    gz, ga = (best[0], best[1]) if best else (0, 0); pit = gz > (.45 if blk else .28 if warm or b[2] < 3 else .3) and ga > .055 or hz > (.3 if blk else .16 if warm else .3) and ha > .05; kind = 0
    if pit or red or mauve:
        kind = 1
        if best:
            z, ad, r2, sp, u, v, s0, wd, t0, ln, df = best; s = (X @ v - s0) / wd; t = X @ u - t0; e2 = []
            for end in (t < .13 * wd, t > ln - .13 * wd):
                q = end & (s > .15) & (s < .85); A, D = l[q & (s < sp)], l[q & (s >= sp)]
                if min(len(A), len(D)) > 5: e2.append((np.log(np.median(D)) - np.log(np.median(A))) / (df or 1))
            if e2 and np.mean(e2) > .55 and ln > wd * .95: kind = 2
    mat = 't' if red and not (cl[0] > cl[1] * 1.9) else 't' if mauve and (b[2] > 1 or b[3] < 180) else 'm' if kind else 'f'
    if kind == 0 and red: mat = 'f'
    # цветът е от по-светлия скат, за да не влиза сянката
    c = np.median(C[l > np.percentile(l, 35)], 0); return [kind, mat, '#%02x%02x%02x' % tuple(int(v) for v in clear(c))]
if __name__ == '__main__':
    with Pool(8) as p: R = p.map(one, B, 200)
    rgb = np.memmap(G + '/rgb1.u8', np.uint8, 'r').reshape(H, W, 3); veg = np.asarray(np.memmap(G + '/veg1.u8', np.uint8, 'r').reshape(H, W)); L = np.asarray(rgb).astype(np.float32).mean(-1); occ = occupancy(); out = {}; n = 0
    for b, r in zip(B, R):
        h = shadow(b, occ, L, veg) if b[3] > 90 and not b[4] and '#' not in b[0] else None; n += h is not None
        if r and (r[2] or h): out[b[0]] = [r[0], r[1], r[2], h]
    json.dump(out, open('data/roofs.json', 'w'), separators=(',', ':')); print('покриви', len(out), 'плоски', sum(v[0] == 0 for v in out.values()), 'четирискатни', sum(v[0] == 1 for v in out.values()), 'двускатни', sum(v[0] == 2 for v in out.values()), 'височини по сянка', n)
