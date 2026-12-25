# Трета стъпка на ширините: отделен търсач на ляв и десен ръб. Учи се по премерените на око улици (огледално удвоени), после гора от решения събира всичко.
# Печата кръстосана грешка (улицата не е виждана). С APPLY=1 записва ширина и отместване в data/street-widths.json.
# Профилите се смятат веднъж от street-profiles.py. data/street-check-2.json НЕ се чете тук: това е честната проверка.
import json, os, sys, numpy as np, importlib.util
# Ред: street-widths.py -> копие на data/street-widths.json като СУРОВИ.json -> street-profiles.py ПРОФИЛИ.npz -> RAW=СУРОВИ.json APPLY=data/street-widths.json street-edges.py ПРОФИЛИ.npz (заменя street-refine.py)
from sklearn.ensemble import ExtraTreesRegressor
sp = importlib.util.spec_from_file_location('sw', 'scripts/street-widths.py'); sw = importlib.util.module_from_spec(sp); sp.loader.exec_module(sw)
O = sw.O; N = len(O); Z = np.load(sys.argv[1]); PX = Z['X']; pi = {k: i for i, k in enumerate(Z['id'])}; A = {a['id'] + ':' + str(a['k']): a for a in json.load(open(sw.G + '/axes.json'))}; R = {r[0] + ':' + str(r[1]): r for r in json.load(open(os.environ.get('RAW', 'data/street-widths.json')))}
M = {}
for f in ['manual-tune', 'manual-check', 'manual-3', 'manual-4', 'test', 'manual-5']:
    for m in json.load(open(f'data/street-{f}.json')): M[m[0] + ':' + str(m[1])] = (m[2], m[3])
