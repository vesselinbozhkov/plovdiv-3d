// Сгради от Overture Maps: контури от Microsoft ML, които липсват в OSM, и налични височини.
import fs from 'node:fs'; import { DuckDBInstance } from '@duckdb/node-api'; import { BBOX_C, EXT_BB } from './geo.mjs';
const OUT = 'data/raw/overture.json', OLD = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT)) : null, had = new Set((OLD?.rows || []).map(r => r.id)), box = (r, a) => +r.lon >= a[1] && +r.lon <= a[3] && +r.lat >= a[0] && +r.lat <= a[2]; // вече свалената част остава, както е: поправките в data/ сочат към нейните номера
const xml = await (await fetch('https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/?list-type=2&prefix=release/&delimiter=/')).text();
const rel = [...xml.matchAll(/<Prefix>release\/([0-9][^<]*?)\/<\/Prefix>/g)].map(m => m[1]).sort().pop();
const [s, w, n, e] = EXT_BB, c = await (await DuckDBInstance.create()).connect();
await c.run("INSTALL httpfs;LOAD httpfs;INSTALL spatial;LOAD spatial;SET s3_region='us-west-2';SET threads=8;SET http_timeout=60000;");
const r = await c.runAndReadAll(`SELECT id, ST_AsGeoJSON(geometry) g, height, num_floors, roof_shape, CAST(to_json(sources) AS VARCHAR) src, (bbox.xmin+bbox.xmax)/2 lon,(bbox.ymin+bbox.ymax)/2 lat,(bbox.xmax-bbox.xmin) dx,(bbox.ymax-bbox.ymin) dy FROM read_parquet('s3://overturemaps-us-west-2/release/${rel}/theme=buildings/type=building/*',hive_partitioning=1) WHERE bbox.xmin BETWEEN ${w} AND ${e} AND bbox.ymin BETWEEN ${s} AND ${n}`);
let o = r.getRowObjectsJson(); if (OLD) { const a = OLD.bb || BBOX_C; o = OLD.rows.concat(o.filter(q => !had.has(q.id) && !box(q, a))); } fs.writeFileSync(OUT, JSON.stringify({ rel: OLD ? OLD.rel + '+' + rel : rel, bb: EXT_BB, rows: o }));
const cnt = {}; for (const x of o) { const d = JSON.parse(x.src).map(q => q.dataset).join('+') + (x.height ? ' H' : '') + (x.num_floors ? ' F' : ''); cnt[d] = (cnt[d] || 0) + 1; }
console.log(rel, o.length, cnt);
