"""Прави звуците на играта в public/zvuk. Иска numpy и ffmpeg.

python scripts/zvuk.py ПАПКА_СЪС_ЗАПИСИ

Мехурчетата, далечното движение, листата и кънтежът се смятат тук. Записите (CC0) са описани в docs/zvuk.md
и се търсят по име в папката; те се режат и смесват, суровите файлове не влизат в проекта.
"""
import os, subprocess, sys, tempfile, wave
import numpy as np

SR = 48000
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'zvuk')
PAD = .25  # секунди повторен край и начало около всяка примка: кодирането не оставя пукане при завъртане
R = np.random.default_rng(1364)


def band(x, lo, hi, order=3):
    """Пропуска само честотите между lo и hi, с плавни склонове."""
    n = len(x); f = np.fft.rfftfreq(n, 1 / SR); f[0] = 1e-3
    g = 1 / np.sqrt(1 + (lo / f) ** (2 * order)) / np.sqrt(1 + (f / hi) ** (2 * order))
    return np.fft.irfft(np.fft.rfft(x) * g, n)


def tilt(n, slope):
    """Шум с наклон на спектъра: 0 бял, -1 розов, -2 кафяв. Завърта се без шев."""
    f = np.fft.rfftfreq(n, 1 / SR); f[0] = f[1]
    s = (R.normal(size=len(f)) + 1j * R.normal(size=len(f))) * np.maximum(f, 20) ** (slope / 2)
    x = np.fft.irfft(s, n); return x / x.std()


def sway(n, period, depth):
    """Бавно колебание около 1, което също се затваря без шев."""
    f = np.fft.rfftfreq(n, 1 / SR); s = (R.normal(size=len(f)) + 1j * R.normal(size=len(f))) * (f > 0) * (f < 1 / period)
    x = np.fft.irfft(s, n); return np.clip(1 + depth * x / (x.std() + 1e-9), .1, 2.5)


def add(y, at, s, wrap=False):
    if wrap:
        np.add.at(y, (at + np.arange(len(s))) % len(y), s); return
    e = min(len(y), at + len(s))
    if e > at: y[at:e] += s[:e - at]


# ---------- стъпки ----------
SLOT, NST = .5, 12
#: от кои ленти и в коя секунда е ударът на петата
STEPS = {
    'plochi': ('R27-45', [3.02, 3.71, 4.35, 4.94, 5.56, 6.16, 6.71, 7.80, 8.32, 8.86, 9.93, 10.97]),
    'asfalt': ('R27-45', [1.54, 2.30, 7.27, 9.40, 10.44, 11.49, 11.96, 12.52, 13.16, 13.90, 14.55, .70]),
    'kaldaram': ('R10-50', [.84, 1.54, 2.92, 4.31, 5.05, 7.54, 8.93, 13.82, 17.48, 28.20, 29.58, 30.98]),
    'treva': ('R10-48', [.59, 1.62, 2.11, 2.79, 3.18, 3.69, 4.23, 4.86, 5.31, 6.05, 6.78, 3.18]),
    'chakal': ('R11-03', [1.08, 1.98, 2.93, 3.93, 4.97, 5.97, 7.00, 7.96, 8.97, 9.85, 10.65, 4.97]),
}
GRIT = [1.49, 2.44, 2.93, 3.43, 3.91, 4.37, 4.78, 5.33, 5.96, 6.24, 8.78, 9.12]  # R11-13: песъчинки по тротоар


def clean(x, k=1.6, floor=.08):
    """Маха постоянното съскане и бученето на лентата: за всяка честота се вади силата ѝ в тихите мигове."""
    N, H = 1024, 256; w = np.sqrt(np.hanning(N + 1)[:-1]); x = np.pad(x, N); m = (len(x) - N) // H; X = np.fft.rfft(np.stack([x[i * H:i * H + N] * w for i in range(m)]), axis=1); P = np.abs(X) ** 2
    n = np.percentile(P, 20, axis=0) * 1.6; g = np.clip(1 - k * n / (P + 1e-15), floor ** 2, 1) ** .5; g = np.apply_along_axis(lambda v: np.convolve(v, [.25, .5, .25], 'same'), 1, g); g[1:-1] = (g[:-2] + 2 * g[1:-1] + g[2:]) / 4
    y = np.zeros(len(x))
    for i, f in enumerate(np.fft.irfft(X * g, N, axis=1)): y[i * H:i * H + N] += f * w
    return y[N:-N] / 2


