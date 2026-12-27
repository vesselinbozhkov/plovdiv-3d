/** Запис за материала на фасадите (src/hero.ts): цветът е коренуван в 8 бита, aM = вид на материала и височина на тротоара (в сантиметри над 100 м). */
export const heroC = (v: number) => Math.round(Math.sqrt(Math.max(0, Math.min(1, v))) * 255), heroM = (v: number, base: boolean) => base ? Math.max(0, Math.min(65535, Math.round((v - 100) * 100))) : v;
