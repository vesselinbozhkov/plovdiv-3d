// Вода: Марица и Гребният канал с дълбочина, течение, плитчини и отражение на брега; басейни, фонтани и езерото с Пеещите фонтани.
import * as THREE from 'three'; import earcut from 'earcut'; import { lit, NOISE, plain } from './materials'; import { Mesher, type C3 } from './builder'; import { inRing } from './geo';
const REFL = { uRef: { value: null as any }, uRefB: { value: new THREE.Vector4(0, 0, 1, 1) } };
/** Карта на силуета за отраженията: най-високото (терен, корона, сграда) на клетка 8 м. */
export async function loadRefl(base: string, I: any) {
  const w = Math.floor((I.w - 1) * I.cell / 8), h = Math.floor((I.h - 1) * I.cell / 8); let d = new Uint8Array(w * h * 2) as Uint8Array<ArrayBuffer>;
  try { const r = await fetch(base + 'data/refl.dat'); if (r.ok) { const b = new Uint8Array(await new Response(r.body!.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); if (b.length === d.length) d = b; } } catch { /* без отражения на брега */ }
  const t = new THREE.DataTexture(d, w, h, THREE.RGFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; REFL.uRef.value = t; REFL.uRefB.value.set(I.ox, I.oz, 1 / (w * 8), 1 / (h * 8));
}
/** aW: дълбочина и вид (0 река, 1 стояща вода, 2 облицован басейн). */
export function waterMaterial() {
  return lit(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .16, metalness: 0, envMapIntensity: 0, transparent: true }), s => {
    Object.assign(s.uniforms, REFL); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aW;varying vec2 vW;varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=aW;vP=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 vW;varying vec3 vP;uniform float uTime,uNight;uniform sampler2D uRef;uniform vec4 uRefB;float gRip,gFoam;${NOISE}
float wv(vec2 p,float k){vec2 w=vec2(uTime*.28,uTime*.17)*k;return 1.3*vn(p*1.1+w)+.8*vn(p*2.7-w.yx*1.7)+.45*vn(p*6.1+w*2.3)+.6*vn(p*.31-w*.3);}`)
      .replace('#include <map_fragment>', `float riv=1.-step(.5,vW.y),pool=step(1.5,vW.y),dp=max(0.,vW.x+(vn(vP.xz*.9)-.5)*.14*riv),fl=uTime*(.55+.35*vn(vP.xz*.03));
vec2 st=vec2(vP.x*.16-fl*.5,vP.z*.55);float str=vn(st+vn(vP.xz*.07)*2.);gRip=riv*(1.-smoothstep(.12,.75,dp))*smoothstep(.0,.1,dp);
float fo=vn(vec2(vP.x*1.3-fl*2.2,vP.z*2.9)+vn(vP.xz*.6)*1.5)*vn(vec2(vP.x*.35-fl*.4,vP.z*.8));gFoam=gRip*smoothstep(.42,.62,fo)*.6+riv*smoothstep(.09,.0,dp)*.12;
vec3 bed=mix(vec3(.13,.115,.07),vec3(.2,.185,.13),vn(vP.xz*1.7)*.6+.4*vn(vP.xz*.21)),deep=mix(vec3(.034,.046,.024),vec3(.05,.06,.032),str);
vec3 wc=mix(bed*mix(.95,.5,min(1.,dp*2.)),deep,1.-exp(-dp*2.4));
vec3 tq=mix(vec3(.1,.25,.23),vec3(.19,.37,.34),vn(vP.xz*.55)*.6+.4*vn(vP.xz*2.3));tq=mix(tq,vec3(.1,.17,.09),smoothstep(.62,.8,fbm(vP.xz*.16+3.))*.55);wc=mix(wc,tq,pool);
wc=mix(wc,vec3(.62,.64,.62),gFoam);diffuseColor=vec4(wc,mix(1.-exp(-vW.x*7.),1.,pool));if(vW.x<0.&&pool<.5)discard;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=roughness+gRip*.2+smoothstep(20.,400.,length(vViewPosition))*.16;')
      .replace('#include <normal_fragment_maps>', `{float dv=length(vViewPosition),f=exp(-dv*.010);vec2 p=vP.xz*vec2(.8,1.05)-vec2(uTime*.5,0.)*(1.-step(.5,vW.y));float e=.06,k=1.+gRip*1.5,am=(.022+.03*gRip+.016*smoothstep(.4,.7,vn(vP.xz*.021+uTime*.01)))*f+.004,a=wv(p,k);vec3 n=normalize(vec3((a-wv(p+vec2(e,0.),k))/e*am,1.,(a-wv(p+vec2(0.,e),k))/e*am));normal=normalize((viewMatrix*vec4(n,0.)).xyz);}`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
{vec3 V=normalize(cameraPosition-vP),N=normalize((vec4(normal,0.)*viewMatrix).xyz),rr=reflect(-V,N);rr.y=max(rr.y,.012);float F=.02+.98*pow(1.-clamp(dot(N,V),0.,1.),5.);F=min(F,.86);
#ifdef USE_FOG
vec3 hz=fogColor;
#else
vec3 hz=vec3(.5,.6,.7);
#endif
vec3 sk=mix(hz*1.02,hz*vec3(.34,.52,.84),smoothstep(0.,.55,rr.y));float cl=smoothstep(.5,.78,fbm(rr.xz/(rr.y+.3)*1.3+7.));sk=mix(sk,hz*1.18,cl*.4);
float L=max(.05,length(rr.xz)),sl=rr.y/L,t=5.,hit=0.,kd=0.;vec2 d=rr.xz/L;for(int i=0;i<13;i++){vec2 q=(vP.xz+d*t-uRefB.xy)*uRefB.zw;vec2 h=texture2D(uRef,q).rg*step(0.,min(min(q.x,q.y),min(1.-q.x,1.-q.y)));float o=h.x*127.5+150.-(vP.y+sl*t),v=smoothstep(-.6-t*.012,.9+t*.012,o);if(v>hit){hit=v;kd=h.y;}t*=1.36;}
float an=atan(d.x,d.y);vec3 Lt=ambientLightColor*.6+hz*.55;vec3 tr=mix(vec3(.03,.045,.018),vec3(.085,.105,.045),vn(vec2(an*46.,sl*30.)+vP.xz*.05)),bd=mix(vec3(.3,.28,.25),vec3(.45,.42,.37),vn(vec2(an*19.,sl*14.)));sk=mix(sk,mix(tr,bd,smoothstep(.55,.9,kd))*Lt,hit);
reflectedLight.indirectSpecular=sk*F*(1.-gFoam*.6);reflectedLight.directSpecular*=.55*(1.-hit*.7);diffuseColor.a=max(diffuseColor.a,F*smoothstep(0.,.1,vW.x));}`);
  }, 'water3');
}
const STEP = 4;
/** Речна повърхност: мрежа през 4 м, на парчета по 512 м, с дълбочината до терена. */
export function rivers(waters: any[], at: (x: number, z: number) => number, mat: THREE.Material) {
  const G = new THREE.Group();
  for (const w of waters) {
    let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (const [x, z] of w.n[0]) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); z0 = Math.min(z0, z); z1 = Math.max(z1, z); }
    x0 = Math.floor(x0 / STEP) * STEP - STEP; z0 = Math.floor(z0 / STEP) * STEP - STEP; const nx = Math.ceil((x1 - x0) / STEP) + 2, nz = Math.ceil((z1 - z0) / STEP) + 2, In = new Uint8Array(nx * nz), kind = w.k === 0 ? 1 : 0;
    for (let j = 0; j < nz; j++) { const z = z0 + j * STEP + .013, c: number[] = []; for (const r of w.n) for (let i = 0; i < r.length; i++) { const a = r[i], b = r[(i + 1) % r.length]; if (a[1] > z !== b[1] > z) c.push(a[0] + (z - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } c.sort((a, b) => a - b); for (let q = 0; q + 1 < c.length; q += 2) for (let i = Math.max(0, Math.ceil((c[q] - x0) / STEP)); i < nx && x0 + i * STEP <= c[q + 1]; i++) In[j * nx + i] = 1; }
    const C = 128; for (let cj = 0; cj < nz; cj += C) for (let ci = 0; ci < nx; ci += C) {
      const V = new Map<number, number>(), p: number[] = [], a: number[] = [], ix: number[] = []; const v = (i: number, j: number) => { const k = j * nx + i; let n = V.get(k); if (n === undefined) { n = p.length / 3; V.set(k, n); const x = x0 + i * STEP, z = z0 + j * STEP, y = w.k * x + w.b; p.push(x, y, z); a.push(y - at(x, z), kind); } return n; };
      for (let j = cj; j < Math.min(cj + C, nz - 1); j++) for (let i = ci; i < Math.min(ci + C, nx - 1); i++) { const k = j * nx + i; if (!(In[k] || In[k + 1] || In[k + nx] || In[k + nx + 1])) continue; const q = [v(i, j), v(i + 1, j), v(i, j + 1), v(i + 1, j + 1)]; if (q.every(n => a[n * 2] < -.2)) continue; ix.push(q[0], q[2], q[1], q[1], q[2], q[3]); }
      if (!ix.length) continue; const g = new THREE.BufferGeometry(), n = new Float32Array(p.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(a, 2)); g.setIndex(ix); g.computeBoundingSphere(); const me = new THREE.Mesh(g, mat); me.receiveShadow = true; me.matrixAutoUpdate = false; G.add(me);
    }
  }
  return G;
}
// ---------- басейни и фонтани ----------
const KERB: C3 = [.5, .48, .43], WHITE: C3 = [.72, .7, .65];
/** Линията на струите в езерото, по въздушната снимка от 2024. */
const S_LINE = [[-362.9, 791.3], [-366, 797.5], [-372.3, 803.1], [-382.3, 806], [-391, 804.4], [-398.5, 798.1], [-402.3, 787.5], [-401, 778.8], [-396, 770.6], [-388.5, 766.3], [-379.8, 765.4], [-372.3, 767.9], [-366, 773.1], [-359.8, 778.1], [-352.3, 780.6], [-343.5, 780.4], [-332.9, 777.3]];
/** Басейни, чиято среда е моделирана отделно: само водата, ръбът и тези струи [x, z, над водата, височина, дебелина]. */
const OWNP: { c: number[]; r: number; nat?: boolean; veil?: number[]; jets: number[][] }[] = [
  { c: [-69.6, 364.4], r: 4, jets: Array.from({ length: 8 }, (_, i) => [-69.6 + Math.cos(i * .785) * 5.8, 364.4 + Math.sin(i * .785) * 5.8, 0, 2.1, .8]) },
  { c: [-110.75, 602.55], r: 4, veil: [1.5, 2.45], jets: [...Array.from({ length: 12 }, (_, i) => [-110.75 + Math.cos(i * .5236) * 3.6, 602.55 + Math.sin(i * .5236) * 3.6, 0, 1.1, .8]), [-110.75, 602.55, 3.25, .5, .7]] },
  { c: [-108, 548], r: 6, nat: true, jets: [[-108.2, 554.1, .85, .7, .8], [-99.6, 540.1, .85, .7, .8]] }];
export function pools(P: any[], at: (x: number, z: number) => number, mat: THREE.Material) {
  const G = new THREE.Group(), R = new Mesher(), J = new Mesher(), W: number[] = [], A: number[] = [], ix: number[] = []; J.solid = false;
  const jet = (x: number, y: number, z: number, h: number, w = 1) => { J.at(x, y, z); J.lathe(0, 0, [[.03 * w, 0], [.045 * w, h * .55], [.1 * w, h * .86], [.075 * w, h * .97], [0, h]], [1, 1, 1], 6); J.lathe(0, 0, [[.05 * w, h * .92], [.2 * w, h * .8], [.33 * w, h * .5], [.42 * w, 0]], [.55, .55, .55], 8); J.lathe(0, 0, [[.5 * w, 0], [.3 * w, .1], [0, .16]], [1, 1, 1], 8); };
  const c = (r: number[][]) => [r.reduce((s, q) => s + q[0], 0) / r.length, r.reduce((s, q) => s + q[1], 0) / r.length], lake = P.find(p => p.f && p.a > 5000 && p.a < 8000);
  for (const p of P) {
    if (p.a < 3 || p.a > 9000) continue; const r = p.n[0], [cx, cz] = c(r); if (P.some(o => o !== p && o.a > p.a * 1.3 && inRing(cx, cz, o.n[0]))) continue; // пръстен струи в по-голям басейн, не отделен басейн
    const own = OWNP.find(o => Math.hypot(cx - o.c[0], cz - o.c[1]) < o.r); const hs = r.map((q: number[]) => at(q[0], q[1])), big = p.a > 700, y = (p.y ?? Math.max(...hs)) + .1, lo = Math.min(...hs) - .4, n0 = W.length / 3; for (const [x, z] of r) { W.push(x, y, z); A.push(.5, own?.nat ? 1 : p.f || p.a < 700 ? 2 : 1); } const T = earcut(r.flat()); for (let i = 0; i < T.length; i += 3) ix.push(n0 + T[i], n0 + T[i + 2], n0 + T[i + 1]);
    for (let i = 0; i < r.length && !own?.nat; i++) { const a = r[i], b = r[(i + 1) % r.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < .05) continue; const h = p.f && !big ? .36 : .2; R.at((a[0] + b[0]) / 2, 0, (a[1] + b[1]) / 2, -Math.atan2(b[1] - a[1], b[0] - a[0])).box(0, lo, 0, L + .3, y + h - lo, p.f && !big ? .36 : .5, KERB); }
    if (own) { for (const [jx, jz, jy, h, s] of own.jets) jet(jx, y + jy, jz, h, s); if (own.veil) { const [vr, vh] = own.veil; J.at(own.c[0], y, own.c[1]); J.lathe(0, 0, [[vr, vh], [vr + .16, vh * .8], [vr + .3, vh * .45], [vr + .4, 0]], [.6, .6, .6], 24); } continue; }
    const kid = p !== lake && p.a > 100 && P.find(o => o !== p && o.f && o.a < p.a / 1.3 && inRing(...(c(o.n[0]) as [number, number]), r)); if (kid) { const [kx, kz] = c(kid.n[0]), e = Math.sqrt(p.a / Math.PI); R.at(kx, y, kz); R.lathe(0, 0, [[1.5, -.4], [1.5, .35], [.9, .5], [.7, 1.1], [0, 1.15]], KERB, 16); jet(kx, y + .9, kz, 5.6, 2.2); for (let i = 0; i < 16; i++) { const an = i / 16 * 6.283; jet(kx + Math.cos(an) * e * .3, y, kz + Math.sin(an) * e * .3, 3.4, 1.2); } continue; }
    if (p === lake) { lakeThings(R, jet, y); continue; } if (!p.f && p.a < 60) continue;
    if (p.f) { const e = Math.sqrt(p.a / Math.PI); if (r.length === 4) { const k = Math.max(3, Math.round(Math.max(Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]), Math.hypot(r[2][0] - r[1][0], r[2][1] - r[1][1])) / 1.8)), [a, b, d, f] = Math.hypot(r[1][0] - r[0][0], r[1][1] - r[0][1]) > Math.hypot(r[2][0] - r[1][0], r[2][1] - r[1][1]) ? r : [r[1], r[2], r[3], r[0]]; for (let i = 1; i < k; i++) { const t = i / k, X = (a[0] + (b[0] - a[0]) * t + f[0] + (d[0] - f[0]) * t) / 2, Z = (a[1] + (b[1] - a[1]) * t + f[1] + (d[1] - f[1]) * t) / 2; if (inRing(X, Z, r)) jet(X, y, Z, 1 + .5 * Math.sin(t * Math.PI)); } }
      else { const H = p.j || Math.min(7, 1.1 + e * .55); if (inRing(cx, cz, r)) jet(cx, y, cz, H, 1 + e * .12); const n = e > 3 ? 8 : 0; for (let i = 0; i < n; i++) { const an = i / n * 6.283, X = cx + Math.cos(an) * e * .45, Z = cz + Math.sin(an) * e * .45; if (inRing(X, Z, r)) jet(X, y, Z, Math.min(7, 1.1 + e * .55) * .42, .8); } } }
  }
  const g = new THREE.BufferGeometry(), n = new Float32Array(W.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('position', new THREE.Float32BufferAttribute(W, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(A, 2)); g.setIndex(ix); const me = new THREE.Mesh(g, mat); me.receiveShadow = true; G.add(me, R.mesh(plain()));
  const jm = J.mesh(lit(new THREE.MeshStandardMaterial({ color: 0xf4f8fb, transparent: true, opacity: .62, roughness: .5, depthWrite: false, side: THREE.DoubleSide, vertexColors: true }), s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vNo;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vNo=normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vNo;uniform float uTime;' + NOISE).replace('#include <map_fragment>', 'float an=atan(vNo.x,vNo.z);float st=vn(vec2(an*5.+vP.x*3.,vP.y*2.6+uTime*5.))*.6+vn(vec2(an*13.+vP.x*9.,vP.y*8.+uTime*9.))*.5;').replace('#include <color_fragment>', 'diffuseColor.a*=smoothstep(.34,.86,st)*vColor.r;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vec3(.1,.11,.12);'); }, 'jet2')); jm.castShadow = false; G.add(jm);
  return { group: G, col: R.col };
}
/** Къде шурти вода, за звука: [x, y, z, височина на струята]. Следва същите правила като pools. */
export function jets(P: any[], at: (x: number, z: number) => number): number[][] {
  const c = (r: number[][]) => [r.reduce((s, q) => s + q[0], 0) / r.length, r.reduce((s, q) => s + q[1], 0) / r.length], lake = P.find(p => p.f && p.a > 5000 && p.a < 8000), o: number[][] = [[-889, at(-889, 517), 517, 4]];
  for (const p of P) { if (p.a < 3 || p.a > 9000) continue; const r = p.n[0], [x, z] = c(r), y = p.y ?? Math.max(...r.map((q: number[]) => at(q[0], q[1]))); if (P.some(q => q !== p && q.a > p.a * 1.3 && inRing(x, z, q.n[0]))) continue; const own = OWNP.find(q => Math.hypot(x - q.c[0], z - q.c[1]) < q.r);
    if (own) { const J = own.jets, n = J.length; o.push([J.reduce((s, j) => s + j[0], 0) / n, y + .5, J.reduce((s, j) => s + j[1], 0) / n, Math.max(...J.map(j => j[3])) + Math.min(1.5, n * .1)]); continue; }
    if (p === lake) { o.push([-361.4, y, 769.1, 6.5], [-329.8, y, 763.8, 4.2], [-385, y, 768, 3], [-390, y, 804, 3]); continue; } const kid = p.a > 100 && P.find(q => q !== p && q.f && q.a < p.a / 1.3 && inRing(...(c(q.n[0]) as [number, number]), r)); if (kid) { const [X, Z] = c(kid.n[0]); o.push([X, y + .9, Z, 5.6]); continue; } if (p.f) o.push([x, y, z, p.j || Math.min(7, 1.1 + Math.sqrt(p.a / Math.PI) * .55)]); }
  return o;
}
/** Езерото в Цар-Симеоновата градина: кръгъл остров с осмоъгълен павилион и мостче, дъгата от струи и кръглата чаша. */
function lakeThings(R: Mesher, jet: (x: number, y: number, z: number, h: number, w?: number) => void, y: number) {
  const ix = -378.5, iz = 750.3; R.at(ix, y, iz); R.cyl(0, -.6, 0, 5.6, 1.05, WHITE, 28); R.cyl(0, .45, 0, 4.1, .16, [.6, .57, .52], 8);
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * 6.283; R.cyl(Math.sin(a) * 3.5, .6, Math.cos(a) * 3.5, .11, 2.9, WHITE, 8); } R.lathe(0, 0, [[4.35, 3.45], [4.35, 3.7], [1.1, 4.9], [1, 5.3], [.2, 5.75], [0, 6.3]], (_i, j) => j ? [.24, .24, .26] : WHITE, 8, Math.PI / 8, Math.PI * 2 + Math.PI / 8, false); R.lathe(0, 0, [[0, 3.5], [4.3, 3.45]], [.5, .48, .45], 8, Math.PI / 8, Math.PI * 2 + Math.PI / 8, false);
  const a = [-387, 740.2], b = [-382.6, 746.8], L = Math.hypot(b[0] - a[0], b[1] - a[1]); R.at((a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2, -Math.atan2(b[1] - a[1], b[0] - a[0])); R.box(0, .3, 0, L + .6, .16, 1.7, [.42, .33, .24]); for (const s of [-1, 1]) { R.box(0, 1.25, s * .8, L, .07, .07, [.7, .69, .66]); R.box(0, .85, s * .8, L, .04, .04, [.7, .69, .66]); for (let k = 0; k <= 5; k++) R.box(-L / 2 + k * L / 5, .4, s * .8, .06, .9, .06, [.7, .69, .66]); }
  let acc = 0; for (let i = 1; i < S_LINE.length; i++) { const p = S_LINE[i - 1], q = S_LINE[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]); while (acc < l) { const t = acc / l; jet(p[0] + (q[0] - p[0]) * t, y, p[1] + (q[1] - p[1]) * t, 1.5, .8); acc += 1.7; } acc -= l; }
  R.at(-361.4, y, 769.1); R.lathe(0, 0, [[2.7, -.4], [2.7, .28], [2.35, .28], [2.35, -.2]], [.4, .42, .38], 24); jet(-361.4, y, 769.1, 6.5, 2); for (let i = 0; i < 10; i++) { const an = i / 10 * 6.283; jet(-329.8 + Math.sin(an) * 5, y, 763.8 + Math.cos(an) * 5, 1.9, .9); } jet(-329.8, y, 763.8, 4.2, 1.5);
}
