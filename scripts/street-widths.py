# Ширина и отместване на платното по медианни напречни профили от въздушната снимка (0.25 м) -> data/street-widths.json
import json, sys, numpy as np, warnings
from functools import lru_cache
from multiprocessing import Pool
from PIL import Image
warnings.filterwarnings('ignore')
G = 'data/raw/gov'; M = json.load(open(G + '/ortho.json')); T = np.array(json.load(open(G + '/grid.json'))); B = lambda x, z: np.stack([x * 0 + 1, x / 1e3, z / 1e3, x * x / 1e6, x * z / 1e6, z * z / 1e6, x ** 3 / 1e9, x * x * z / 1e9, x * z * z / 1e9, z ** 3 / 1e9], -1)
Q = B(T[:, 0], T[:, 1]); CE = np.linalg.lstsq(Q, T[:, 2], rcond=None)[0]; CN = np.linalg.lstsq(Q, T[:, 3], rcond=None)[0]; S = M['s']; O = np.arange(-60, 61) * .25
@lru_cache(12)
def tile(i, j):
    try: return np.asarray(Image.open(f"{G}/ortho/{M['e0'] + i * S}_{M['n0'] + j * S}.jpg").convert('RGB'))
    except Exception: return np.zeros((1024, 1024, 3), np.uint8)
