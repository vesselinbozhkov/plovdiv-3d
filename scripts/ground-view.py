# Оглед: въздушна снимка с ръба на платното от модела до картата на настилките. python -X utf8 scripts/ground-view.py OUT.jpg РАЗМЕР x,z [x,z ...]
import sys, gzip, json, numpy as np; from PIL import Image
sys.path.insert(0, 'scripts'); I = json.load(open('public/data/index.json')); W, H = (I['w'] - 1) * 2, (I['h'] - 1) * 2; N = 258
P = np.array([[150,130,95],[95,95,100],[205,200,185],[70,130,45],[140,125,110],[200,175,120],[170,170,165],[255,255,255]], np.uint8)
rgb = np.memmap('data/raw/gov/rgb1.u8', np.uint8, 'r').reshape(H, W, 3)
def tile(i, j):
    A = np.frombuffer(gzip.open(f'public/data/ground/{i}_{j}.dat').read(), np.uint8).reshape(3, N, N); return A[0], np.cumsum(A[1], 1).astype(np.uint8).astype(np.int8), A[2]
out, S = sys.argv[1], int(sys.argv[2]); rows = []
for a in sys.argv[3:]:
    x, z = map(float, a.split(',')); u, v = int(x - I['ox'] - S / 2), int(z - I['oz'] - S / 2); C = np.zeros((S, S), int); D = np.zeros((S, S), int); F = np.zeros((S, S), int)
    for j in range(v // 256, (v + S) // 256 + 1):
        for i in range(u // 256, (u + S) // 256 + 1):
            c, s, f = tile(i, j); a0, b0 = max(u, i * 256), max(v, j * 256); a1, b1 = min(u + S, i * 256 + 256), min(v + S, j * 256 + 256)
            if a1 > a0 and b1 > b0: q = np.s_[b0 - v:b1 - v, a0 - u:a1 - u]; t = np.s_[b0 - j * 256 + 1:b1 - j * 256 + 1, a0 - i * 256 + 1:a1 - i * 256 + 1]; C[q] = c[t]; D[q] = s[t]; F[q] = f[t]
    im = np.array(rgb[v:v + S, u:u + S]); k = max(1, round(800 / S)); im = np.repeat(np.repeat(im, k, 0), k, 1); d = np.array(Image.fromarray(D.astype(np.float32)).resize((S * k, S * k), Image.BILINEAR)); e = (d < 0) & ((np.roll(d, 1, 0) >= 0) | (np.roll(d, 1, 1) >= 0) | (np.roll(d, -1, 0) >= 0) | (np.roll(d, -1, 1) >= 0)); im[e] = [255, 40, 40]
    m = P[C]; m = np.repeat(np.repeat(m, k, 0), k, 1); m[d < 0] = [45, 45, 52]; rows.append(np.concatenate([im, m], 1))
Image.fromarray(np.concatenate(rows, 0)).save(out, quality=88)
