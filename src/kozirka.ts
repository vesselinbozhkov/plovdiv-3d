// Голямата козирка на автобусната спирка пред Централна гара: наклонени крила върху метални колони, под нея пейки. По снимка (p54); размерите са на око.
import { seen } from './nastroiki'; import type { World } from './world'; import { X, type Q3, type V2 } from './geom'; import { Build, free, type At } from './central'; import { post, tube } from './parts';
const TOP = X('#a9acad', 17), UND = X('#b3ab9b', 17), IRN = X('#70767a', 17), STO = X('#cbbfa6', 16), WOD = X('#7a5a3c', 6);
/** Средата на козирката, посоката на булеварда и броят на полетата. */ const C: V2 = [-700.9, 1403.9], D: V2 = [.9659, -.2588], N = 4, W = 5.2;
export function buildKozirka(w: World) {
  const at: At = (x, z) => w.at(x, z), g = new Build(at), S: V2 = [-D[1], D[0]], P = (u: number, v: number, y: number): Q3 => [C[0] + D[0] * u + S[0] * v, y, C[1] + D[1] * u + S[1] * v], Y = at(C[0], C[1]); g.base = Y;
  for (let i = 0; i < N; i++) { const a = (i - N / 2) * W + .15, b = a + W - .3, m = (a + b) / 2; // всяко поле е крило, вдигнато към улицата
    const q: Q3[] = [P(a, -2.6, Y + 4.3), P(b, -2.6, Y + 4.3), P(b, 2.4, Y + 3), P(a, 2.4, Y + 3)], lo = q.map(p => [p[0], p[1] - .16, p[2]] as Q3); g.face(q[3], q[2], q[1], q[0], TOP); g.face(lo[0], lo[1], lo[2], lo[3], UND); for (let k = 0; k < 4; k++) { const n = (k + 1) % 4; g.face(lo[n], lo[k], q[k], q[n], IRN); g.face(lo[k], lo[n], q[n], q[k], IRN); }
    for (let k = 1; k < 5; k++) { const u = a + (b - a) * k / 5; tube(g, P(u, -2.5, Y + 4.1), P(u, 2.3, Y + 2.84), .035, IRN, 4); }
    const c = P(m, .7, 0), y = at(c[0], c[2]); post(g, c[0], y - .2, c[2], Y + 3.3, .2, IRN, D); for (const s of [-1, 1]) tube(g, [c[0], Y + 2.3, c[2]], P(m + s * 1.7, -1, Y + 3.72), .05, IRN, 5);
    const e = P(m + W / 2 - .15, 1.2, 0), ye = at(e[0], e[2]); if (i < N - 1) { g.box(e[0], ye - .1, e[2], D[0], D[1], 1.9, .5, .45, STO); g.box(e[0], ye + .4, e[2], D[0], D[1], 1.9, .06, .5, WOD); } }
  return { finish() { const m = g.mesh(w.mats.hero); w.scene.add(m); w.addStatic(g.col); this.m = m; free(g); }, m: null as any, update(c: { x: number; z: number }) { if (this.m) this.m.visible = seen(c, C[0], C[1], 500); } };
}
