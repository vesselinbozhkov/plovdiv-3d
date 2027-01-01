// Звукът на отделните коли и автобуси: гуми според скоростта, двигател според оборотите, въздух и врати по спирките.
// Гласовете са малко и се дават на най-чуваемите; останалото движение е в общия фон (src/zvuk.ts).
import * as THREE from 'three'; import { S } from './nastroiki'; import { stena } from './zvuk-mesta'; import type { World } from './world'; import type { Car, Traffic } from './traffic';
export interface Kit { ctx: AudioContext; /** навън */ far: AudioNode; /** при играча, под земята */ dry: AudioNode; loop(n: string, at: number, to: AudioNode): AudioBufferSourceNode; shot(n: string, at: number, dur: number, gain: number, rate: number, to: AudioNode): void; panner(ref: number, to: AudioNode): PannerNode }
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), DOOR = 2.2, FAR = 110;
/** Дизел ли е: старите, вановете и бусовете по-често. Колата си остава една и съща през цялото време. */
const diesel = (c: Car) => (c.id * 7919 % 100) / 100 < (c.K >= 7 || c.K === 3 || c.K === 6 ? .6 : .38);
/** Обороти спрямо празния ход: скоростите се сменят, затова тонът расте и пада на стъпала. */
function rev(c: Car) { const G = c.bus ? [0, 3.5, 7, 11, 16, 30] : [0, 4.5, 9, 14, 21, 40]; let i = 1; while (i < G.length - 1 && c.v > G[i]) i++; const t = (c.v - G[i - 1]) / (G[i] - G[i - 1]), lo = i > 1 ? 1.45 : 1, top = c.bus ? 1.95 : 2.5; return lo + (top - lo) * t * (c.ac > .2 ? 1 : .6); }
interface Voice { c: Car | null; p: PannerNode; lp: BiquadFilterNode; out: GainNode; inn: GainNode; tg: GainNode; eg: GainNode; tyre: AudioBufferSourceNode; eng: Partial<Record<'b' | 'd' | 'a', { s: AudioBufferSourceNode; g: GainNode }>>; occ: number; rv: number; age: number; dw: number; d: number; wait: number }
export class Koli {
  V: Voice[] = []; private t = 9; /** за проверките */ log = { near: 0, bus: 0, ev: [] as string[] }; private o = new THREE.Vector3(); private turn = 0; private q = new THREE.Vector3();
  constructor(private w: World, private k: Kit) { for (let i = 0; i < 8; i++) this.V.push(this.voice(i)); }
  /** Гласове 0–5 са за коли, 6 и 7 за автобуси. */
  private voice(i: number): Voice { const { ctx, far, dry, loop, panner } = this.k, G = (v: number, to: AudioNode) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; }, out = G(1, far), inn = G(0, dry), p = panner(5.5, out); p.connect(inn); const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = .2; lp.connect(p); const tg = G(0, lp), eg = G(0, lp), eng: Voice['eng'] = {}; for (const n of i > 5 ? ['a'] as const : ['b', 'd'] as const) { const g = G(n === 'a' ? 1 : 0, eg); eng[n] = { g, s: loop('motor-' + n, i * .37 % 1, g) }; } return { c: null, p, lp, out, inn, tg, eg, tyre: loop(i % 2 ? 'guma-a' : 'guma-b', i * .29 % 1, tg), eng, occ: 1, rv: 1, age: 0, dw: 0, d: 0, wait: 0 }; }
  /** Има ли сграда между ухото и колата. Гледа се над паркираните коли и оградите: те не спират звука. */
  private blocked(a: THREE.Vector3, c: Car) { const q = this.q.set(c.x, (c.y0 + c.y1) / 2 + 2.5, c.z), o = this.o.copy(a); o.y += .8; const L = q.distanceTo(o) - 2.6; if (L < 3) return false; return stena(this.w, o, this.q.sub(o).normalize(), L) < L; }
  /** до Мильо колите се отдръпват */ duck = 1;
  has(c: Car) { return this.V.some(v => v.c === c); }
  private low(c: Car) { return (c.y0 + c.y1) / 2 < this.w.at(c.x, c.z) - 1.5; }
  update(dt: number, ear: THREE.Vector3, tr: Traffic, under: number) {
    const T = this.k.ctx.currentTime, nc = S.lod < 1 ? 4 : 6; if ((this.t += dt) > .3) { this.t = 0; this.assign(ear, tr, nc); }
    { const v = this.V[this.turn = (this.turn + 1) % 8]; if (v.c) v.occ += ((this.blocked(ear, v.c) ? 0 : 1) - v.occ) * .35; } // по една кола на кадър
    let near = 0, bus = 0; const half = this.turn & 1; /* гласовете се опресняват през кадър, половината наведнъж */ const d1 = dt; for (let vi = 0; vi < 8; vi++) {
      const v = this.V[vi], c = v.c; v.age += d1; v.wait += d1; if (!c) continue; near++; if (c.bus) bus++; if ((vi & 1) !== half) continue; const dt = v.wait; v.wait = 0; const y = (c.y0 + c.y1) / 2 + .6, dx = c.x - ear.x, dy = y - ear.y, dz = c.z - ear.z, d = Math.hypot(dx, dy, dz) || 1; if (c.dead || d > FAR + 15) { this.free(v); continue; }
      v.p.positionX.setTargetAtTime(c.x, T, .045); v.p.positionY.setTargetAtTime(y, T, .045); v.p.positionZ.setTargetAtTime(c.z, T, .045); const dop = 1 / (1 + clamp((d - (v.d || d)) / Math.max(dt, .008), -25, 25) / 343); v.d = d;
      const edge = clamp((FAR - d) / 35), in0 = clamp(v.age / .5), g = this.duck * edge * in0 * (.3 + .7 * v.occ), sp = c.v / 13; v.rv += (rev(c) - v.rv) * Math.min(1, dt * 5);
      v.tg.gain.setTargetAtTime(g * Math.min(1.5, Math.pow(sp, 1.35)) * (c.bus ? 1.7 : 1.6), T, .06); v.tyre.playbackRate.setTargetAtTime((c.bus ? .74 : .86 + c.k * .12) * (.72 + .3 * Math.min(1.4, sp)) * dop, T, .06);
      v.eg.gain.setTargetAtTime(g * (c.bus ? .85 : .3) * (1 + 1.1 * clamp(c.ac / 1.6) + .35 * (v.rv - 1)), T, .09); for (const e of Object.values(v.eng)) e!.s.playbackRate.setTargetAtTime(v.rv * (c.bus ? 1 : .92 + c.k * .18) * dop, T, .07);
      // въздухът и сградите взимат първо високите честоти
      v.lp.frequency.setTargetAtTime(Math.max(600, 15000 * Math.exp(-d / 30)) * (.14 + .86 * v.occ), T, .1); const same = under > .5 && this.low(c) ? 1 : 0; v.inn.gain.setTargetAtTime(same * .7, T, .15); v.out.gain.setTargetAtTime((1 - same) * (this.low(c) && !same ? .25 : 1), T, .15);
      if (c.bus) { // спирката: въздух, отваряне; малко преди тръгване затваряне и пак въздух
        const L = this.log, ev = (n: number, del: number, gain: number, dur = DOOR - .05) => setTimeout(() => { if (v.c === c) this.k.shot('vrati', n * DOOR, dur, gain * (.3 + .7 * v.occ), .96 + c.k * .08, v.lp); }, del); if (c.dwell > 0 && v.dw <= 0 && v.age > .4) { ev(2, 150, .9, 1.3); ev(0, 1100, 2.2); L.ev.push(c.id + ' отваря'); } if (c.dwell > 0 && c.dwell <= 2.4 && v.dw > 2.4) { ev(1, 0, 2.2); ev(3, 2050, .8, 1.1); L.ev.push(c.id + ' затваря'); } v.dw = c.dwell; if (L.ev.length > 40) L.ev.splice(0, 20); }
    } this.log.near = near; this.log.bus = bus;
  }
  private free(v: Voice) { const T = this.k.ctx.currentTime; v.tg.gain.setTargetAtTime(0, T, .08); v.eg.gain.setTargetAtTime(0, T, .08); v.c = null; v.d = 0; v.age = -.35; }
  private assign(ear: THREE.Vector3, tr: Traffic, nc: number) {
    const A = tr.cars.filter(c => !c.dead).map(c => ({ c, s: Math.hypot(c.x - ear.x, c.z - ear.z) * (c.v < 1 && !c.bus ? 1.5 : 1) })).filter(a => a.s < FAR).sort((a, b) => a.s - b.s), want = new Set([...A.filter(a => !a.c.bus).slice(0, nc), ...A.filter(a => a.c.bus).slice(0, 2)].map(a => a.c));
    for (const v of this.V) if (v.c && !want.has(v.c)) { // гласът минава към друга кола само ако тя е поне с 6 m по-близо: иначе би прескачал между две еднакво далечни
      const r = A.find(a => a.c === v.c), nov = r && A.filter(a => a.c.bus === v.c!.bus && want.has(a.c) && !this.has(a.c)).pop(); if (r && nov && nov.s > r.s - 6) { want.delete(nov.c); want.add(v.c); } else this.free(v); }
    for (const c of want) { if (this.V.some(v => v.c === c)) continue; const v = this.V.find((v, i) => !v.c && v.age >= 0 && (c.bus ? i > 5 : i < nc)); if (!v) continue; v.c = c; v.age = 0; v.d = 0; v.dw = c.dwell; v.rv = rev(c); v.occ = this.blocked(ear, c) ? 0 : 1; if (!c.bus) { const D = diesel(c), T = this.k.ctx.currentTime; v.eng.b!.g.gain.setValueAtTime(D ? 0 : .8, T); v.eng.d!.g.gain.setValueAtTime(D ? 1.15 : 0, T); } const T = this.k.ctx.currentTime; v.p.positionX.cancelScheduledValues(T); v.p.positionY.cancelScheduledValues(T); v.p.positionZ.cancelScheduledValues(T); v.p.positionX.setValueAtTime(c.x, T); v.p.positionY.setValueAtTime((c.y0 + c.y1) / 2 + .6, T); v.p.positionZ.setValueAtTime(c.z, T); }
  }
}
