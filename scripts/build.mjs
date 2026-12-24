// Обработка: data/raw -> public/data (релеф, плочки 256 м, индекс, карта).
import fs from 'node:fs'; import earcut from 'earcut'; import { PNG } from 'pngjs'; import ssk from './skeleton.cjs'; const { SkeletonBuilder } = ssk;
import { buildTerrain } from './terrain.mjs'; import { project, unproject, BBOX_B, BBOX_C } from './geo.mjs';
console.time('build'); await SkeletonBuilder.init();
const T = buildTerrain(), OUT = 'public/data'; fs.rmSync(OUT + '/tiles', { recursive: true, force: true }); fs.mkdirSync(OUT + '/tiles', { recursive: true });
const el = new Map(); for (const f of fs.readdirSync('data/raw').filter(f => /^osm_/.test(f))) for (const e of JSON.parse(fs.readFileSync('data/raw/' + f)).elements) el.set(e.type[0] + e.id, e);
// ---------- помощни ----------
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 1540483477); return (h ^ h >>> 15) >>> 0; };
const rng = s => { let a = hash(s); return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const areaOf = r => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return a / 2; };
const inRing = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const inPoly = (x, z, p) => inRing(x, z, p[0]) && !p.slice(1).some(h => inRing(x, z, h));
const cen = r => { let a = 0, x = 0, z = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const c = r[j][0] * r[i][1] - r[i][0] * r[j][1]; a += c; x += (r[i][0] + r[j][0]) * c; z += (r[i][1] + r[j][1]) * c; } return Math.abs(a) < 1e-6 ? r[0] : [x / 3 / a, z / 3 / a]; };
const pts = g => g.filter(Boolean).map(p => project(p.lat, p.lon));
function clean(r) { // маха повторения, почти колинеарни точки
  r = r.filter((p, i) => { const q = r[(i + r.length - 1) % r.length]; return Math.hypot(p[0] - q[0], p[1] - q[1]) > .12; });
  let ch = true; while (ch && r.length > 3) { ch = false; for (let i = 0; i < r.length; i++) { const a = r[(i + r.length - 1) % r.length], b = r[i], c = r[(i + 1) % r.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]); const d = L < .01 ? 0 : Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / L; if (d < .06) { r.splice(i, 1); ch = true; break; } } } return r;
}
const segX = (a, b, c, d) => { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < -1e-9 && o(c, d, a) * o(c, d, b) < -1e-9; };
const simple = r => { const n = r.length; for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) if (!(i === 0 && j === n - 1) && segX(r[i], r[(i + 1) % n], r[j], r[(j + 1) % n])) return false; return true; };
function join(ws) { ws = ws.map(w => w.slice()); const out = [], k = p => p[0].toFixed(2) + ',' + p[1].toFixed(2); while (ws.length) { let c = ws.pop(), g = true; while (g && k(c[0]) !== k(c[c.length - 1])) { g = false; for (let i = 0; i < ws.length; i++) { const w = ws[i], e = k(c[c.length - 1]); if (k(w[0]) === e) c = c.concat(w.slice(1)); else if (k(w[w.length - 1]) === e) c = c.concat(w.reverse().slice(1)); else continue; ws.splice(i, 1); g = true; break; } } if (c.length > 3) out.push(c); } return out; }
function polys(e) { // -> [[outer, ...holes]], външният с положителна площ
  const fix = (r, s) => { r = clean(r.slice(0, k0(r))); if (r.length < 3) return null; return (areaOf(r) > 0) === s ? r : r.reverse(); }; const k0 = r => { const a = r[0], b = r[r.length - 1]; return Math.hypot(a[0] - b[0], a[1] - b[1]) < .02 ? r.length - 1 : r.length; };
  if (e.type === 'way') { if (!e.geometry) return []; const r = fix(pts(e.geometry), true); return r ? [[r]] : []; }
  if (e.type !== 'relation') return []; const part = role => join(e.members.filter(m => m.type === 'way' && m.geometry && (role === 'inner' ? m.role === 'inner' : m.role !== 'inner')).map(m => pts(m.geometry)));
  const os = part('outer').map(r => fix(r, true)).filter(Boolean).map(r => [r]); for (const h of part('inner')) { const r = fix(h, false); if (!r) continue; const o = os.find(o => inRing(...r[0], o[0]) || inRing(...cen(r), o[0])); if (o) o.push(r); } return os;
}
const LL = a => a.map(([la, lo]) => project(la, lo));
const OLD = LL([[42.1521, 24.7503], [42.1524, 24.7541], [42.1506, 24.7562], [42.1470, 24.7560], [42.1454, 24.7532], [42.1455, 24.7503], [42.1470, 24.7496], [42.1480, 24.7496], [42.1491, 24.7502]]);
const KAP = LL([[42.1482, 24.7463], [42.1482, 24.7492], [42.1503, 24.7501], [42.1512, 24.7478], [42.1501, 24.7460]]);
const [bx0, bz1] = project(BBOX_B[0], BBOX_B[1]), [bx1, bz0] = project(BBOX_B[2], BBOX_B[3]), inB = (x, z) => x >= bx0 && x <= bx1 && z >= bz0 && z <= bz1;
const [cx0, cz1] = project(BBOX_C[0], BBOX_C[1]), [cx1, cz0] = project(BBOX_C[2], BBOX_C[3]);
// ---------- растер 1 м за карта и заетост ----------
const RX = T.ox, RZ = T.oz, RW = (T.w - 1) * 4, RH = (T.h - 1) * 4, R = new Uint8Array(RW * RH); // 0 нищо 1 трева 2 гора 3 вода 4 паваж 5 път 6 алея 7 сграда 8 игрище
function fillPoly(p, v, keep) { let a = 1e9, b = -1e9; for (const q of p[0]) { a = Math.min(a, q[1]); b = Math.max(b, q[1]); } for (let y = Math.max(0, Math.floor(a - RZ)); y <= Math.min(RH - 1, Math.ceil(b - RZ)); y++) { const zz = y + RZ + .5, xs = []; for (const r of p) for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > zz) !== (r[j][1] > zz)) xs.push((r[j][0] - r[i][0]) * (zz - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]); xs.sort((a, b) => a - b); for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(0, Math.round(xs[k] - RX)); x < Math.min(RW, Math.round(xs[k + 1] - RX)); x++) if (!keep || !keep.includes(R[y * RW + x])) R[y * RW + x] = v; } }
function fillLine(c, w, v, keep) { for (let i = 1; i < c.length; i++) { const [a, b] = [c[i - 1], c[i]], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * w / 2, nz = (b[0] - a[0]) / L * w / 2, ex = (b[0] - a[0]) / L * w * .3, ez = (b[1] - a[1]) / L * w * .3; fillPoly([[[a[0] + nx - ex, a[1] + nz - ez], [b[0] + nx + ex, b[1] + nz + ez], [b[0] - nx + ex, b[1] - nz + ez], [a[0] - nx - ex, a[1] - nz - ez]]], v, keep); } }
const ras = (x, z) => { const i = Math.floor(x - RX), j = Math.floor(z - RZ); return i < 0 || j < 0 || i >= RW || j >= RH ? 9 : R[j * RW + i]; };
// ---------- земя ----------
// материали: 0 пръст 1 асфалт 2 плочи 3 трева 4 калдъръм 5 пясък/чакъл 6 тротоар/бетон 7 бяла боя 8 вода(само карта) 9 гора
const areas = [], lines = [], river = [], steps = [], walls = [], bridges = [], trees = [], lamps = [], cliffs = [];
const HW = { motorway: 14, trunk: 14, primary: 12, secondary: 10, tertiary: 8, unclassified: 6, residential: 6, living_street: 5, service: 3.6, pedestrian: 7, footway: 2.2, path: 1.4, track: 2.5, steps: 2.4, cycleway: 2, corridor: 2 };
const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : null; };
for (const [id, e] of el) {
  const t = e.tags || {}; if (e.type === 'node') continue; if (t.building || t['building:part']) continue;
  const closed = e.type === 'relation' || (e.geometry && e.geometry.length > 3 && e.geometry[0]?.lat === e.geometry.at(-1)?.lat && e.geometry[0]?.lon === e.geometry.at(-1)?.lon);
  const isArea = closed && (!t.highway || t.area === 'yes' || t['area:highway']) && !t.barrier; let m = -1, o = 0;
  if (isArea) {
    if (t.natural === 'water' || t.landuse === 'basin' || t.leisure === 'swimming_pool' || t.amenity === 'fountain') { for (const p of polys(e)) river.push({ p, a: Math.abs(areaOf(p[0])), pool: t.leisure === 'swimming_pool' || t.amenity === 'fountain', t }); continue; }
    if (t.natural === 'wood' || t.landuse === 'forest') m = 9; else if (t.natural === 'scrub' || t.natural === 'grassland' || /^(grass|village_green|meadow|cemetery|flowerbed|recreation_ground|orchard)$/.test(t.landuse || '') || /^(park|garden|dog_park|golf_course)$/.test(t.leisure || '')) m = 3;
    else if (/pitch|track|playground|sports_centre|stadium/.test(t.leisure || '')) m = t.leisure === 'pitch' && /soccer|football/.test(t.sport || '') ? 3 : t.leisure === 'pitch' ? 6 : t.leisure === 'playground' ? 5 : -1;
    else if (t.natural === 'bare_rock' || t.natural === 'sand' || /construction|brownfield/.test(t.landuse || '')) m = 5;
    else if (t.highway || t['area:highway']) { m = /asphalt/.test(t.surface || '') ? 1 : /cobble|sett|unhewn/.test(t.surface || '') ? 4 : 2; o = 5; }
    if (t.leisure === 'park') o = 0; else if (m === 9) o = 1; else if (!o) o = 2;
    if (m >= 0) for (const p of polys(e)) areas.push({ m, o, p, a: Math.abs(areaOf(p[0])), name: t.name, park: t.leisure === 'park' || t.leisure === 'garden' });
    if (m >= 0) continue;
  }
  if (e.type !== 'way' || !e.geometry) continue; const c = pts(e.geometry); if (c.length < 2) continue;
  if (t.natural === 'cliff') { cliffs.push(c); continue; }
  if (t.waterway && /river|canal|stream/.test(t.waterway) && !t.tunnel) { if (t.waterway !== 'river') lines.push({ m: 8, w: num(t.width) || 3, c, o: 3 }); continue; }
  if (t.railway && /^(rail|tram|light_rail)$/.test(t.railway) && !t.tunnel) { lines.push({ m: 5, w: 4.5, c, o: 3, rail: 1 }); continue; }
  if (/^(wall|city_wall|retaining_wall|fence|hedge|guard_rail)$/.test(t.barrier || '') || t.historic === 'citywalls') { walls.push({ c, k: t.barrier === 'fence' || t.barrier === 'guard_rail' ? 1 : t.barrier === 'hedge' ? 2 : t.barrier === 'city_wall' || t.historic === 'citywalls' ? 3 : 0, h: num(t.height) || (t.barrier === 'city_wall' || t.historic === 'citywalls' ? 3 : t.barrier === 'fence' ? 1.5 : t.barrier === 'hedge' ? 1.1 : 1.8) }); continue; }
  if (t.highway && HW[t.highway.replace('_link', '')] && !(t.tunnel && t.tunnel !== 'no' && t.tunnel !== 'building_passage') && !(num(t.layer) < 0) && t.indoor !== 'yes') {
    const cls = t.highway.replace('_link', ''); let w = num(t.width) || (num(t.lanes) ? num(t.lanes) * 3.1 : HW[cls]); if (t.oneway === 'yes' && !t.lanes && !t.width && /primary|secondary|tertiary/.test(cls)) w *= .7; w = Math.min(w, 26);
    const mid = c[c.length >> 1], old = inRing(...mid, OLD), kap = inRing(...mid, KAP), s = t.surface || ''; let mat = /cobble|sett|unhewn/.test(s) ? 4 : /paving|bricks|tiles/.test(s) ? 2 : /asphalt/.test(s) ? 1 : /concrete/.test(s) ? 6 : /gravel|ground|dirt|compacted|sand|earth|unpaved|pebble/.test(s) ? 5 : /footway|steps|corridor/.test(cls) ? (old ? 4 : 2) : cls === 'pedestrian' ? 2 : cls === 'path' || cls === 'track' ? 5 : old ? 4 : kap ? 2 : 1;
    const br = t.bridge && t.bridge !== 'no'; const L = { m: mat, w, c, o: /footway|path|steps|cycleway|corridor|track/.test(cls) ? 6 : cls === 'service' ? 7 : 8, cls, name: t.name, car: !/footway|path|steps|cycleway|corridor|track|pedestrian/.test(cls), one: t.oneway === 'yes' };
    if (br) bridges.push({ ...L, id }); else lines.push(L); if (cls === 'steps' && !br) steps.push({ c, w: Math.min(w, 6) });
  }
}
// ---------- вода: ниво и корито ----------
const waters = []; for (const r of river.filter(r => !r.pool && r.a > 60000)) {
  let n = 0, sx = 0, sy = 0, sxx = 0, sxy = 0; const p = r.p, xs = p[0].map(q => q[0]), zs = p[0].map(q => q[1]); for (let x = Math.max(T.ox, Math.min(...xs)); x < Math.min(T.ox + RW, Math.max(...xs)); x += 16) for (let z = Math.max(T.oz, Math.min(...zs)); z < Math.min(T.oz + RH, Math.max(...zs)); z += 16) if (inPoly(x, z, p)) { const y = T.at(x, z); n++; sx += x; sy += y; sxx += x * x; sxy += x * y; }
  if (n < 5) continue; const k = (n * sxy - sx * sy) / (n * sxx - sx * sx || 1), b = (sy - k * sx) / n - 1.2; waters.push({ p, k, b }); console.log('вода', r.t.name || '', Math.round(r.a), 'ниво', b.toFixed(1), 'наклон', (k * 1000).toFixed(2) + ' m/km'); fillPoly(p, 3);
  const big = 3; for (let j = 0; j < T.h; j++) for (let i = 0; i < T.w; i++) { const x = T.ox + i * 4, z = T.oz + j * 4; if (ras(x, z) === big && inPoly(x, z, p)) T.g[j * T.w + i] = Math.min(T.g[j * T.w + i], k * x + b - 1.6); else if (!T.lock?.has(j * T.w + i)) { /* брегът остава */ } }
}
const wl = (x, z) => { for (const w of waters) if (inPoly(x, z, w.p)) return w.k * x + w.b; return null; };
for (let j = 1; j < T.h - 1; j++) for (let i = 1; i < T.w - 1; i++) { const x = T.ox + i * 4, z = T.oz + j * 4; if (ras(x, z) === 3) continue; for (const w of waters) { const l = w.k * x + w.b; if (T.g[j * T.w + i] < l + 1) { let near = false; for (let a = -3; a <= 3 && !near; a++) for (let b = -3; b <= 3; b++) if (ras(x + a * 8, z + b * 8) === 3) { near = true; break; } if (near) T.g[j * T.w + i] = l + 1; } } }
// ---------- портали на тунела под Трихълмието ----------
const portals = []; { const tun = [...el.values()].filter(e => e.type === 'way' && e.tags?.tunnel === 'yes' && e.tags.highway && !/footway|steps|path|cycleway|service/.test(e.tags.highway) && e.geometry).map(e => pts(e.geometry)).filter(c => c.some(p => Math.abs(p[0] - 80) < 120 && Math.abs(p[1]) < 260)); const K = p => p[0].toFixed(1) + ',' + p[1].toFixed(1), use = new Map(); for (const c of tun) for (const p of [c[0], c.at(-1)]) use.set(K(p), (use.get(K(p)) || 0) + 1);
  for (const c of tun) for (const [p, q] of [[c[0], c[1]], [c.at(-1), c.at(-2)]]) if (use.get(K(p)) === 1) { const L = Math.hypot(p[0] - q[0], p[1] - q[1]); portals.push({ x: p[0], z: p[1], dx: (p[0] - q[0]) / L, dz: (p[1] - q[1]) / L }); }
  const g0 = T.g.slice(), LEN = 95; for (const q of portals) { const y0 = T.at(q.x, q.z), y1 = T.at(q.x + q.dx * LEN, q.z + q.dz * LEN); q.top = y0; q.y = Math.min(y0 - 8.5, y1 + 1.5); }
  for (const q of portals) { const y1 = T.at(q.x + q.dx * LEN, q.z + q.dz * LEN); for (let j = 0; j < T.h; j++) for (let i = 0; i < T.w; i++) { const X = T.ox + i * 4 - q.x, Z = T.oz + j * 4 - q.z, s = X * q.dx + Z * q.dz, d = Math.abs(-X * q.dz + Z * q.dx); if (s < 1 || s > LEN || d > 21) continue; const k = j * T.w + i, t = q.y + (y1 - q.y) * s / LEN, m = d < 10 ? 1 : 1 - (d - 10) / 11; T.g[k] = Math.min(T.g[k], g0[k] + (Math.min(t, g0[k]) - g0[k]) * m); } } console.log('портали', portals.length);
  // срез южно от сцената на театъра: теренът пада към булеварда
  for (let j = 0; j < T.h; j++) for (let i = 0; i < T.w; i++) { const x = T.ox + i * 4, z = T.oz + j * 4; if (x < 44 || x > 140 || z < 84 || z > 135) continue; const lat = Math.min(1, Math.max(0, Math.min(x - 44, 140 - x) / 12)), k = j * T.w + i, t = 181.6 - Math.max(0, z - 100) * .12; if (T.g[k] > t) T.g[k] += (t - T.g[k]) * lat * Math.min(1, (z - 80) / 6); } }