def heel(x, at, sec):
    """Една цяла стъпка: от миг преди петата, с плавен край. Ударът се търси до 60 ms от at."""
    a = int((at - .06) * SR); e = env(x[a:a + int(.13 * SR)], .004); a += int(np.argmax(e > e.max() * .25)) - int(.012 * SR); n = int(sec * SR); a = max(0, a); y = x[a:a + n].copy(); y = np.pad(y, (0, n - len(y)))
    t = np.arange(n); return y * np.minimum(1, t / (.006 * SR)) * np.cos(np.clip((t - n * .5) / (n * .5), 0, 1) * np.pi / 2) ** 2


def steps(D, kind):
    """Дванайсет истински стъпки, всяка в свое място от SLOT секунди. Малките разлики в силата им остават."""
    f, T = STEPS[kind]; x = clean(rec(D, f + '.wav', ch=1)[0]); grit = clean(rec(D, 'R11-13.wav', ch=1)[0]) if kind == 'asfalt' else None; o = []
    for i, at in enumerate(T):
        y = heel(x, at, .42)
        if kind == 'plochi': y = .75 * band(y, 60, 3600, 1) + .25 * y  # обикновена подметка, не токчета
        elif kind == 'asfalt': g = band(heel(grit, GRIT[i], .34), 1300, 9000); y = band(y, 60, 1500, 1); y /= np.abs(y).max(); y[:len(g)] += .3 * g / np.abs(g).max()
        elif kind == 'kaldaram': y = .6 * band(y, 60, 4200, 1) + .4 * y
        elif kind == 'treva': y = band(y, 90, 5200, 1)
        y = band(np.pad(y, (0, int(SLOT * SR) - len(y))), 50, 11000, 2); o.append(y / env(y, .08).max() ** .8)
    return np.concatenate(o) / np.median([env(y, .08).max() for y in o]) * .2


# ---------- вода ----------
def fountain(sec=14):
    """Мехурчета с истинската им честота (3.26 / радиус) върху ситния шум на пръските."""
    n = int(sec * SR); y = np.zeros(n)
    for at in R.integers(0, n, int(sec * 420)):
        r = np.exp(R.normal(np.log(1.9), .5)); f = 3260 / r
        if not 350 < f < 7500: continue
        d = .9 * r / 1000 * 4; k = int(SR * d * 6); t = np.arange(k) / SR
        add(y, int(at), np.sin(2 * np.pi * f * t * (1 + 2.2 * t)) * np.exp(-t / d) * np.minimum(1, t / .0008) * r ** 1.1 * R.uniform(.1, 1) ** 2, True)
    y /= y.std(); hiss = band(tilt(n, -.6), 900, 9000, 2); hiss /= hiss.std(); low = band(tilt(n, -1), 180, 900, 2); low /= low.std()
    return (y * .62 + hiss * .5 * sway(n, .25, .16) + low * .34 * sway(n, .5, .2)) * sway(n, 2, .07)


# ---------- градът отдалеч ----------
def hum(n):
    """Далечно движение: ниско бучене с бавно минаващи вълни."""
    a = band(tilt(n, -1.6), 45, 240, 2); b = band(tilt(n, -1.2), 200, 1000, 2); return a / a.std() * sway(n, 5, .24) + .3 * b / b.std() * sway(n, 3.5, .4)


def leaves(n): a = band(tilt(n, -.4), 1500, 7500, 2); return a / a.std() * sway(n, 1.6, .45)


# ---------- коли и автобуси ----------
def even(x, win=.25):
    """Изравнява силата във времето: от минаваща кола остава равен шум, а приближаването го прави играта."""
    return x / (env(x, win) + 1e-4 * np.abs(x).max())


def rolling(D, parts, sec=8):
    """Гуми по асфалт: застъпени късчета от мига, в който колата е най-близо до микрофона."""
    return ring([(even(band(rec(D, f'fsd-{k}.wav', a, d, 1)[0], 70, 9500, 2)), g) for k, a, d, g in parts], sec, .5)


