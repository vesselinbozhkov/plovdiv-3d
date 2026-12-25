# Напречни профили на всички улици от въздушната снимка (медиана, разсейване, сянка, зеленина) -> ФАЙЛ.npz за street-edges.py
import sys,json,numpy as np,importlib.util
from multiprocessing import Pool
sp=importlib.util.spec_from_file_location('sw','scripts/street-widths.py');sw=importlib.util.module_from_spec(sp);sp.loader.exec_module(sw)
def f(a):
    s=np.array(a['s']);O=sw.O;x=s[:,0:1]-s[:,3:4]*O;z=s[:,1:2]+s[:,2:3]*O;p=sw.sample(x,z).astype(np.float32);L=p.mean(-1);ex=(2*p[...,1]-p[...,0]-p[...,2])/(p.sum(-1)+1);bad=(ex>.045)|(L<52);sh=(L<95)&(p[...,2]-p[...,0]>12);L[bad]=np.nan;C=p[...,0]-p[...,2];C[bad]=np.nan;gL=np.abs(np.diff(L,axis=1,prepend=L[:,:1]))
    q=lambda A,v:np.nan_to_num(np.nanpercentile(A,v,0),nan=-1)
    return np.stack([q(L,50),q(C,50),1-bad.mean(0),q(L,75)-q(L,25),sh.mean(0),(ex>.03).mean(0),q(gL,75)]).astype(np.float32)
if __name__=='__main__':
    A=json.load(open(sw.G+'/axes.json'));A=[a for a in A if not (a['br'] and len(a['s'])<15)]
    with Pool(6) as p: X=p.map(f,A,64)
    np.savez_compressed(sys.argv[1],X=np.array(X),id=np.array([a['id']+':'+str(a['k']) for a in A]))
    print(len(A))
