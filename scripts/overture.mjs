// Сгради от Overture Maps: контури от Microsoft ML, които липсват в OSM, и налични височини.
import fs from 'node:fs'; import { DuckDBInstance } from '@duckdb/node-api'; import { BBOX_C } from './geo.mjs';
const xml = await (await fetch('https://overturemaps-us-west-2.s3.us-west-2.amazonaws.com/?list-type=2&prefix=release/&delimiter=/')).text();
const rel = [...xml.matchAll(/<Prefix>release\/([0-9][^<]*?)\/<\/Prefix>/g)].map(m => m[1]).sort().pop();
const [s, w, n, e] = BBOX_C, c = await (await DuckDBInstance.create()).connect();
await c.run("INSTALL httpfs;LOAD httpfs;INSTALL spatial;LOAD spatial;SET s3_region='us-west-2';SET threads=8;SET http_timeout=60000;");
const r = await c.runAndReadAll(`SELECT id, ST_AsGeoJSON(geometry) g, height, num_floors, roof_shape, CAST(to_json(sources) AS VARCHAR) src, (bbox.xmin+bbox.xmax)/2 lon,(bbox.ymin+bbox.ymax)/2 lat,(bbox.xmax-bbox.xmin) dx,(bbox.ymax-bbox.ymin) dy FROM read_parquet('s3://overturemaps-us-west-2/release/${rel}/theme=buildings/type=building/*',hive_partitioning=1) WHERE bbox.xmin BETWEEN ${w} AND ${e} AND bbox.ymin BETWEEN ${s} AND ${n}`);
const o = r.getRowObjectsJson(); fs.writeFileSync('data/raw/overture.json', JSON.stringify({ rel, rows: o }));
const cnt = {}; for (const x of o) { const d = JSON.parse(x.src).map(q => q.dataset).join('+') + (x.height ? ' H' : '') + (x.num_floors ? ' F' : ''); cnt[d] = (cnt[d] || 0) + 1; }
console.log(rel, o.length, cnt);