def engine(D, k, a, d, sec=6, piece=1.2): return ring([(even(band(rec(D, f'fsd-{k}.wav', a, d, 1)[0], 38, 7000, 2), .4), 1)], sec, piece)


def event(D, k, a, d, lo=90, sec=2.2):
    """Отделен звук (врата, въздух) без фона на записа, в място от sec секунди."""
    x = clean(rec(D, f'fsd-{k}.wav', ch=1)[0], 1.4, .05)[int(a * SR):int((a + d) * SR)]; x = band(x, lo, 11000, 2); t = np.arange(len(x)) / SR; x *= np.minimum(1, t / .01) * np.minimum(1, (d - t).clip(0) / .25); return np.pad(x / np.abs(x).max() * .6, (0, int(sec * SR) - len(x)))


# ---------- места ----------
def cups(D, sec=.8):
    """Чаши, чинийки и лъжички: по един удар в място, от най-ясните мигове на осем записа."""
    o = []
    for k, n in (('60469', 1), ('60470', 1), ('60471', 1), ('60473', 1), ('60475', 1), ('214848', 2), ('214849', 2), ('214850', 2), ('131879', 1)):
        x = band(rec(D, f'fsd-{k}.wav', ch=1)[0], 350, 7500, 2); m = int(sec * SR); x = np.pad(x, (int(.02 * SR), m)); e = env(x, .01)
        for _ in range(n): i = int(e.argmax()); a = max(0, i - int(.015 * SR)); y = x[a:a + m] * np.linspace(1, 0, m) ** 1.5; y[:200] *= np.linspace(0, 1, 200); o.append(y / np.abs(y).max() * .5); e[max(0, i - m // 2):i + m // 2] = 0
    return np.concatenate(o)


def bell(D, k, sec=5):
    """Един удар на камбана от мига на удара до затихването, без фона на улицата."""
    x = clean(band(rec(D, f'fsd-{k}.wav', ch=1)[0], 110, 7000, 2), 1.3, .05); e = env(x, .01); a = max(0, int(np.argmax(e > e.max() * .3)) - int(.01 * SR)); n = int(sec * SR); y = np.pad(x[a:a + n], (0, max(0, n - len(x[a:a + n])))); t = np.arange(n) / SR; m = min(n, len(x) - a) / SR
    return y / np.abs(y).max() * .7 * np.minimum(1, t / .003) * np.clip((m - t) / (m * .45), 0, 1) ** 1.3


# ---------- кънтеж ----------
def room(t60, first, lo, hi, size):
    """Отзвук на помещение: няколко ранни отражения от стените, после гъст затихващ край."""
    n = int(SR * t60 * 1.1); t = np.arange(n) / SR; o = []
    for _ in range(2):
        y = band(R.normal(size=n), lo, hi, 1) * np.exp(-6.9 * t / t60) * np.minimum(1, t / .02); h = band(R.normal(size=n), 1800, hi * 1.5, 1) * np.exp(-6.9 * t / (t60 * .45)); y = y / np.abs(y).max() * .5 + .25 * h / np.abs(h).max()
        for i in range(first): at = int((size / 343 * (1 + i * .8 + R.uniform(0, .5))) * SR); add(y, at, np.array([.8, .5, .2]) * .75 ** i * R.choice([-1, 1]))
        o.append(y)
    o = np.stack(o); return o / np.sqrt((o ** 2).sum(1).mean())


# ---------- записи ----------
def rec(d, name, a=0, sec=None, ch=2):
    p = os.path.join(d, name); c = ['ffmpeg', '-v', 'error', '-ss', str(a), '-i', p] + (['-t', str(sec)] if sec else []) + ['-f', 'f32le', '-ac', str(ch), '-ar', str(SR), '-']
    return np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32).reshape(-1, ch).T.astype(float)


def env(x, win=.02): k = int(win * SR); return np.sqrt(np.convolve(x ** 2, np.ones(k) / k, 'same'))


def voices(x, sec=24, fade=2.5):
    """Глъчка без разбираеми думи: пет места от записа едно върху друго, с леко сменена височина, само в средните честоти.
    Взимат се местата, където силата трепти като реч (2 до 8 пъти в секунда), а не като музика."""
    x = band(x, 260, 2400, 2); n = int((sec + fade) * SR); best = []
    for a in range(0, len(x) - int(n * 1.06), SR * 5):
        e = env(x[a:a + n], .03)[::480]; f = np.abs(np.fft.rfft(e / e.mean() - 1)); h = np.fft.rfftfreq(len(e), .01); best.append((f[(h > 2) & (h < 8)].mean() / f[(h > .1) & (h < 2)].mean(), a))
    o = np.zeros(n); used = []
    for _, a in sorted(best, reverse=True):
        if any(abs(a - b) < 18 * SR for b in used): continue
        used.append(a); r = [.955, 1, 1.045, .98, 1.025][len(used) - 1]; y = np.interp(np.arange(n) * r, np.arange(int(n * 1.06)), x[a:a + int(n * 1.06)]); y = np.roll(y, int(R.integers(0, n))) if len(used) > 1 else y; o += y / y.std()
        if len(used) == 5: break
    print('глъчка от', [round(a / SR) for a in used], 's'); return loop(o, fade)


def chirps(x, k, sec, lo, hi):
    """Най-ясните обаждания на птица, всяко в парче от sec; тихият фон на записа се маха."""
    x = band(x, lo, hi, 3); n = int(sec * SR); h = np.hanning(int(.07 * SR)); h /= h.sum(); m = int(sec * .4 * SR); e = np.convolve(np.sqrt(np.sqrt(np.convolve(x ** 2, h, 'same') + 1e-15)), np.ones(m) / m, 'same')  # трайно обаждане, а не единично пукване
    o = []; w = np.minimum(1, np.minimum(np.arange(n), n - np.arange(n)) / (.12 * SR))
    for _ in range(k): a = int(np.clip(e.argmax(), n // 2, len(x) - n // 2 - 1)); y = x[a - n // 2:a - n // 2 + n].copy(); q = env(y, .02); fl = np.percentile(q, 20) * 1.3 + 1e-9; y *= np.convolve(.06 + .94 * np.clip((q - fl) / fl, 0, 1), h, 'same') * w; o.append(y / np.abs(y).max() * .6); e[max(0, a - n * 3 // 4):a + n * 3 // 4] = 0
    return np.concatenate(o)


def ring(src, sec, piece):
    """Безкраен фон: плавно застъпени парчета от няколко записа, наредени в кръг."""
    n = int(sec * SR); y = np.zeros(n); m = int(piece * SR); w = np.sin(np.pi * (np.arange(m) + .5) / m); k = round(sec / piece * 2)
    for x, g in src:
        x = x / x.std() * g
        for i in range(k): a = int(R.integers(0, max(1, len(x) - m))); add(y, int(i * n / k), (x[a:a + m] * w[:len(x[a:a + m])]), True)
    return y


def loop(x, fade):
    """Краят преминава плавно в началото; остава примка с дължина без fade."""
    k = int(fade * SR); w = np.sin(np.linspace(0, np.pi / 2, k)); y = x[..., :-k].copy(); y[..., :k] = y[..., :k] * w + x[..., -k:] * w[::-1]; return y


def save(name, x, rate='64k', level=None, pad=False, peak=.9):
    x = np.atleast_2d(x)
    if level: x = x * level / np.sqrt((x ** 2).mean())
    m = np.abs(x).max()
    if m > peak: x = np.where(np.abs(x) > .6 * peak, np.sign(x) * (.6 * peak + .4 * peak * np.tanh((np.abs(x) - .6 * peak) / (.4 * peak))), x) if level else x * peak / m
    if pad: k = int(PAD * SR); x = np.concatenate([x[:, -k:], x, x[:, :k]], 1)
    with tempfile.TemporaryDirectory() as d:
        w = os.path.join(d, 'a.wav')
        with wave.open(w, 'wb') as f: f.setnchannels(len(x)); f.setsampwidth(2); f.setframerate(SR); f.writeframes((np.clip(x.T, -1, 1) * 32767).astype('<i2').tobytes())
        o = os.path.join(OUT, name + '.mp3'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', w, '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', rate, o], check=True)
    print(f'{name:10} {x.shape[1] / SR:6.2f} s  {len(x)} канал  {os.path.getsize(o) / 1024:6.0f} KB  разгънат {x.size * 4 / 1e6:5.1f} MB  сила {20 * np.log10(np.sqrt((x ** 2).mean())):6.1f} dB')


if __name__ == '__main__':
    os.makedirs(OUT, exist_ok=True); D = sys.argv[1]
    for k in STEPS: save('st-' + k, steps(D, k), '96k')
    r = lambda n, a=0, sec=None: rec(D, n, a, sec, 1)[0]
    f = fountain(); potok = loop(band(r('potok.mp3', 60, 16), 160, 11000, 2), 2)[:len(f)]; save('fontan', f / f.std() * .55 + potok / potok.std() * .85, '72k', .11, True)
    save('barzoleti', np.concatenate([chirps(r('apus-749679.wav'), 3, 2.4, 2800, 11500), chirps(r('apus-419335.mp3'), 1, 2.4, 2800, 11500)]), '64k')
    V = np.concatenate([chirps(r('passer-983773.wav'), 3, 1.5, 1900, 9500), chirps(r('passer-951557.wav'), 3, 1.5, 1900, 9500)]); save('vrabche', V, '64k')
    K = chirps(r('merula-2258895.wav'), 4, 3, 1500, 7500); save('kos', K, '64k')
    save('shturci', ring([(band(r('oecan-797941.m4a'), 1900, 9000), 1), (band(r('oecan-296968.mp3'), 1900, 9000), .6), (band(r('oecan-316382.mp3'), 1900, 9000), .45)], 16, 4), '56k', .05, True)
    save('hora', voices(r('pazar.flac')), '56k', .09, True)
    save('grad', hum(24 * SR), '48k', .1, True); save('lista', leaves(12 * SR), '56k', .08, True);
    save('guma-a', rolling(D, [('233467', 8.9, 1.5, 1), ('233465', 3.5, 1.2, .8)]), '72k', .1, True); save('guma-b', rolling(D, [('237336', 10.5, 1.5, 1), ('3184', 7.3, 1.8, .9)]), '72k', .1, True)
    save('motor-b', engine(D, '369054', 0, None), '64k', .1, True); save('motor-d', engine(D, '401552', 1, 9), '64k', .1, True); save('motor-a', engine(D, '379383', .3, 8.6), '64k', .1, True)
    save('vrati', np.concatenate([event(D, '379372', 0, 1.95), event(D, '379374', 0, 1.9), event(D, '360743', 23.15, 1.3, 300), event(D, '263116', 2.05, 1.1, 200)]), '72k')
    save('chashi', cups(D), '72k'); save('zhabi', chirps(r('pelophylax-1498305.mp3'), 4, 2.4, 700, 6000), '64k')
    save('reka', ring([(band(r('fsd-411844.wav'), 180, 7000, 2), 1)], 14, 5), '64k', .1, True); save('plisak', ring([(even(band(r('fsd-390287.wav', 4), 160, 7000, 2), 2.5), 1)], 12, 4), '64k', .1, True)
    save('vyatar', loop(band(r('vyatar.mp3', 26, 23), 170, 7500, 2), 3), '64k', .1, True)
    save('kambani', np.concatenate([bell(D, k) for k in ('321628', '57070', '120833', '378799')]), '80k'); save('vlak', engine(D, '278176', .4, 10.5, 8, 2.5), '64k', .1, True); save('svirka', event(D, '209970', .9, 2.9, 250, 3), '64k')
    V = rec(D, 'vltava.mp3', 61, 94); t = np.arange(V.shape[1]) / SR; save('vltava', V * np.minimum(1, t / 3) * np.clip((94 - t) / 7, 0, 1), '112k')
    for k, y in (('k-podlez', room(1.1, 5, 180, 3800, 3.2)), ('k-tunel', room(2.6, 4, 120, 2600, 9)), ('k-ulica', room(.42, 6, 250, 5200, 4.5))): save(k, y / np.abs(y).max() * .9, '96k')
