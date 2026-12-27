// Общи помощни неща за ръчно правената геометрия.
export type V2 = [number, number]; export type C = number[] & { m?: number }; export type Q3 = number[];
export interface Sign { p: Q3; r: V2; w: number; h: number; t: string; c: string }
export interface G { quad(a: Q3, b: Q3, c: Q3, d: Q3, n: C, col: C): void; box(x: number, y: number, z: number, tx: number, tz: number, L: number, h: number, d: number, col: C, nb?: boolean): void; v(x: number, y: number, z: number, nx: number, ny: number, nz: number, c: C): number; ix: { push(x: number, ...m: number[]): number }; base: number; faces: any[]; signs: Sign[]; gl?: G; rm?: G; gy: (x: number, z: number) => number }
// m = материал в src/hero.ts: 0 мазилка, 1 стъкло на етаж, 2 витрина, 3 камък, 4 настилка, 5 боядисан метал, 6 гладка боя, 7 плат, 8 плочи, 9 керемиди, 10 листа и цветя
export const X = (h: string, m = 0): C => { const n = parseInt(h.slice(1), 16), c: C = [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.pow(v / 255, 2.2)); c.m = m; return c; };
export const dk = (c: C, k: number): C => { const o: C = c.map(v => v * k); o.m = c.m; return o; }, as = (c: C, m: number): C => { const o: C = [c[0], c[1], c[2]]; o.m = m; return o; };
export const rn = (a: number, b: number) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
/** Ротационно тяло с гладки нормали: профил [радиус, височина]. */
export function lathe(g: G, x: number, y: number, z: number, P: V2[], c: C, k = 12) { for (let j = 1; j < P.length; j++) { const [r0, h0] = P[j - 1], [r1, h1] = P[j], l = Math.hypot(r1 - r0, h1 - h0) || 1, nr = (h1 - h0) / l, ny = (r0 - r1) / l; let q = -1; for (let i = 0; i <= k; i++) { const a = i / k * 6.28319, C0 = Math.cos(a), S = Math.sin(a), v = g.v(x + C0 * r0, y + h0, z + S * r0, C0 * nr, ny, S * nr, c); g.v(x + C0 * r1, y + h1, z + S * r1, C0 * nr, ny, S * nr, c); if (q >= 0) g.ix.push(q, q + 1, v + 1, q, v + 1, v); q = v; } } }
