// Сваля OSM (Overpass, малки плочки, кеш, повторения) и терен (Terrarium z14). Всеки отговор остава в data/raw.
import fs from 'node:fs';
import { BBOX_C } from './geo.mjs';
const SERVERS = ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://maps.mail.ru/osm/tools/overpass/api/interpreter', 'https://overpass.osm.ch/api/interpreter'];
const RAW = 'data/raw'; fs.mkdirSync(RAW, { recursive: true });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const [s, w, n, e] = BBOX_C, NY = 3, NX = 3, jobs = [];
for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
  const b = [s + (n - s) * j / NY, w + (e - w) * i / NX, s + (n - s) * (j + 1) / NY, w + (e - w) * (i + 1) / NX].map(v => v.toFixed(5)).join(',');
  jobs.push([`osm_b_${j}_${i}`, `(way[building](${b});relation[building](${b});way["building:part"](${b});relation["building:part"](${b}););out body geom;`]);
  jobs.push([`osm_o_${j}_${i}`, `(way[highway](${b});way[railway](${b});way[waterway](${b});nwr[natural](${b});way[landuse](${b});relation[landuse](${b});way[leisure](${b});relation[leisure](${b});way[barrier](${b});nwr[historic](${b});nwr[tourism](${b});nwr[amenity=fountain](${b});nwr[amenity=place_of_worship](${b});way["area:highway"](${b});way[man_made](${b}););out body geom;`]);
}
async function one([name, q], k) {
  const file = `${RAW}/${name}.json`;
  if (fs.existsSync(file)) return;
  let wait = 4000;
  for (let a = 0; a < 14; a++) {
    const url = SERVERS[(a + k) % SERVERS.length];
    try {
      const r = await fetch(url, { method: 'POST', headers: { 'User-Agent': 'city-model-research/1.0', 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'data=' + encodeURIComponent(`[out:json][timeout:60];${q}`), signal: AbortSignal.timeout(80000) });
      const t = await r.text();
      if (r.ok) { const d = JSON.parse(t); if (d.elements?.length && !d.remark) { fs.writeFileSync(file, t); console.log('ok', name, d.elements.length, new URL(url).host); return; } }
      console.log('retry', name, r.status, new URL(url).host);
    } catch (x) { console.log('retry', name, x.name, new URL(url).host); }
    await sleep(wait); wait = Math.min(wait * 1.6, 45000);
  }
  console.log('FAILED', name); process.exitCode = 1;
}
async function osm() { let i = 0; await Promise.all([0, 1, 2].map(async k => { while (i < jobs.length) await one(jobs[i++], k); })); }
async function terrain() {
  const z = 14, N = 2 ** z, X = lo => Math.floor((lo + 180) / 360 * N), Y = la => Math.floor((1 - Math.asinh(Math.tan(la * Math.PI / 180)) / Math.PI) / 2 * N);
  for (let x = X(w - .012); x <= X(e + .012); x++) for (let y = Y(n + .01); y <= Y(s - .01); y++) {
    const f = `${RAW}/t_${x}_${y}.png`; if (fs.existsSync(f)) continue;
    const r = await fetch(`https://s3.amazonaws.com/elevation-tiles-prod/terrarium/${z}/${x}/${y}.png`);
    if (!r.ok) { console.log('terrain', x, y, r.status); process.exitCode = 1; continue; }
    fs.writeFileSync(f, Buffer.from(await r.arrayBuffer()));
  }
  console.log('terrain ok');
}
await Promise.all([terrain(), osm()]);