// ---------- карта/заетост ----------
areas.sort((a, b) => a.o - b.o || b.a - a.a); for (const a of areas) fillPoly(a.p, a.m === 9 ? 2 : a.m === 3 ? 1 : a.m === 2 || a.m === 4 ? 4 : 8, [3]);
lines.sort((a, b) => a.o - b.o); for (const l of lines) fillLine(l.c, l.w, l.m === 8 ? 3 : l.car ? 5 : 6, []);
// ---------- сгради ----------
const LANDMARKS = new Set(['w99064091', 'w84759938', 'w118820608', 'w103432959', 'w98812451', 'w181020541']);
const mainLines = [...el.values()].filter(e => e.type === 'way' && e.tags?.highway === 'pedestrian' && /Княз Александър|Райко Даскалов/.test(e.tags.name || '')).map(e => pts(e.geometry));
const distLine = (x, z, c) => { let d = 1e9; for (let i = 1; i < c.length; i++) { const [a, b] = [c[i - 1], c[i]], ux = b[0] - a[0], uz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1))); d = Math.min(d, Math.hypot(x - a[0] - t * ux, z - a[1] - t * uz)); } return d; };
const B = [], stats = { osmIn: 0, landmark: 0, invalid: 0, parts: 0, outlineReplaced: 0, ms: 0, kept: 0 }; const invalid = [];
const add = (id, t, p, extra = {}) => { const a = Math.abs(areaOf(p[0])) - p.slice(1).reduce((s, h) => s + Math.abs(areaOf(h)), 0); if (a < 4 || !p.every(simple)) { stats.invalid++; invalid.push(id); return; } const [x, z] = cen(p[0]); B.push({ id, t, p, a, x, z, ...extra }); };
const partList = []; for (const [id, e] of el) if (e.tags?.['building:part'] && e.tags['building:part'] !== 'no') for (const p of polys(e)) partList.push({ id, t: e.tags, p, a: Math.abs(areaOf(p[0])), c: cen(p[0]) });
for (const [id, e] of el) { const t = e.tags || {}; if (!t.building || t.building === 'no' || t['building:part']) continue; stats.osmIn++; if (LANDMARKS.has(id)) { stats.landmark++; continue; } if (num(t.layer) < 0 || t.location === 'underground') { stats.invalid++; invalid.push(id + ':underground'); continue; } const ps = polys(e); if (!ps.length) { stats.invalid++; invalid.push(id); }
  for (const p of ps) { const mine = partList.filter(q => inPoly(...q.c, p)), cov = mine.reduce((s, q) => s + q.a, 0); if (mine.length && cov > .75 * Math.abs(areaOf(p[0]))) { stats.outlineReplaced++; for (const q of mine) if (!q.used) { q.used = 1; stats.parts++; add(id + '/' + q.id, { ...t, ...q.t, building: t.building }, q.p); } } else add(id, t, p); } }
