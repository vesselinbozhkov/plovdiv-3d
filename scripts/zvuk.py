"""Прави звуците на играта в public/zvuk. Иска numpy и ffmpeg.

python scripts/zvuk.py ПАПКА_СЪС_ЗАПИСИ

Стъпките, мехурчетата, далечното движение, листата и кънтежът се смятат тук. Записите (CC0) са описани в docs/zvuk.md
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


def ping(f, decay, n=None):
    """Затихващо трептене: камъче, капка, подметка."""
    n = n or int(SR * decay * 7); t = np.arange(n) / SR
    return np.sin(2 * np.pi * f * t + R.uniform(0, 6.28)) * np.exp(-t / decay) * np.minimum(1, t / .0004)


# ---------- стъпки ----------
def strike(n, thump, body, click, decay, lo, hi):
    """Един удар на подметката: глух натиск, тяло на настилката и сухо щракване."""
    t = np.arange(n) / SR; f0 = R.uniform(.9, 1.1)
    y = thump * np.sin(2 * np.pi * (95 * f0 * t + 1.1 * (1 - np.exp(-t / .012)))) * np.exp(-t / .028) * np.minimum(1, t / .002)
    for f in (210, 340, 560, 910): y += body * R.uniform(.3, 1) * np.sin(2 * np.pi * f * f0 * R.uniform(.94, 1.06) * t + R.uniform(0, 6)) * np.exp(-t / (decay * 260 / f ** .9)) * np.minimum(1, t / .001)
    return y + click * band(R.normal(size=n), lo, hi) * np.exp(-t / decay) * np.minimum(1, t / .0006)


def grains(n, env, count, lo, hi, dec):
    """Много дребни сблъсъци, по-гъсти там, където тежестта е по-голяма."""
    y = np.zeros(n); p = env / env.sum()
    for at in R.choice(n, count, p=p): add(y, at, ping(R.uniform(lo, hi), R.uniform(*dec)) * R.pareto(2.2) * .25)
    return y


def step(kind):
    n = int(SR * .42); t = np.arange(n) / SR; y = np.zeros(n); toe = R.uniform(.085, .125)
    roll = np.exp(-((t - .05) / .035) ** 2) + .7 * np.exp(-((t - toe - .03) / .035) ** 2)  # как тежестта минава от пета към пръсти
    heel = int(.008 * SR); tip = int(toe * SR)
    if kind == 'plochi':
        add(y, heel, strike(n, .55, .11, .42, .011, 900, 5200)); add(y, tip, .42 * strike(n, .25, .08, .5, .014, 1200, 6500)); y += .035 * band(R.normal(size=n), 1800, 7000) * roll
    elif kind == 'asfalt':
        add(y, heel, strike(n, .6, .05, .26, .016, 500, 3200)); add(y, tip, .4 * strike(n, .3, .04, .36, .02, 700, 3800)); y += .07 * band(R.normal(size=n), 900, 4800) * roll; y += .10 * grains(n, roll, 26, 1800, 4800, (.0006, .002))
    elif kind == 'kaldaram':
        add(y, heel, strike(n, .5, .17, .46, .013, 700, 4600)); add(y, tip, .55 * strike(n, .28, .15, .5, .015, 900, 5600)); add(y, int((toe + R.uniform(.03, .06)) * SR), .2 * strike(n, .1, .14, .5, .01, 1000, 6000)); y += .06 * band(R.normal(size=n), 1200, 5200) * roll; y += .12 * grains(n, roll, 18, 1500, 4200, (.0008, .003))
    elif kind == 'treva':
        y += .5 * np.sin(2 * np.pi * 72 * t) * np.exp(-((t - .035) / .022) ** 2); y += .34 * band(R.normal(size=n), 500, 4200) * roll * (.5 + np.abs(band(R.normal(size=n), 20, 160)) * 5); y += .10 * grains(n, roll, 70, 1200, 5200, (.0004, .0016))
    else:  # чакъл
        y += .4 * np.sin(2 * np.pi * 85 * t) * np.exp(-((t - .03) / .02) ** 2); y += .16 * band(R.normal(size=n), 900, 6500) * roll; y += .5 * grains(n, roll + .03 * np.exp(-t / .15), 190, 1300, 6800, (.0006, .0032))
    y *= np.minimum(1, (n - np.arange(n)) / (.06 * SR)); return y


def steps(kind, n=8):
    """Осем различни стъпки една след друга, с еднаква сила: [t0 … t7], по .45 s."""
    s = []
    for _ in range(n):
        y = band(step(kind), 45, 12000, 2); y *= .11 / np.sqrt((y[:int(.2 * SR)] ** 2).mean()); s.append(np.pad(np.tanh(y * .9) / .9, (0, int(SR * .45) - len(y))))
    return np.concatenate(s)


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
    for k in ('plochi', 'asfalt', 'kaldaram', 'treva', 'chakal'): save('st-' + k, steps(k), '80k')
    r = lambda n, a=0, sec=None: rec(D, n, a, sec, 1)[0]
    f = fountain(); potok = loop(band(r('potok.mp3', 60, 16), 160, 11000, 2), 2)[:len(f)]; save('fontan', f / f.std() * .55 + potok / potok.std() * .85, '72k', .11, True)
    save('barzoleti', np.concatenate([chirps(r('apus-749679.wav'), 3, 2.4, 2800, 11500), chirps(r('apus-419335.mp3'), 1, 2.4, 2800, 11500)]), '64k')
    V = np.concatenate([chirps(r('passer-983773.wav'), 3, 1.5, 1900, 9500), chirps(r('passer-951557.wav'), 3, 1.5, 1900, 9500)]); save('vrabche', V, '64k')
    K = chirps(r('merula-2258895.wav'), 4, 3, 1500, 7500); save('kos', K, '64k')
    save('shturci', ring([(band(r('oecan-797941.m4a'), 1900, 9000), 1), (band(r('oecan-296968.mp3'), 1900, 9000), .6), (band(r('oecan-316382.mp3'), 1900, 9000), .45)], 16, 4), '56k', .05, True)
    save('hora', voices(r('pazar.flac')), '56k', .09, True)
    save('grad', hum(24 * SR), '48k', .1, True); save('lista', leaves(12 * SR), '56k', .08, True);
    for k, y in (('k-podlez', room(1.1, 5, 180, 3800, 3.2)), ('k-tunel', room(2.6, 4, 120, 2600, 9))): save(k, y / np.abs(y).max() * .9, '96k')
