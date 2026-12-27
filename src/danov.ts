// Улица „Христо Г. Данов“: чугунените лампи с две рамена, колчетата по южния тротоар, белите кълба край градината, каменната ограда с железните порти при № 23 и автоматът за паркиране.
// Местата са от scripts/danov.mjs (data/danov.json), видът е по снимки (docs/references.md). Фасадите са описани в data/facades-center.json.
import * as THREE from 'three'; import type { World } from './world'; import { Mesher } from './builder'; import { ornate } from './center-street'; import { X, dk, lathe, type C, type Q3, type V2 } from './geom'; import { Build, free, len, lerp, type At } from './central'; import { post } from './parts'; import { seen } from './nastroiki'; import { globe, lampsNear } from './gradina'; import { bollard } from './ruski'; import D from '../data/danov.json';
const GRY = X('#85827b', 3), STN = X('#8d877b', 3), CAP = X('#a19b8e', 3), STL = X('#4b5058', 5), BLU = X('#1f3f7a', 6), WHT = X('#e6e8ea', 6), DRK = X('#23262a', 6), POL = X('#a9aca9', 3);
/** Каменно колче с топка, както е до средата на улицата. */
function stone(g: Build, p: V2) { const y = g.gy(...p); lathe(g, p[0], y - .1, p[1], [[.11, 0], [.11, .2], [.085, .24], [.075, .78], [.1, .8], [.1, .85], [.04, .88]], GRY, 8); lathe(g, p[0], y, p[1], [[.03, .76], [.09, .82], [.1, .88], [.07, .96], [0, .99]], GRY, 8); }
/** Дворната ограда: зид от ломен камък, стълбове с пирамидални шапки и плътни стоманени пана. */
function fence(g: Build, at: At, a: V2, b: V2, step: number, gate = -1) {
  const L = len(a, b), n = Math.max(1, Math.round(L / step)), t: V2 = [(b[0] - a[0]) / L, (b[1] - a[1]) / L]; const P = (i: number) => lerp(a, b, i / n);
  for (let i = 0; i <= n; i++) { const p = P(i), y = at(...p); post(g, p[0], y - .4, p[1], y + 2.35, .52, STN, t); g.box(p[0], y + 2.35, p[1], t[0], t[1], .64, .1, .64, CAP); for (let k = 0; k < 3; k++) g.box(p[0], y + 2.45 + k * .1, p[1], t[0], t[1], .5 - k * .15, .1, .5 - k * .15, CAP); }
  for (let i = 0; i < n; i++) { const m = lerp(P(i), P(i + 1), .5), w = L / n - .5, y = Math.min(at(...P(i)), at(...P(i + 1))), y0 = i === gate ? .08 : .95; g.solid = true; if (i !== gate) g.box(m[0], y - .4, m[1], t[0], t[1], w, 1.3, .34, STN); g.box(m[0], y + y0, m[1], t[0], t[1], w, 2.2 - y0, .05, STL); g.solid = false; if (i !== gate) g.box(m[0], y + .9, m[1], t[0], t[1], w, .07, .42, CAP);
    for (const h of [y0 + .1, 2.08]) g.box(m[0], y + h, m[1], t[0], t[1], w, .06, .09, dk(STL, .75)); for (const e of [-.5, 0, .5]) g.box(m[0] + t[0] * w * e * .96, y + y0, m[1] + t[1] * w * e * .96, t[0], t[1], .06, 2.2 - y0, .09, dk(STL, .75)); }
}
/** Автомат за паркиране: синя колона с козирка. */
function meter(g: Build, [x, z, tx, tz]: number[]) { const y = g.gy(x, z); g.solid = true; g.box(x, y, z, tx, tz, .3, 1.62, .24, BLU); g.solid = false; g.box(x, y + 1.62, z, tx, tz, .42, .09, .4, DRK); for (const s of [-1, 1]) { const q: V2 = [x - tz * .122 * s, z + tx * .122 * s]; g.box(q[0], y + 1.2, q[1], tx, tz, .18, .22, .01, WHT); g.box(q[0], y + .85, q[1], tx, tz, .2, .16, .012, DRK); } }
export function buildDanov(w: World) {
  const at: At = (x, z) => w.at(x, z), P = D as unknown as Record<string, number[][]>, LL: Q3[] = [], chunks = [0, 1, 2].map(() => new Build(at)), G = (x: number) => chunks[x > -345 ? 0 : x > -500 ? 1 : 2], B = new Mesher(), v = (p: number[]): V2 => [p[0], p[1]]; B.solid = false;
  for (const p of P.grey) stone(G(p[0]), v(p)); for (const p of P.black) bollard(G(p[0]), v(p), false, 1); for (const p of P.globes) globe(G(p[0]), B, at, v(p), LL, 4.2, POL as C); for (const p of P.signs) meter(G(p[0]), p);
  // лампите се заграждат с тесен стълб, който спира играча
  const f = G(-410); fence(f, at, [-425.9, -83.6], [-409.6, -81.2], 3.2, 3); fence(f, at, [-409.6, -81.2], [-408.6, -75], 3.2);
  const O: [THREE.Object3D, number, number][] = []; for (const [x, z] of P.lamps) LL.push([x, at(x, z) + 3.5, z]);
  const lamps = () => {
    const [iron, bulb] = ornate(false), n = P.lamps.length, A = new THREE.InstancedMesh(iron.mesh(w.mats.lamp).geometry, w.mats.lamp, n), U = new THREE.InstancedMesh(bulb.mesh(w.mats.bulb).geometry, w.mats.bulb, n), M = new THREE.Matrix4(), col: number[] = [];
    P.lamps.forEach(([x, z, tx, tz], i) => { const y = at(x, z); M.makeRotationY(Math.atan2(-tz, tx)).setPosition(x, y - .05, z); A.setMatrixAt(i, M); U.setMatrixAt(i, M); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((p, k, q) => [p, q[(k + 1) % 4]])) { const p = [x + a[0] * .15, z + a[1] * .15], q = [x + b[0] * .15, z + b[1] * .15]; col.push(p[0], y - .2, p[1], q[0], y - .2, q[1], q[0], y + 2.4, q[1], p[0], y - .2, p[1], q[0], y + 2.4, q[1], p[0], y + 2.4, p[1]); } });
    A.castShadow = true; for (const m of [A, U]) m.computeBoundingSphere(); w.scene.add(A, U); w.addStatic(col); O.push([A, -350, 520], [U, -350, 700]);
  };
  return { lampsAt: (p: { x: number; z: number }) => lampsNear(LL, p), finish() { chunks.forEach((g, i) => { if (!g.p.length) return; const m = g.mesh(w.mats.hero); w.scene.add(m); w.addStatic(g.col); O.push([m, [-300, -430, -650][i], 260]); free(g); }); const b = B.mesh(w.mats.bulb); w.scene.add(b); O.push([b, -640, 600]); lamps(); free(B); }, update(p: { x: number; z: number }) { for (const [m, x, d] of O) m.visible = seen(p, x, -110, d); } };
}
