import * as THREE from 'three';
import { CSM } from 'three/examples/jsm/csm/CSM.js';
export const U = { uNight: { value: 0 }, uTime: { value: 0 }, uDetail: { value: 1 } };
export const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec4 rub(vec2 p){vec2 q=p*vec2(3.3,4.7);q.x+=vn(p*2.)*.7;vec2 i=floor(q),f=fract(q),id=i;float d1=9.,d2=9.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(float(x),float(y)),o=g+.5+(vec2(h21(i+g),h21(i+g+31.))-.5)*.8-f;float d=dot(o,o);if(d<d1){d2=d1;d1=d;id=i+g;}else if(d<d2)d2=d;}float m=smoothstep(.03,.17,sqrt(d2)-sqrt(d1));vec3 c=mix(vec3(.13,.115,.1),vec3(.33,.26,.2),h21(id+3.));c=mix(c,vec3(.19,.18,.19),step(.7,h21(id+9.)));return vec4(mix(vec3(.25,.215,.17),c*(.7+.6*vn(p*19.)),m),m*(.65+.35*h21(id)));}
float fbm(vec2 p){return vn(p)*.5+vn(p*2.03+7.1)*.25+vn(p*4.1+3.3)*.125+.0625;}
vec3 skyRef(vec3 r,float n){float h=.05+.11*h21(vec2(floor(atan(r.x,r.z)*9.),3.))+.05*vn(vec2(atan(r.x,r.z)*30.,1.));vec3 s=mix(vec3(.66,.74,.82),vec3(.13,.29,.6),smoothstep(0.,.6,r.y));s=mix(s,vec3(.85,.87,.9),smoothstep(.5,.75,fbm(r.xz/max(r.y+.25,.1)*1.6))*.7);vec3 c=mix(vec3(.1,.11,.09),vec3(.24,.22,.19),h21(vec2(floor(atan(r.x,r.z)*9.),7.)));return mix(c,s,smoothstep(h-.012,h+.012,r.y))*(1.-n*.97);}`;
/** Споделени сканирани материали; пълнят се от src/hero.ts. */
export const PBR: any = { uDif: { value: null }, uNor: { value: null }, uArm: { value: null }, uMean: { value: [0, 1, 2, 3, 4].map(() => new THREE.Vector3(.2, .2, .2)) } };
{ for (const k of ['uDif', 'uNor', 'uArm']) { const t = new THREE.DataArrayTexture(new Uint8Array(20).fill(128), 1, 1, 5); t.needsUpdate = true; PBR[k].value = t; } }
let csm: CSM | null = null; const all: THREE.Material[] = [];
export const setCSM = (c: CSM) => { csm = c; };
export function lit<T extends THREE.MeshStandardMaterial>(m: T, patch?: (s: any) => void, key = ''): T {
  csm!.setupMaterial(m); const base = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { base.call(m, s, r); Object.assign(s.uniforms, U); patch?.(s); }; m.customProgramCacheKey = () => key + (csm ? 'c' : ''); all.push(m); return m;
}
// ---------- текстури за настилки: 8 слоя, албедо + височина ----------
function rnd(seed: number) { let a = seed; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function layers() {
  const N = 512, data = new Uint8Array(N * N * 4 * 8);
  const noise = (seed: number) => { const g: Float32Array[] = []; const R = rnd(seed); for (const s of [8, 16, 32, 64, 128, 256]) { const a = new Float32Array(s * s); for (let i = 0; i < a.length; i++) a[i] = R(); g.push(a); } return (x: number, y: number, w = [.3, .25, .18, .12, .1, .05]) => { let v = 0; g.forEach((a, k) => { if (!w[k]) return; const s = 8 << k, u = x / N * s, q = y / N * s, i = Math.floor(u), j = Math.floor(q), fx = u - i, fy = q - j, S = (t: number) => t * t * (3 - 2 * t), at = (X: number, Y: number) => a[((Y % s) + s) % s * s + ((X % s) + s) % s]; v += w[k] * ((at(i, j) * (1 - S(fx)) + at(i + 1, j) * S(fx)) * (1 - S(fy)) + (at(i, j + 1) * (1 - S(fx)) + at(i + 1, j + 1) * S(fx)) * S(fy)); }); return v; }; };
  const vor = (n: number, seed: number, jit: number) => { const R = rnd(seed), P: number[][] = []; for (let i = 0; i < n * n; i++) P.push([.5 + (R() - .5) * jit, .5 + (R() - .5) * jit, R()]); return (x: number, y: number) => { const u = x / N * n, v = y / N * n, i = Math.floor(u), j = Math.floor(v); let d1 = 9, d2 = 9, id = 0; for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const p = P[((j + b + n) % n) * n + (i + a + n) % n], d = Math.hypot(i + a + p[0] - u, j + b + p[1] - v); if (d < d1) { d2 = d1; d1 = d; id = p[2]; } else if (d < d2) d2 = d; } return [d2 - d1, id]; }; };
  const n1 = noise(1), n2 = noise(2), n3 = noise(3), cob = vor(16, 5, .55), grav = vor(48, 6, .9), cl = (v: number) => Math.max(0, Math.min(255, v));
  const put = (l: number, i: number, r: number, g: number, b: number, h: number) => { const o = (l * N * N + i) * 4; data[o] = cl(r); data[o + 1] = cl(g); data[o + 2] = cl(b); data[o + 3] = cl(h * 255); };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = y * N + x, a = n1(x, y), b = n2(x, y), f = n3(x, y, [0, 0, .1, .2, .3, .4]);
    { const g = Math.max(0, Math.min(1, (b - .5) * 7 + .45)); put(0, i, 138 + a * 50 - g * 45 + f * 30, 126 + a * 45 - g * 12 + f * 28, 104 + a * 35 - g * 48 + f * 20, f); }
    { const v = 93 + (a - .5) * 8 + (f - .5) * 40; put(1, i, v, v * .99, v * .97, f * .5 + .2); }
    { const c = 128, X = (x + (Math.floor(y / 64) % 2) * 64) % c, Y = y % 64, e = Math.min(X, c - X, Y, 64 - Y), t = Math.min(1, e / 2.5), id = Math.floor((x + (Math.floor(y / 64) % 2) * 64) / c) % 4 * 7 + Math.floor(y / 64) * 13, w = (Math.sin(id * 91.7) * .5 + .5) * 22; const v = (178 + w + (f - .5) * 34 + (a - .5) * 26) * (.62 + .38 * t); put(2, i, v, v * .965, v * .89, t * .7 + f * .2); }
    { const v = f * .75 + a * .4; put(3, i, 52 + v * 62 + (b - .5) * 50, 78 + v * 72, 26 + v * 36, f); }
    { const [d, id] = cob(x, y), t = Math.min(1, d * 5.5), v = (92 + id * 62 + (f - .5) * 36) * (.42 + .58 * t); put(4, i, v * 1.03, v, v * .93, Math.sqrt(t) * .85 + f * .1); }
    { const [d, id] = grav(x, y), t = Math.min(1, d * 4), v = 128 + id * 62; put(5, i, v * (.72 + .28 * t) + a * 20, v * .92 * (.72 + .28 * t) + a * 18, v * .78 * (.72 + .28 * t) + a * 12, t * .4 + f * .2); }
    { const X = x % 128, Y = y % 128, e = Math.min(X, 128 - X, Y, 128 - Y), t = Math.min(1, e / 2), v = (150 + (a - .5) * 44 + (f - .5) * 26 + (Math.sin(Math.floor(x / 128) * 5 + Math.floor(y / 128) * 11) * 7)) * (.75 + .25 * t); put(6, i, v, v * .985, v * .95, t * .3 + f * .15); }
    { const v = 1 + (f - .5) * .42 + (a - .5) * .16; put(7, i, 142 * v, 78 * v, 68 * v, f * .5 + .2); } }
  const t = new THREE.DataArrayTexture(data, N, N, 8); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; return t;
}
let LAY: THREE.DataArrayTexture;
/** Вкарва сканираните повърхности в слоевете на настилките: [слой, картина, среден цвят]. */
export function groundScans(im: Record<string, ImageBitmap>) { LAY ??= layers(); const N = 512, D = LAY.image.data as Uint8Array, cv = new OffscreenCanvas(N, N), g = cv.getContext('2d', { willReadFrequently: true })!; for (const [l, k, r, gg, b, keep] of [[2, 'granite', 146, 143, 135, 0], [6, 'granite', 126, 124, 118, 0], [4, 'brick', 118, 114, 106, 0], [3, 'grass', 74, 88, 46, .1], [0, 'grass', 128, 116, 88, .15]] as [number, string, number, number, number, number][]) { if (!im[k]) continue; g.drawImage(im[k], 0, 0, N, N); const d = g.getImageData(0, 0, N, N).data; let m = 0; for (let i = 0; i < d.length; i += 4) m += d[i] + d[i + 1] + d[i + 2]; m /= d.length / 4 * 3; for (let i = 0; i < N * N; i++) { const X = i % N, Y = i / N | 0, tw = l === 6 ? 64 : 128, th = 64, sx = l === 2 && (Y / th | 0) % 2 ? 64 : 0, ux = (X + sx) % tw, uy = Y % th, je = Math.min(ux, tw - ux, uy, th - uy), id = ((X + sx) / tw | 0) % (N / tw) * 7.3 + (Y / th | 0) * 3.1, jt = l === 6 || l === 2 ? (l === 6 ? .66 : .74) + (l === 6 ? .34 : .26) * Math.min(1, je / 2.2) + (Math.sin(id * 12.9) * 43758.5 % 1) * .09 : 1; const o = (l * N * N + i) * 4, v = (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3 / m, q = [r, gg, b]; for (let c = 0; c < 3; c++) { const t = q[c] * Math.pow(v, l === 2 || l === 6 ? .75 : 1) * (1 - keep) + keep * d[i * 4 + c] * q[c] / m; D[o + c] = Math.min(255, t * jt); } D[o + 3] = Math.min(255, v * 125); } } LAY.needsUpdate = true; }
export function groundMaterial(splat: THREE.Texture, holes: number[][][], road: THREE.Texture, x0: number, z0: number) {
  LAY ??= layers(); const m = new THREE.MeshStandardMaterial({ roughness: .95 }); const su = { value: splat }, ru = { value: road }; m.userData.splat = su; m.userData.road = ru;
  const pts: THREE.Vector2[] = []; const cnt: number[] = []; for (const h of holes) { cnt.push(h.length); for (const p of h) pts.push(new THREE.Vector2(p[0], p[1])); }
  return lit(m, s => {
    s.uniforms.uSplat = su; s.uniforms.uRoad = ru; s.uniforms.uTile = { value: new THREE.Vector2(x0, z0) }; s.uniforms.uLay = { value: LAY }; if (pts.length) s.uniforms.uHole = { value: pts };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;varying vec2 vS;varying vec3 vWN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW=position;vS=uv;vWN=normal;');
    const hs = cnt.length ? `uniform vec2 uHole[${pts.length}];bool inHole(vec2 p){${(() => { let o = 0; return cnt.map(n => { const r = `{bool c=false;int j=${o + n - 1};for(int i=${o};i<${o + n};i++){vec2 a=uHole[i],b=uHole[j];if((a.y>p.y)!=(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)c=!c;j=i;}if(c)return true;}`; o += n; return r; }).join(''); })()}return false;}` : '';
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
precision highp sampler2DArray;uniform sampler2D uSplat,uRoad;uniform vec2 uTile;uniform sampler2DArray uLay;varying vec3 vW;varying vec2 vS;varying vec3 vWN;${NOISE}${hs}
vec4 L(float l,vec2 p,vec2 dx,vec2 dy){return textureGrad(uLay,vec3(p,l),dx,dy);}float gR;vec3 gN;`)
      .replace('#include <map_fragment>', `${cnt.length ? 'if(inHole(vW.xz))discard;' : ''}
vec2 jit=(vec2(vn(vW.xz*1.7),vn(vW.xz*1.7+31.))-.5)*.0032+(vec2(vn(vW.xz*7.),vn(vW.xz*7.+31.))-.5)*.0012;vec3 w=texture2D(uSplat,vS+jit).rgb,w0=texture2D(uSplat,vS+jit*.06).rgb;if(min(w0.r,min(w0.g,w0.b))>.5||min(w.r,min(w.g,w.b))>.5||w0.g>.5&&w0.r<.5||w.g>.5&&w.r<.5)w=w0;vec2 P=vW.xz;float slope=1.-normalize(vWN).y;
float W[8];W[0]=(1.-w.r)*(1.-w.g)*(1.-w.b);W[1]=w.r*(1.-w.g)*(1.-w.b);W[2]=(1.-w.r)*w.g*(1.-w.b);W[3]=(1.-w.r)*(1.-w.g)*w.b;W[4]=w.r*w.g*(1.-w.b);W[5]=(1.-w.r)*w.g*w.b;W[6]=w.r*(1.-w.g)*w.b;W[7]=w.r*w.g*w.b;{float ws=0.;for(int i=0;i<8;i++){W[i]=W[i]*W[i]*W[i];ws+=W[i];}for(int i=0;i<8;i++)W[i]/=ws;}
vec3 rd=texture2D(uRoad,(P-uTile+1.)/258.).rgb;float ed=(rd.r*255.-128.)*.05,ea=max(fwidth(ed),.012),rk=smoothstep(ea*.6,-ea*.6,ed),kb=step(.2,rd.b);{float cb=step(.5,rd.g);for(int i=0;i<8;i++)W[i]*=1.-rk;W[1]+=rk*(1.-cb);W[4]+=rk*cb;}
float S[8];S[0]=6.;S[1]=4.;S[2]=2.4;S[3]=3.;S[4]=1.7;S[5]=2.2;S[6]=2.4;S[7]=3.;
vec4 acc=vec4(0.);float tw=0.;vec2 dx=dFdx(P),dy=dFdy(P);float tot=0.;for(int i=0;i<8;i++){if(W[i]>.02){vec4 t=L(float(i),P/S[i],dx/S[i],dy/S[i]);float k=W[i]*(.25+t.a);acc+=t*k;tot+=k;}}acc/=max(tot,.001);
vec3 col=acc.rgb;float big=fbm(P*.045),mid=fbm(P*.35);float asf=W[1];col*=mix(.78+big*.32+mid*.16,.93+big*.1+mid*.06,asf);
col=mix(col,col*vec3(1.12,1.03,.72),W[3]*smoothstep(.42,.7,big)*.8);
col*=mix(vec3(1.),vec3(1.36,1.34,1.3),W[1]);col*=mix(vec3(1.),vec3(1.18,1.13,1.04),min(1.,W[6]+W[2]*.45));if(rk>.01){float pt=smoothstep(.56,.6,vn(floor(P*vec2(.21,.17)+vn(P*.05)*3.)*1.7+.5))*step(.35,vn(P*.02+4.));col*=1.-rk*.16*pt;vec2 cq=P+vec2(vn(P*2.3),vn(P*2.3+17.))*.5+vec2(vn(P*9.),vn(P*9.+7.))*.12;float cz=smoothstep(.6,.76,vn(P*.05+2.)),ck=max(1.-smoothstep(.0,.007+ea*.6,abs(vn(cq*.62)-.5)),(1.-smoothstep(.0,.014+ea*1.1,abs(vn(cq*1.7+5.)-.5)))*smoothstep(.58,.72,vn(P*.09+11.)));col*=1.-rk*.3*ck*cz*(1.-smoothstep(.015,.08,ea));col=mix(col,vec3(dot(col,vec3(.33)))*vec3(1.02,1.,.97)*1.08,rk*.65);{vec2 pq=P*mat2(.96,.28,-.28,.96);vec2 pc2=floor(pq/vec2(7.3,4.1)),pf=fract(pq/vec2(7.3,4.1));float hp=h21(pc2+3.);if(hp>.86){vec2 pz=vec2(.18+.3*h21(pc2+5.),.2+.25*h21(pc2+9.)),dd=abs(pf-.5)-pz;float dm=max(dd.x*7.3,dd.y*4.1)+(vn(P*3.)-.5)*.12;float in1=1.-smoothstep(-.02,.02+ea,dm);float sl=(1.-smoothstep(.02,.05+ea,abs(dm)))*(1.-smoothstep(.03,.15,ea));col*=1.-rk*in1*(hp>.94?-.14:.2);col*=1.-rk*sl*.4;}float oil=smoothstep(.66,.8,vn(P*.55+9.))*smoothstep(.5,.75,vn(P*2.6));col*=1.-rk*.16*oil;float sp=h21(floor(P*95.));col*=1.+rk*(sp-.5)*.3*(1.-smoothstep(.003,.012,ea));}col*=1.+rk*.045*cos(ed*3.9);col*=1.-rk*.22*smoothstep(-.55,-.02,ed);col=mix(col,col*vec3(1.09,1.04,.95),rk*smoothstep(.45,.7,mid)*.5);}
float cs=kb*smoothstep(-ea,0.,ed)*(1.-smoothstep(.15,.15+ea,ed));col=mix(col,vec3(.4,.39,.36)*(.85+.3*mid),cs*.9);
float rock=smoothstep(.07,.19,slope+(mid-.5)*.13)*(W[0]+W[3]);rock=max(rock,smoothstep(.2,.34,slope));vec3 rc=mix(vec3(.23,.2,.17),vec3(.42,.38,.33),fbm(vec2(P.x+vW.y*1.7,P.y-vW.y*1.3)*.9));col=mix(col,rc,rock);
diffuseColor.rgb=col;gR=mix(.96,.8,W[1]+W[2]*.7);float hh=acc.a;vec3 dpx=dFdx(vViewPosition),dpy=dFdy(vViewPosition);float hx=dFdx(hh),hy=dFdy(hh);gN=vec3(hx,hy,exp(-length(vViewPosition)*.05));`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=gR;')
      .replace('#include <normal_fragment_maps>', `{vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float det=dot(sx,r1);vec3 g=sign(det)*(gN.x*r1+gN.y*r2)*.035*gN.z;normal=normalize(abs(det)*normal-g);}`);
  }, 'ground2' + cnt.join('_'));
}
export function facadeMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .9 });
  return lit(m, s => {
    Object.assign(s.uniforms, PBR); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aF;attribute vec4 aG;varying vec4 vF;varying vec4 vG;varying vec3 vP;varying vec3 vN2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=aF;vG=aG;vP=position;vN2=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying vec4 vF;varying vec4 vG;varying vec3 vP;varying vec3 vN2;uniform float uNight;uniform float uDetail;precision highp sampler2DArray;uniform sampler2DArray uDif,uNor;uniform vec3 uMean[5];${NOISE}
float fR;vec3 fNW;vec3 fE;
float rect(vec2 p,vec2 h,vec2 a){vec2 d=abs(p)-h;return (1.-smoothstep(-a.x,a.x,d.x))*(1.-smoothstep(-a.y,a.y,d.y));}`)
      .replace('#include <color_fragment>', `
int st=int(floor(vG.x+.01));bool shop=fract(vG.x+.01)>.4;float seed=vG.y,H=vG.z,blank=vG.w,bw=vF.z,fh=vF.w,v=vF.y;
vec3 base=vColor.rgb;vec3 N=normalize(vN2);vec3 T=normalize(vec3(N.z,0.,-N.x));fNW=N;fR=.92;fE=vec3(0.);
float fl=floor(v/fh);vec2 id=vec2(floor(vF.x),fl);vec2 p=vec2((fract(vF.x)-.5)*bw,v-fl*fh);vec2 aa=max(vec2(fwidth(vF.x)*bw,fwidth(v)),vec2(.0008))*.7;float far=smoothstep(.12,.7,max(aa.x,aa.y));
float grime=fbm(vec2(dot(vP.xz,T.xz),vP.y)*vec2(.55,.35)+seed);float fine=vn(vec2(dot(vP.xz,T.xz),vP.y)*vec2(9.))*.6+vn(vec2(dot(vP.xz,T.xz),vP.y)*vec2(31.))*.4;
vec2 guv=vec2(dot(vP.xz,T.xz),vP.y);vec3 tx=mix(texture(uDif,vec3(guv/2.,0.)).rgb,texture(uDif,vec3(guv.yx*.19+.31,0.)).rgb,.45)/uMean[0];float strk=smoothstep(.44,.78,fbm(guv*vec2(2.6,.22)+seed));
vec3 col=base*(.8+.3*grime)*mix(vec3(1.),tx,.95)*(1.-.2*strk);{vec3 n0=texture(uNor,vec3(guv/2.,0.)).xyz*2.-1.;fNW=normalize(T*n0.x+vec3(0.,1.,0.)*n0.y+N*n0.z);}
float gx=dot(vP.xz,T.xz);if((st==5||st==4&&H>12.)&&fl>.5){vec2 pc=vec2(floor(vF.x*.5),fl);float hp=h21(pc+seed*.37);if(hp<.2){float q=hp*5.;vec3 pp=q<.25?vec3(.69,.6,.45):q<.5?vec3(.62,.66,.62):q<.7?vec3(.75,.55,.36):q<.85?vec3(.58,.63,.7):vec3(.78,.74,.66);col=pp*(.8+.3*grime);}}
if(st==5){vec2 j=abs(vec2(fract(vF.x)-.5,0.));float s1=1.-smoothstep(.0,.03+aa.x,(.5-j.x)*bw),s2=1.-smoothstep(0.,.03+aa.y,min(p.y,fh-p.y));col*=1.-.38*max(s1,s2)*(1.-far);col*=.92+.13*h21(id+seed);}
if(st==4&&fract(seed*.613)<.42){float pk=fract(seed*.271);vec3 c2=pk<.25?vec3(.3,.17,.11):pk<.5?vec3(.42,.16,.09):pk<.7?vec3(.2,.2,.2):pk<.85?vec3(.55,.33,.1):vec3(.36,.38,.33);bool tw=fract(seed*.419)<.5?(fl<.5||v>H-fh-.4):mod(vF.x,4.)>3.;if(tw)col=c2*(.8+.3*grime);}
if(st==10){vec2 b=vec2(gx/.7+floor(vP.y/.34)*.5,vP.y/.34);vec2 q=abs(fract(b)-.5);float jn=max(smoothstep(.46,.5,q.x),smoothstep(.4,.5,q.y));col*=(.86+.24*h21(floor(b)))*(1.-.3*jn*(1.-far));}
if((st==4||st==6)&&fract(seed*.137)<.28){vec2 b=vec2(gx/.25+floor(vP.y/.075)*.5,vP.y/.075);float jn=max(smoothstep(.44,.5,abs(fract(b.x)-.5)),smoothstep(.36,.5,abs(fract(b.y)-.5)));vec3 br=mix(vec3(.42,.17,.1),vec3(.5,.24,.15),h21(floor(b)));col=mix(mix(br,vec3(.5,.46,.4),jn*(1.-far)),br*1.05,far)*(.85+.25*grime);}
float pl=st==1?.95:st==2||st==8?.75:.45;if(v<pl){vec2 b=vec2(gx/.62+floor(v/.31)*.5,v/.31);float jn=max(smoothstep(.45,.5,abs(fract(b.x)-.5)),smoothstep(.42,.5,abs(fract(b.y)-.5)));col=vec3(.36,.33,.29)*(.75+.5*h21(floor(b)+.5))*(1.-.4*jn*(1.-far))*(.8+.3*grime);}
if(st==2&&fl<.5&&v>pl){float r=smoothstep(.44,.5,abs(fract(v/.42)-.5));col*=1.-.3*r*(1.-far);}
if(st==11){vec2 q=vec2(abs(fract(vF.x)-.5)*bw,p.y);float mu=max(smoothstep(bw*.5-.05-aa.x,bw*.5-.05+aa.x,q.x),smoothstep(.62+aa.y,.62-aa.y,p.y)*.55);vec3 V=normalize(vP-cameraPosition),nn=normalize(N+T*(h21(id+seed)-.5)*.03+vec3(0.,(h21(id.yx+seed)-.5)*.03,0.));float F=.46+.54*pow(1.-clamp(-dot(V,N),0.,1.),3.);fE=skyRef(reflect(V,nn),uNight)*F*(1.-mu*.8)*mix(vec3(1.),base*3.2,.72);fE+=step(.62,h21(id*3.1+seed))*uNight*vec3(1.,.8,.55)*.5*(1.-mu);diffuseColor.rgb=mix(base*.16,base*.5,mu);fR=.12;}else{
if(st==12&&fl>.5){float pr=smoothstep(1.02+aa.y,1.02-aa.y,p.y);col=mix(col*.3,vec3(.74,.72,.67)*(.8+.3*grime),pr);col*=1.-.45*smoothstep(.0,.03+aa.x,.06-(.5-abs(fract(vF.x)-.5))*bw)*(1.-pr);}
if(st==13){float bd=step(.3,h21(vec2(fl,seed)))*step(.5,fl);float sh=step(fl,.5);vec2 q=vec2(abs(fract(vF.x)-.5)*bw,p.y);float gl=max(bd*smoothstep(.95-aa.y,.95+aa.y,p.y)*smoothstep(2.35+aa.y,2.35-aa.y,p.y),sh*smoothstep(.3,.3+aa.y,v)*smoothstep(3.+aa.y,3.-aa.y,v)*step(q.x,bw*.5-.35));float jn=smoothstep(.45,.5,abs(fract(vP.y/.6)-.5))*(1.-far);col*=1.-.3*jn;col*=.93+.12*h21(vec2(floor(vP.y/.6),floor(gx/2.4)));if(H<2.6*fh&&H>5.&&gl<.01)col*=1.;vec3 V=normalize(vP-cameraPosition);float F=.4+.6*pow(1.-clamp(-dot(V,N),0.,1.),3.);fE=skyRef(reflect(V,N),uNight)*F*gl*vec3(.75,.88,.9)+gl*uNight*vec3(1.,.8,.55)*.4;col=mix(col,vec3(.03,.04,.045),gl);fR=mix(.7,.1,gl);diffuseColor.rgb=col*(.72+.28*smoothstep(-.2,1.6,v+.6));}else{
vec4 K=st==1?vec4(1.,.75,1.6,.16):st==2?vec4(1.12,.75,2.15,.24):st==3?vec4(1.1,.85,1.5,.18):st==5?vec4(1.7,.85,1.4,.12):st==6?vec4(1.35,.9,1.35,.18):st==7?vec4(1.2,1.5,.7,.1):st==8?vec4(1.7,.9,1.8,.2):st==9?vec4(2.1,.45,2.3,.1):st==12?vec4(2.6,1.08,1.4,.8):st==10?vec4(.8,1.6,2.2,.35):vec4(1.5,.85,1.45,.18);
K.x=min(K.x,bw*.66);K.z=min(K.z,fh-K.y-.3);float r1=h21(id*1.7+seed),r2=h21(id.yx*2.3+seed*1.3);
bool door=false,sf=false;if(fl<.5&&fl>-.5){float db=floor(h21(vec2(seed,floor(vF.w*10.)))*3.);if(shop){sf=true;K=vec4(bw*.82,.35,min(fh-.75,2.55),.14);}else if(mod(id.x+db,5.)<.5&&st!=10){door=true;K=vec4(min(1.25,bw*.6),.0,min(2.35,fh-.3),.2);}else if(st==1){K.z=min(K.z,1.15);K.y=1.05;}}
bool ok=vF.x>=0.&&v>0.&&v<H-.25&&v+.4>blank+fh*.3&&K.z>.3&&!(st==7&&r1<.45)&&!(st==10&&(fl>.5||r1<.2));if(!ok&&door)ok=false;
float glassAvg=0.;
if(ok){vec2 c=vec2(0.,K.y+K.z*.5),h=K.xz*.5;vec2 q=p-c;
 bool arch=(st==10)||(st==2&&fl==1.&&fract(seed*.31)<.4)||(st==1&&fract(seed*.17)<.25&&fl==1.);float top=h.y;if(arch)top=h.y-(1.-sqrt(max(0.,1.-pow(min(abs(q.x)/h.x,1.),2.))))*h.x*.55;
 vec3 trim=st==1?mix(vec3(.3,.17,.09),vec3(.75,.7,.6),step(.6,fract(seed*.71))):st==2||st==8||st==3?mix(base,vec3(.86,.83,.76),.75):mix(base,vec3(.7,.68,.64),.4);
 float tw=st==2?.17:st==1?.12:st==5||st==9?.0:.1;vec2 qq=q;qq.y-=(top-h.y);
 float o=rect(q,h+tw,aa),in_=rect(vec2(q.x,q.y),h,aa)*(arch?1.-smoothstep(-aa.y,aa.y,q.y-top):1.);
 if(st==2&&!sf&&!door){float hd=rect(q-vec2(0.,h.y+.3),vec2(h.x+.3,.09),aa);col=mix(col,trim*1.03,hd);col*=1.-.35*rect(q-vec2(0.,h.y+.16),vec2(h.x+.3,.05),aa)*(1.-far);}
 if(st==1&&fl>.5){float fr=rect(q-vec2(0.,h.y+.36),vec2(h.x*.9,.12),aa)*step(.5,fract(seed*.53));float orn=.5+.5*sin(q.x*16.)*cos(q.y*22.);col=mix(col,mix(base*.55,vec3(.8,.76,.66),orn),fr*.8*(1.-far*.5));}
 col=mix(col,trim*(.9+.12*fine),o*(1.-in_)*.95);col*=1.-.35*rect(q+vec2(0.,h.y+tw+.05),vec2(h.x+tw,.05),aa)*(1.-far);
 if((st==1||st==3)&&!sf&&!door&&fract(seed*.91)<.6){float sw=h.x*.55;float sh=rect(vec2(abs(q.x)-h.x-sw-.05,q.y),vec2(sw,h.y),aa)*step(h.x*2.+sw*2.,bw*.66);vec3 sc=fract(seed*.37)<.5?vec3(.16,.26,.17):vec3(.3,.17,.09);col=mix(col,sc*(.75+.35*step(.4,fract(q.y*14.))),sh);}
 if(in_>.001){vec3 V=normalize(vP-cameraPosition);vec3 r=vec3(dot(V,T),V.y,-dot(V,N));r.z=max(r.z,.06);float d=K.w*(1.-far);vec2 g=q+r.xy/r.z*d;float roomD=1.;vec3 wc;float rg=.08;vec3 nn=N;
  vec2 ex=abs(g)-h;if(arch)ex.y=g.y>0.?g.y-top:ex.y;
  if(max(ex.x,ex.y)>0.&&d>.001){bool sd=ex.x/max(abs(r.x),.001)>ex.y/max(abs(r.y),.001);nn=sd?-T*sign(g.x):vec3(0.,-sign(g.y),0.);wc=mix(base,trim,.5)*.8;rg=.9;}
  else if(door){float pn=max(smoothstep(.42,.46,abs(fract(g.x/h.x*1.)-.5)),smoothstep(.44,.47,abs(fract((g.y+h.y)/h.y*1.5)-.5)));vec3 dc=st==1||st==2?vec3(.2,.1,.05):mix(vec3(.12,.14,.15),vec3(.25,.13,.07),step(.5,fract(seed*.77)));wc=dc*(1.-.4*pn)*(.85+.3*fine);rg=.55;}
  else{float fw=st==9?.04:.055;float mv=sf?.5*h.x:(K.x>1.3?h.x*.333:0.);float bar=0.;vec2 e=h-abs(g);bar=max(bar,1.-smoothstep(fw,fw+aa.x,e.x));bar=max(bar,1.-smoothstep(fw,fw+aa.y,arch&&g.y>0.?top-g.y:e.y));bar=max(bar,1.-smoothstep(fw*.7,fw*.7+aa.x,abs(abs(g.x)-mv)));if(!sf&&st!=9)bar=max(bar,1.-smoothstep(fw*.6,fw*.6+aa.y,abs(g.y-h.y*.42)));if(st==1)bar=max(bar,(1.-smoothstep(.018,.018+aa.y,abs(g.y+h.y*.3))));
   vec3 fc=st==1?vec3(.26,.14,.07):st==2?vec3(.62,.58,.5):st==5||st==4?mix(vec3(.72),vec3(.3,.2,.13),step(.65,r2)):sf||st==9?vec3(.06,.06,.065):vec3(.55,.5,.44);
   float cur=r2<.62&&!sf?smoothstep(h.x*(.25+.6*r1),h.x*(.25+.6*r1)+.05,abs(g.x)):0.;vec3 inC=vec3(.028,.032,.036)+vec3(.02)*smoothstep(-h.y,h.y,g.y);if(sf){vec2 g3=g+r.xy/r.z*1.6;float sh1=step(.93,fract(g3.y*1.6)),it=step(.38,h21(floor(vec2(g3.x*4.5,g3.y*1.6))+seed))*step(.12,fract(g3.x*4.5))*step(fract(g3.y*1.6),.35+.5*h21(floor(vec2(g3.x*4.5,g3.y*1.6))+3.));vec3 ic=.5+.5*cos(6.28*(h21(floor(vec2(g3.x*4.5,g3.y*1.6))+9.)+vec3(0.,.15,.35)));ic=mix(vec3(dot(ic,vec3(.33))),ic,.45);float show=step(.5,r1)*step(g3.y,.1);inC=mix(vec3(.04,.036,.032)+.03*smoothstep(1.,-1.,g3.y),ic*.2+.04,it*(1.-far)*show)+sh1*.04*show;}
   inC=mix(inC,vec3(.36,.33,.28)*(.75+.25*sin(g.x*45.)),cur*.75);float ln=step(sf?.35:.58,h21(id*3.1+seed*.7))*uNight;vec3 lc=mix(vec3(1.,.62,.28),vec3(1.,.82,.58),r1);fE=lc*ln*(1.-bar)*(sf?.85:.6)*(.35+.65*(1.-cur*.35))*in_*(.7+.3*smoothstep(h.y,-h.y,g.y));
   wc=mix(inC,fc,bar);rg=mix(.07,.6,bar);}
  col=mix(col,wc,in_);fR=mix(fR,rg,in_);if(in_>.5)fNW=nn;}
}
col*=1.-.28*smoothstep(.9,0.,H-v)*step(1.5,H);col*=.72+.28*smoothstep(-.2,1.6,v+.6);
diffuseColor.rgb=col;}}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=fR;').replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(fNW,0.)).xyz);').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=fE;');
  }, 'facade');
}
export function roofMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .88 });
  return lit(m, s => {
    Object.assign(s.uniforms, PBR); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vN2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vN2=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP;varying vec3 vN2;precision highp sampler2DArray;uniform sampler2DArray uDif,uNor;uniform vec3 uMean[5];${NOISE}\nfloat rH;vec3 rN;`).replace('#include <color_fragment>', `
vec3 N=normalize(vN2);rN=N;vec3 col=vColor.rgb;rH=0.;float b=fbm(vP.xz*.5);if(N.y<.985){vec2 dn=normalize(N.xz);vec2 al=vec2(-dn.y,dn.x);vec3 rT=vec3(al.x,0.,al.y),rB=normalize(cross(N,rT));vec2 a=vec2(dot(vP,rT),dot(vP,rB))/2.5;vec3 t=texture(uDif,vec3(a,3.)).rgb;t=mix(vec3(dot(t,vec3(.33))),t,.62);float lm=dot(t,vec3(.33))/dot(uMean[3],vec3(.33));col=mix(t*(.75+.5*dot(col,vec3(.33))/.12),col*lm,.55)*(.72+.5*b)*vec3(.93,.97,1.);col=mix(col,vec3(.2,.19,.14)*lm,smoothstep(.52,.8,b)*.4);vec3 n=texture(uNor,vec3(a,3.)).xyz*2.-1.;rN=normalize(rT*n.x+rB*n.y+N*n.z);}else col*=.75+.5*b;diffuseColor.rgb=col;`)
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(rN,0.)).xyz);');
  }, 'roof');
}
export const plain = (o: THREE.MeshStandardMaterialParameters = {}) => lit(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85, ...o }), s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vN3;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=position;vN3=normal;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP;varying vec3 vN3;float rbh;${NOISE}`).replace('#include <color_fragment>', 'diffuseColor.rgb=vColor.rgb*(.74+.3*fbm(vec2(vP.x+vP.z*.8,vP.y*1.3+vP.z*.6)*.9)+.18*fbm(vec2(vP.x-vP.z,vP.y+vP.x*.3)*6.));rbh=0.;if(vColor.b<.002&&vColor.r>.05){vec3 gn=normalize(vN3);vec2 q=abs(gn.y)>.7?vP.xz:vec2(abs(gn.x)>abs(gn.z)?vP.z/max(abs(gn.x),.5):vP.x/max(abs(gn.z),.5),vP.y);vec4 r=rub(q);diffuseColor.rgb=r.rgb*(.7+.5*fbm(q*.5));rbh=r.a*exp(-length(vViewPosition)*.04);}').replace('#include <normal_fragment_maps>','if(vColor.b<.002&&vColor.r>.05){vec3 sx=dFdx(-vViewPosition),sy=dFdy(-vViewPosition);vec3 r1=cross(sy,normal),r2=cross(normal,sx);float dt=dot(sx,r1);vec3 g=sign(dt)*(dFdx(rbh)*r1+dFdy(rbh)*r2)*.045;normal=normalize(abs(dt)*normal-g);}'); }, 'plain' + (o.side ?? ''));
export function stoneMaterial() { // мрамор/камък за античните обекти
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .78, side: THREE.DoubleSide });
  return lit(m, s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP;varying vec3 vN2;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvP=(modelMatrix*vec4(position,1.)).xyz;vN2=normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vP;varying vec3 vN2;${NOISE}`).replace('#include <color_fragment>', `vec3 n=abs(normalize(vN2));vec2 q=n.y>.6?vP.xz:n.x>n.z?vP.zy:vP.xy;float a=fbm(q*1.3),c=vn(q*14.);vec3 col=vColor.rgb*(.7+.45*a)*(.92+.14*c);col=mix(col,col*vec3(.72,.7,.62),smoothstep(.5,.75,fbm(q*.7+9.))*.6);if(n.y<.5){vec2 b=vec2(q.x/.9+floor(q.y/.42)*.5,q.y/.42);float f=max(fwidth(b.x),fwidth(b.y));float j=max(smoothstep(.47,.5,abs(fract(b.x)-.5)),smoothstep(.45,.5,abs(fract(b.y)-.5)));col*=1.-.32*j*(1.-smoothstep(.1,.5,f))*step(vColor.r,.62);}if(vColor.b<.002&&vColor.r>.05)col=rub(q).rgb*(.8+.4*a);diffuseColor.rgb=col;`); }, 'stone');
}
