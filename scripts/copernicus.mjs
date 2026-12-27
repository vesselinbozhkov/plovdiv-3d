// Сваля само нужния прозорец от Copernicus GLO-30 (отворени данни в AWS) -> data/raw/cop30.json.
import fs from 'node:fs'; import { fromUrl } from 'geotiff'; import { EXT_BB as BBOX_C } from './geo.mjs';
const OUT = 'data/raw/cop30.json'; if (!fs.existsSync(OUT)) {
  const im = await (await fromUrl('https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N42_00_E024_00_DEM/Copernicus_DSM_COG_10_N42_00_E024_00_DEM.tif')).getImage(), [ox, oy] = im.getOrigin(), [rx, ry] = im.getResolution(), P = .012;
  const x0 = Math.floor((BBOX_C[1] - P - ox) / rx), x1 = Math.ceil((BBOX_C[3] + P - ox) / rx), y0 = Math.floor((BBOX_C[2] + P - oy) / ry), y1 = Math.ceil((BBOX_C[0] - P - oy) / ry);
  const [a] = await im.readRasters({ window: [x0, y0, x1, y1] }); fs.writeFileSync(OUT, JSON.stringify({ lon0: ox + (x0 + .5) * rx, lat0: oy + (y0 + .5) * ry, dx: rx, dy: ry, w: x1 - x0, h: y1 - y0, v: [...a].map(v => +v.toFixed(2)) })); }
const c = JSON.parse(fs.readFileSync(OUT)); console.log('Copernicus', c.w, 'x', c.h, 'мин', c.v.reduce((a, b) => Math.min(a, b)), 'макс', c.v.reduce((a, b) => Math.max(a, b)));
