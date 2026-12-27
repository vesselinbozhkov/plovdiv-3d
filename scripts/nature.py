# Скала и вода по въздушната снимка (клетка 1 м) -> data/raw/gov/rock1.u8 (0..255), water1.u8 (0 суша, 1 вода, 2 плитко, водорасли, чакъл)
# python -X utf8 scripts/nature.py            целият град
# python -X utf8 scripts/nature.py OUT.jpg x,z ...   оглед
import sys, os, numpy as np; from multiprocessing import Pool; from scipy import ndimage as nd
sys.path.insert(0, 'scripts'); from crowns import ortho, mask, I, W, H, G
S, P = 256, 32
def feat(a):
    a = a.astype(np.float32); g = a.mean(-1); s = np.stack([nd.gaussian_filter(a[..., c], 1.6) for c in range(3)], -1); sd = lambda n: np.sqrt(np.maximum(0, nd.uniform_filter(g * g, n) - nd.uniform_filter(g, n) ** 2))
    return np.stack([s.mean(-1), s[..., 0] - s[..., 1], s[..., 2] - s[..., 1], nd.gaussian_filter(sd(5), 2), nd.gaussian_filter(sd(15), 2), nd.gaussian_filter(g, 6)], -1)
# места, разпознати на око: [клас, x0, z0, x1, z1]; 1 вода, 2 плитко/водорасли, 3 дървета и храсти, 4 светла суша
TRAIN = [(1, -388, -760, -304, -747), (1, -498, -757, -482, -746), (1, -350, -690, -330, -683), (1, -590, -746, -512, -732), (1, -640, -670, -596, -656), (1, -570, -666, -545, -654), (2, -475, -657, -450, -648), (2, -565, -647, -515, -639), (2, -470, -755, -462, -748), (2, -415, -785, -395, -770), (3, -398, -733, -334, -705), (3, -462, -728, -442, -690), (3, -358, -812, -304, -798), (3, -384, -665, -315, -655), (3, -640, -728, -520, -692), (3, -652, -636, -578, -625), (4, -380, -640, -310, -625), (4, -440, -790, -434, -760)]
_m = None
def model():
    global _m
    if _m is None:
        X, y = [], []
        for c, x0, z0, x1, z1 in TRAIN: f = feat(ortho(x0 - 8, z0 - 8, int(x1 - x0) + 16, int(z1 - z0) + 16, 2))[16:-16, 16:-16].reshape(-1, 6); X.append(f); y.append(np.full(len(f), c))
        X = np.concatenate(X); y = np.concatenate(y); _m = [(c, X[y == c].mean(0), np.linalg.inv(np.cov(X[y == c].T) + np.eye(6) * 6), np.linalg.slogdet(np.cov(X[y == c].T) + np.eye(6) * 6)[1]) for c in (1, 2, 3, 4)]
    return _m
def nature(x0, z0, w, h):
    m = mask(x0, z0, w, h)[0]; a = ortho(x0, z0, w, h, 2); s = np.stack([nd.gaussian_filter(a[..., c].astype(np.float32), .7) for c in range(3)], -1); R, Gr, B = s[..., 0], s[..., 1], s[..., 2]; L = s.mean(-1); ex = 2 * Gr - R - B
    # сиенитът е по-светъл от околното и почти без цвят; пръстта е по-жълта, тревата по-зелена
    lo = nd.gaussian_filter(L, 14); rk = (L > 118) & (L > lo + 9) & (R - B < 15) & (R - B > -16) & (ex < 6) & (ex > -14) & ~m; lab, n = nd.label(rk)
    if n: sz = np.bincount(lab.ravel()); rk &= (sz >= 6)[lab]
    rock = nd.gaussian_filter(rk.astype(np.float32), 1.) * 1.5
    F = feat(a); D = np.stack([-.5 * np.einsum('...i,ij,...j', F - mu, ic, F - mu) - .5 * ld for _, mu, ic, ld in model()], -1); D = np.stack([nd.gaussian_filter(D[..., k], 1.5) for k in range(4)], -1); c = D.argmax(-1); q = lambda v: v.astype(np.float32).reshape(h, 2, w, 2).mean((1, 3))
    return (np.minimum(1, q(rock)) * 255).astype(np.uint8), np.where(q(c == 0) > .5, 1, np.where(q(c == 1) >= .5, 2, 0)).astype(np.uint8)
near = lambda x, z: z < 128 or x < -2300 and z < 1400 or (-2300 < x < 800 and z < 1900)
def job(ij):
    r, w = nature(I['ox'] + ij[0] * S - P, I['oz'] + ij[1] * S - P, S + 2 * P, S + 2 * P); return ij, r[P:-P, P:-P], w[P:-P, P:-P]
if __name__ == '__main__':
    if len(sys.argv) > 2:
        from PIL import Image; rows = []
        for q in sys.argv[2:]:
            x, z = map(float, q.split(',')); r, w = nature(x - 100, z - 100, 200, 200); o = ortho(x - 100, z - 100, 200, 200, 3); k = lambda v: np.kron(v, np.ones((3, 3), np.uint8)); c = o.copy(); c[k(r) > 110] = (255, 60, 60); c[k(w) == 1] = (0, 120, 255); c[k(w) == 2] = (0, 230, 230); rows.append(np.concatenate([o, c], 1))
        Image.fromarray(np.concatenate(rows, 0)).save(sys.argv[1], quality=86)
    else:
        A, C = np.zeros((H, W), np.uint8), np.zeros((H, W), np.uint8)
        with Pool(10) as p:
            for (i, j), r, w in p.imap_unordered(job, [(i, j) for i in range(W // S) for j in range(H // S) if near(I['ox'] + (i + .5) * S, I['oz'] + (j + .5) * S)]): A[j * S:(j + 1) * S, i * S:(i + 1) * S] = r; C[j * S:(j + 1) * S, i * S:(i + 1) * S] = w
        A.tofile(G + '/rock1.u8'); C.tofile(G + '/water1.u8'); print('скала', (A > 127).mean().round(4), 'вода', (C == 1).mean().round(4))
