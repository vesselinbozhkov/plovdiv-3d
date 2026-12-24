// Единствената функция за преобразуване координати <-> метри (ползва се от всички скриптове).
export const LAT0 = 42.1475, LON0 = 24.75;
const f = LAT0 * Math.PI / 180;
export const MLAT = 111132.954 - 559.822 * Math.cos(2 * f) + 1.175 * Math.cos(4 * f);
export const MLON = 111412.84 * Math.cos(f) - 93.5 * Math.cos(3 * f) + 0.118 * Math.cos(5 * f);
export const project = (lat, lon) => [(lon - LON0) * MLON, -(lat - LAT0) * MLAT]; // [x, z]
export const unproject = (x, z) => [LAT0 - z / MLAT, LON0 + x / MLON];
export const BBOX_B = [42.138, 24.738, 42.156, 24.760];
export const BBOX_C = [42.120, 24.715, 42.165, 24.785];
