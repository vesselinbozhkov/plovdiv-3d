// Нива на качество и отделни настройки. Всичко, което зависи от мощността на компютъра, се чете оттук (S).
export interface Opt {
  /** част от размера на екрана, в която се рисува */ res: number;
  /** изглаждане на ръбовете: брой проби */ aa: number;
  /** множител за далечината на сградите, далечните дървета и мъглата */ far: number;
  /** множител за разстоянията, на които се показват подробностите */ lod: number;
  /** сенки: 0 само слънце, 1 до 3 по-далеч и по-остри, 4 максимални */ sh: number;
  /** множител за дървета, трева и храсти */ trees: number;
  /** множител за хората и колите */ life: number;
  /** отражения на Главната и засенчване в ъглите: 0 без, 1 частично, 2 пълно, 3 най-фино */ refl: number;
  /** памет за настилки: 0 най-малко, 4 най-много */ tex: number;
}
/** Номерата 0, 1 и 2 са старите нива, за да важат ?q= и записаният избор. */
export const LEVELS: { id: number; n: string; o: Opt }[] = [
  { id: -1, n: 'Много ниско', o: { res: .67, aa: 1, far: .42, lod: .42, sh: 1, trees: .42, life: .35, refl: 0, tex: 0 } },
  { id: 0, n: 'Ниско', o: { res: .85, aa: 1, far: .65, lod: .6, sh: 1, trees: .6, life: .5, refl: 0, tex: 1 } },
  { id: 1, n: 'Средно', o: { res: 1, aa: 2, far: 1, lod: 1, sh: 2, trees: 1, life: 1, refl: 1, tex: 2 } },
  { id: 2, n: 'Високо', o: { res: 1, aa: 4, far: 1.6, lod: 1.6, sh: 3, trees: 1.5, life: 1.25, refl: 2, tex: 3 } },
  { id: 3, n: 'Максимално', o: { res: 1, aa: 4, far: 4, lod: 2.8, sh: 4, trees: 2.6, life: 1.6, refl: 3, tex: 4 } },
];
/** Отделните настройки в менюто: ключ, име, възможни стойности. */
export const ROWS: [keyof Opt, string, [number, string][]][] = [
  ['far', 'Далечина', [[.42, 'Много близо'], [.65, 'Близо'], [1, 'Средно'], [1.6, 'Далеч'], [4, 'Целият град']]],
  ['lod', 'Подробности', [[.42, 'Най-малко'], [.6, 'Малко'], [1, 'Средно'], [1.6, 'Много'], [2.8, 'Най-много']]],
  ['res', 'Резолюция', [[.5, '50%'], [.67, '67%'], [.85, '85%'], [1, '100%'], [1.25, '125%'], [1.5, '150%']]],
  ['aa', 'Гладки ръбове', [[1, 'Без'], [2, 'Средно'], [4, 'Високо']]],
  ['sh', 'Сенки', [[0, 'Без'], [1, 'Близки'], [2, 'Средни'], [3, 'Далечни'], [4, 'Най-фини']]],
  ['trees', 'Дървета и трева', [[.42, 'Най-малко'], [.6, 'Малко'], [1, 'Средно'], [1.5, 'Много'], [2.6, 'Най-много']]],
  ['life', 'Хора и коли', [[.35, 'Рядко'], [.5, 'Малко'], [1, 'Средно'], [1.25, 'Много'], [1.6, 'Най-много']]],
  ['refl', 'Отражения и засенчване', [[0, 'Без'], [1, 'Средно'], [2, 'Високо'], [3, 'Най-фини']]],
  ['tex', 'Настилки (памет)', [[0, 'Най-малко'], [1, 'Малко'], [2, 'Средно'], [3, 'Много'], [4, 'Най-много']]],
];
/** Текущите настройки. Обектът е един и същ през цялото време. */
export const S: Opt = { ...LEVELS[2].o };
const KEY = 'nastroiki', read = (k: string) => { try { return localStorage.getItem(k); } catch { return null; } }, write = (k: string, v: string | null) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch { /* частен режим */ } };
export const level = (id: number) => LEVELS.find(l => l.id === id) || LEVELS[2];
/** Номер на нивото, на което отговарят сегашните настройки, или null, ако са смесени. */
export const current = () => LEVELS.find(l => (Object.keys(l.o) as (keyof Opt)[]).every(k => l.o[k] === S[k]))?.id ?? null;
/** Предположение за ниво според видеокартата, паметта и процесора. Играчът винаги може да го смени. */
export function guess(gpu: string): number {
  const mem = (navigator as any).deviceMemory || 8, cpu = navigator.hardwareConcurrency || 4, g = gpu.toLowerCase(); let q = 1;
  if (/swiftshader|llvmpipe|basic render|software/.test(g) || /mobi|android/i.test(navigator.userAgent)) q = -1;
  else if (/rtx ?(30[789]|40[6789]|50[6789])\d|rx ?(6[89]|7[789]|90[67])\d0|apple m\d+ (max|ultra)/.test(g)) q = 2;
  else if (/rtx|gtx ?1[06]\d0|rx ?(5[5-9]|6[4-7]|7[4-6])\d0|arc.*[ab][5-7]\d0|apple m\d/.test(g)) q = 1;
  else if (/intel|radeon\(tm\) (graphics|r\d|vega)|vega \d|uhd|iris|geforce (mx|gt|9|8|7)|gtx ?[4-9]\d0|radeon hd|mali|adreno/.test(g)) q = /iris|vega|radeon\(tm\) graphics|gtx ?9[678]0/.test(g) ? 0 : -1;
  if (mem <= 4 || cpu <= 4) q = Math.min(q, mem <= 2 || cpu <= 2 ? -1 : 0); return q;
}
/** Начален избор: адресът, после запазеното, после предположението. */
export function load(forced: string | null, gpu: string) {
  if (forced !== null && forced !== '') { Object.assign(S, level(+forced).o); return; }
  const j = read(KEY); if (j) try { const o = JSON.parse(j); for (const [k, , v] of ROWS) if (v.some(e => e[0] === o[k])) S[k] = o[k]; return; } catch { /* повреден запис */ }
  const q = read('q'); Object.assign(S, level(q !== null ? +q : guess(gpu)).o);
}
export const save = () => { write(KEY, JSON.stringify(S)); const c = current(); if (c !== null) write('q', String(c)); };
/** Докъде се виждат сградите сега спрямо средното ниво на улицата; сменя се от src/world.ts според височината на камерата. */ export const view = { k: 1 };
/** Вижда ли се ръчен обект на това разстояние: едрите тела следват далечината, дребните части следват подробностите. */
export const seen = (p: { x: number; z: number }, x: number, z: number, d: number) => Math.hypot(p.x - x, p.z - z) < d * (d > 1e8 ? 1 : d >= 1000 ? S.far > 1 ? S.far : Math.min(1, view.k) : Math.max(.6, Math.min(2, S.lod)));