E = {o['id'] + ':' + str(o['part']): o['eye'] for o in json.load(open('data/street-check-new.json', encoding='utf8'))['измерени']}; E = {k: v for k, v in E.items() if k not in M}
SM = lambda v, n: np.convolve(np.pad(v, n // 2, 'edge'), np.ones(n) / n, 'valid')
J = np.arange(3, 57) # възможни ръбове: 0.75 до 14 м от оста
def side(k, s): # признаци на всеки възможен ръб отдясно (s=1) или отляво (s=-1); отляво профилът е огледален
    a = A[k]; P = PX[pi[k]][:, ::s]; L, C, cov, iq, sh, gr, gl = [q.copy() for q in P]; ok = L > 0
    if ok.sum() < 20: L[:] = 120; C[:] = 0
    else: L = np.interp(O, O[ok], L[ok]); C = np.interp(O, O[ok], C[ok])
    L3, C3 = SM(L, 3), SM(C, 3); c = 60; l0, c0 = np.median(L[52:69]), np.median(C[52:69]); r = R[k]; w0 = np.log(r[6]); bl, br = (a['bl'], a['br_'])[::s]; pl, pr = (a['pl'], a['pr'])[::s]; g = lambda v, i: v[np.clip(i, 0, N - 1)]
    cL, cC = np.concatenate([[0], np.cumsum(L)]), np.concatenate([[0], np.cumsum(C)]); F = []
    for j in J:
        i = c + j; x = [O[i], O[i] - np.exp(w0) / 2, w0, br - O[i], pr - O[i], bl, cov[i], sh[i], gr[i], iq[i], gl[i], g(gr, i + 4), g(sh, i + 4), g(cov, i + 6)]
        for d in (-8, -5, -3, -1, 1, 3, 5, 8): x += [g(L3, i + d) - l0, g(C3, i + d) - c0]
        ins = (cL[i - 1] - cL[c - 6]) / (j + 5), (cC[i - 1] - cC[c - 6]) / (j + 5); x += [L[max(c - 4, i - 12):i - 1].std(), C[max(c - 4, i - 12):i - 1].std(), g(L3, i + 3) - ins[0], g(C3, i + 3) - ins[1], g(L3, i + 2) - g(L3, i - 2), g(C3, i + 2) - g(C3, i - 2), gl[max(0, i - 1):i + 2].max(), gl[max(0, i - 6):i - 1].mean(), gl[i + 2:i + 7].mean() if i + 2 < N else 0, l0, c0, float(a['one']), float(s if a['one'] else 0), a['lanes']]
        F.append(x)
    return np.nan_to_num(np.array(F, np.float32), nan=0, posinf=60, neginf=-60)
Y = lambda e: np.exp(-(O[60 + J] - e) ** 2 / (2 * .55 ** 2))
mk = lambda s, n=300, l=3, mf=.4: ExtraTreesRegressor(n, min_samples_leaf=l, max_features=mf, random_state=s, n_jobs=8)
def pick(k, hl, hr, T=9., lam=1.2): # най-вероятната двойка ръбове, с очакваната ширина
    e = O[60 + J]; w = e[:, None] + e[None]; r = R[k]; S = hl[:, None] + hr[None]; lp = -lam * .5 * (np.log(w / r[3]) / .3) ** 2 / T; q = np.exp((S + lp - (S + lp).max()) * T); q /= q.sum(); W = (q * w).sum(); return (q * -e[:, None]).sum(), (q * e[None]).sum(), W, np.sqrt((q * (w - W) ** 2).sum()), S.max(), hl.max(), hr.max(), e[hl.argmax()], e[hr.argmax()]
def base(k): a = A[k]; r = R[k]; return sw.pfeat(a)[1:] + [np.log(r[3]), r[4], r[5], np.log(r[6]), min(30, a['bl']), min(30, a['br_']), min(30, a['pl']), min(30, a['pr'])]
def fitedge(ks, s=1): X = np.concatenate([Xs[k][q] for k in ks for q in (0, 1)]); y = np.concatenate([Y(v) for k in ks for v in (-M[k][0], M[k][1])]); return mk(s).fit(X, y)
sr = importlib.util.spec_from_file_location('rf', 'scripts/street-refine.py'); rf = importlib.util.module_from_spec(sr); sr.loader.exec_module(rf)
def one_(k): return (side(k, -1), side(k, 1), rf.x(A[k]))
NB = {}
for k, a in A.items():
    if k in pi and k in R: NB.setdefault((a.get('name') or a['id'], a['cls'], a['one']), []).append(k)
def nbs(k, n=6): # най-близките други парчета от същата улица
    a = A[k]; c = np.array(a['s'][len(a['s']) // 2][:2]); q = [o for o in NB[(a.get('name') or a['id'], a['cls'], a['one'])] if o != k]; return sorted(q, key=lambda o: np.hypot(*(np.array(A[o]['s'][len(A[o]['s']) // 2][:2]) - c)))[:n]
def heat(m, ks): return dict(zip(ks, m.predict(np.concatenate([Xs[k][q] for k in ks for q in (0, 1)])).reshape(len(ks), 2, len(J))))
def stack(k, H): # признаци за последната гора: основни, най-вероятни двойки ръбове, съседни парчета
    q1, q2 = pick(k, *H[k], 5, 1), pick(k, *H[k], 9, 3); n = [pick(o, *H[o], 9, 3) for o in nbs(k)]; me = np.log(q2[2]); W = np.log([v[2] for v in n]) if n else np.array([me]); D = [(v[0] + v[1]) / 2 for v in n] if n else [(q2[0] + q2[1]) / 2]; S = [v[4] for v in n] if n else [q2[4]]
    return np.nan_to_num(np.concatenate([Xs[k][2], q1, q2, [np.log(q1[2]), me, np.median(W), np.median(D), np.median(S), W.std(), len(n), np.average(np.append(W, me), weights=np.append(S, q2[4] * 2))]]))
if __name__ == '__main__':
    from multiprocessing import Pool
    KM = [k for k in M if k in pi and k in R]; KE = [k for k in E if k in pi and k in R]; KA = KM + KE; ap = os.environ.get('APPLY'); al = [k for k in pi if k in R and k in A] if ap else sorted({*KA, *(o for k in KA for o in nbs(k))})
    with Pool(6) as p: Xs = dict(zip(al, p.map(one_, al, 40)))
    ids = {q: i for i, q in enumerate(sorted({k.split(':')[0] for k in KA}))}; gid = np.array([ids[k.split(':')[0]] for k in KA]); eye = np.array([M[k][1] - M[k][0] if k in M else E[k] for k in KA]); off = np.array([(M[k][1] + M[k][0]) / 2 if k in M else np.nan for k in KA]); hm = ~np.isnan(off)
    fo = np.random.default_rng(3).permutation(gid.max() + 1)[gid] % 6; S = [None] * len(KA)
    for f in range(6):
        m = fitedge([k for k, q in zip(KA, fo) if q != f and k in M]); te = [i for i, q in enumerate(fo) if q == f]; H = heat(m, sorted({*(KA[i] for i in te), *(o for i in te for o in nbs(KA[i]))}))
        for i in te: S[i] = stack(KA[i], H)
    S = np.array(S); ns = len(S[0]); QW, QO = S[:, ns - 7], (S[:, ns - 17] + S[:, ns - 16]) / 2; ye = np.log(eye); st = lambda r: mk(r, 400, 3, .5)
    assert np.allclose(QW, np.log(S[:, ns - 15]))
    rep = lambda n, w, o: print(f'{n}: ширина {abs(w - eye).mean():.2f} медиана {np.median(abs(w - eye)):.2f} откл {np.mean(w - eye):+.2f}; ос {np.nanmean(abs(o - off)):.2f}', flush=True)
    def cv(y, use, n=3):
        P = np.zeros(len(y))
        for r in range(n):
            g = np.random.default_rng(10 + r).permutation(gid.max() + 1)[gid] % 8
            for f in range(8): te = np.where(g == f)[0]; tr = np.where((g != f) & use)[0]; P[te] += st(r).fit(S[tr], y[tr]).predict(S[te]) / n
        return P
    print('улици', len(KA)); W1, O1 = cv(ye, np.ones(len(KA), bool)), cv(np.nan_to_num(off), hm); rep('ръбове', np.exp(QW), QO); rep('гора', np.exp(W1), O1); rep('смес', np.exp((W1 + QW) / 2), (O1 + QO) / 2)
    if ap:
        H = heat(fitedge(KM), al); T = np.array([stack(k, H) for k in al]); W = np.exp((st(1).fit(S, ye).predict(T) + T[:, ns - 7]) / 2); D = (st(2).fit(S[hm], off[hm]).predict(T) + (T[:, ns - 17] + T[:, ns - 16]) / 2) / 2; out = {k: list(v) for k, v in R.items()}
        for k, w, d in zip(al, W, D):
            r = out[k]; a = A[k]
            if a['cls'] == 'service': continue
            if r[5] > 0: r[4] = round(float(d), 2); r[3] = r[3] if a['wt'] else round(float(w), 2)
        json.dump(list(out.values()), open(ap, 'w'), separators=(',', ':')); print('записани', len(al), ap)
