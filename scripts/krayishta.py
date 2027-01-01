"""Земята по краищата на града: ниви, трева и храсти, които са излезли като асфалт, бетон или плочи.

python scripts/krayishta.py find   по въздушната снимка (data/raw/gov/rgb1.u8 от scripts/ortho.py) -> data/krayishta.png
python scripts/krayishta.py        нанася data/krayishta.png върху public/data/ground; пуска се след всяко scripts/build.mjs

Пипа само извън първия обхват на модела, на поне 5 m от платно и 10 m от сграда. Иска numpy, pillow и scipy (само за find).
Истинският асфалт на снимката е по-светъл и синкав, бетонът е почти бял; почвата е по-тъмна и кафеникава или неутрална.
"""
import glob, gzip, json, os, sys
import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
I = json.load(open('public/data/index.json')); OX, OZ = I['ox'], I['oz']; NX, NZ = (I['w'] - 1) * I['cell'] // 256, (I['h'] - 1) * I['cell'] // 256; W, H = NX * 256, NZ * 256; N = 258
OUT = 'data/krayishta.png'
#: места, които само приличат на почва: тъмни покриви без очертание
KEEP = [(-4410, -1070, -4325, -1030)]


def read(f):
    a = np.frombuffer(gzip.decompress(open(f, 'rb').read()), np.uint8).copy(); return a[:N * N].reshape(N, N), a[N * N:2 * N * N].reshape(N, N), a[2 * N * N:].reshape(N, N)


def ground():
    C = np.zeros((H, W), np.uint8); D = np.zeros((H, W), np.float32)
    for i in range(NX):
        for j in range(NZ): c, s, _ = read(f'public/data/ground/{i}_{j}.dat'); C[j * 256:j * 256 + 256, i * 256:i * 256 + 256] = c[1:257, 1:257]; D[j * 256:j * 256 + 256, i * 256:i * 256 + 256] = (np.cumsum(s, 1, dtype=np.uint8).astype(np.int8) / 20)[1:257, 1:257]
    return C, D


def find():
    from scipy import ndimage as nd
    C, D = ground(); A = np.fromfile('data/raw/gov/rgb1.u8', np.uint8).reshape(H, W, 3).astype(np.float32); have = A.any(2); r, g, b = (nd.uniform_filter(A[..., k], 7) for k in range(3)); l = (r + g + b) / 3; ex = 2 * g - r - b
    soil = have & (l < 153) & ((r - b > -4) | (ex > 6) | (l < 132)); frac = nd.uniform_filter(soil.astype(np.float32), 15)
    B = np.zeros((H // 2, W // 2), bool)  # сградите от картата, 2 m на точка
    for f in glob.glob('public/data/map/*.png'): i, j = map(int, os.path.basename(f)[:-4].split('_')); m = np.asarray(Image.open(f).convert('RGB')).astype(int); q = abs(m - [176, 148, 128]).sum(2) < 40; h, w = min(q.shape[0], H // 2 - j * 512), min(q.shape[1], W // 2 - i * 512); B[j * 512:j * 512 + h, i * 512:i * 512 + w] = q[:h, :w]
    far = np.repeat(np.repeat(nd.distance_transform_edt(~B) > 5, 2, 0), 2, 1); X = np.arange(W)[None] + OX; Z = np.arange(H)[:, None] + OZ
    may = ((X < -3456) | (X >= 3456) | (Z < -2432) | (Z >= 3456)) & np.isin(C, [1, 2, 6]) & (D > 5) & far
    for x0, z0, x1, z1 in KEEP: may[z0 - OZ:z1 - OZ, x0 - OX:x1 - OX] = False
    M = nd.binary_opening(nd.binary_closing(may & have & (frac > .7), iterations=3) & may, iterations=3); L, n = nd.label(M); k = np.zeros(n + 1, bool); k[1:] = nd.sum(M, L, range(1, n + 1)) >= 350; M = k[L]
    rest = may & ~M; L, n = nd.label(rest); a = nd.sum(rest, L, range(1, n + 1)); near = np.zeros(n + 1, bool); near[np.unique(L[nd.binary_dilation(M, iterations=4) & rest])] = True; near[0] = False; near[1:] &= a < 300; M |= near[L]  # дребните останки вътре в нивата
    o = np.where(M, np.where(nd.uniform_filter(ex, 9) > 7, 2, 1), 0).astype(np.uint8); im = Image.fromarray(o, 'P'); im.putpalette([0, 0, 0, 150, 120, 80, 90, 150, 70]); im.save(OUT, optimize=True); print('намерени', round(M.sum() / 1e4, 1), 'ха')


def apply():
    P = np.pad(np.asarray(Image.open(OUT)), 1); n = t = 0
    for i in range(NX):
        for j in range(NZ):
            p = P[j * 256:j * 256 + N, i * 256:i * 256 + N]
            if not p.any(): continue
            f = f'public/data/ground/{i}_{j}.dat'; c, s, fl = read(f); m = p > 0; v = np.where(p == 2, 3, 0); ch = m & (c != v)
            if not ch.any(): continue
            c[m] = v[m]; fl[m] &= 0b11100111  # без разновидност на бетона
            open(f, 'wb').write(gzip.compress(c.tobytes() + s.tobytes() + fl.tobytes(), 9, mtime=0)); t += 1; n += int(ch[1:257, 1:257].sum())
    print('поправени', round(n / 1e4, 1), 'ха в', t, 'плочки')


if __name__ == '__main__': find() if sys.argv[1:] == ['find'] else apply()
