/** Плътен растящ списък от числа. Обикновените списъци в JavaScript заемат двойно повече и при растеж се преписват изцяло; тук един буфер служи за всички плочки поред. */
export class Buf { a: Float32Array | Uint32Array; length = 0; constructor(private T: any = Float32Array, n = 768) { this.a = new T(n); }
  private grow(n: number) { let c = this.a.length; while (c < n) c *= 2; const b = new this.T(c); b.set(this.a); this.a = b; }
  push(...v: number[]): number; push(x: number, y?: number, z?: number, w?: number, ...m: number[]) { let n = this.length; if (n + 4 + m.length > this.a.length) this.grow(n + 4 + m.length); const a = this.a; a[n++] = x; if (y !== undefined) { a[n++] = y; if (z !== undefined) { a[n++] = z; if (w !== undefined) { a[n++] = w; for (let i = 0; i < m.length; i++) a[n++] = m[i]; } } } return this.length = n; }
  /** Числата дотук, без преписване. */ get view() { return this.a.subarray(0, this.length) as Float32Array; } [Symbol.iterator]() { return this.view[Symbol.iterator](); }
  /** Забравя всичко и пуска паметта. */ clear() { this.a = new this.T(4); this.length = 0; }
  /** Готовият запис с точния размер. */ take() { return this.a.slice(0, this.length) as Float32Array; }
}
/** Буферите се раздават поред и след всяка плочка се връщат; големите не се пазят. */
const all: Buf[] = []; let used = 0; export const buf = (): number[] => { const b = all[used] ??= new Buf(); used++; b.length = 0; return b as any; };
export const release = () => { for (let i = 0; i < used; i++) if (all[i].a.length > 1 << 20) all[i] = new Buf(); used = 0; };
/** Точният запис; приема и обикновен списък. */ export const take = (v: any): Float32Array => v instanceof Buf ? v.take() : new Float32Array(v);
