// Видове сгради извън центъра: панелни серии, кооперации, ново строителство, къщи, училища, халета...
// По данни: етажи и предназначение (кадастър), покрив и височина (data/roofs.json от въздушната снимка), възраст (стар повърхностен модел), видове от OSM.
import fs from 'node:fs';
const F = 'data/roofs.json', ROOF = fs.existsSync(F) ? JSON.parse(fs.readFileSync(F)) : {};
/** Панелни комплекси и по-бедни квартали с недомазани къщи: приблизителни граници. */
const PANEL = [[2050, 850, 4100, 3300], [2300, -1500, 3600, 100], [-1500, 2350, 700, 3300], [-3500, 700, -1500, 3000], [600, -1700, 2000, -900], [-1700, -1800, 900, -1150], [1150, 250, 2000, 1000]], RAW = [[2350, -1700, 3600, -500], [-3900, 700, -3000, 1500]];
const box = (L, b) => L.some(q => b.x > q[0] && b.x < q[2] && b.z > q[1] && b.z < q[3]);
const W = {
  p: ['#c2b9a6', '#b2aca0', '#cbc0a8', '#bfae94', '#adaca6', '#d0bf9e', '#c6b294', '#c9c4b6'], r: ['#d9c9a6', '#d8bfa0', '#cdd0c4', '#dcd6c6', '#c9b79c', '#c8ccd0', '#d6c3b0'],
  k: ['#dcc99c', '#d9bd8c', '#d2c8b0', '#e0cfa6', '#cdb084', '#d8bfa4', '#ded5c0', '#cf9f74', '#c6cdb4', '#e2c894', '#d3a08a', '#bfc9cc'], b: ['#8d5a47', '#96634f', '#9c6b56'], n: ['#e8e3d6', '#e4d6b8', '#dcdcd8', '#ece2c8', '#dcc8a6', '#d2ccc0', '#e6d3b4', '#e0c49c'],
  h: ['#e2d0a4', '#dcc08a', '#d6ccb4', '#e6d9b8', '#d9b684', '#c9d0b6', '#e0bd9c', '#e6e0d0', '#cf9c78', '#e3c878', '#bccbd0', '#d9a894'], v: ['#e4d9bd', '#e2cfa8', '#dcc0a0', '#e5dfd0', '#d8c9b8', '#d9b795'], s: ['#e2d2a8', '#dcc692', '#d6cfbd', '#e2c79c', '#d8b48c', '#cdd3c6'], f: ['#a9aba9', '#b9b4a8', '#9aa3a8', '#b4aa9a', '#c4c2bb'], g: ['#a7a298', '#b3aa9b', '#98948b', '#b8b0a0']
};
export function assignKinds(B, { el, polys, inPoly, hash, num, old }) {
  const site = { sk: [], dg: [], ho: [] }; for (const e of el.values()) { const t = e.tags || {}, k = t.amenity === 'school' || t.amenity === 'college' ? 'sk' : t.amenity === 'kindergarten' ? 'dg' : t.amenity === 'hospital' || t.amenity === 'clinic' ? 'ho' : 0; if (k && !t.building && e.type !== 'node') for (const p of polys(e)) site[k].push(p); }
  const inS = (k, b) => site[k].some(p => inPoly(b.x, b.z, p)), st = {}, E = { n: 0, b0: 0, b1: 0, d0: 0, d1: 0, m: 0 };
  for (const b of B) {
    const R = ROOF[b.id], t = b.t, bt = t.building || 'yes', h = hash(b.id), r = k => (hash(b.id + ':' + k) % 1000) / 1000, hood = Math.floor(b.x / 230) * 31 + Math.floor(b.z / 230), g = k => (hash('g' + hood + ':' + k) % 1000) / 1000, pick = (a, v) => a[Math.floor(v * a.length) % a.length], h0 = b.h;
    if (R) { b.sh0 = R[3]; if (R[2]) b.rc = [1, 3, 5].map(i => parseInt(R[2].slice(i, i + 2), 16)); if (!b.look && b.st !== 1 && !t['roof:shape'] && bt !== 'roof' && b.st !== 10 && !b.named) { b.rt = R[0] === 0 ? 0 : R[0]; } if (R[2] && b.st !== 10) b.rm = b.rt ? (R[1] === 't' ? 't' : R[1] === 'm' ? 'm' : 't') : 'f'; }
    if (b.look?.kd) { b.kd = b.look.kd; continue; } // зададен на ръка вид
    if (b.st === 10 && !b.look && !b.old && !b.main && !b.kap && !b.named) { // храмове: височината на корниза е по размера, защото в данните няма етажи
      b.kd = 'ch'; if (!t['building:colour']) b.wc = pick(['#e3d6b4', '#ddc79c', '#e6dfcc', '#d8b98e', '#dcd2bd'], r('c')); if (R) { b.rt = R[0] || (b.a < 330 ? 1 : 0); b.rm = R[1] === 'm' ? 'm' : b.rt ? 't' : 'f'; } if (!(num(t.height) > 2)) { const v = b.a < 100 ? 3.7 : b.a < 220 ? 5 : b.a < 420 ? 6.2 : 7; b.h = v; b.lv = 1; b.fh = v; } st.ch = (st.ch || 0) + 1; if (/evangelical|latter_day|adventist|baptist|catholic/.test(t.denomination || '')) b.cx = /catholic/.test(t.denomination) ? 'k' : 'e'; continue; }
    const plain = !b.look && !b.old && !b.main && !b.kap && !b.named && bt !== 'roof' && b.st !== 10 && b.st !== 12; if (!plain) continue;
    const xs = b.p[0], per = xs.reduce((s, p, i) => { const q = xs[(i + 1) % xs.length]; return s + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0), wide = 2 * b.a / Math.max(1, per / 2) , flat = !b.rt, lv = b.lv, pan = box(PANEL, b), raw = box(RAW, b), nov = b.kf >= 4 && b.a > 110 && b.dsm === b.dsm && b.dsm / b.kf < 1.35, res = !/industrial|warehouse|retail|supermarket|garage|shed|service|office|hospital|school|university|public|government|kindergarten|transportation|military|train|manufacture|commercial|toilets|kiosk|greenhouse/.test(bt);
    let k = '';
    if (t.amenity === 'school' || bt === 'school' || inS('sk', b) && lv >= 2 && b.a > 260) k = 'sk'; else if (t.amenity === 'kindergarten' || bt === 'kindergarten' || inS('dg', b) && b.a > 180) k = 'dg'; else if (/^(hospital|clinic)$/.test(t.amenity || '') || bt === 'hospital' && lv >= 2 && b.a > 200 || inS('ho', b) && b.a > 220) k = 'ho';
    else if (/university|college/.test(bt)) k = 'sk'; else if (t.shop === 'supermarket' || t.shop === 'mall' || t.shop === 'doityourself' || /retail|supermarket/.test(bt) && b.a > 700 && lv <= 2) k = 'sm';
    else if (/office|government|public|civic|transportation|commercial|hospital/.test(bt) && b.a > 34 || bt === 'retail' && lv >= 3) k = 'of';
    else if (/industrial|warehouse|manufacture|hangar|military/.test(bt) && b.a > 90 || /service|shed|yes|garage/.test(bt) && b.a > 420 && lv <= 2) k = lv >= 3 && b.a < 1500 ? 'of' : flat && r('w') < .45 || !flat && b.rm === 't' ? 'wo' : 'hl';
    else if (/garage|shed|service|carport|toilets/.test(bt) || b.a < 34 || /industrial|warehouse|manufacture|military|greenhouse/.test(bt)) k = 'ga'; else if (/retail|kiosk/.test(bt) || t.shop && b.a < 500 && lv <= 2) k = 'rw';
    else if (lv >= 4 || lv === 3 && b.a > 300) k = nov ? 'nw' : flat && (lv >= 7 && b.a > 230 || pan && lv >= 5 && b.a > 190) ? (lv >= 11 || lv >= 9 && b.a < 520 && per < 105 ? 'pT' : g('ser') < .4 ? 'pA' : g('ser') < .75 ? 'pB' : 'pC') : flat && lv >= 5 && r('nw') < .3 ? 'nw' : lv >= 5 && g('br') < .22 || r('br') < .07 ? 'kb' : 'kt';
    else if (res) k = raw && r('raw') < .62 || !raw && r('raw') < .05 ? 'hs' : lv === 1 ? b.a > 330 ? 'wo' : 'h1' : b.a > 95 && (R && R[0] && r('v') < .3) ? 'hv' : 'h2';
    if (!k) continue; b.kd = k; st[k] = (st[k] || 0) + 1; const ren = /^p/.test(k) ? r('ren') < (pan ? .2 : .26) : k === 'kt' || k === 'kb' ? r('ren') < .12 : false; if (ren) b.ren = 1;
    // вид за далечното ниво, цвят и височина
    b.st = { pA: 5, pB: 5, pC: 5, pT: 5, nw: 4, kt: 4, kb: 4, h1: 6, h2: 6, hv: 6, hs: 6, sk: 8, dg: 8, ho: 8, of: 9, sm: 13, hl: 7, wo: 7, ga: 7, rw: 6 }[k];
    if (!t['building:colour']) { const P = ren ? W.r : /^p/.test(k) ? W.p : k === 'kt' ? W.k : k === 'kb' ? W.b : k === 'nw' ? W.n : k === 'hv' ? W.v : k === 'hs' ? ['#a8705a', '#b07a60', '#9f9a90', '#b5ada0'] : k[0] === 'h' && k !== 'ho' && k !== 'hl' ? W.h : /sk|dg|ho|of/.test(k) ? W.s : k === 'hl' ? W.f : W.g; b.wc = pick(P, /^p/.test(k) && !ren ? (g('c') + r('c') * .35) % 1 : r('c')); }
    if (k !== 'rw' && k !== 'sm') delete b.sv; else if (k === 'rw' && !b.sv) b.sv = pick(['#9c3a30', '#2f5a45', '#2b4a6b', '#8a8d90', '#c08a35', '#5b3a5c', '#d9d6cd', '#3a3d40', '#b8402f', '#3f6f8c'], r('sv')); else if (k === 'sm') { b.sv = pick(['#a8342c', '#2f6b45', '#2b4f86', '#c9862f', '#4a4f54'], r('sv')); }
    if (/^(h1|h2|hv|hs|ga)$/.test(k) && k !== 'ga' && !R && b.st === 6 && !t['roof:shape']) b.rt = b.rt || (r('rt') < .75 ? 1 : 0);
    const H = num(t.height), low = lv <= 2, hall = /hl|wo|sm/.test(k); if (!(H > 2) && !b.hh) { const f = /^p/.test(k) ? 2.8 : k === 'nw' ? 2.85 : /^k/.test(k) ? 2.72 : /sk|ho|of/.test(k) ? 3.3 : k === 'dg' ? 3.1 : k === 'ga' ? 2.5 : k === 'rw' ? 3.4 : k === 'h1' ? 2.9 : 2.85, c = /^p/.test(k) ? .9 : /^k|nw/.test(k) ? .5 : k === 'h1' || k === 'h2' ? .5 : .3; b.h = lv * f + c; } const hf = b.h;
    // измерената по сянката височина, ако е възможна за този брой етажи
    if (b.sh0 && b.a > 90 && !(H > 2)) { const lo = hall ? 3 : lv * 2.55 + .3, hi = hall ? 18 : lv * 3.6 + (lv < 3 ? .8 : 1.6), d = b.sh0; if (d > lo * .93 && d < hi * 1.07) { b.h = Math.max(lo, Math.min(hi, d)); b.hs = 1; } else if (hall && !(b.dsm > 2.6) && d >= 3 && d < 20) b.h = d; }
    b.z0 = /^p/.test(k) ? .8 : k === 'kt' || k === 'kb' ? .5 : /sk|dg|ho/.test(k) ? .6 : k === 'h2' && lv > 1 ? .4 : 0; b.fh = (b.h - b.z0) / Math.max(1, Math.round(b.lv)); if (hall && k !== 'of') { b.lv = Math.max(1, Math.min(b.lv, Math.round(b.h / 3.2))); b.fh = b.h / b.lv; }
    if (b.sh0 && b.a > 90) { E.n++; E.b0 += Math.abs(h0 - b.sh0); E.b1 += Math.abs(b.h - b.sh0); E.f = (E.f || 0) + Math.abs(hf - b.sh0); if (b.hs) E.m++; }
  }
  console.log('видове сгради', JSON.stringify(st)); console.log('височини срещу сенките', E.n, 'преди', (E.b0 / E.n).toFixed(2), 'след', (E.b1 / E.n).toFixed(2), "само по етажи", (E.f / E.n).toFixed(2), 'взети от сянка', E.m);
}
/** Към коя страна са входовете на блока: към по-близката алея, паркинг или уличка. Връща посока в радиани или null. */
export function entranceSide(b, near) {
  const r = b.p[0]; let sx = 0, sy = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]), a = 2 * Math.atan2(q[1] - p[1], q[0] - p[0]); sx += Math.cos(a) * l * l; sy += Math.sin(a) * l * l; } const a = Math.atan2(sy, sx) / 2, u = [Math.cos(a), Math.sin(a)]; let best = null;
  for (const s of [1, -1]) { const n = [-u[1] * s, u[0] * s]; let w = 0, c = 0; for (let i = 0; i < r.length; i++) { const p = r[i], q = r[(i + 1) % r.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l < 3) continue; const m = [(q[1] - p[1]) / l, -(q[0] - p[0]) / l]; if (m[0] * n[0] + m[1] * n[1] < .8) continue; for (let d = l / 6; d < l; d += Math.max(4, l / 4)) { c++; w += near(p[0] + (q[0] - p[0]) * d / l, p[1] + (q[1] - p[1]) * d / l, m[0], m[1]); } } w /= c || 1; if (c && (!best || w > best[0])) best = [w, Math.atan2(n[1], n[0])]; }
  return best && best[1];
}
