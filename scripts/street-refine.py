# Втора стъпка след street-widths.py: уточнява ширините с гора от решения, учена по всички улици, премерени на око; печата кръстосана грешка (улицата не е виждана).
from multiprocessing import Pool
import json,importlib.util,numpy as np
from sklearn.ensemble import ExtraTreesRegressor
sp=importlib.util.spec_from_file_location('sw','scripts/street-widths.py');sw=importlib.util.module_from_spec(sp);sp.loader.exec_module(sw)
A={(a['id'],a['k']):a for a in json.load(open('data/raw/gov/axes.json'))}
M=[(m,f) for f in ['street-manual-tune','street-manual-check','street-manual-3','street-manual-4','street-test'] for m in json.load(open(f'data/{f}.json'))]
M+=[((o['id'],o['part'],0,o['eye']),'new' if o['clean'] else 'new-seen') for o in json.load(open('data/street-check-new.json',encoding='utf8'))['измерени']] # след честната проверка (1.18 м) и те доучават
import os
R={(r[0],r[1]):r for r in json.load(open(os.environ.get('RAW','data/street-widths.json')))}
N={}
for a in A.values(): N.setdefault((a.get('name') or a['id'],a['cls'],a['one']),[]).append((a['id'],a['k']))
def x(a):
    P=sw.prof(a);r=R[(a['id'],a['k'])];L,C,cov,iq=P;ok=~np.isnan(L)
    if ok.sum()<20: L=np.full(121,120.);C=np.zeros(121);iq=np.zeros(121)
    else: L=np.interp(sw.O,sw.O[ok],L[ok]);C=np.interp(sw.O,sw.O[ok],C[ok])
    iq=np.nan_to_num(iq); g=[q for q in N[(a.get('name') or a['id'],a['cls'],a['one'])]]; nb=np.array([R[q][3] for q in g if q!=(a['id'],a['k'])] or [r[3]]); c0=C[52:69].mean();l0=L[52:69].mean()
    f=sw.feats(a,P,r[6]) if ok.sum()>=20 else None; alt=[]
    if f is not None:
        X,w,o,_,cv=f; s=X@np.array(sw.MD['w'][:9]);
        for T in (.5,1.5,4): p=np.exp((s-s.max())*T);p/=p.sum();alt+=[np.log((p*w).sum()),(p*o).sum()]
    else: alt=[np.log(r[6]),0]*3
    dev=np.abs(C-c0)/6+np.abs(L-l0)/18; run=[next((d*.25 for d in range(4,58) if dev[60+s*d]>t),14.5) for s in(-1,1) for t in(.6,1,1.6)]
    corr=[min(30,a[k]) for k in('bl','br_','pl','pr')]; sy=[np.log(max(2.5,min(20,run[i]+run[i+3]))) for i in range(3)]
    return sw.pfeat(a)[1:]+[np.log(r[3]),r[5],np.log(r[6]),np.log(np.median(nb)),nb.std(),len(nb)]+alt+sy+corr+[np.log(corr[0]+corr[1]+3),c0,l0,iq[52:69].mean(),cov[30:91].mean()]
if __name__=='__main__':
    al=[a for k,a in A.items() if k in R]
    with Pool(10) as p: X=np.nan_to_num(np.array(p.map(x,al,48)))
    at={(a['id'],a['k']):i for i,a in enumerate(al)}; I=np.array([at[(m[0],m[1])] for m,_ in M]); y=np.array([m[3]-m[2] for m,_ in M]); ly=np.log(y); tst=np.array([f=='new' for _,f in M]); gid=np.unique([m[0] for m,_ in M],return_inverse=True)[1]; mk=lambda s:ExtraTreesRegressor(500,min_samples_leaf=3,max_features=.5,random_state=s,n_jobs=8); P=np.zeros((3,len(y)))
    for r in range(3):
        fo=np.random.default_rng(r).permutation(gid.max()+1)[gid]%8
        for k in range(8): te=np.where(fo==k)[0];tr=np.where(fo!=k)[0];P[r,te]=mk(1).fit(X[I[tr]],ly[tr]).predict(X[I[te]])
    e=np.exp(P.mean(0))-y; print(f'улици {len(y)}: кръстосана грешка {abs(e).mean():.2f} м, медиана {np.median(abs(e)):.2f}, най-голяма {abs(e).max():.1f}; новите чисти улици, всяка невиждана при своята оценка ({tst.sum()}) {abs(e[tst]).mean():.2f} м, отклонение {e[tst].mean():.2f}')
    w=np.exp(mk(1).fit(X[I],ly).predict(X))
    for a,v in zip(al,w):
        r=R[(a['id'],a['k'])]
        if a['cls']!='service' and r[5]>0 and not a['wt']: r[3]=round(float(v),2)
    json.dump(list(R.values()),open('data/street-widths.json','w'),separators=(',',':'))
