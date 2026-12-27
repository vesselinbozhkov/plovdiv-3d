// Общи пулове за дървета и паркирани коли: подробните се рисуват само наблизо и само в посоката на погледа.
import * as THREE from 'three';
interface Lod { m: THREE.InstancedMesh; n: number }
/** Един запис: матрици (16), цветове (3) и вид за всяка бройка в плочката. */
export interface Batch { M: Float32Array; C: Float32Array; k: Uint8Array; x: number; z: number }
export class Pool {
  group = new THREE.Group(); private L: Lod[][] = []; private px = 1e9; private pz = 0; private yaw = 9; private rev = -1; count = 0;
  /** geos[ниво][вид]; dist: докъде стига всяко ниво. */
  constructor(geos: THREE.BufferGeometry[][], mats: THREE.Material[], private dist: number[], caps: number[], shadow: boolean[]) {
    geos.forEach((G, l) => { this.L.push(G.map(g => { const m = new THREE.InstancedMesh(g, mats[l], caps[l]); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(caps[l] * 3), 3); m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); m.instanceColor.setUsage(THREE.DynamicDrawUsage); m.count = 0; m.frustumCulled = false; m.castShadow = shadow[l]; m.receiveShadow = true; if (g.userData.sh) { m.onBeforeShadow = () => g.setDrawRange(0, g.userData.sh); m.onAfterShadow = () => g.setDrawRange(0, Infinity); } this.group.add(m); return { m, n: 0 }; })); });
  }
  depth(d: THREE.Material) { for (const a of this.L) for (const o of a) o.m.customDepthMaterial = d; }
  update(p: THREE.Vector3, yaw: number, B: Iterable<Batch>, rev: number, scale = 1, /** докъде стига последното ниво, ако не следва множителя */ reach = 0) {
    const dy = Math.abs(Math.atan2(Math.sin(yaw - this.yaw), Math.cos(yaw - this.yaw))); if (rev === this.rev && Math.hypot(p.x - this.px, p.z - this.pz) < 2.5 && dy < .14) return;
    this.rev = rev; this.px = p.x; this.pz = p.z; this.yaw = yaw; const fx = -Math.sin(yaw), fz = -Math.cos(yaw), D = this.dist.map(d => d * scale), last = D[D.length - 1] = reach || D[D.length - 1]; for (const a of this.L) for (const o of a) o.n = 0; this.count = 0;
    for (const b of B) { if (Math.abs(b.x - p.x) > 128 + last || Math.abs(b.z - p.z) > 128 + last) continue; for (let i = 0; i < b.k.length; i++) { const dx = b.M[i * 16 + 12] - p.x, dz = b.M[i * 16 + 14] - p.z, d2 = dx * dx + dz * dz; if (d2 > last * last) continue; const d = Math.sqrt(d2); if (d > 48 && dx * fx + dz * fz < d * .42 - 14) continue; let l = 0; while (d > D[l]) l++; const o = this.L[l][b.k[i]] || this.L[l][0]; if (o.n >= o.m.instanceMatrix.count) continue; o.m.instanceMatrix.array.set(b.M.subarray(i * 16, i * 16 + 16), o.n * 16); o.m.instanceColor!.array.set(b.C.subarray(i * 3, i * 3 + 3), o.n * 3); o.n++; this.count++; } }
    for (const a of this.L) for (const o of a) { o.m.count = o.n; o.m.visible = o.n > 0; for (const t of [o.m.instanceMatrix, o.m.instanceColor!]) { t.clearUpdateRanges(); t.addUpdateRange(0, o.n * t.itemSize); t.needsUpdate = true; } }
  }
}
