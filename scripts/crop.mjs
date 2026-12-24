// node scripts/crop.mjs x0 z0 x1 z1 out.png  - изрязва картата (2 м/px) за преглед
import fs from 'node:fs'; import { PNG } from 'pngjs'; const [x0, z0, x1, z1] = process.argv.slice(2, 6).map(Number), I = JSON.parse(fs.readFileSync('public/data/index.json')), p = PNG.sync.read(fs.readFileSync('public/data/map.png'));
const a = (x0 - I.ox) >> 1, b = (z0 - I.oz) >> 1, w = (x1 - x0) >> 1, h = (z1 - z0) >> 1, o = new PNG({ width: w, height: h }); PNG.bitblt(p, o, a, b, w, h, 0, 0); fs.writeFileSync(process.argv[6], PNG.sync.write(o));
