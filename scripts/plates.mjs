// Височина на табелките с имена на улици: под горния ръб на стената, на която висят. Работи върху готовите данни в data/raw/out.
import fs from 'node:fs'; import zlib from 'node:zlib';
export function fitPlates(OUT = 'data/raw/out') {
  const I = JSON.parse(fs.readFileSync(OUT + '/index.json')), tb = zlib.gunzipSync(fs.readFileSync(OUT + '/terrain.dat')), H = new Int16Array(tb.buffer.slice(tb.byteOffset, tb.byteOffset + tb.length)); for (let k = 1; k < H.length; k++) if (k % I.w) H[k] += H[k - 1];
  const at = (x, z) => { const u = (x - I.ox) / I.cell, v = (z - I.oz) / I.cell, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, k = j * I.w + i; return ((H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + I.w] * (1 - a) + H[k + I.w + 1] * a) * b) / 100 + 300; };
  const G = new Map(), put = (x, z, o) => { const k = Math.floor(x / 8) * 100003 + Math.floor(z / 8), a = G.get(k); a ? a.push(o) : G.set(k, [o]); };
  for (const [i, j] of I.tiles) { const f = fs.readFileSync(`${OUT}/tiles/${i}_${j}.bin`), L = f.readUInt32LE(0), J = JSON.parse(f.toString('utf8', 4, 4 + L)), X = I.ox + i * 256 + 128, Z = I.oz + j * 256 + 128; let o = 4 + L;
    for (const b of J.b) { const R = b.n.map(c => { const r = []; for (let k = 0; k < c; k++) { r.push([f.readInt32LE(o) / 50 + X, f.readInt32LE(o + 4) / 50 + Z]); o += 8; } return r; }); o += b.k * 12; for (const p of b.ps || []) o += p.n * 8;
      for (const r of R) for (let k = 0; k < r.length; k++) { const p = r[k], q = r[(k + 1) % r.length], n = Math.ceil(Math.hypot(q[0] - p[0], q[1] - p[1]) / 4) || 1, e = [p, q, b.y + b.h, !!b.open]; for (let s = 0; s <= n; s++) put(p[0] + (q[0] - p[0]) * s / n, p[1] + (q[1] - p[1]) * s / n, e); } } }
  const F = OUT + '/net.dat', raw = fs.readFileSync(F), gz = raw[0] === 31, N = JSON.parse((gz ? zlib.gunzipSync(raw) : raw).toString('utf8')); let low = 0; const n0 = N.PL.length;
  N.PL = N.PL.filter(p => { let m = .3, w = null; const i = Math.floor(p[0] / 8), j = Math.floor(p[1] / 8); for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const e of G.get((i + a) * 100003 + j + b) || []) { const [s, q] = e, u = q[0] - s[0], v = q[1] - s[1], t = Math.max(0, Math.min(1, ((p[0] - s[0]) * u + (p[1] - s[1]) * v) / (u * u + v * v || 1))), d = Math.hypot(s[0] + u * t - p[0], s[1] + v * t - p[1]); if (d < m) { m = d; w = e; } }
    p.length = 4; if (!w) return true; /* ръчна сграда */ if (w[3]) return false; const h = Math.min(2.95, w[2] - at(p[0], p[1]) - .4); if (h < 1.9) return false; if (h < 2.95) { p.push(+h.toFixed(2)); low++; } return true; });
  const t = Buffer.from(JSON.stringify(N)); fs.writeFileSync(F, gz ? zlib.gzipSync(t, { level: 9 }) : t); console.log('табелки с имена:', N.PL.length, 'свалени под стрехата', low, 'махнати', n0 - N.PL.length);
}
if (process.argv[1]?.endsWith('plates.mjs')) fitPlates();
