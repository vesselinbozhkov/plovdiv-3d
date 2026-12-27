# Въздушните снимки -> местни растери: цвят 1 м (RGB) и зеленина 0..255 на 1 м. Пътят на местната мрежа е от public/data/index.json.
import json, glob, os, sys, math
import numpy as np
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
G = 'data/raw/gov'; I = json.load(open('data/extent.json')); M = json.load(open(G + '/ortho.json'))
T = np.array(json.load(open(G + '/grid.json'))); B = lambda x, z: [x * 0 + 1, x / 1e3, z / 1e3, x * x / 1e6, x * z / 1e6, z * z / 1e6, x ** 3 / 1e9, x * x * z / 1e9, x * z * z / 1e9, z ** 3 / 1e9]
Q = np.stack(B(T[:, 0], T[:, 1]), 1); CE = np.linalg.lstsq(Q, T[:, 2], rcond=None)[0]; CN = np.linalg.lstsq(Q, T[:, 3], rcond=None)[0]; print('грешка на преобразуването, м', np.abs(Q @ CE - T[:, 2]).max().round(3), np.abs(Q @ CN - T[:, 3]).max().round(3))
W, H = (I['w'] - 1) * I['cell'], (I['h'] - 1) * I['cell']; S, K = M['s'], 2; nx, ny = (M['e1'] - M['e0']) // S, (M['n1'] - M['n0']) // S; mos = np.zeros((ny * S * K, nx * S * K, 3), np.uint8); miss = 0
def one(ij):
    i, j = ij; f = f"{G}/ortho/{M['e0'] + i * S}_{M['n0'] + j * S}.jpg"
    if not os.path.exists(f): return 1
    mos[(ny - 1 - j) * S * K:(ny - j) * S * K, i * S * K:(i + 1) * S * K] = np.asarray(Image.open(f).convert('RGB').resize((S * K, S * K), Image.BOX)); return 0
with ThreadPoolExecutor(6) as ex: miss = sum(ex.map(one, [(i, j) for i in range(nx) for j in range(ny)]))
print('липсващи парчета', miss, mos.shape)
# местни метри -> UTM: полином от трета степен
out = np.zeros((H, W, 3), np.uint8); x = I['ox'] + np.arange(W) + .5 + .5
for r in range(0, H, 256):
    z = I['oz'] + np.arange(r, min(H, r + 256)) + .5 + .85; X, Z = np.meshgrid(x, z); b = B(X, Z); E = sum(k * v for k, v in zip(CE, b)); N = sum(k * v for k, v in zip(CN, b))
    u = np.clip(((E - M['e0']) * K).astype(np.int32), 0, mos.shape[1] - 2); v = np.clip(((M['n1'] - N) * K).astype(np.int32), 0, mos.shape[0] - 2)
    out[r:r + len(z)] = (mos[v, u].astype(np.uint16) + mos[v + 1, u] + mos[v, u + 1] + mos[v + 1, u + 1]) // 4
f = out.astype(np.float32); s = f.sum(2) + 1; exg = (2 * f[..., 1] - f[..., 0] - f[..., 2]) / s
print('зеленина, процентили', np.percentile(exg[::8, ::8], [5, 25, 50, 75, 95]).round(3))
out.tofile(G + '/rgb1.u8'); np.clip((exg + .05) / .25 * 255, 0, 255).astype(np.uint8).tofile(G + '/veg1.u8'); Image.fromarray(out[::4, ::4]).save(G + '/rgb4.jpg', quality=88)
Image.fromarray(out[:H // 8 * 8, :W // 8 * 8].reshape(H // 8, 8, W // 8, 8, 3).mean((1, 3)).astype(np.uint8)).save('public/data/dalech.jpg', quality=80) # цветът на далечната земя в играта, 8 м на точка
