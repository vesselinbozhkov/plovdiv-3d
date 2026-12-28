// Бензиностанции: навес от OSM или по въздушната снимка, асфалт около него, островчета с колонки напречно на дългата страна, магазин с витрина, коли на колонките.
// Без марки: пет общи цветови схеми, разпределени по номера на сградата. Рисува ги src/tile.worker.ts (station).
export const TONE = ['#1f6b45', '#a8312a', '#24508a', '#c9822b', '#4c5560'];
const EXTRA = { n1936367882: [1387, 2348, 127, 12, 8], w116045703: [738.6, 3929.7, 95, 15, 13] }; // навеси, които липсват в данните: x, z, посока, дължина, ширина (въздушна снимка от 2024)
const OPEN = ['ms:9752c342-b']; // навес, записан като сграда
/** Намира навеса и магазина на всяка станция; връща броя. add: добавя сграда. */
export function stations({ B, el, FIX, lines, pts, project, cen, areaOf, inPoly, nearLine, hash, add, keep }) {
  const out = [], done = new Set(); let made = 0;
  for (const id of OPEN) { const b = B.find(b => b.id === id); if (b) b.t.building = 'roof'; }
  for (const [id, e] of el) {
    if (e.tags?.amenity !== 'fuel') continue; const g = e.geometry ? pts(e.geometry) : null, c = g ? cen(g) : e.lat ? project(e.lat, e.lon) : null; if (!c) continue; const A = g ? Math.abs(areaOf(g)) : 0;
    const near = B.filter(b => Math.hypot(b.x - c[0], b.z - c[1]) < 60 && b.a > 70 && b.a < 800 && !/apart|house|resid/.test(b.t.building) && !keep.has(b.id) && (A > 60 ? inPoly(b.x, b.z, [g]) : Math.hypot(b.x - c[0], b.z - c[1]) < 32)), dist = b => Math.hypot(b.x - c[0], b.z - c[1]);
    let f = near.filter(b => b.t.building === 'roof' || b.fuel || b.t.amenity === 'fuel').sort((p, q) => dist(p) - dist(q))[0];
    if (!f) { const x = EXTRA[id]; let r = null; if (x) { const a = x[2] * Math.PI / 180, u = [Math.sin(a), -Math.cos(a)], P = (s, t) => [x[0] + u[0] * s - u[1] * t, x[1] + u[1] * s + u[0] * t]; r = [P(-x[3] / 2, -x[4] / 2), P(x[3] / 2, -x[4] / 2), P(x[3] / 2, x[4] / 2), P(-x[3] / 2, x[4] / 2)]; } else if (g && A > 60 && A < 900 && !near.length) r = g.slice(0, Math.hypot(g[0][0] - g.at(-1)[0], g[0][1] - g.at(-1)[1]) < .1 ? -1 : undefined);
      if (r) { if (areaOf(r) < 0) r.reverse(); if (!r.some(p => B.some(b => Math.hypot(b.x - p[0], b.z - p[1]) < 40 && inPoly(...p, b.p)))) { add('x:' + id, { building: 'roof' }, r); f = B.at(-1); made++; } } }
    if (!f) f = near.filter(b => !/retail|kiosk|transportation|warehouse/.test(b.t.building) && !b.t.shop).sort((p, q) => q.a - p.a)[0] || near.filter(b => b.a > 280 && !/kiosk|transportation|warehouse/.test(b.t.building)).sort((p, q) => q.a - p.a)[0]; /* кадастърът води някои навеси като търговска сграда */ if (!f || done.has(f.id)) continue; done.add(f.id);
    f.t.building = 'roof'; f.t.height ??= '5.6'; f.fuel = 1; const r = f.p[0], tone = hash(f.id) % TONE.length; let L0 = 0, u = [1, 0]; for (let i = 0; i < r.length; i++) { const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - r[i][0], q[1] - r[i][1]); if (L > L0) { L0 = L; u = [(q[0] - r[i][0]) / L, (q[1] - r[i][1]) / L]; } }
    const ext = u => { let s0 = 1e9, s1 = -1e9, t0 = 1e9, t1 = -1e9; for (const p of r) { const x = p[0] - f.x, z = p[1] - f.z, s = x * u[0] + z * u[1], t = -x * u[1] + z * u[0]; s0 = Math.min(s0, s); s1 = Math.max(s1, s); t0 = Math.min(t0, t); t1 = Math.max(t1, t); } return [s0, s1, t0, t1]; }; let m = ext(u); if (m[3] - m[2] > m[1] - m[0]) { u = [-u[1], u[0]]; m = ext(u); }
    const [s0, s1, t0, t1] = m, P = (s, t) => [f.x + u[0] * s - u[1] * t, f.z + u[1] * s + u[0] * t], v = [-u[1], u[0]], n = Math.max(1, Math.min(7, Math.round((s1 - s0 - 1.5) / 6.8))), W = t1 - t0, rows = W > 15 ? [t0 + W * .25, t0 + W * .75] : [(t0 + t1) / 2], isl = [];
    for (const t of rows) for (let i = 0; i < n; i++) { const s = (s0 + s1) / 2 + (i - (n - 1) / 2) * Math.min(6.8, (s1 - s0) / n), c = P(s, t); if ([-1.9, 0, 1.9].every(k => inPoly(c[0] + v[0] * k, c[1] + v[1] * k, f.p))) isl.push(c); } if (!isl.length) isl.push(P((s0 + s1) / 2, (t0 + t1) / 2));
    f.fu = { c: TONE[tone], d: v, i: isl }; const box = (a, b) => [P(s0 - a, t0 - b), P(s1 + a, t0 - b), P(s1 + a, t1 + b), P(s0 - a, t1 + b)], why = 'Бензиностанция';
    (FIX.surf ??= []).push({ m: 1, v: 0, lot: 1, c: box(7, 7), why }); if (g && A > 400 && A < 6000) FIX.surf.push({ m: 1, v: 0, lot: 2, c: g.slice(0, -1), why }); FIX.nocurb.push({ c: box(4, 4), why }); FIX.notreep.push({ c: box(3.5, 3.5), why }); FIX.nocars.push({ c: box(5, 5), why }); FIX.nofence.push([f.x, f.z]);
    for (const [k, c] of isl.entries()) for (const sg of [1, -1]) { const h = hash(f.id + ':' + k + ':' + sg); if (h % 100 > 34) continue; const x = c[0] + u[0] * sg * 1.95, z = c[1] + u[1] * sg * 1.95; if (lines.some(l => l.cls && !/foot|path|steps/.test(l.cls) && Math.abs(l.c[0][0] - x) < 900 && nearLine(x, z, l.c)[0] < 1.9)) continue; FIX.cars.push([+x.toFixed(2), +z.toFixed(2), +(90 - Math.atan2(-v[1], v[0]) * 180 / Math.PI).toFixed(1), h % 997 / 997]); }
    // магазинът: най-близката малка сграда до навеса
    const shop = B.filter(b => b !== f && !b.fuel && b.t.amenity !== 'fuel' && !b.named && b.a > 24 && b.a < 520 && Math.hypot(b.x - f.x, b.z - f.z) < 38 && /retail|kiosk|yes|commercial|service|industrial|transportation/.test(b.t.building || 'yes') && !(num(b.t['building:levels']) > 2) && (A < 400 || inPoly(b.x, b.z, [g]))).sort((p, q) => rank(p, f) - rank(q, f))[0];
    if (shop && !keep.has(shop.id)) { shop.t.building = 'retail'; shop.lv = 1; shop.look = { h: 4.6, rt: 0, c: '#d3d4d2', sv: TONE[tone], fr: 1, x: { k: 'glass', sg: 'МАГАЗИН' } }; shop.t['building:colour'] = '#d3d4d2'; f.shop = shop.id; }
    out.push(f);
  }
  console.log('бензиностанции', out.length, 'нови навеси', made, 'островчета', out.reduce((a, f) => a + f.fu.i.length, 0), 'магазини', out.filter(f => f.shop).length, 'по цвят', TONE.map(c => out.filter(f => f.fu.c === c).length).join('/')); return out;
}
const num = v => parseFloat(v), rank = (b, f) => Math.hypot(b.x - f.x, b.z - f.z) - (/retail|kiosk|commercial/.test(b.t.building) ? 14 : 0);
