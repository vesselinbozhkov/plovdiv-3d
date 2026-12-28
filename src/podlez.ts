// Археологическият подлез: залата с късноантичната сграда „Ирини“ до коридора. Мозаечни подове, останки от зидове, витрини и мазилки по червената стена.
import type { World } from './world'; import { rn, type V2 } from './geom'; import { mozaiki, type Moz } from './mozaiki';
type C3 = [number, number, number]; const hex = (h: string): C3 => { const n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255].map(v => Math.pow(v / 255, 2.2)) as C3; }, O: V2 = [104, 281.5], T: V2 = [.99764, -.06859], S: V2 = [.06859, .99764];
/** a върви на изток по залата, b на юг към коридора. */ const P = (a: number, b: number): V2 => [O[0] + T[0] * a + S[0] * b, O[1] + T[1] * a + S[1] * b];
export const EIR: V2[] = [4, 11, 18, 25, 31].flatMap(a => [-6.6, -2.2, 6.4].map(b => P(a, b)));
interface B_ { box(x: number, y: number, z: number, u: number[], l: number, h: number, w: number, k: C3, kind: number, solid?: boolean): void }
export function eirene(B: B_, y: number, top: number) {
  const bx = (a: number, b: number, y0: number, l: number, h: number, d: number, k: C3, kind = 0, solid = false, r = 0) => { const p = P(a, b), u = [T[0] * Math.cos(r) + S[0] * Math.sin(r), T[1] * Math.cos(r) + S[1] * Math.sin(r)]; B.box(p[0], y + y0, p[1], u, l, h, d, k, kind, solid); }, DRK: C3 = [.03, .035, .04], WD = hex('#5a3a26'), RED = hex('#8e2a30'), PLA = hex('#cdb89a'), LMP: C3 = [1.6, 1.5, 1.25], MR = hex('#d9d2c3'), H = top - y;
  // преградата към коридора: ниско матово стъкло, рамки, отворен вход
  for (const [a0, a1] of [[-.6, 13.2], [15.8, 32.6]]) { const n = Math.round((a1 - a0) / 1.9), w = (a1 - a0) / n; bx((a0 + a1) / 2, 7.86, 0, a1 - a0, .12, .16, DRK, 0, true); bx((a0 + a1) / 2, 7.86, .12, a1 - a0, .85, .03, hex('#b8c9c8'), 8, true); bx((a0 + a1) / 2, 7.86, .97, a1 - a0, .05, .08, DRK); bx((a0 + a1) / 2, 7.86, H - .34, a1 - a0, .34, .16, hex('#7a2a2c')); for (let i = 0; i <= n; i++) bx(a0 + i * w, 7.86, 0, .07, H, .1, DRK, 0, true); }
  bx(14.5, 7.86, H - .34, 2.6, .34, .16, hex('#7a2a2c'));
  // северната стена: дървена ивица с осветени витрини
  bx(16, -7.86, .78, 31, 1.2, .12, WD); for (let i = 0; i < 13; i++) { const a = 2.2 + i * 2.35; bx(a, -7.78, .98, 1.5, .8, .1, hex('#12161a')); bx(a, -7.72, 1.7, 1.4, .04, .04, LMP, 5); for (let k = 0; k < 4; k++) { const h = .14 + .3 * rn(i, k); bx(a - .5 + k * .34, -7.7, 1, .13 + .06 * rn(k, i), h, .06, k % 2 ? hex('#b08a5a') : hex('#8f9a92')); } }
  // източната стена: червена, с откъснати парчета стенопис
  bx(32.55, 0, 0, .1, H, 15.6, RED, 0); for (let i = 0; i < 8; i++) { const b = -6.4 + i * 1.75, h = .5 + .75 * rn(i, 2), w = .7 + .7 * rn(i, 3); for (let k = 0; k < 4; k++) bx(32.47 - k * .004, b + (k - 1.5) * w * .24, .75 + .3 * rn(i, 5) + .12 * rn(i, k), .05, h * (.7 + .3 * rn(k, i)), w * .3, k & 1 ? PLA : hex('#b58d72')); }
  // западната стена: вградени надписи и стълб
  for (let i = 0; i < 4; i++) bx(-.62, -5.4 + i * 3, .7, .1, 1.2, .8, hex('#b8ab95'), 7);
  // останки от зидове около мозайките и мраморният шадраван
  const wl = (a0: number, b0: number, a1: number, b1: number, h: number, d = .6) => { const L = Math.hypot(a1 - a0, b1 - b0), n = Math.max(1, Math.round(L / .62)), r = Math.atan2(b1 - b0, a1 - a0); for (let i = 0; i < n; i++) { const t = (i + .5) / n, k = rn(i + a0 * 3, b0 + 2), a = a0 + (a1 - a0) * t, b = b0 + (b1 - b0) * t; bx(a, b, -.05, L / n + .02, .05 + h * (.55 + .7 * k), d * (.85 + .3 * rn(i, a0)), k > .72 ? hex('#8a6654') : k > .4 ? hex('#9c8e79') : hex('#b3a68f'), 7, true, r); if (rn(i, 9) > .5) bx(a, b, .02 + h * (.55 + .7 * k), L / n * .7, .09, d * .6, hex('#b0a28a'), 7, false, r + rn(i, 4) * .3); } }; wl(1, 5, 12.6, 5, .45); wl(1, -6.8, 1, 5, .35); wl(13, -6.9, 13, .4, .5); wl(13, 3, 13, 5, .5); wl(1, -6.9, 23.6, -6.9, .4); wl(24, -6.8, 24, 4.8, .45); wl(16, 5, 24, 5, .35); wl(24.2, -1, 32, -1, .55);
  bx(7, -1, 0, 1.5, .5, 1.5, MR, 0, true, .785); bx(7, -1, .5, 1.2, .1, 1.2, hex('#f0ebe0'), 0, false, .785); bx(7, -1, .56, .8, .06, .8, hex('#6f6a60'), 0, false, .785); for (const [a, b, h] of [[2.4, -5.8, 1.5], [22.6, -5.7, 1.9], [22.4, 3.8, .9], [27, 2.6, 1.2], [30.5, -5.4, 1.7]]) { bx(a, b, 0, .62, .16, .62, MR, 0, true); bx(a, b, .16, .36, h, .36, MR, 0, true); bx(a, b, .16, .36, h, .36, MR, 0, false, .785); bx(a, b, .16 + h, .54, .16, .54, MR); }
  for (let i = 0; i < 26; i++) { const a = 25 + rn(i, 1) * 6.8, b = 1 + rn(i, 2) * 4.4; bx(a, b, 0, .25 + .5 * rn(i, 3), .12 + .3 * rn(i, 4), .25 + .3 * rn(i, 5), i % 4 ? hex('#a89b86') : hex('#8c6a58'), 7, false, rn(i, 6) * 3); }
  // осветителни ивици по тавана и ребрата му
  for (let a = 2; a < 32; a += 3.2) { bx(a, -.2, H - .16, .22, .16, 15.4, hex('#cfc8ba'), 7); } for (const b of [-6.6, -2.2, 6.4]) for (let a = 3.6; a < 32; a += 3.2) bx(a, b, H - .05, .9, .05, .12, LMP, 5);
}
export function buildPodlez(w: World) {
  const y = ((w.I.under || []) as { id: string; y: number }[]).find(q => q.id === 'p120_290')?.y; if (y === undefined) return { update() { } }; const L: Moz[] = [], pt = (a: number, b: number, h: number) => { const p = P(a, b); return [p[0], y + h, p[1]]; }, fl = (v: Moz['v'], a0: number, a1: number, b0: number, b1: number, W: number, H: number, seed: number, gone: number) => L.push({ v, q: [pt(a0, b1, .03), pt(a1, b1, .03), pt(a1, b0, .03), pt(a0, b0, .03)], W, H, seed, gone, in: .8 });
  fl('krag', 1.4, 12.6, -6.4, 4.6, 1024, 1024, 21, .6); fl('ptici', 13.5, 23.5, -6.4, 4.6, 1024, 1024, 23, .6); fl('esher', 24.5, 32, -6.6, -1.5, 768, 512, 25, .9);
  const m = mozaiki(w, L, P(16, 0), 60);
  // лицето с древното име на града е в подлеза при Чифте баня
  const y2 = ((w.I.under || []) as { id: string; y: number }[]).find(q => q.id === 'p20_-480')?.y ?? y, a: V2 = [15.0, -508.2], b: V2 = [15.33, -512.6], m2 = mozaiki(w, [{ v: 'lice', q: [[a[0], y2 + .1, a[1]], [b[0], y2 + .1, b[1]], [b[0], y2 + 2.42, b[1]], [a[0], y2 + 2.42, a[1]]], W: 1024, H: 540, seed: 27, gone: .1, in: .85 }], [15, -510], 50);
  return { update(p: { x: number; z: number }) { m(p); m2(p); } };
}
