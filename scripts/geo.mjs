// Единствената функция за преобразуване координати <-> метри (ползва се от всички скриптове).
import fs from 'node:fs';
export const LAT0 = 42.1475, LON0 = 24.75;
const f = LAT0 * Math.PI / 180;
export const MLAT = 111132.954 - 559.822 * Math.cos(2 * f) + 1.175 * Math.cos(4 * f);
export const MLON = 111412.84 * Math.cos(f) - 93.5 * Math.cos(3 * f) + 0.118 * Math.cos(5 * f);
export const project = (lat, lon) => [(lon - LON0) * MLON, -(lat - LAT0) * MLAT]; // [x, z]
export const unproject = (x, z) => [LAT0 - z / MLAT, LON0 + x / MLON];
export const BBOX_B = [42.138, 24.738, 42.156, 24.760];
export const BBOX_C = [42.120, 24.715, 42.165, 24.785]; // първият обхват; границата на града е в data/granica.json
/** Рамката на модела в местни метри: { ox, oz, w, h, cell }. Кратна на 256 м спрямо старата, за да съвпадат плочките. */
export const EXT = JSON.parse(fs.readFileSync('data/extent.json')), EXT_BB = [unproject(0, EXT.oz + (EXT.h - 1) * EXT.cell)[0], unproject(EXT.ox, 0)[1], unproject(0, EXT.oz)[0], unproject(EXT.ox + (EXT.w - 1) * EXT.cell, 0)[1]];
/** WGS84 -> UTM 35N (EPSG:32635), ред на Крюгер; точност под милиметър в тази зона. */
export function utm(lat, lon) {
  const a = 6378137, F = 1 / 298.257223563, n = F / (2 - F), A = a / (1 + n) * (1 + n * n / 4 + n ** 4 / 64), al = [n / 2 - 2 * n * n / 3 + 5 * n ** 3 / 16, 13 * n * n / 48 - 3 * n ** 3 / 5, 61 * n ** 3 / 240], e = Math.sqrt(F * (2 - F));
  const p = lat * Math.PI / 180, l = (lon - 27) * Math.PI / 180, s = Math.sin(p), t = Math.sinh(Math.atanh(s) - e * Math.atanh(e * s)), xi = Math.atan2(t, Math.cos(l)), eta = Math.asinh(Math.sin(l) / Math.hypot(t, Math.cos(l)));
  let E = eta, N = xi; al.forEach((k, i) => { const j = 2 * (i + 1); E += k * Math.cos(j * xi) * Math.sinh(j * eta); N += k * Math.sin(j * xi) * Math.cosh(j * eta); }); return [500000 + .9996 * A * E, .9996 * A * N];
}
export const toUTM = (x, z) => utm(...unproject(x, z));
/** UTM 35N -> местни метри [x, z] (итеративно, над линейно приближение). */
const [E0, N0] = utm(LAT0, LON0), [Ex, Nx] = toUTM(1000, 0).map((v, i) => (v - [E0, N0][i]) / 1000), [Ez, Nz] = toUTM(0, 1000).map((v, i) => (v - [E0, N0][i]) / 1000), DT = Ex * Nz - Ez * Nx;
export function fromUTM(E, N) { let x = 0, z = 0; for (let k = 0; k < 4; k++) { const [e, n] = toUTM(x, z), a = E - e, b = N - n; x += (a * Nz - b * Ez) / DT; z += (b * Ex - a * Nx) / DT; } return [x, z]; }
/** БГС 2005 (Ламбертова конусна, EPSG:7801) -> ширина, дължина. */
const R_ = Math.PI / 180, EC = Math.sqrt(2 / 298.257222101 - 298.257222101 ** -2), mS = p => Math.cos(p) / Math.sqrt(1 - (EC * Math.sin(p)) ** 2), tS = p => Math.tan(Math.PI / 4 - p / 2) / ((1 - EC * Math.sin(p)) / (1 + EC * Math.sin(p))) ** (EC / 2);
const P1 = 42 * R_, P2 = (43 + 1 / 3) * R_, nL = Math.log(mS(P1) / mS(P2)) / Math.log(tS(P1) / tS(P2)), FL = 6378137 * mS(P1) / (nL * tS(P1) ** nL), r0L = FL * tS(42.6678756833 * R_) ** nL;
export function bgs(E, N) { const x = E - 500000, y = r0L - (N - 4725824.3591), r = Math.hypot(x, y), t = (r / FL) ** (1 / nL), th = Math.atan2(x, y); let p = Math.PI / 2 - 2 * Math.atan(t); for (let i = 0; i < 7; i++) { const s = EC * Math.sin(p); p = Math.PI / 2 - 2 * Math.atan(t * ((1 - s) / (1 + s)) ** (EC / 2)); } return [p / R_, th / nL / R_ + 25.5]; }
