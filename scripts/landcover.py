# Какво има на земята, по въздушната снимка (клетка 1 м): 0 не се вижда (корона, сянка), 1 плочи/бетон, 2 суха трева, 3 зелена трева, 4 пръст, 5 червени плочи, 6 сив асфалт.
# Скритото се допълва в scripts/ground.mjs от най-близкото видимо. -> data/raw/gov/land1.u8 | python -X utf8 scripts/landcover.py
import sys, numpy as np; from multiprocessing import Pool; from scipy import ndimage as nd
sys.path.insert(0, 'scripts'); from crowns import ortho, crowns, I, W, H, G
S, P = 256, 24
def land(x0, z0, w, h):
    m, _ = crowns(x0, z0, w, h); a = ortho(x0, z0, w, h, 2).astype(np.float32); a = np.stack([nd.uniform_filter(a[..., c], 3) for c in range(3)], -1); R, Gr, B = a[..., 0], a[..., 1], a[..., 2]; L = a.mean(-1); ex = 2 * Gr - R - B; w_ = R - B
    c = np.ones(L.shape, np.uint8); c[(np.abs(w_) < 9) & (ex < 4.5) & (L < 172)] = 6; c[(L < 163) & (ex > 3.4) | (L < 178) & (w_ > 7.5) & (ex > 1) | (ex > 9) & (L < 172)] = 2; c[(ex > 15) & (w_ < 3)] = 3; c[(w_ > 17) & (ex > -7)] = 4; c[(ex < -10) & (w_ > 9) & (L > 118) & (L < 188)] = 5
    dark = (L < 88) | (B - R > 15) & (ex < 9); c[nd.binary_dilation(m, iterations=2) | nd.binary_dilation(dark, iterations=1)] = 0
    q = np.stack([(c == v).reshape(h, 2, w, 2).sum((1, 3)) for v in range(7)], -1).astype(np.float32); q = np.stack([nd.uniform_filter(q[..., v], 3) for v in range(7)], -1); q[..., 0] *= .75; o = q.argmax(-1).astype(np.uint8); g = o == 6; o[g & ~nd.binary_dilation(nd.binary_erosion(g, iterations=2), iterations=3)] = 0; r = o == 5; lab, n = nd.label(r); sz = np.bincount(lab.ravel()); o[r & (sz < 25)[lab]] = 1; return o
def job(ij): return ij, land(I['ox'] + ij[0] * S - P, I['oz'] + ij[1] * S - P, S + 2 * P, S + 2 * P)[P:-P, P:-P]
if __name__ == '__main__':
    C = np.zeros((H, W), np.uint8)
    with Pool(10) as p:
        for (i, j), c in p.imap_unordered(job, [(i, j) for i in range(W // S) for j in range(H // S)]): C[j * S:(j + 1) * S, i * S:(i + 1) * S] = c
    C.tofile(G + '/land1.u8'); print('дял по вид', (np.bincount(C.ravel(), minlength=7) / C.size).round(3))
