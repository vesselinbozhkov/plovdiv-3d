// Локална метрична проекция: 1 = 1 м, +X изток, +Y нагоре, -Z север (същите формули като scripts/geo.mjs).
const f = 42.1475 * Math.PI / 180;
export const MLAT = 111132.954 - 559.822 * Math.cos(2 * f) + 1.175 * Math.cos(4 * f), MLON = 111412.84 * Math.cos(f) - 93.5 * Math.cos(3 * f) + .118 * Math.cos(5 * f);
export const project = (lat: number, lon: number): [number, number] => [(lon - 24.75) * MLON, -(lat - 42.1475) * MLAT];
export const unproject = (x: number, z: number): [number, number] => [42.1475 - z / MLAT, 24.75 + x / MLON];
export function inRing(x: number, z: number, r: number[][]) { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > z) !== (r[j][1] > z) && x < (r[j][0] - r[i][0]) * (z - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; }
