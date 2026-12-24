// Четене на държавните растери в местни метри: at(x, z) с плавна интерполация.
import fs from 'node:fs'; import { toUTM } from './geo.mjs';
const cub = (a, b, c, d, t) => b + .5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
export function loadGrid(name) {
  const m = JSON.parse(fs.readFileSync(`data/raw/gov/${name}.json`)), b = fs.readFileSync(`data/raw/gov/${name}.f32`), g = new Float32Array(b.buffer, b.byteOffset, b.length / 4).slice(), { w, h, d } = m;
  const px = (i, j) => g[Math.min(h - 1, Math.max(0, j)) * w + Math.min(w - 1, Math.max(0, i))];
  // m.e, m.n: центърът на първата клетка („Grid to world“ на услугата сочи центрове)
  const uv = (E, N) => [(E - m.e) / d, (m.n - N) / d];
  const en = (E, N) => { const [u, v] = uv(E, N), x = Math.floor(u), y = Math.floor(v), r = []; for (let j = -1; j < 3; j++) r.push(cub(px(x - 1, y + j), px(x, y + j), px(x + 1, y + j), px(x + 2, y + j), u - x)); return cub(...r, v - y); };
  return { ...m, g, px, uv, en, at: (x, z) => en(...toUTM(x + .5, z + .85)) };
}
