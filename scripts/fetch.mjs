// Сваля OSM (Overpass, малки плочки, кеш, повторения). Всеки отговор остава в data/raw.
import fs from 'node:fs';
import { BBOX_C, EXT_BB } from './geo.mjs';
const SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
const RAW = 'data/raw'; fs.mkdirSync(RAW, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const [s, w, n, e] = BBOX_C, NY = 3, NX = 3, jobs = [];
const M = [42.1150, 24.7064, 42.1708, 24.7936], cells = []; for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) cells.push([j, i, [s + (n - s) * j / NY, w + (e - w) * i / NX, s + (n - s) * (j + 1) / NY, w + (e - w) * (i + 1) / NX]]);
cells.push(['r', 'w', [M[0], M[1], M[2], w]], ['r', 'e', [M[0], e, M[2], M[3]]], ['r', 's', [M[0], w, s, e]], ['r', 'n', [n, w, M[2], e]]); // рамката до края на стария модел
const X = EXT_BB, wide = [], cut = (k, a, nx, ny) => { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) wide.push([k + j, i, [a[0] + (a[2] - a[0]) * j / ny, a[1] + (a[3] - a[1]) * i / nx, a[0] + (a[2] - a[0]) * (j + 1) / ny, a[1] + (a[3] - a[1]) * (i + 1) / nx]]); };
cut('zw', [M[0], X[1], M[2], M[1]], 2, 4); cut('ze', [M[0], M[3], M[2], X[3]], 1, 4); cut('zs', [X[0], X[1], M[0], X[3]], 7, 2); cut('zn', [M[2], X[1], X[2], X[3]], 5, 1); cells.push(...wide); // от него до границата на града
for (const [j, i, q] of cells) {
  const b = q.map(v => v.toFixed(5)).join(',');
  jobs.push([`osm_b_${j}_${i}`, `(way[building](${b});relation[building](${b});way["building:part"](${b});relation["building:part"](${b}););out body geom;`]);
  jobs.push([`osm_o_${j}_${i}`, `(way[highway](${b});way[railway](${b});way[waterway](${b});nwr[natural](${b});way[landuse](${b});relation[landuse](${b});way[leisure](${b});relation[leisure](${b});way[barrier](${b});nwr[historic](${b});nwr[tourism](${b});nwr[amenity=fountain](${b});nwr[amenity=place_of_worship](${b});way["area:highway"](${b});way[man_made](${b}););out body geom;`]);
}
for (const [nm, bb] of [['osm_x_all', BBOX_C], ['osm_x_rw', [M[0], M[1], M[2], w]], ['osm_x_re', [M[0], e, M[2], M[3]]], ['osm_x_rs', [M[0], w, s, e]], ['osm_x_rn', [n, w, M[2], e]], ...wide.map(([j, i, q]) => [`osm_x_${j}_${i}`, q])]) { const b = bb.map(v => v.toFixed(5)).join(','); jobs.push([nm, `(nwr[amenity~"^(parking|bench|fuel|market|school|kindergarten)$"](${b});node[highway~"^(crossing|traffic_signals|bus_stop|street_lamp)$"](${b});nwr[shop](${b});nwr[amenity~"^(cafe|restaurant|bar|bank|pharmacy|fast_food|pub)$"](${b}););out body geom;`]); }
async function one([name, q], k) {
  const file = `${RAW}/${name}.json`;
  if (fs.existsSync(file)) return;
  let wait = 4000, empty = 0;
  for (let a = 0; a < 14; a++) {
    const url = SERVERS[(a + k) % SERVERS.length];
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'User-Agent': 'city-model-research/1.0', 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(`[out:json][timeout:60];${q}`), signal: AbortSignal.timeout(80000) });
      const t = await r.text();
      const d = r.ok ? JSON.parse(t) : null; if (d) { if (d.elements?.length && !d.remark) { fs.writeFileSync(file, t); console.log('ok', name, d.elements.length, new URL(url).host); return; } }
      if (r.ok && !d?.remark && ++empty > 2) { fs.writeFileSync(file, t); console.log('празно', name); return; } /* поле без такива обекти */ console.log('retry', name, r.status, new URL(url).host);
    } catch (x) { console.log('retry', name, x.name, new URL(url).host); }
    await sleep(wait); wait = Math.min(wait * 1.6, 45000);
  }
  console.log('FAILED', name); process.exitCode = 1;
}
async function osm() { let i = 0; await Promise.all([0, 1, 2].map(async k => { while (i < jobs.length) await one(jobs[i++], k); })); }
await osm();
