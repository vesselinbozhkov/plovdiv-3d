# Учи очакваната ширина и тежестите на street-widths.py по улиците, премерени на око; отчита кръстосана грешка (улицата не е виждана при ученето).
import json, sys, glob, importlib.util, numpy as np
sp = importlib.util.spec_from_file_location('sw', 'scripts/street-widths.py'); sw = importlib.util.module_from_spec(sp); sp.loader.exec_module(sw)
A = {(a['id'], a['k']): a for a in json.load(open('data/raw/gov/axes.json'))}; M = [m for f in ('data/street-manual-tune.json', 'data/street-manual-check.json', 'data/street-manual-3.json', 'data/street-manual-4.json') for m in json.load(open(f))]
S = [(A[(m[0], m[1])], m) for m in M]; PF = [sw.prof(a) for a, _ in S]; Y = np.array([m[3] - m[2] for _, m in S]); OY = np.array([(m[3] + m[2]) / 2 for _, m in S]); XP = np.array([sw.pfeat(a) for a, _ in S]); rng = np.random.default_rng(5)
def ridge(X, y, l=1.2): R = np.eye(X.shape[1]) * l; R[0, 0] = 1e-6; return np.linalg.solve(X.T @ X + R, X.T @ y)
def pred(W, F, w0): return sw.combine(F, W[:9], w0, W[9], W[10], W[11])
def run(tr, te, n=130):
    B = ridge(XP[tr], np.log(Y[tr])); 
    def data(ix): return [(sw.feats(S[i][0], PF[i], sw.prior(S[i][0], B)), sw.prior(S[i][0], B), Y[i], OY[i], PF[i]) for i in ix]
    D = data(tr); err = lambda W, D: np.array([[p[0] - y, p[1] - o] for (F, w0, y, o, P) in D for p in [pred(W, F, w0)]]); loss = lambda W: (lambda e: np.minimum(abs(e[:, 0]), 5).mean() + .3 * np.minimum(abs(e[:, 1]), 4).mean())(err(W, D)); best = None
    for r in range(2):
        W = np.concatenate([np.array(sw.WT) * np.exp(rng.normal(0, .3, 9)), [1.5, .5, .8]]); e = loss(W)
        for t in range(n):
            V = W * np.exp(rng.normal(0, .3, 12) * (rng.random(12) < .35)); g = loss(V)
            if g < e: W, e = V, g
        if best is None or e < best[0]: best = (e, W)
    return B, best[1], (err(best[1], data(te)) if len(te) else None), (np.array([sw.prior(S[i][0], B) for i in te]) - Y[te] if len(te) else None)
idx = rng.permutation(len(S)); E = []; P0 = []
for k in range(6): te = idx[k::6]; tr = np.setdiff1d(idx, te); r = run(tr, te); E.append(r[2]); P0.append(r[3])
E = np.concatenate(E); P0 = np.concatenate(P0); print(f'улици {len(E)}: кръстосана грешка на ширината {abs(E[:,0]).mean():.2f} м (медиана {np.median(abs(E[:,0])):.2f}, най-голяма {abs(E[:,0]).max():.1f}); ос {abs(E[:,1]).mean():.2f}; само очакване {abs(P0).mean():.2f}')
B, W, _, _ = run(idx, []); json.dump(dict(prior=B.round(4).tolist(), w=W.round(4).tolist(), cv=round(float(abs(E[:, 0]).mean()), 2), n=len(E)), open('data/street-model.json', 'w')); print(B.round(2), W.round(2))
