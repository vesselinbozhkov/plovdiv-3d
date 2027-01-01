// Маркировка пред светофарите: стрелки по посоките на всяка лента, плътни и двойни линии (data/markirovka.json, по снимки).
// Ползва готовата мрежа (net.dat), затова стрелките съвпадат с посоките, по които карат колите. Викат го build.mjs и `node scripts/strelki.mjs` (кръпка на готовите плочки).
import fs from 'node:fs'; import zlib from 'node:zlib'; import { pathToFileURL } from 'node:url';
const H = Math.hypot;
/** Координатите на отсечка: първата точка и разликите са в 1/q м. */
const pts = (a, q) => { const c = []; let x = 0, z = 0; for (let i = 0; i + 1 < a.length; i += 2) { x += a[i]; z += a[i + 1]; c.push([x / q, z / q]); } return c; };
const len = c => { let L = 0; for (let i = 1; i < c.length; i++) L += H(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]); return L; };
/** Точка на s метра преди края + посоката на движение. */
const back = (c, s) => { for (let i = c.length - 1; i > 0; i--) { const a = c[i - 1], b = c[i], l = H(b[0] - a[0], b[1] - a[1]); if (l < 1e-6) continue; if (s <= l || i === 1) { const ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; return [b[0] - ux * s, b[1] - uz * s, ux, uz]; } s -= l; } };
/** Стрелка с връх на s метра преди стоп-линията. Отрицателна ширина: клин, който свършва в точка. */
function arrow(c, s, D, mk) {
  const [x, z, ux, uz] = back(c, s), P = (a, o) => [x + ux * a - uz * o, z + uz * a + ux * o], ln = (a, b, w) => mk.push([...P(...a), ...P(...b), w]), S = D.has(1), L = D.has(0), R = D.has(2);
  if (S) { ln([-5, 0], [-1.35, 0], .18); ln([-1.5, 0], [0, 0], -.75); } else ln([-5, 0], [-2.1, 0], .18);
  for (const [on, g] of [[L, -1], [R, 1]]) if (on) { const a = S ? -3.3 : -2.19; ln([a - (S ? .55 : 0), 0], [a + (S ? .25 : 0), g * .62], .2); ln([a + (S ? .1 : 0), g * .5], [a + (S ? .75 : 0), g * 1.25], -.8); }
}
/** N: мрежа, M: записките по снимки, old: готовите знаци [x0, z0, x1, z1, ширина]; от тях се взимат стоп-линиите и зебрите. */
export function signalMarks(N, M, now) {
  const q = N.q, CS = new Map(), IN = new Map(), sg = new Set(N.H.filter(h => h[3] < 3).map(h => h[5])); const LK = new Map(); N.L.forEach((l, i) => l[0].forEach(k => LK.set(k, i)));
  for (const [a, b, t, bus] of N.C) { if (bus) continue; (CS.get(a) || CS.set(a, new Set()).get(a)).add(t); if (t === 1) (IN.get(b) || IN.set(b, []).get(b)).push(a); }
  const SG = new Map(); for (const m of now) if (Math.abs(m[4] - .35) < .01 || Math.abs(m[4] - .5) < .01) { const k = Math.floor((m[0] + m[2]) / 32) + '_' + Math.floor((m[1] + m[3]) / 32); (SG.get(k) || SG.set(k, []).get(k)).push(m); }
  /** Колко метра преди края на лентата свършва зебрата или стоп-линията, през която тя минава. */
  const edge = c => { const e = c.at(-1), i = Math.floor(e[0] / 16), j = Math.floor(e[1] / 16), W = []; for (let a = -2; a < 3; a++) for (let b = -2; b < 3; b++) W.push(...SG.get(i + a + '_' + (j + b)) || []); let s0 = 0; for (let s = 0; s < 26; s += .25) { const [x, z] = back(c, s); if (W.some(m => { const dx = m[2] - m[0], dz = m[3] - m[1], t = Math.max(0, Math.min(1, ((x - m[0]) * dx + (z - m[1]) * dz) / (dx * dx + dz * dz || 1))); return H(x - m[0] - dx * t, z - m[1] - dz * t) < m[4] / 2 + .35; })) s0 = s + .5; } return s0; };
  const mk = [], zone = [], st = { podhodi: 0, strelki: 0, dvoini: 0 };
  for (const l of N.L) {
    if (!sg.has(l[5]) || l[7] & 9 || l[0].length < 2) continue; const c0 = l[0].map(k => pts(N.S[k][0], q)), e = c0[0].at(-1); 
    let K = l[0].slice(), c = c0; for (let i = 0; i < 5 && Math.min(...c.map(len)) < 75; i++) { const pr = K.map(k => (IN.get(k) || [])); if (pr.some(p => p.length !== 1)) break; const o = pr.map(p => p[0]), ol = N.L[LK.get(o[0])]; if (!ol || sg.has(ol[5]) || o.some(k => LK.get(k) !== LK.get(o[0]))) break; c = c.map((p, j) => [...pts(N.S[o[j]][0], q), ...p]); K = o; }
    const E0 = Math.max(...c.map(edge)), Lm = Math.min(...c.map(len)) - E0; if (Lm < 10) continue; const [, , ux, uz] = back(c[0], 1), az = (Math.atan2(ux, -uz) * 180 / Math.PI + 360) % 360, lat = p => -(p[0] - e[0]) * uz + (p[1] - e[1]) * ux, I = c.map((_, i) => i).sort((a, b) => lat(c0[a].at(-1)) - lat(c0[b].at(-1)));
    const f = M.find(m => H(m.x - e[0], m.z - e[1]) < 26 && Math.abs((m.az - az + 540) % 360 - 180) < 30) || {}; st.podhodi++;
    const D = l[0].map(k => CS.get(k) || new Set([1])); for (const i of I) { arrow(c[i], E0 + 4, D[i], mk); st.strelki++; if (Lm > 44) { arrow(c[i], E0 + 34, D[i], mk); st.strelki++; } }
    const Z = E0 + Math.min(Lm - 1, f.l || 50); for (let j = 1; j < I.length; j++) { const dbl = f.dbl === 'R' && j === I.length - 1 || f.dbl === 'L' && j === 1; if (f.dash && !dbl) continue; let p0 = null; for (let s = E0 + .3; ; s = Math.min(Z, s + 5)) { const A = back(c[I[j - 1]], s), B = back(c[I[j]], s), m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], g = H(A[0] - B[0], A[1] - B[1]); if (g > 5.5 || g < 2) break; if (p0) for (const o of dbl ? [-.15, .15] : [0]) mk.push([m[0] - A[3] * o, m[1] + A[2] * o, p0[0] - A[3] * o, p0[1] + A[2] * o, .13]); p0 = m; if (s >= Z) break; } if (dbl) st.dvoini++; }
    zone.push({ I: I.map(i => c[i]), Z, dash: !!f.dash });
  }
  // старите знаци, които новите заместват: стрелки в зоната и прекъснатите линии между същите ленти
  const cell = new Map(); for (const z of zone) for (const c of z.I) for (let s = 0; s <= z.Z + 4; s += 4) { const p = back(c, s), k = Math.floor(p[0] / 8) + '_' + Math.floor(p[1] / 8); (cell.get(k) || cell.set(k, []).get(k)).push([...p, z]); }
  const old = m => { const w = Math.round(m[4] * 100), A = w === 15 || w === 16 || w === 17; if (!A && w !== 13) return false; const x = (m[0] + m[2]) / 2, z = (m[1] + m[3]) / 2, l = H(m[2] - m[0], m[3] - m[1]) || 1, ci = Math.floor(x / 8), cj = Math.floor(z / 8); let lf = false, rt = false; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) for (const [px, pz, ux, uz, Zn] of cell.get(ci + a + '_' + (cj + b)) || []) { const s = (x - px) * ux + (z - pz) * uz, o = -(x - px) * uz + (z - pz) * ux; if (Math.abs(s) > 3.2 || Math.abs(o) > 3.4) continue; if (A) return true; if (Zn.dash || Math.abs((m[2] - m[0]) * ux + (m[3] - m[1]) * uz) / l < .94) continue; if (o > .3) lf = true; if (o < -.3) rt = true; } return lf && rt; };
  return { mk, old, st };
}
export const load = () => [JSON.parse(zlib.gunzipSync(fs.readFileSync('public/data/net.dat'))), JSON.parse(fs.readFileSync('data/markirovka.json')).m];
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) { // кръпка на готовите плочки; повторно пускане дава същото
  const [N, M] = load(), I = JSON.parse(fs.readFileSync('public/data/index.json')), T = new Map(), Q = 50, now = [], each = fn => { for (const f of fs.readdirSync('public/data/tiles')) { const r = f.match(/^(\d+)_(\d+)\.bin$/); if (r) fn('public/data/tiles/' + f, r); } };
  each((f, r) => { const b = fs.readFileSync(f), jl = b.readUInt32LE(0), J = JSON.parse(b.subarray(4, 4 + jl)), X = I.ox + r[1] * 256 + 128, Z = I.oz + r[2] * 256 + 128; let o = b.length - ((J.cr || 0) * 4 + (J.pr || 0) * 4 + (J.wr || 0) * 5 + (J.mk || 0) * 5) * 4; for (let i = 0; i < (J.mk || 0); i++, o += 20) now.push([b.readInt32LE(o) / Q + X, b.readInt32LE(o + 4) / Q + Z, b.readInt32LE(o + 8) / Q + X, b.readInt32LE(o + 12) / Q + Z, b.readInt32LE(o + 16) / 100]); });
  const { mk, old, st } = signalMarks(N, M, now); for (const m of mk) { const k = Math.floor(((m[0] + m[2]) / 2 - I.ox) / 256) + '_' + Math.floor(((m[1] + m[3]) / 2 - I.oz) / 256); (T.get(k) || T.set(k, []).get(k)).push(m); }
  let nf = 0, rm = 0, add = 0; each((f, r) => { const b = fs.readFileSync(f), jl = b.readUInt32LE(0), J = JSON.parse(b.subarray(4, 4 + jl)), nw = T.get(r[1] + '_' + r[2]) || []; if (!J.mk && !nw.length) return; const X = I.ox + r[1] * 256 + 128, Z = I.oz + r[2] * 256 + 128, n0 = J.mk || 0, all = new Int32Array(b.buffer.slice(b.byteOffset + 4 + jl, b.byteOffset + b.length));
    const after = (J.cr || 0) * 4 + (J.pr || 0) * 4 + (J.wr || 0) * 5, s0 = all.length - after - n0 * 5, keep = []; let ch = false; for (let i = 0; i < n0; i++) { const o = s0 + i * 5, m = [all[o] / Q + X, all[o + 1] / Q + Z, all[o + 2] / Q + X, all[o + 3] / Q + Z, all[o + 4] / 100]; if (old(m) || all[o + 4] < 0 || all[o + 4] === 18 || all[o + 4] === 20) { rm++; ch = true; } else keep.push(...all.subarray(o, o + 5)); }
    if (!ch && !nw.length) return; for (const m of nw) { keep.push(Math.round((m[0] - X) * Q), Math.round((m[1] - Z) * Q), Math.round((m[2] - X) * Q), Math.round((m[3] - Z) * Q), Math.round(m[4] * 100)); add++; } J.mk = keep.length / 5; let s = JSON.stringify(J), by = Buffer.from(s); while (by.length % 4) by = Buffer.concat([by, Buffer.from(' ')]); const h = Buffer.alloc(4); h.writeUInt32LE(by.length); const d = Int32Array.from([...all.subarray(0, s0), ...keep, ...all.subarray(s0 + n0 * 5)]); fs.writeFileSync(f, Buffer.concat([h, by, Buffer.from(d.buffer)])); nf++; });
  console.log('плочки', nf, 'махнати', rm, 'нови', add, st);
}
