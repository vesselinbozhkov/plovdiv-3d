// Хоризонтът: Родопите и Стара планина с истинския си силует (scripts/mountains.mjs, Copernicus GLO-90). Далечното се рисува по-близо, но под същия ъгъл.
import * as THREE from 'three'; import { U } from './materials';
const AZ = 720, RN = 56, R0 = 6500, R1 = 78000, EYE = 172;
export async function mountains(base: string) {
  const r = await fetch(base + 'mountains.dat'); if (!r.ok) return null; const H = new Int16Array(await r.arrayBuffer()); if (H.length !== AZ * RN) return null;
  const p = new Float32Array(AZ * RN * 3), n = new Float32Array(AZ * RN * 3), a = new Float32Array(AZ * RN * 2), ix: number[] = [], R = (i: number) => R0 * (R1 / R0) ** (i / (RN - 1)), h = (i: number, k: number) => H[Math.min(RN - 1, Math.max(0, i)) * AZ + (k + AZ) % AZ];
  for (let i = 0; i < RN; i++) for (let k = 0; k < AZ; k++) { const o = i * AZ + k, t = k / AZ * Math.PI * 2, d = R(i), D = 6500 + (d - 6500) * .165, y = h(i, k), sx = Math.sin(t), cz = -Math.cos(t), dr = (h(i + 1, k) - h(i - 1, k)) / (R(Math.min(RN - 1, i + 1)) - R(Math.max(0, i - 1))), dt = (h(i, k + 1) - h(i, k - 1)) / (d * 4 * Math.PI / AZ);
    p.set([sx * D, EYE + (y - EYE) * D / d - 1, cz * D], o * 3); const N = [-(dr * sx - dt * cz), .55, -(dr * cz + dt * sx)], L = Math.hypot(...N); n.set(N.map(v => v / L), o * 3); a.set([d, y], o * 2); if (i + 1 < RN) { const q = i * AZ + (k + 1) % AZ; ix.push(o, q, o + AZ, q, q + AZ, o + AZ); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setAttribute('aD', new THREE.BufferAttribute(a, 2)); g.setIndex(ix);
  const m = new THREE.ShaderMaterial({ fog: true, side: THREE.DoubleSide, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uSun: U.uSun, uSunC: U.uSunC }, vertexShader: 'attribute vec2 aD;varying vec2 vD;varying vec3 vN,vP;void main(){vD=aD;vN=normal;vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform vec3 fogColor,uSun,uSunC;varying vec2 vD;varying vec3 vN,vP;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
void main(){vec2 q=normalize(vP.xz)*vD.x;float v=vn(q/420.)*.6+vn(q/1300.)*.4,hi=smoothstep(260.,520.,vD.y);vec3 c=mix(mix(vec3(.13,.125,.06),vec3(.07,.085,.035),v),mix(vec3(.028,.046,.022),vec3(.055,.075,.032),v),hi);c=mix(c,vec3(.16,.16,.09),smoothstep(.62,.72,vn(q/700.+9.))*(1.-smoothstep(1500.,1900.,vD.y))*.5);
float d=max(0.,dot(normalize(vN),uSun));c*=fogColor*.55+uSunC*d*.32;float t=1.-exp(-(vD.x-2500.)/27000.);vec3 hz=fogColor*vec3(.8,.93,1.06);hz=mix(hz,fogColor,smoothstep(30000.,75000.,vD.x)*.8);c=mix(c,hz,t);c=mix(c,fogColor,smoothstep(420.,150.,vD.y+vD.x*.002)*.45);gl_FragColor=vec4(c,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}` });
  const me = new THREE.Mesh(g, m); me.frustumCulled = false; me.matrixAutoUpdate = false; me.renderOrder = -1;
  /** Градът стига по-далеч от вътрешния ръб на хоризонта: в крайните квартали планината се отдръпва пред играча, иначе би минала над него. */
  let ox = 0, oz = 0; me.onBeforeRender = (_r, _s, cam) => { const x = cam.matrixWorld.elements[12], z = cam.matrixWorld.elements[14], d = Math.hypot(x, z), k = Math.max(0, d - 5400) / (d || 1); if (Math.abs(x * k - ox) + Math.abs(z * k - oz) < .5) return; ox = x * k; oz = z * k; me.position.set(ox, 0, oz); me.updateMatrix(); me.matrixWorld.copy(me.matrix); }; return me;
}
