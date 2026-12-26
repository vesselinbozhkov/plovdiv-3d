// Западният край на Гребния канал: последните 850 м излизат извън държавните данни, затова теренът, тревата и дърветата тук се правят по оста на канала.
// Водното огледало и алеите са по OSM; брегът продължава плавно разреза от ръба на картата.
import * as THREE from 'three'; import type { V2 } from './geom'; import { rn } from './geom';
export const XE = -3584, BED = 159.2, SHORE = 162;
/** Правите брегове: начало, посока на запад и нормала навън от водата. */
const SE: V2 = [-3193.59, 206.49], SW: V2 = [-4354.85, 1196.38], NW: V2 = [-4437.15, 1101.65], NE: V2 = [-2744.43, -348.98];
const un = (a: V2, b: V2): V2 => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; }, DS = un(SE, SW), DN = un(NE, NW), DW = un(SW, NW), NS: V2 = [DS[1], -DS[0]], NN: V2 = [-DN[1], DN[0]], NW_: V2 = [DW[1], -DW[0]];
/** Разстояние до брега: отрицателно във водата; кой бряг е най-близо (0 юг, 1 север, 2 запад). */
export function shore(x: number, z: number): [number, number] { const a = (x - SE[0]) * NS[0] + (z - SE[1]) * NS[1], b = (x - NW[0]) * NN[0] + (z - NW[1]) * NN[1], c = (x - SW[0]) * NW_[0] + (z - SW[1]) * NW_[1]; return a > b && a > c ? [a, 0] : b > c ? [b, 1] : [c, 2]; }
const sm = (t: number) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
export class West {
  /** Плочките по 256 м западно от картата: [i, j]. */ tiles: V2[] = [[-1, 10], [-1, 11], [-1, 12], [-1, 13], [-2, 11], [-2, 12], [-2, 13], [-2, 14], [-3, 12], [-3, 13], [-3, 14], [-3, 15], [-4, 13], [-4, 14], [-4, 15]];
  constructor(private edge: (z: number) => number) { }
  at(x: number, z: number) { const [d] = shore(x, z), e = sm((XE - x) / 70); let y = d < -2.2 ? BED : d < 0 ? BED + (SHORE - BED) * (1 + d / 2.2) : SHORE + .9 * sm((d - 10) / 45) + (Math.sin(x * .031 + z * .017) * .5 + Math.sin(z * .043 - x * .012) * .35) * sm((d - 12) / 50); if (e < 1) { const g = this.edge(z - (XE - x) * .8524); y = g + (y - g) * e; } return y; }
  /** Докъде може да се върви. */ ok(x: number, z: number) { return x <= XE && x > -4590 && shore(x, z)[0] < 95; }
  covers(x: number, z: number) { return this.tiles.some(([i, j]) => x >= XE + i * 256 - 1 && x <= XE + (i + 1) * 256 + 1 && z >= -2560 + j * 256 - 1 && z <= -2560 + (j + 1) * 256 + 1); }
  /** Земята: трева край алеите, суха пръст и шума под дърветата. */
  splat(X: number, Z: number) { const n = 128, d = new Uint8Array(n * n * 4); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = X - 128 + (i + .5) * 2, z = Z - 128 + (j + .5) * 2, [s, k] = shore(x, z), g = (.55 + .45 * Math.sin(x * .09 + z * .05) * Math.sin(z * .07)) * (s < 26 ? 1 : .55), o = (j * n + i) * 4; if (k === 2 && s > 0 && s < 17 || s > 0 && s < 1.5) d[o] = 255; else d[o + 2] = Math.round(255 * Math.min(1, g)); d[o + 3] = 255; } const t = new THREE.DataTexture(d, n, n); t.magFilter = t.minFilter = THREE.LinearFilter; t.colorSpace = THREE.NoColorSpace; t.needsUpdate = true; return t; }
  /** Крайбрежният парк: [x, y, z, вид, височина]. */
  trees(X: number, Z: number) { const o: number[] = []; for (let a = 0; a < 32; a++) for (let b = 0; b < 32; b++) { const s = X * 1.3 + a * 7.7, t = Z * .7 + b * 3.1, x = X - 128 + (a + rn(s, t)) * 8, z = Z - 128 + (b + rn(t, s + 4)) * 8, [d, k] = shore(x, z), v = rn(s + 9, t + 2); if (d < (k === 2 ? 24 : 10.5) || d > 190 || v > (d < 22 ? .42 : d < 90 ? .75 : .5) || Math.hypot(x + 3718, z - 432) < 9 || Math.abs((x + 3697) * .707 + (z - 453) * .707) < 5 && d < 62 && k === 1) continue; const h = d < 20 ? 6 + v * 16 : 9 + v * 13; o.push(x, this.at(x, z), z, v < .05 ? 1 : v < .1 && d > 20 ? 5 : 0, v < .1 && v >= .05 && d > 20 ? 1.6 : h); } return new Float32Array(o); }
}
