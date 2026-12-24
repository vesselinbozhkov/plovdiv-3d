// Релеф: Terrarium z14 -> мрежа 4 м в локални метри, изглаждане в равното, корекция на върховете.
import fs from 'node:fs'; import { PNG } from 'pngjs'; import { BBOX_C, project, unproject } from './geo.mjs';
const Z = 14, N = 2 ** Z, cache = new Map();
function px(X, Y) { const tx = X >> 8, ty = Y >> 8, k = tx + '_' + ty; let t = cache.get(k); if (!t) { t = PNG.sync.read(fs.readFileSync(`data/raw/t_${k}.png`)); cache.set(k, t); } const i = ((Y & 255) * 256 + (X & 255)) * 4, d = t.data; return d[i] * 256 + d[i + 1] + d[i + 2] / 256 - 32768; }
const cub = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
function dem(lat, lon) {
  const X = (lon + 180) / 360 * N * 256 - .5, Y = (1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * N * 256 - .5, x = Math.floor(X), y = Math.floor(Y), r = [];
  for (let j = -1; j < 3; j++) r.push(cub(px(x - 1, y + j), px(x, y + j), px(x + 1, y + j), px(x + 2, y + j), X - x));
  return cub(...r, Y - y);
}
function blur(src, w, h, s) {
  const R = Math.ceil(s * 2.5), k = []; let sum = 0; for (let i = -R; i <= R; i++) { const v = Math.exp(-i * i / (2 * s * s)); k.push(v); sum += v; }
  const pass = (a, dx, dy) => { const o = new Float32Array(a.length); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { let v = 0; for (let i = -R; i <= R; i++) { const X = Math.min(w - 1, Math.max(0, x + i * dx)), Y = Math.min(h - 1, Math.max(0, y + i * dy)); v += a[Y * w + X] * k[i + R]; } o[y * w + x] = v / sum; } return o; };
  return pass(pass(src, 1, 0), 0, 1);
}
// [име, lat, lon, височина, радиус, източник]
export const PEAKS = [
  ['Сахат тепе', 42.1453005, 24.7471585, 210.7, 75, 'OSM ele'],
  ['Младежки хълм', 42.1369292, 24.731963, 284, 130, 'OSM ele'],
  ['Небет тепе', 42.15135, 24.7527, 203, 70, 'обща справка, непроверена'],
  ['Бунарджик', 42.14385, 24.7378, 265, 110, 'обща справка, непроверена'],
];
export const CELL = 4, MARGIN = 520;
export function buildTerrain() {
  const [x0, z1] = project(BBOX_C[0], BBOX_C[1]), [x1, z0] = project(BBOX_C[2], BBOX_C[3]);
  const ox = Math.floor((x0 - MARGIN) / 256) * 256, oz = Math.floor((z0 - MARGIN) / 256) * 256;
  const w = Math.ceil((x1 + MARGIN - ox) / 256) * 256 / CELL + 1, h = Math.ceil((z1 + MARGIN - oz) / 256) * 256 / CELL + 1;
  const raw = new Float32Array(w * h);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) raw[j * w + i] = dem(...unproject(ox + i * CELL, oz + j * CELL));
  const fine = blur(raw, w, h, 1.8), smooth = blur(raw, w, h, 11), g = new Float32Array(w * h);
  // локален релеф: колко стърчи теренът над широкото си обкръжение
  const m = new Float32Array(w * h);
  for (let j = 1; j < h - 1; j++) for (let i = 1; i < w - 1; i++) { const k = j * w + i, sl = Math.hypot(smooth[k + 1] - smooth[k - 1], smooth[k + w] - smooth[k - w]) / (2 * CELL); m[k] = Math.min(1, Math.max(0, (sl - .035) / .06)); }
  const mb = blur(m, w, h, 5); for (let k = 0; k < g.length; k++) g[k] = smooth[k] + (fine[k] - smooth[k]) * Math.min(1, mb[k] * 1.4);
  const T = { ox, oz, w, h, cell: CELL, g, report: [] };
  T.at = (x, z) => { const u = Math.min(w - 1.001, Math.max(0, (x - ox) / CELL)), v = Math.min(h - 1.001, Math.max(0, (z - oz) / CELL)), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * w + i; return a + b <= 1 ? g[k] + (g[k + 1] - g[k]) * a + (g[k + w] - g[k]) * b : g[k + w + 1] + (g[k + w] - g[k + w + 1]) * (1 - a) + (g[k + 1] - g[k + w + 1]) * (1 - b); };
  for (const [name, la, lo, ele, R, src] of PEAKS) {
    let [px, pz] = project(la, lo), best = -1e9, bx = px, bz = pz; for (let dx = -48; dx <= 48; dx += 8) for (let dz = -48; dz <= 48; dz += 8) { const q = T.at(px + dx, pz + dz); if (q > best) { best = q; bx = px + dx; bz = pz + dz; } }
    const d = ele - best; T.report.push({ name, dem: +best.toFixed(1), target: ele, src });
    if (Math.abs(d) < .3) continue;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const r = Math.hypot(ox + i * CELL - bx, oz + j * CELL - bz) / R; if (r < 2) g[j * w + i] += d * Math.exp(-r * r * 1.8) * (r > 1.5 ? (2 - r) * 2 : 1); }
  }
  return T;
}
