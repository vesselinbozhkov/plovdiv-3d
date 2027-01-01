// Звукът: стъпки според настилката, градски фон според часа, дърветата, колите и хората наоколо, фонтани и кънтеж под земята.
// Файловете са в public/zvuk; правят се от scripts/zvuk.py, източниците са в docs/zvuk.md. Зареждат се след първото „Тръгни“.
import * as THREE from 'three'; import { inRing } from './geo'; import { U } from './materials'; import { jets } from './water'; import { Koli, type Kit } from './zvuk-koli'; import { Mesta } from './zvuk-mesta'; import { Osobeni } from './zvuk-osobeni'; import type { World } from './world'; import type { Player } from './player'; import type { People } from './people'; import type { Traffic } from './traffic';
const BASE = import.meta.env.BASE_URL + 'zvuk/', KEY = 'zvuk', PAD = .25, SLOT = .5, NST = 12;
export type Nast = 'plochi' | 'asfalt' | 'kaldaram' | 'treva' | 'chakal';
const STEPS: Nast[] = ['plochi', 'asfalt', 'kaldaram', 'treva', 'chakal'], FILES = [...STEPS.map(s => 'st-' + s), 'grad', 'lista', 'hora', 'shturci', 'fontan', 'barzoleti', 'vrabche', 'kos', 'guma-a', 'guma-b', 'motor-b', 'motor-d', 'motor-a', 'vrati', 'chashi', 'zhabi', 'reka', 'plisak', 'vyatar', 'kambani', 'vlak', 'svirka', 'k-podlez', 'k-tunel', 'k-ulica'];
/** Меките настилки са по-тихи. */ const LOUD: Record<Nast, number> = { plochi: 1, asfalt: .85, kaldaram: 1.05, treva: .7, chakal: .95 };
/** Вид на земята (scripts/build.mjs) → стъпка. */ const CLS: Nast[] = ['treva', 'asfalt', 'plochi', 'treva', 'kaldaram', 'chakal', 'plochi', 'asfalt', 'plochi', 'treva'];
const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v)), rnd = (a: number, b: number) => a + Math.random() * (b - a);
const inC = (x: number, z: number, R: number[][][]) => { let n = 0; for (const r of R) if (inRing(x, z, r)) n++; return n % 2 === 1; };

/** По какво се върви. Мостове, стълби и подове на сгради стоят над терена и нямат свой вид: броят се за камък. */
export function nastilka(w: World, x: number, y: number, z: number): Nast {
  const g = w.at(x, z); if (y < g - 1) return w.unders.some(u => u.Y && u.C.length && x > u.box[0] && x < u.box[2] && z > u.box[1] && z < u.box[3]) ? 'asfalt' : 'plochi'; if (y > g + .35) return 'plochi';
  const t = w.map.get(Math.floor((x - w.I.ox) / 256) + '_' + Math.floor((z - w.I.oz) / 256)); if (!t?.cls || !t.road) return 'asfalt';
  const o = Math.floor(z - t.z + 129) * 258 + Math.floor(x - t.x + 129); if (t.road[o * 4] < 128) return t.road[o * 4 + 1] ? 'kaldaram' : 'asfalt'; return CLS[t.cls[o]] || 'plochi';
}
/** Колко е затворено наоколо: 0 открито, 1 под плоча; road = автомобилен тунел, pit = открит изкоп (стадионът, форумът): по-тих, но без кънтеж. По стълбите расте постепенно. */
export function zatvoreno(w: World, x: number, y: number, z: number) {
  const d = w.at(x, z) - y; if (d < .4) return { k: 0, road: false, pit: false }; let k = 0, road = false, pit = false; for (const u of w.unders) { if (x < u.box[0] - 1 || x > u.box[2] + 1 || z < u.box[1] - 1 || z > u.box[3] + 1) continue; const q = d > 1.5 && inC(x, z, u.C) ? 1 : inC(x, z, u.O) ? clamp(d / 5) * .55 : 0; if (q > k) { k = q; pit = !u.C.length; road = !pit && !!u.Y; } } return { k, road, pit };
}

