// Разделя тежката геометрия на плочката на клетки: извън кадъра не се рисуват, а дребните триъгълници (последни в списъка) отпадат отдалеч и в сенките.
import * as THREE from 'three';
export interface Cell { s: number; c: number; n: number; b: number[] }
/** Пренарежда индекса по клетки и по едрина. s: начало, c: само едрите, n: всички, b: сфера. Вика се в работника. */
export function cells(o: { p: Float32Array; i: Uint32Array | Uint16Array; cells?: Cell[] }, X: number, Z: number, size = 32, big = .3) {
  const { p, i } = o, nt = i.length / 3, G = Math.ceil(300 / size), key = new Uint16Array(nt), cnt = new Uint32Array(G * G * 2 + 1), cl = (v: number) => Math.max(0, Math.min(G - 1, Math.floor((v + 150) / size)));
  for (let t = 0; t < nt; t++) { const a = i[t * 3] * 3, b = i[t * 3 + 1] * 3, c = i[t * 3 + 2] * 3, e = (u: number, v: number) => (p[u] - p[v]) ** 2 + (p[u + 1] - p[v + 1]) ** 2 + (p[u + 2] - p[v + 2]) ** 2, L = Math.max(e(a, b), e(b, c), e(c, a)); const k = (cl((p[a + 2] + p[b + 2] + p[c + 2]) / 3 - Z) * G + cl((p[a] + p[b] + p[c]) / 3 - X)) * 2 + (L > big * big ? 0 : 1); key[t] = k; cnt[k + 1]++; }
  for (let k = 1; k < cnt.length; k++) cnt[k] += cnt[k - 1]; const at = cnt.slice(), J = new (i.constructor as any)(i.length); for (let t = 0; t < nt; t++) { const q = at[key[t]]++ * 3; J[q] = i[t * 3]; J[q + 1] = i[t * 3 + 1]; J[q + 2] = i[t * 3 + 2]; }
  const C: Cell[] = []; for (let k = 0; k < G * G; k++) { const s = cnt[k * 2] * 3, m = cnt[k * 2 + 1] * 3, e = cnt[k * 2 + 2] * 3; if (e === s) continue; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let q = s; q < e; q++) for (let d = 0; d < 3; d++) { const v = p[J[q] * 3 + d]; if (v < lo[d]) lo[d] = v; if (v > hi[d]) hi[d] = v; } C.push({ s, c: m - s, n: e - s, b: [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2] }); }
  o.i = J; o.cells = C; return o;
}
/** Мрежи с общи върхове, по една на клетка. */
export function cellMeshes(g: THREE.BufferGeometry, C: Cell[], m: THREE.Material, shadow: boolean) {
  const I = g.index!.array; return C.map(c => { const q = new THREE.BufferGeometry(); for (const k of Object.keys(g.attributes)) q.setAttribute(k, g.attributes[k]); q.setIndex(new THREE.BufferAttribute(I.subarray(c.s, c.s + c.n), 1)); q.boundingSphere = new THREE.Sphere(new THREE.Vector3(c.b[0], c.b[1], c.b[2]), c.b[3]); const me = new THREE.Mesh(q, m); me.castShadow = shadow; me.receiveShadow = true; me.matrixAutoUpdate = false; me.userData.cell = c; me.userData.full = true; me.onBeforeShadow = () => q.setDrawRange(0, c.c); me.onAfterShadow = () => q.setDrawRange(0, me.userData.full ? Infinity : c.c); return me; });
}
/** Дребното се рисува само до D метра; сенки само наблизо. */
export function cellLod(me: THREE.Mesh, x: number, y: number, z: number, D: number, sh: boolean) { const c = me.userData.cell as Cell, d = Math.hypot(x - c.b[0], y - c.b[1], z - c.b[2]) - c.b[3], f = d < D; if (f !== me.userData.full) { me.userData.full = f; me.geometry.setDrawRange(0, f ? Infinity : c.c); } me.castShadow = sh && c.c > 0 && d < 150; }