for (const b of B) fillPoly(b.p, 7); for (const id of LANDMARKS) if (el.get(id)) for (const p of polys(el.get(id))) fillPoly(p, 7);
if (fs.existsSync('data/raw/overture.json')) for (const o of JSON.parse(fs.readFileSync('data/raw/overture.json')).rows) if (/Microsoft/.test(o.src) && o.g) { const g = JSON.parse(o.g), rs = (g.type === 'Polygon' ? [g.coordinates] : g.coordinates)[0]; let r = clean(rs[0].slice(0, -1).map(([lo, la]) => project(la, lo))); if (r.length < 3) continue; if (areaOf(r) < 0) r.reverse(); const [x, z] = cen(r); if (r.concat([[x, z]]).some(q => ras(...q) === 7 || ras(...q) === 3) || ras(x, z) === 5 || Math.abs(areaOf(r)) < 18) continue; add('ms:' + o.id.slice(0, 10), { building: 'yes' }, [r]); fillPoly([r], 7); stats.ms++; }
// височини
const HOUSE = { w205197319: ['#46566b', 2, 4.3], w205197311: ['#a8583f', 2, 3.6], w205197321: ['#5b8db8', 2, 3.5], w205197320: ['#d9b96a', 2, 3.6], w205197318: ['#b4553f', 3, 3.4] };
const known = [], HS = { height: 0, levels: 0, neighbours: 0, type: 0 };
for (const b of B) { b.old = inRing(b.x, b.z, OLD); b.kap = inRing(b.x, b.z, KAP); b.main = mainLines.some(c => distLine(b.x, b.z, c) < 30 + Math.sqrt(b.a) * .2); const l = num(b.t['building:levels']); if (l > 0) { b.lv = l; known.push(b); } if (HOUSE[b.id]) { b.lv = HOUSE[b.id][1]; b.t['building:colour'] = HOUSE[b.id][0]; } }
const RES = /^(apartments|residential|yes|dormitory|hotel|commercial|office)$/;
for (const b of B) {
  const r = rng(b.id), t = b.t, bt = t.building; b.r = r(); const H = num(t.height);
  if (!b.lv) { let l;
    if (/garage|shed|roof|kiosk|service|hut|greenhouse|carport|toilets|ruins|bunker/.test(bt)) l = 1; else if (bt === 'house' || bt === 'detached') l = 2; else if (/church|chapel|mosque|synagogue|cathedral/.test(bt)) l = 3; else if (/industrial|warehouse|retail|supermarket|military/.test(bt)) l = b.a > 1500 ? 2 : 1; else if (/school|kindergarten/.test(bt)) l = bt === 'school' ? 3 : 2; else if (/hospital|university|government|public|civic/.test(bt)) l = 4;
    else if (b.a < 40) l = 1; else if (b.old) l = b.a < 70 ? 1 : 2; else if (b.kap) l = b.a < 60 ? 1 : b.r < .55 ? 2 : 3; else if (b.main) l = b.r < .3 ? 2 : b.r < .85 ? 3 : 4;
    if (l) b.src = 3; else { const cand = known.filter(k => Math.hypot(k.x - b.x, k.z - b.z) < 260 && k.a > b.a * .45 && k.a < b.a * 2.2 && RES.test(k.t.building)).map(k => [Math.hypot(k.x - b.x, k.z - b.z), k.lv]).sort((p, q) => p[0] - q[0]).slice(0, 5).map(p => p[1]).sort((p, q) => p - q);
      if (cand.length >= 2 && (b.a > 110 || bt === 'apartments')) { l = cand[cand.length >> 1]; if (b.a < 170) l = Math.min(l, 6); b.src = 2; } else { l = bt === 'apartments' ? (b.a > 450 ? 8 : b.a > 200 ? 5 : 4) : b.a < 90 ? 1 + (b.r > .45) : b.a < 170 ? 2 + (b.r > .6) : b.a < 600 ? 3 + Math.floor(b.r * 2.5) : b.a < 1500 ? 4 : 2; b.src = 3; } } b.lv = l; } else b.src = 1;
  if (H > 2) b.src = 0; HS[['height', 'levels', 'neighbours', 'type'][b.src]]++;
  const church = /church|chapel|cathedral|synagogue|mosque/.test(bt) || t.amenity === 'place_of_worship';
  b.st = church ? 10 : /garage|shed|service|roof|hut|carport|industrial|warehouse|military|toilets/.test(bt) || (b.a < 34 && !b.old) ? 7 : b.old ? 1 : b.main ? 2 : b.kap ? 3 : /school|hospital|university|government|public|kindergarten/.test(bt) ? 8 : /retail|commercial|office|supermarket|hotel/.test(bt) && b.a > 250 ? 9 : b.lv >= 7 ? 5 : b.lv >= 3 ? 4 : 6;
  if (b.old && b.a > 700) b.st = 8; const fh = b.st === 1 ? 3.0 : b.st === 2 ? 3.7 : b.st === 5 ? 2.85 : b.st === 10 ? 3.2 : 3.1;
  const rs = t['roof:shape']; let rt = rs ? (/flat/.test(rs) ? 0 : /gabled/.test(rs) ? 2 : /dome|onion/.test(rs) ? 3 : 1) : b.lv >= 6 || b.a > 1100 || b.st === 9 || b.st === 5 || (b.st === 7 && b.r < .7) ? 0 : b.st === 4 && b.r < .22 ? 0 : b.st === 8 && b.r < .5 ? 0 : b.p[0].length === 4 && b.r > .72 ? 2 : 1;
  b.rt = rt; b.h = H > 2 ? Math.max(2.4, H - (rt ? Math.min(2.5, H * .2) : 0)) : bt === 'roof' ? 3.4 : b.lv * fh + (b.st === 2 || b.st === 9 ? .8 : .3); if (HOUSE[b.id]) { b.st = 1; b.rt = 1; b.h = b.lv * HOUSE[b.id][2]; b.named = 1; } b.fh = b.h / Math.max(1, Math.round(b.lv));
}
// бази, глухи стени, покриви
const G = new Map(), gk = (x, z) => Math.floor(x / 50) + '_' + Math.floor(z / 50); for (const b of B) { let a = [1e9, 1e9, -1e9, -1e9]; for (const [x, z] of b.p[0]) a = [Math.min(a[0], x), Math.min(a[1], z), Math.max(a[2], x), Math.max(a[3], z)]; b.bb = a; for (let i = Math.floor(a[0] / 50); i <= a[2] / 50; i++) for (let j = Math.floor(a[1] / 50); j <= a[3] / 50; j++) { const k = i + '_' + j; if (!G.has(k)) G.set(k, []); G.get(k).push(b); } }
const at = (x, z) => (G.get(gk(x, z)) || []).find(b => x >= b.bb[0] && x <= b.bb[2] && z >= b.bb[1] && z <= b.bb[3] && inPoly(x, z, b.p));
let sk = 0, skf = 0;
for (const b of B) {
  let lo = 1e9, hi = -1e9; for (const [x, z] of b.p[0]) { const y = T.at(x, z); lo = Math.min(lo, y); hi = Math.max(hi, y); }
  const w = wl(b.x, b.z); if (w !== null) { hi = Math.max(hi, w + 5.5); lo = hi; b.over = 1; b.h = 5; b.lv = 1; b.rt = 0; } b.lo = lo - .6; b.base = Math.max(lo + Math.min(3.2, (hi - lo) * .5), hi - b.h + 1.2);
}
for (const b of B) {
  b.blank = b.p.map(r => r.map((p, i) => { const q = r[(i + 1) % r.length], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = (q[1] - p[1]) / L * .7, nz = -(q[0] - p[0]) / L * .7; const f = [.25, .5, .75].map(s => at(p[0] + (q[0] - p[0]) * s + nx, p[1] + (q[1] - p[1]) * s + nz)); const n = f.filter(o => o && o !== b); return n.length >= 2 ? Math.max(0, Math.min(255, Math.round(Math.max(...n.map(o => o.base + o.h)) - b.base))) : 0; }));
  b.sk = []; if (b.rt === 1 || b.rt === 2) { try {
    const s = SkeletonBuilder.buildFromPolygon(b.p.map(r => [...r, r[0]])); if (!s) throw 0; const V = s.vertices.map(v => v.slice());
    if (b.rt === 2 && b.p.length === 1 && b.p[0].length === 4) { const r = b.p[0], L = [0, 1, 2, 3].map(i => Math.hypot(r[(i + 1) % 4][0] - r[i][0], r[(i + 1) % 4][1] - r[i][1])), s0 = L[0] + L[2] < L[1] + L[3] ? 0 : 1, m = i => [(r[i][0] + r[(i + 1) % 4][0]) / 2, (r[i][1] + r[(i + 1) % 4][1]) / 2]; for (const v of V) if (v[2] > .05) { const a = m(s0), c = m(s0 + 2), n = Math.hypot(v[0] - a[0], v[1] - a[1]) < Math.hypot(v[0] - c[0], v[1] - c[1]) ? a : c; v[0] = n[0]; v[1] = n[1]; } }
    for (const f of s.polygons) { const idx = earcut(f.flatMap(i => [V[i][0], V[i][1]])); for (let k = 0; k < idx.length; k += 3) { const q = [V[f[idx[k]]], V[f[idx[k + 1]]], V[f[idx[k + 2]]]]; b.sk.push(...q); } if (b.rt === 2 && !idx.length) b.sk.push(...f.slice(0, 3).map(i => V[i])); }
    if (b.sk.some(v => !Number.isFinite(v[0]) || v[2] > 80)) throw 0; sk++; } catch { b.sk = []; b.rt = 0; skf++; } }
  stats.kept++;
}
// ---------- гирлянди и маси в Капана ----------
const garl = [], tables = [], TR2 = rng('kapana'); for (const l of lines) if (!l.car || l.cls === 'living_street' || l.cls === 'pedestrian' || l.cls === 'residential') { let acc = 4; for (let i = 1; i < l.c.length; i++) { const a = l.c[i - 1], b = l.c[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, nz = (b[0] - a[0]) / L; while (acc < L) { const x = a[0] + (b[0] - a[0]) * acc / L, z = a[1] + (b[1] - a[1]) * acc / L; acc += 8; if (!inRing(x, z, KAP)) continue; const hit = s => { for (let d = 1; d < 9; d += .5) if (at(x + nx * d * s, z + nz * d * s)) return d; return 0; }, p = hit(1), q = hit(-1); if (p && q && p + q > 3.5) { garl.push([x + nx * p, z + nz * p, x - nx * q, z - nz * q].map(v => +v.toFixed(2))); if (p > 2.4 && TR2() < .6) tables.push([x + nx * (p - 1.1), z + nz * (p - 1.1)].map(v => +v.toFixed(2))); } } acc -= L; } }
// ---------- мостове ----------
{ const K = p => p[0].toFixed(1) + ',' + p[1].toFixed(1), nb = new Map(), P = new Map(); for (const b of bridges) for (let i = 0; i < b.c.length; i++) { const k = K(b.c[i]); P.set(k, b.c[i]); if (!nb.has(k)) nb.set(k, []); if (i) { const q = K(b.c[i - 1]), d = Math.max(.1, Math.hypot(b.c[i][0] - b.c[i - 1][0], b.c[i][1] - b.c[i - 1][1])); nb.get(k).push([q, d]); nb.get(q).push([k, d]); } }
  const land = new Set(); for (const l of lines) for (const p of l.c) land.add(K(p)); const y = new Map(), fix = new Set(); for (const [k, p] of P) { const wet = wl(...p); y.set(k, wet !== null ? wet + 6 : T.at(...p)); if (wet === null && (nb.get(k).length === 1 || land.has(k))) fix.add(k); }
  for (let it = 0; it < 4000; it++) for (const [k, n] of nb) if (!fix.has(k)) { let s = 0, w = 0; for (const [q, d] of n) { s += y.get(q) / d; w += 1 / d; } if (w) y.set(k, s / w); }
  for (const b of bridges) b.y = b.c.map(p => +y.get(K(p)).toFixed(2)); }
// ---------- дървета, лампи ----------
const TR = rng('trees'), tree = (x, z, k, h) => { if (x < cx0 - 300 || x > cx1 + 300 || z < cz0 - 300 || z > cz1 + 300) return; trees.push([x, z, k, h]); };
let osmTrees = 0; for (const e of el.values()) { const t = e.tags || {}; if (t.natural === 'tree') { osmTrees++; tree(...project(e.lat, e.lon), /needle|conif/.test(t.leaf_type || '') ? 1 : 0, num(t.height) || 6 + TR() * 6); } if (t.natural === 'tree_row' && e.geometry) { const c = pts(e.geometry); for (let i = 1; i < c.length; i++) { const L = Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]); for (let s = 0; s < L; s += 7) { osmTrees++; tree(c[i - 1][0] + (c[i][0] - c[i - 1][0]) * s / L, c[i - 1][1] + (c[i][1] - c[i - 1][1]) * s / L, 0, 7 + TR() * 4); } } } }
const clear = (x, z, r) => { for (const [a, b] of [[0, 0], [r, 0], [-r, 0], [0, r], [0, -r]]) if (ras(x + a, z + b) > 2) return false; return true; };
const wood = new Set(); for (let z = cz0 - 200; z < cz1 + 200; z += 7) for (let x = cx0 - 200; x < cx1 + 200; x += 7) { const X = x + TR() * 7, Z = z + TR() * 7, r = ras(X, Z), sl = Math.hypot(T.at(X + 6, Z) - T.at(X - 6, Z), T.at(X, Z + 6) - T.at(X, Z - 6)) / 12, u = TR(); const p = r === 2 ? .7 : r === 1 ? (sl > .13 ? .5 : .2) : r === 0 ? (sl > .16 && !inRing(X, Z, OLD) ? .4 : .055) : 0; if (u < p && clear(X, Z, 2.2)) tree(X, Z, TR() < (sl > .13 ? .28 : .1) ? 1 : 0, 5 + TR() * 8); }
for (const l of lines) if (l.car && l.w >= 5 || l.cls === 'pedestrian') { let acc = 8, sd = 1; for (let i = 1; i < l.c.length; i++) { const a = l.c[i - 1], b = l.c[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (!inB(...a)) continue; while (acc < L) { const s = acc / L, off = l.car ? l.w / 2 + .6 : Math.max(2.2, l.w / 2 - .6), x = a[0] + (b[0] - a[0]) * s - (b[1] - a[1]) / L * off * sd, z = a[1] + (b[1] - a[1]) * s + (b[0] - a[0]) / L * off * sd; if (![5, 7, 3].includes(ras(x, z))) lamps.push([x, z, Math.atan2((b[1] - a[1]) * sd, -(b[0] - a[0]) * sd)]); sd = -sd; acc += l.car ? 26 : 16; } acc -= L; } }
// ---------- плочки ----------
const TS = 256, tiles = new Map(), tk = (x, z) => Math.floor((x - T.ox) / TS) + '_' + Math.floor((z - T.oz) / TS), get = k => { if (!tiles.has(k)) tiles.set(k, { b: [], a: [], l: [], s: [], w: [], t: [], p: [] }); return tiles.get(k); };
for (let i = 0; i < (T.w - 1) / 64; i++) for (let j = 0; j < (T.h - 1) / 64; j++) get(i + '_' + j);
const spread = (c, pad, f) => { let a = [1e9, 1e9, -1e9, -1e9]; for (const [x, z] of c) a = [Math.min(a[0], x), Math.min(a[1], z), Math.max(a[2], x), Math.max(a[3], z)]; for (let i = Math.floor((a[0] - pad - T.ox) / TS); i <= Math.floor((a[2] + pad - T.ox) / TS); i++) for (let j = Math.floor((a[1] - pad - T.oz) / TS); j <= Math.floor((a[3] + pad - T.oz) / TS); j++) { const k = i + '_' + j; if (tiles.has(k)) f(tiles.get(k), i, j); } };
for (const b of B) { const k = tk(b.x, b.z); if (tiles.has(k)) tiles.get(k).b.push(b); }
areas.forEach(a => spread(a.p[0], 2, t => t.a.push(a))); lines.forEach(l => { for (let i = 0; i < l.c.length - 1; i += 12) { const c = l.c.slice(i, i + 13); spread(c, l.w / 2 + 3, t => t.l.push({ ...l, c })); } });
steps.forEach(s => { get(tk(...s.c[s.c.length >> 1]))?.s.push(s); }); walls.forEach(w => { get(tk(...w.c[w.c.length >> 1]))?.w.push(w); }); trees.forEach(t => { const k = tk(t[0], t[1]); tiles.get(k)?.t.push(t); }); lamps.forEach(t => tiles.get(tk(t[0], t[1]))?.p.push(t));
const Q = 50; let bytes = 0; const index = [];
for (const [k, t] of tiles) { const [i, j] = k.split('_').map(Number), X = T.ox + i * TS + 128, Z = T.oz + j * TS + 128, d = []; // координати: int32 в 1/50 м, спрямо центъра
  const ring = r => { for (const [x, z] of r) d.push(Math.round((x - X) * Q), Math.round((z - Z) * Q)); return r.length; };
  const J = { b: t.b.map(b => { const o = { i: b.id, n: b.p.map(ring), h: +b.h.toFixed(2), y: +b.base.toFixed(2), lo: +b.lo.toFixed(2), f: +b.fh.toFixed(2), lv: b.lv, st: b.st, rt: b.rt, src: b.src, s: hash(b.id) % 65536, bl: b.blank.flat(), k: b.sk.length }; for (const v of b.sk) d.push(Math.round((v[0] - X) * Q), Math.round((v[1] - Z) * Q), Math.round(v[2] * Q)); if (b.t['building:colour']) o.c = b.t['building:colour']; if (b.t.shop || b.t.amenity || b.main || b.kap) o.sh = 1; if (b.t.building === 'roof') o.open = 1; if (b.over) o.ov = o.open = 1; if (b.st === 10) o.rel = b.t.religion || (/mosque/.test(b.t.building) ? 'muslim' : 'christian'); if (inB(b.x, b.z)) o.B = 1; return o; }),
    a: t.a.map(a => ({ m: a.m, n: a.p.map(ring) })), l: t.l.map(l => ({ m: l.m, w: +l.w.toFixed(1), n: ring(l.c), o: l.o, c: l.car ? 1 : 0, N: l.name, r: l.rail, one: l.one ? 1 : undefined, k: l.cls })), s: t.s.map(s => ({ w: s.w, n: ring(s.c) })), w: t.w.map(w => ({ k: w.k, h: w.h, n: ring(w.c) })), t: t.t.length, p: t.p.length };
  for (const q of t.t) d.push(Math.round((q[0] - X) * Q), Math.round((q[1] - Z) * Q), q[2], Math.round(q[3] * 10)); for (const q of t.p) d.push(Math.round((q[0] - X) * Q), Math.round((q[1] - Z) * Q), Math.round(q[2] * 100));
  const js = Buffer.from(JSON.stringify(J)), pad = (4 - js.length % 4) % 4, buf = Buffer.concat([Buffer.from(new Uint32Array([js.length + pad]).buffer), js, Buffer.alloc(pad, 32), Buffer.from(new Int32Array(d).buffer)]); fs.writeFileSync(`${OUT}/tiles/${k}.bin`, buf); bytes += buf.length; index.push([i, j, t.b.length]); }
const H16 = new Int16Array(T.g.length); for (let i = 0; i < H16.length; i++) H16[i] = Math.round((T.g[i] - 300) * 100); fs.writeFileSync(OUT + '/terrain.bin', Buffer.from(H16.buffer));
{ const s = 2, W = RW / s, Hh = RH / s, png = new PNG({ width: W, height: Hh }), C = [[226, 220, 206], [190, 209, 160], [150, 184, 128], [128, 172, 200], [240, 226, 196], [255, 255, 255], [246, 238, 222], [176, 150, 130], [214, 200, 160]]; for (let j = 0; j < Hh; j++) for (let i = 0; i < W; i++) { const c = C[R[j * s * RW + i * s]], x = T.ox + i * s, z = T.oz + j * s, sh = 1 + Math.max(-.25, Math.min(.2, (T.at(x - 4, z - 4) - T.at(x + 4, z + 4)) * -.04)), o = (j * W + i) * 4; for (let q = 0; q < 3; q++) png.data[o + q] = Math.min(255, c[q] * sh); png.data[o + 3] = 255; } fs.writeFileSync(OUT + '/map.png', PNG.sync.write(png)); }
const pools = river.filter(r => r.pool || r.a <= 60000).filter(r => r.a < 60000).map(r => ({ n: r.p.map(q => q.map(c => c.map(v => +v.toFixed(2)))), f: r.t.amenity === 'fountain' ? 1 : 0, a: Math.round(r.a) }));
fs.writeFileSync(OUT + '/index.json', JSON.stringify({ ox: T.ox, oz: T.oz, w: T.w, h: T.h, cell: 4, base: 300, tile: TS, tiles: index, waters: waters.map(w => ({ k: w.k, b: w.b, n: w.p.map(r => r.map(c => c.map(v => +v.toFixed(2)))) })), pools, bridges: bridges.map(b => ({ id: b.id, w: b.w, m: b.m, car: b.car ? 1 : 0, N: b.name, c: b.c.map((p, i) => [+p[0].toFixed(2), b.y[i], +p[1].toFixed(2)]) })), portals, garl, tables, peaks: T.report }));
const rep = { ...stats, buildings: B.length, inB: B.filter(b => inB(b.x, b.z)).length, heights: HS, heightsB: [0, 1, 2, 3].map(s => B.filter(b => b.src === s && inB(b.x, b.z)).length), skeletonOk: sk, skeletonFail: skf, osmTrees, trees: trees.length, lamps: lamps.length, steps: steps.length, walls: walls.length, bridges: bridges.length, tiles: index.length, MB: +(bytes / 1e6).toFixed(1), peaks: T.report, invalidIds: invalid };
fs.writeFileSync('data/build-report.json', JSON.stringify(rep, null, 1)); console.log({ ...rep, invalidIds: invalid.length }); console.timeEnd('build');