def sample(x, z):
    b = B(x + .5, z + .85); E = (b @ CE - M['e0']) * 4; N = (b @ CN - M['n0']) * 4; i = (E // 1024).astype(int); j = (N // 1024).astype(int); out = np.zeros(x.shape + (3,), np.uint8)
    for a, c in set(zip(i.ravel().tolist(), j.ravel().tolist())):
        m = (i == a) & (j == c); out[m] = tile(a, c)[1023 - (N[m] % 1024).astype(int).clip(0, 1023), (E[m] % 1024).astype(int).clip(0, 1023)]
    return out
PRI = dict(motorway=15, trunk=14, primary=13, secondary=10.5, tertiary=8.5, unclassified=6.8, residential=6.2, living_street=5, service=4, pedestrian=7)
import os
MD = json.load(open('data/street-model.json')) if os.path.exists('data/street-model.json') else None
def pfeat(a): # признаци за очакваната ширина (логаритъм): клас, ленти, посока, коридор, разстояние до сградите
    c = a['cls'].replace('_link', ''); n = a['lanes']; maj = c in ('primary', 'secondary', 'tertiary', 'trunk'); cor = a['pl'] + a['pr']; bl = min(60, a['bl'] + a['br_'])
    return [1, np.log(PRI[c] / 8), (np.log(n / 2.5) if n else 0), float(a['one'] and maj), float(a['one'] and not maj), float(n == 0), (np.log(cor / 20) if 4 < cor < 40 else 0), float(4 < cor < 40), np.log(max(3, bl) / 40), float(maj), (np.log(n / 2.5) if n and maj else 0)]
def prior(a, B=None):
    if a['wt']: return a['wt']
    B = np.array(MD['prior']) if B is None else B; return float(np.clip(np.exp(np.dot(pfeat(a), B)), 2.8 if a['cls'] != 'service' else 2.6, 19)) if a['cls'] != 'service' else min(4., max(2.6, a['bl'] + a['br_'] - .4))
def combine(F, W, w0, T, k0, k1): # меко средно по най-добрите двойки ръбове, стегнато към очакването при малка увереност
    if F is None: return w0, 0., 0.
    X, w, off, _, cv = F; s = X @ W; k = s.argmax(); p = np.exp((s - s[k]) * T); p /= p.sum(); w1, d = (p * w).sum(), (p * off).sum(); sd = np.sqrt((p * (w - w1) ** 2).sum()); q = float(cv[k]) / (1 + (sd / 1.2) ** 2); t = min(1, k0 + k1 * q); w1 = np.exp(np.log(w0) + np.clip(np.log(w1 / w0), -.6, .6) * t); return float(w1), float(d * t), q
def prof(a):
    s = np.array(a['s']); x = s[:, 0:1] - s[:, 3:4] * O; z = s[:, 1:2] + s[:, 2:3] * O; p = sample(x, z).astype(np.float32) # О > 0: надясно по посоката
    L = p.mean(-1); ex = (2 * p[..., 1] - p[..., 0] - p[..., 2]) / (p.sum(-1) + 1); bad = (ex > .045) | (L < 52); L[bad] = np.nan; C = p[..., 0] - p[..., 2]; C[bad] = np.nan
    return np.nanmedian(L, 0), np.nanmedian(C, 0), 1 - bad.mean(0), np.nanpercentile(L, 75, 0) - np.nanpercentile(L, 25, 0)
WT = np.array([.112, 1.521, 1.156, .14, 2.14, 1.187, .03, .13, 1.99]) # научени по 50 улици, премерени на око; кръстосана грешка 1.76 м
def feats(a,P,w0=None):
    L,C,cov,iq=P; ok=~np.isnan(L); L=np.interp(O,O[ok],L[ok]); C=np.interp(O,O[ok],C[ok]); k=np.ones(3)/3; L=np.convolve(np.pad(L,1,'edge'),k,'valid'); C=np.convolve(np.pad(C,1,'edge'),k,'valid'); C=C/np.maximum(L,60)*130
    cl,cr=min(14.5,a['bl']-.2),min(14.5,a['br_']-.2); w0=w0 or prior(a); cs=lambda v:np.concatenate([[0],np.cumsum(v)]); sC,sL,sC2,sL2,sV=cs(C),cs(L),cs(C*C),cs(L*L),cs(cov); I=np.where((O<=-.8)&(O>=-cl))[0]; J=np.where((O>=.8)&(O<=cr))[0]
    if not len(I) or not len(J): return None
    i,j=[q.ravel() for q in np.meshgrid(I,J,indexing='ij')]; m=(O[j]-O[i]>=2.4)&(O[j]-O[i]<=20); i,j=i[m],j[m]; n=(j-i-3).clip(1); a0,b0=i+2,j-1; mC=(sC[b0]-sC[a0])/n; mL=(sL[b0]-sL[a0])/n; dC=np.sqrt(np.maximum(0,(sC2[b0]-sC2[a0])/n-mC**2)); dL=np.sqrt(np.maximum(0,(sL2[b0]-sL2[a0])/n-mL**2))
    N=len(O)-1; avg=lambda s,p,q:(s[q.clip(0,N+1)]-s[p.clip(0,N+1)])/np.maximum(1,q.clip(0,N+1)-p.clip(0,N+1)); oCl,oCr=avg(sC,i-5,i-1),avg(sC,j+2,j+6); iCl,iCr=avg(sC,i+2,i+6),avg(sC,j-5,j-1); oLl,oLr=avg(sL,i-4,i-1),avg(sL,j+2,j+5); iLl,iLr=avg(sL,i+2,i+5),avg(sL,j-4,j-1); v=lambda q:cov[q]
    f=lambda x,s,c:np.clip(x/s,-1,c); w=O[j]-O[i]; off=(O[j]+O[i])/2
    X=np.stack([(f(oCl-iCl,5,2)*v(i)+f(oCr-iCr,5,2)*v(j)), np.minimum(f(oCl-iCl,5,2),f(oCr-iCr,5,2)), f(abs(oLl-iLl),12,2)*v(i)+f(abs(oLr-iLr),12,2)*v(j), -dC/4, -dL/12, -.5*(np.log(w/w0)/.35)**2, -.5*(off/2.2)**2, f(oLl-iLl,12,1.5)*v(i)+f(oLr-iLr,12,1.5)*v(j), -np.maximum(0,mC-np.percentile(C[40:81],20))/4],1); return X,w,off,w0,(sV[j+1]-sV[i])/(j-i+1)
def one(a, P=None):
    P = P or prof(a); w0 = prior(a); W = np.array(MD['w']); w, d, q = combine(feats(a, P, w0) if np.isnan(P[0]).mean() <= .5 else None, W[:9], w0, W[9], W[10], W[11]); return [a['id'], a['k'], a['n'], round(w, 2), round(d, 2), round(q, 2), round(w0, 2)]
def spread(A, R): # по същата улица и клас: несигурните парчета следват сигурните
    G = {}; key = lambda a: (a.get('name') or a['id'], a['cls'], a['one'], a['lanes'])
    for a, r in zip(A, R):
        if r[5] > .5: G.setdefault(key(a), []).append(r[3] / r[6])
    for a, r in zip(A, R):
        g = G.get(key(a)); 
        if g and len(g) > 1:
            m = float(np.median(g)) * r[6]; k = max(0, 1 - r[5] / .7); far = abs(np.log(r[3] / m)) > .45; k = max(k, .5 if far else 0); r[3] = round(r[3] + (m - r[3]) * k, 2)
    return R
if __name__ == '__main__':
    A = json.load(open(G + '/axes.json')); 
    A = [a for a in A if not (a['br'] and len(a['s']) < 15)]
    with Pool(10) as p: R = p.map(one, A, 48)
    R = spread(A, R)
    json.dump(R, open('data/street-widths.json', 'w'), separators=(',', ':')); q = np.array([r[5] for r in R]); print('парчета', len(R), 'ясен ръб', (q > .5).sum(), 'медианно отместване', np.median([r[4] for r in R if r[5] > .5]))
    ax = [[], []]
    for a, r in zip(A, R):
        if r[5] < .6: continue
        s = np.array(a['s']); u = s[:, 2:4].mean(0); n = np.array([-u[1], u[0]]) * r[4]
        if abs(u[0]) > .9: ax[1].append(n[1])
        elif abs(u[1]) > .9: ax[0].append(n[0])
    print('общо отместване OSM -> снимка: x', np.median(ax[0]).round(2), 'z', np.median(ax[1]).round(2), len(ax[0]), len(ax[1]))