interface Bed { g: GainNode; to: number; now: number }
export class Zvuk {
  koli?: Koli; mesta?: Mesta; osob?: Osobeni; /** часът в играта */ hour = 12;
  vol = 70; ctx?: AudioContext; ready = false; failed = false; /** за проверките */ log = { step: 0, kind: '' as string, k: 0, road: false, pit: false, trees: 0, cars: 0, folk: 0, font: 0 };
  private B = new Map<string, AudioBuffer>(); private out!: GainNode; /** навън: през стените под земята се чува глухо */ private far!: BiquadFilterNode; private farG!: GainNode; private dry!: GainNode; private vP!: GainNode; private vT!: GainNode; private vU!: GainNode; private beds: Record<string, Bed> = {}; private F: { p: PannerNode; g: GainNode; i: number }[] = []; private way = 0; private last = 0; private foot2 = 1; private next = 1; private air = false; private vy = 0; private t = 9; private bird = 4; private chirp = 3; private kos = 12; private on = false; private enc = 0; private room = 0; private W: number[][];
  constructor(private w: World, private pl: Player, private cam: THREE.Camera, private people: () => People | null, private traffic: () => Traffic | null) { try { const v = localStorage.getItem(KEY); if (v !== null && Number.isFinite(+v)) this.vol = clamp(+v, 0, 100); } catch { /* частен режим */ } this.W = jets(w.I.pools, (x, z) => w.at(x, z)); }
  setVol(v: number) { this.vol = v; try { localStorage.setItem(KEY, String(v)); } catch { /* частен режим */ } if (v > 0 && this.on) this.play(true); else this.level(); }
  private level() { if (this.ctx) this.out.gain.setTargetAtTime(this.on ? (this.vol / 100) ** 1.6 * 1.5 : 0, this.ctx.currentTime, .12); }
  /** Вика се от натискане в менюто: браузърът не пуска звук преди това. */
  play(on: boolean) { this.on = on; if (!on) { this.osob?.pause(); this.level(); setTimeout(() => { if (!this.on) this.ctx?.suspend(); }, 600); return; } if (!this.vol || this.failed) { this.level(); return; } if (!this.ctx) void this.init(); else void this.ctx.resume(); this.level(); }
  private async init() {
    try {
      const c = this.ctx = new AudioContext({ latencyHint: 'interactive' }), G = (v: number, to: AudioNode) => { const g = c.createGain(); g.gain.value = v; g.connect(to); return g; };
      const lim = c.createDynamicsCompressor(); lim.threshold.value = -8; lim.ratio.value = 6; lim.release.value = .2; lim.connect(c.destination); this.out = G(0, lim); this.dry = G(1, this.out); this.farG = G(1, this.out); this.far = c.createBiquadFilter(); this.far.type = 'lowpass'; this.far.Q.value = .3; this.far.frequency.value = 20000; this.far.connect(this.farG); this.level();
      await Promise.all(FILES.map(async n => { const r = await fetch(BASE + n + '.mp3'); if (!r.ok) throw new Error(n); this.B.set(n, await c.decodeAudioData(await r.arrayBuffer())); }));
      for (const [k, n] of [['vP', 'k-podlez'], ['vT', 'k-tunel'], ['vU', 'k-ulica']] as const) { const v = c.createConvolver(); v.buffer = this.B.get(n)!; v.connect(this.out); this[k] = G(0, v); this.dry.connect(this[k]); this.farG.connect(this[k]); }
      for (const n of ['grad', 'lista', 'hora', 'shturci']) this.beds[n] = this.bed(n); for (let i = 0; i < 3; i++) this.F.push(this.spring(i)); const kit: Kit = { ctx: c, far: this.far, dry: this.dry, loop: (n, a, t) => this.loop(n, a, t), shot: (...a) => this.shot(...a), panner: (f, t) => this.panner(f, t) }; this.koli = new Koli(this.w, kit); this.mesta = new Mesta(this.w, kit, this.people); this.osob = new Osobeni(this.w, kit, this.people, BASE); this.ready = true;
    } catch (e) { console.warn('Звукът не се зареди:', e); this.failed = true; void this.ctx?.close(); this.ctx = undefined; }
  }
  private loop(n: string, at: number, to: AudioNode) { const s = this.ctx!.createBufferSource(), b = s.buffer = this.B.get(n)!; s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + Math.round(b.duration - 2 * PAD); s.connect(to); s.start(0, PAD + at * (s.loopEnd - PAD)); return s; }
  /** Фон: един запис, пуснат вляво и вдясно от различно място. Звучи широко, а заема паметта на един канал. */
  private bed(n: string): Bed { const c = this.ctx!, g = c.createGain(); g.gain.value = 0; g.connect(this.far); for (const [p, a] of [[-.85, 0], [.85, .47]]) { const s = c.createStereoPanner(); s.pan.value = p; s.connect(g); this.loop(n, a, s); } return { g, to: 0, now: 0 }; }
  private panner(ref: number, to: AudioNode) { const p = this.ctx!.createPanner(); p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = 1.35; p.connect(to); return p; }
  private spring(i: number) { const p = this.panner(3, this.far), g = this.ctx!.createGain(); g.gain.value = 0; g.connect(p); this.loop('fontan', i * .31, g); return { p, g, i: -1 }; }
  private put(p: PannerNode, x: number, y: number, z: number) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; }
  private shot(n: string, at: number, dur: number, gain: number, rate: number, to: AudioNode) { const c = this.ctx!, s = c.createBufferSource(), g = c.createGain(); s.buffer = this.B.get(n)!; s.playbackRate.value = rate; g.gain.value = gain; s.connect(g).connect(to); s.start(0, at, dur); s.onended = () => { g.disconnect(); }; }
  /** Обаждане на птица от случайно място на d метра; fly = прелита над играча. */
  private call(n: string, dur: number, d: number, h: number, ref: number, gain: number, fly = false) { const p = this.cam.position, T = this.ctx!.currentTime, a = rnd(0, 6.28), q = this.panner(ref, this.far), k = Math.floor(this.B.get(n)!.duration / dur + .1), v = rnd(.95, 1.06); this.put(q, p.x + Math.cos(a) * d, p.y + h, p.z + Math.sin(a) * d); if (fly) { q.positionX.setValueAtTime(q.positionX.value, T); q.positionZ.setValueAtTime(q.positionZ.value, T); q.positionX.linearRampToValueAtTime(p.x - Math.cos(a + .6) * d, T + dur); q.positionZ.linearRampToValueAtTime(p.z - Math.sin(a + .6) * d, T + dur); } this.shot(n, Math.floor(Math.random() * k) * dur, dur, gain, v, q); setTimeout(() => q.disconnect(), dur * 1200 + 600); }
  private foot(gain: number) {
    const p = this.pl.pos, wet = this.w.ground(p.x, p.z) > this.w.at(p.x, p.z) + .3 && p.y < this.w.at(p.x, p.z) + 1.6, k = nastilka(this.w, p.x, p.y, p.z); this.log.step++; this.log.kind = wet ? 'voda' : k;
    // стъпките вървят в реда, в който са записани, с рядък прескок: така левият и десният крак си отиват, а кръгът не се познава
    this.foot2 = -this.foot2; this.last = (this.last + (Math.random() < .25 ? 2 + Math.floor(Math.random() * 4) : 1)) % NST; this.next = rnd(.96, 1.04); const c = this.ctx!, s = c.createStereoPanner(); s.pan.value = this.foot2 * .09; s.connect(this.dry); setTimeout(() => s.disconnect(), 1200);
    if (wet) this.shot('fontan', rnd(.3, 12), .32, gain * 1.3, rnd(.55, .7), s); else this.shot('st-' + k, this.last * SLOT, SLOT - .02, gain * rnd(.86, 1.08) * LOUD[k], rnd(.97, 1.03), s);
  }
  /** Какво има наоколо; два пъти в секунда. */
  private look() {
    const p = this.pl.pos, L = this.log; let n = 0, cars = 0, folk = 0;
    for (const t of this.w.tiles) { if (!t.trees || Math.abs(t.x - p.x) > 170 || Math.abs(t.z - p.z) > 170) continue; const M = t.trees.M; for (let i = 0; i < t.trees.k.length; i++) { const d = (M[i * 16 + 12] - p.x) ** 2 + (M[i * 16 + 14] - p.z) ** 2; if (d < 1600) n += 1 - d / 1600; } }
    let hum = 0; for (const c of this.traffic()?.cars || []) { const q = (c.bus ? 2.2 : 1) * (.35 + Math.min(1, c.v / 12)) / (1 + ((c.x - p.x) ** 2 + (c.z - p.z) ** 2) / 2500); cars += q; if (!this.koli?.has(c)) hum += q; /* чутите поотделно не са и в общия фон */ } for (const a of this.people()?.a || []) folk += 1 / (1 + ((a.x - p.x) ** 2 + (a.z - p.z) ** 2) / 200);
    L.trees = n; L.cars = cars; L.folk = folk; const e = zatvoreno(this.w, p.x, p.y, p.z); L.k = e.k; if (e.k) { L.road = e.road; L.pit = e.pit; }
    const night = U.uNight.value, tr = clamp(n / 9), hi = clamp((p.y - 175) / 60), B = this.beds;
    B.grad.to = (.2 + .3 * clamp(hum / 7)) * (1 - .35 * night) * (1 - .3 * hi); B.lista.to = .03 + .3 * tr + .08 * hi; B.hora.to = .55 * clamp(folk / 5) * (1 - .25 * night); B.shturci.to = night * (.08 + .5 * tr);
    // най-близките фонтани
    const N = this.W.map((w, i) => [Math.hypot(w[0] - p.x, w[2] - p.z), i]).filter(a => a[0] < 90).sort((a, b) => a[0] - b[0]).slice(0, this.F.length); L.font = N.length ? N[0][0] : 0;
    for (const f of this.F) if (f.i >= 0 && !N.some(a => a[1] === f.i)) { f.g.gain.setTargetAtTime(0, this.ctx!.currentTime, .2); f.i = -1; } for (const [d, i] of N) { let f = this.F.find(f => f.i === i); const w = this.W[i]; if (!f) { f = this.F.find(f => f.i < 0)!; f.i = i; this.put(f.p, w[0], w[1] + .6, w[2]); f.p.refDistance = 2 + w[3] * .5; } f.g.gain.setTargetAtTime(Math.min(1.5, .5 + .12 * w[3]) * clamp((90 - d) / 30), this.ctx!.currentTime, .25); }
  }
  update(dt: number) {
    if (!this.ready || !this.on || !this.vol || dt <= 0) return; const c = this.ctx!, T = c.currentTime, pl = this.pl, L = c.listener, m = this.cam.matrixWorld.elements, p = this.cam.position;
    if (L.positionX) { L.positionX.value = p.x; L.positionY.value = p.y; L.positionZ.value = p.z; L.forwardX.value = -m[8]; L.forwardY.value = -m[9]; L.forwardZ.value = -m[10]; L.upX.value = m[4]; L.upY.value = m[5]; L.upZ.value = m[6]; } else { L.setPosition(p.x, p.y, p.z); L.setOrientation(-m[8], -m[9], -m[10], m[4], m[5], m[6]); }
    if ((this.t += dt) > .5) { this.t = 0; this.look(); }
    // стъпки: крачката расте със скоростта (.8 m при ходене, 1.55 m при бягане)
    if (!pl.fly) { const v = pl.speed < 12 ? pl.speed : 0; if (pl.ground) { if (this.air && this.vy < -2.2) { this.foot(clamp(-this.vy / 7, .4, .9)); this.way = 0; } if (v > .25) { this.way += v * dt; const st = .55 + .18 * v - .0005 * v * v; if (this.way >= Math.max(.5, st * (v < 2.5 ? .92 : 1)) * this.next) { this.way = 0; this.foot(v > 3 ? .6 : .3); } } else this.way = .35; } this.air = !pl.ground; if (this.air) this.vy = pl.vel.y; }
    const tr = this.traffic(); if (tr) this.koli?.update(dt, p, tr, this.enc);
    this.osob?.update(dt, p, pl.speed, this.hour, this.enc); if (this.koli) this.koli.duck = 1 - .7 * (this.osob?.focus || 0);
    if (this.mesta) { this.mesta.update(dt, p, this.enc); const r = this.mesta.room; this.room += (r - this.room) * Math.min(1, dt * 3); this.vU.gain.setTargetAtTime(this.mesta.street * .3 * (1 - this.enc), T, .4); }
    // под земята
    this.enc += (this.log.k - this.enc) * Math.min(1, dt * 4); const e = this.enc, h = this.room * (1 - e); this.far.frequency.setTargetAtTime(20000 * Math.pow(.035, Math.max(e, h * .55)), T, .05); this.farG.gain.setTargetAtTime(1 - .55 * Math.max(e, h * .6), T, .05); this.vP.gain.setTargetAtTime(this.log.road ? 0 : Math.max(e * (this.log.pit ? .12 : .55), h * .5), T, .1); this.vT.gain.setTargetAtTime(this.log.road ? e * .8 : 0, T, .1);
    const fo = this.osob?.focus || 0; for (const [n, b] of Object.entries(this.beds)) { b.now += (b.to - b.now) * Math.min(1, dt * .9); b.g.gain.setTargetAtTime(b.now * (n === 'hora' ? 1 + 1.1 * fo : 1 - .75 * fo), T, .08); }
    // птици, само по светло: бързолети високо горе, врабчета и косове по дърветата
    if (U.uNight.value < .4 && e < .3) { const t = this.log.trees; if ((this.bird -= dt) < 0) { this.bird = rnd(9, 24); this.call('barzoleti', 2.4, rnd(14, 45), rnd(12, 30), 16, rnd(.2, .42), true); } if (t > .6 && (this.chirp -= dt) < 0) { this.chirp = rnd(3, 11) / (.5 + clamp(t / 9)); this.call('vrabche', 1.5, rnd(7, 26), rnd(2, 6), 5, rnd(.25, .6)); } if (t > 4 && (this.kos -= dt) < 0) { this.kos = rnd(16, 45); this.call('kos', 3, rnd(14, 40), rnd(4, 9), 9, rnd(.35, .7)); } }
  }
}
