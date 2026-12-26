// Осите на Главната и на улиците в Капана: кои сгради, лампи и настилки са в центъра.
import D from '../data/facades-center.json'; import type { V2 } from './geom';
export const AX = D.axes as unknown as { n: string; z: number; w: number; r: V2[] }[];
export const dist = (x: number, z: number, r: V2[]) => { let d = 1e9; for (let i = 1; i < r.length; i++) { const a = r[i - 1], b = r[i], ux = b[0] - a[0], uz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ux + (z - a[1]) * uz) / (ux * ux + uz * uz || 1))); d = Math.min(d, Math.hypot(x - a[0] - t * ux, z - a[1] - t * uz)); } return d; };
/** Зона на точка: 1 Главната и площадите, 2 Капана, 3 съседните улици, 0 извън центъра. */
export function zoneAt(x: number, z: number, pad = 0): number { let q = 0; for (const a of AX) if (dist(x, z, a.r) < a.w + pad) { if (!q || a.z < q) q = a.z; } return q; }
/** Отсечките на Главната край плочка (винаги 12 или 0, за да е един и същ шейдърът): x0, z0, x1, z1, начало по дължината, вид (2: площад „Централен“). */
export function AXES(X: number, Z: number): number[][] { const o: number[][] = []; for (const a of AX) { if (a.z !== 1) continue; let s = 0; for (let i = 1; i < a.r.length; i++) { const p = a.r[i - 1], q = a.r[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), d = Math.max(Math.min(p[0], q[0]) - X - 128, X - 128 - Math.max(p[0], q[0]), Math.min(p[1], q[1]) - Z - 128, Z - 128 - Math.max(p[1], q[1])); if (d < 60) o.push([p[0], p[1], q[0], q[1], s, Math.min(p[1], q[1]) >= 500 ? 2 : 1]); s += l; } } while (o.length && o.length < 12) o.push([0, 0, 0, 0, 0, 0]); return o; }
