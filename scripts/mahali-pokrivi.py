"""Покривите в Столипиново, Шекер махала и Харман махала по въздушната снимка от 2024.

node scripts/mahali-pokrivi.mjs вход   -> data/raw/mahali/vhod.json (сгради и улици от плочките, липсващите от кадастъра)
python scripts/mahali-pokrivi.py       -> data/mahali-kashti.json (къщи) и data/mahali-pristroyki.json (пристройки)
После node scripts/krayishta-kashti.mjs и node scripts/mahali-pokrivi.mjs.

Пуска се върху плочки без новите къщи (направо след build.mjs). Сваля снимката (0,2 м), учи се да различава покрив от двор по сградите, които вече са верни,
нарежда правоъгълници по покривите без сграда и маха коли, суха трева, сметища и училищни дворове (NO е отчетено на око). Около 5 минути.
Иска numpy, pillow, scipy, scikit-learn, shapely.
"""
import json, math, os, subprocess, sys
import numpy as np
from concurrent.futures import ThreadPoolExecutor
from multiprocessing import Pool
from PIL import Image, ImageDraw
from scipy import ndimage as N
from sklearn.ensemble import RandomForestClassifier
from shapely.affinity import translate
from shapely.geometry import Point, Polygon, box
from shapely.ops import unary_union
from shapely.strtree import STRtree
W0 = 'data/raw/mahali/'; os.makedirs(W0, exist_ok=True); V0 = json.load(open(W0 + 'vhod.json')); G = {'b': V0['b'], 'l': V0['l']}; L = V0['k']
# ---- снимката в местни метри (същото преобразуване като scripts/geo.mjs)
L0,O0=42.1475,24.75; f=math.radians(L0)
ML=111132.954-559.822*math.cos(2*f)+1.175*math.cos(4*f); MO=111412.84*math.cos(f)-93.5*math.cos(3*f)+.118*math.cos(5*f)
def utm(x,z):
    lat,lon=L0-z/ML,O0+x/MO; a=6378137; F=1/298.257223563; n=F/(2-F); A=a/(1+n)*(1+n*n/4+n**4/64); al=[n/2-2*n*n/3+5*n**3/16,13*n*n/48-3*n**3/5,61*n**3/240]; e=math.sqrt(F*(2-F)); p=math.radians(lat); l=math.radians(lon-27); s=math.sin(p); t=math.sinh(math.atanh(s)-e*math.atanh(e*s)); xi=math.atan2(t,math.cos(l)); eta=math.asinh(math.sin(l)/math.hypot(t,math.cos(l))); E,N=eta,xi
    for i,k in enumerate(al): j=2*(i+1); E+=k*math.cos(j*xi)*math.sinh(j*eta); N+=k*math.sin(j*xi)*math.cosh(j*eta)
    return 500000+.9996*A*E,.9996*A*N
def get(x,z,w,px,fn):
    if os.path.exists(fn): return
    R=w*.56; E,N=utm(x,z); q=int(px*1.12)
    u=f'http://inspire.mzh.government.bg:8080/geoserver/wms?service=WMS&version=1.1.1&request=GetMap&layers=RasterData:Orthoimagery_2024&styles=&srs=EPSG:32635&bbox={E-R},{N-R},{E+R},{N+R}&width={q}&height={q}&format=image/jpeg'
    for _ in range(3):
        subprocess.run(['curl','-s','-p','-x',os.environ['HTTPS_PROXY'],'-m','40','-o',fn,u])
        try: im=Image.open(fn).convert('RGB'); break
        except Exception: pass
    else: return print('няма',fn)
    a,b=utm(x,z),utm(x+100,z); ang=math.degrees(math.atan2(b[1]-a[1],b[0]-a[0])); im=im.rotate(-ang,Image.BICUBIC); m=(q-px)//2; im.crop((m,m,m+px,m+px)).save(fn,quality=88)
ZONE = {'st': (2300, -1900, 3300, -100), 'sh': (-2500, -2050, -1900, -1500), 'ar': (-700, -2500, 100, -1900)}
def snimka():
    def one(t): n, x, z = t; get(x + 50, z + 50, 100, 500, f'{W0}t_{n}_{x}_{z}.jpg')
    Q = [(n, x, z) for n, (a, b, c, d) in ZONE.items() for x in range(a, c, 100) for z in range(b, d, 100)]
    with ThreadPoolExecutor(12) as p: list(p.map(one, Q))
    for n, (a, b, c, d) in ZONE.items():
        M = Image.new('RGB', ((c - a) * 5, (d - b) * 5))
        for m, x, z in Q:
            if m == n and os.path.exists(f'{W0}t_{n}_{x}_{z}.jpg'): M.paste(Image.open(f'{W0}t_{n}_{x}_{z}.jpg'), ((x - a) * 5, (z - b) * 5))
        M.save(f'{W0}{n}.png')
# ---- граници: за разпознаването (R) и за крайния избор (R1)
R={'st':[(2440,-1300),(2500,-1350),(2520,-1430),(2600,-1478),(2690,-1525),(2780,-1595),(2860,-1638),(2990,-1642),(3130,-1640),(3200,-1570),(3120,-1550),(3120,-1400),(3180,-1335),(3270,-1315),(3255,-1285),(3175,-1262),(3165,-1130),(3095,-870),(3050,-640),(3030,-500),(3012,-372),(2925,-372),(2735,-400),(2735,-500),(2540,-500),(2535,-870),(2650,-905),(2655,-1040),(2440,-1035),(2385,-1075),(2385,-1180)],
'sh':[(-2365,-1852),(-2262,-1870),(-2140,-1918),(-2100,-1936),(-2070,-1925),(-2040,-1870),(-1970,-1802),(-2060,-1712),(-2112,-1668),(-2210,-1588),(-2262,-1652),(-2345,-1742)],
'ar':[(-430,-2215),(-365,-2245),(-215,-2245),(-108,-2206),(-106,-2062),(-150,-2078),(-215,-2090),(-240,-2108),(-330,-2120),(-428,-2130)]}
O={'st':(2300,-1900),'sh':(-2500,-2050),'ar':(-700,-2500)};LEAN={'st':(-.22,-.14),'sh':(0,0),'ar':(.22,0)};S=4 # px/m
BL={n:tuple(int((a-o)*S) for a,o in zip((min(p[0] for p in r)-15,min(p[1] for p in r)-15,max(p[0] for p in r)+15,max(p[1] for p in r)+15),O[n]*2)) for n,r in R.items()}
def load(n):
    a,b=O[n];im=Image.open(W0+n+'.png');im=im.resize((im.width*S//5,im.height*S//5),Image.LANCZOS);x0,y0,x1,y1=BL[n];A=np.asarray(im.crop((x0,y0,x1,y1)).convert('RGB')).astype(np.float32);a+=x0/S;b+=y0/S
    def ras(polys,w=None):
        k=Image.new('L',(x1-x0,y1-y0));d=ImageDraw.Draw(k)
        for p in polys:
            q=[((u-a)*S,(v-b)*S) for u,v in p]
            if w: d.line(q,fill=1,width=max(1,int(w*S)))
            elif len(q)>2: d.polygon(q,fill=1)
        return np.array(k)>0
    return A,ras,a,b
def feats(A):
    r,g,b=[A[...,i] for i in range(3)];l=A.mean(2);F=[]
    for s in(1,3,7):
        q=[N.gaussian_filter(c,s) for c in(r,g,b)];m=sum(q)/3+1;F+=[m,q[0]/m,q[2]/m]
        F.append(np.sqrt(np.maximum(0,N.gaussian_filter(l*l,s)-N.gaussian_filter(l,s)**2)))
    F.append(N.gaussian_gradient_magnitude(l,1.5));F.append(N.gaussian_filter(l,20));return np.stack(F,-1)
def masks(n,ras):
    low=ras([e['r'] for e in G['b'] if e['h']<11]);al=ras([e['r'] for e in G['b']]);hi=[]
    for e in G['b']:
        if e['h']>=11:
            for k in np.linspace(0,1,9): hi.append([(u+LEAN[n][0]*e['h']*k,v+LEAN[n][1]*e['h']*k) for u,v in e['r']])
    hi=ras(hi);road=np.zeros_like(low)
    for w in sorted({l['w'] for l in G['l']}): road|=ras([l['c'] for l in G['l'] if l['w']==w],w)
    kad=ras([q['p'][0] for q in L]);return low,al,hi,road,kad
# ---- покрив или двор: вероятност на 0,5 м
def pokriv():
    X=[];Y=[];D={};rs=np.random.default_rng(1)
    NEG={'st':[[(2728,-1530),(2748,-1530),(2748,-1480),(2728,-1480)],[(2885,-1590),(2920,-1590),(2920,-1577),(2885,-1577)],[(2880,-1532),(2930,-1532),(2930,-1524),(2880,-1524)],[(2835,-1395),(2900,-1395),(2900,-1378),(2835,-1378)],[(2710,-1395),(2780,-1395),(2780,-1380),(2710,-1380)],[(2628,-1455),(2645,-1455),(2645,-1440),(2628,-1440)],[(2775,-1545),(2790,-1545),(2790,-1530),(2775,-1530)],[(2880,-1470),(2940,-1470),(2940,-1458),(2880,-1458)],[(2400,-1640),(2600,-1640),(2600,-1560),(2400,-1560)],[(2625,-1265),(2658,-1266),(2658,-1202),(2625,-1202)],[(2340,-1330),(2420,-1400),(2560,-1500),(2540,-1510),(2380,-1440)],[(2540,-1030),(2640,-1030),(2640,-990),(2540,-990)],[(2570,-500),(2640,-500),(2640,-430),(2570,-430)],[(3130,-1500),(3190,-1450),(3190,-1360),(3140,-1370)],[(2700,-1345),(2715,-1345),(2715,-1270),(2700,-1270)],[(2760,-1480),(2800,-1480),(2800,-1450),(2760,-1450)]],'sh':[[(-2450,-1850),(-2370,-1850),(-2370,-1800),(-2450,-1800)]],'ar':[[(-560,-2200),(-440,-2200),(-440,-2130),(-560,-2130)]]}
    DUMP=[(-2376,-1828,15,26),(2556,-1322,13,17),(2562,-1358,17,7),(2641,-1292,11,13),(2597,-1222,7,8),(2560,-1012,40,13),(2830,-1374,13,4)]
    for n in R:
        A,ras,a,b=load(n);F=feats(A);low,al,hi,road,kad=masks(n,ras);rg=ras([R[n]]);D[n]=(A,F,low,al,hi,road,kad,rg,a,b)
        el=[[(x+np.cos(t)*u,z+np.sin(t)*v) for t in np.linspace(0,6.28,16)] for x,z,u,v in DUMP]
        r,g,bb=[N.gaussian_filter(A[...,i],2) for i in range(3)];veg=(g>r*1.03)&(r+g+bb<330)
        pos=N.binary_erosion(low,iterations=4)&~hi&~veg&(A.mean(2)>70)&rg;neg=(N.binary_erosion(road,iterations=5)&~al)|ras(NEG[n])&~al|ras(el)&~al|veg&~al
        for m,y,c in((pos,1,70000 if n!='ar' else 25000),(neg,0,70000 if n!='ar' else 30000)):
            i=np.flatnonzero(m);i=rs.choice(i,min(c,len(i)),False);X.append(F.reshape(-1,F.shape[-1])[i]);Y.append(np.full(len(i),y))
    if 1: M=RandomForestClassifier(40,min_samples_leaf=12,n_jobs=-1,random_state=1,max_samples=.5).fit(np.concatenate(X),np.concatenate(Y))
    for n,(A,F,low,al,hi,road,kad,rg,a,b) in D.items():
        P=np.concatenate([M.predict_proba(c)[:,1] for c in np.array_split(F[::2,::2].reshape(-1,F.shape[-1]),20)]).reshape(F[::2,::2].shape[:2]);P=N.gaussian_filter(P,.9);A=A[::2,::2];low,al,hi,road,kad,rg=[q[::2,::2] for q in(low,al,hi,road,kad,rg)];np.savez_compressed(f'{W0}p_{n}.npz',P=(P*255).astype(np.uint8),low=low,al=al,hi=hi,road=road,kad=kad,rg=rg,a=a,b=b);print(n,P.shape,A.shape)
        K=A*.55;K[...,0]+=P*110;Image.fromarray(np.clip(K,0,255).astype(np.uint8)).save(f'{W0}p_{n}.jpg',quality=85)
# ---- подреждане на правоъгълници по посоката на околните стени
K=12;OUT={}
def run(n,tile=None):
    D=np.load(f'{W0}p_{n}.npz');P=D['P']/255.;a,b=float(D['a']),float(D['b']);A=load(n)[0][::2,::2][:P.shape[0],:P.shape[1]];l=A.mean(2)
    r,g,bb=[N.gaussian_filter(A[...,i],1) for i in range(3)];veg=(g>r*1.03)&(r+g+bb<330);dark=N.gaussian_filter(l,1)<52
    dil=lambda m,k:N.binary_dilation(m,iterations=k);low=D['al']
    bad=dil(D['al'],0) if 0 else D['al'].copy();bad|=dil(D['hi'],2)|D['road']|veg|dark|~D['rg']|D['kad']
    G=N.gaussian_gradient_magnitude(l,1.);gx,gy=N.gaussian_filter(l,1.2,(0,1)),N.gaussian_filter(l,1.2,(1,0));w=np.hypot(gx,gy);t=np.arctan2(gy,gx);c4=N.gaussian_filter(w*np.cos(4*t),20);s4=N.gaussian_filter(w*np.sin(4*t),20);th=np.arctan2(s4,c4)/4 # -45..45
    if tile:
        x0,y0,x1,y1=tile;sl=(slice(max(0,y0-24),y1+24),slice(max(0,x0-24),x1+24));P,A,bad,th,G,l=[q[sl] for q in(P,A,bad,th,G,l)];a+=max(0,x0-24)/2;b+=max(0,y0-24)/2
    M=np.clip((P-.30)/.35,0,1)*~bad;B0=bad.astype(float);H,W=P.shape;cy,cx=(H-1)/2,(W-1)/2;DG=int(np.ceil(np.hypot(H,W)))+4;C=[];gn=G/(N.gaussian_filter(G,16)+1e-3)
    SZ=[(L,B) for L in(3,4,5,6,7,8.5,10) for B in(2.5,3.2,4,5,6,7) if B<=L and L/B<2.3]
    for k in range(K):
        ang=(k/K-.5)*np.pi/2+np.pi/4/K;c,s=np.cos(ang),np.sin(ang);yy,xx=np.mgrid[0:DG,0:DG].astype(np.float32);u=xx-DG/2;v=yy-DG/2;X=cx+c*u-s*v;Y=cy+s*u+c*v;sel=np.abs((N.map_coordinates(th,[Y,X],order=0,mode='constant',cval=9)-ang+np.pi/4)%(np.pi/2)-np.pi/4)<np.pi/4/K*1.02
        ii=[np.pad(N.map_coordinates(q,[Y,X],order=1,cval=e).cumsum(0).cumsum(1),((1,0),(1,0))) for q,e in((M,0),(B0,1),(gn,0))]
        def bx(I,hw,hh):
            o=np.zeros((DG,DG));x0=np.clip(np.arange(DG)-hw,0,DG);x1=np.clip(np.arange(DG)+hw,0,DG);y0=np.clip(np.arange(DG)-hh,0,DG);y1=np.clip(np.arange(DG)+hh,0,DG);return I[y1][:,x1]-I[y0][:,x1]-I[y1][:,x0]+I[y0][:,x0]
        for L,B in SZ:
            for l_,b_ in((L,B),(B,L)) if L!=B else((L,B),):
                hw,hh=int(round(l_)),int(round(b_));ar=4*hw*hh;cov=bx(ii[0],hw,hh)/ar;bd=bx(ii[1],hw,hh)/ar
                i1=bx(ii[2],hw-1,hh-1);o1=bx(ii[2],hw+1,hh+1);ein=i1/(4*(hw-1)*(hh-1));eb=(o1-i1)/(4*(hw+1)*(hh+1)-4*(hw-1)*(hh-1))
                sc=(ar/4)**.38*cov*(1+1.1*np.clip(eb-ein,-.5,1.2));sc[(cov<.62)|(bd>.08)|~sel]=0
                mx=(N.maximum_filter(sc,3)==sc)&(sc>.9);y,x=np.nonzero(mx)
                for p,q in zip(y,x): C.append((sc[p,q],X[p,q],Y[p,q],ang if l_>=b_ else ang+np.pi/2,max(2*hw,2*hh)/2,min(2*hw,2*hh)/2,cov[p,q]))
    C.sort(key=lambda q:-q[0]);print(n,'кандидати',len(C));occ=Image.new('L',(W*2,H*2));dr=ImageDraw.Draw(occ);o=[];OA=np.zeros((H*2,W*2),bool)
    for sc,x,y,an,L,B,cv in C:
        c,s=np.cos(an),np.sin(an);us=np.linspace(-L+.1,L-.1,max(5,int(L*2)));vs=np.linspace(-B+.1,B-.1,max(5,int(B*2)));U,V=np.meshgrid(us,vs);px=np.clip(((x+c*U-s*V+.5)*2).astype(int),0,2*W-1);py=np.clip(((y+s*U+c*V+.5)*2).astype(int),0,2*H-1)
        if OA[py,px].mean()>.03: continue
        L2,B2=L,B;poly=[(x+c*u*L2-s*v*B2,y+s*u*L2+c*v*B2) for u,v in((-1,-1),(1,-1),(1,1),(-1,1))]
        x0,x1=int(min(p[0] for p in poly)*2)-1,int(max(p[0] for p in poly)*2)+3;y0,y1=int(min(p[1] for p in poly)*2)-1,int(max(p[1] for p in poly)*2)+3;x0=max(0,x0);y0=max(0,y0);im=Image.new('L',(x1-x0,y1-y0));ImageDraw.Draw(im).polygon([((p[0]+.5)*2-x0,(p[1]+.5)*2-y0) for p in poly],fill=1);m=np.array(im)>0;t_=OA[y0:y1,x0:x1];t_|=m[:t_.shape[0],:t_.shape[1]]
        ix=np.clip(px//2,0,W-1);iy=np.clip(py//2,0,H-1);col=np.median(A[iy,ix].reshape(-1,3),0);o.append([round(a+(x+.5)/2,2),round(b+(y+.5)/2,2),round(float(an),3),round(L,2),round(B,2),'#%02x%02x%02x'%tuple(int(v) for v in col),round(float(sc),2),round(float(cv),2)])
    return o
# ---- правоъгълници: по парчета, успоредно
def podredi():
    J=[]
    for n in R:
        D=np.load(f'{W0}p_{n}.npz');H,W=D['P'].shape;rg=D['rg'];T=420
        J+=[(n,(x,y,min(W,x+T),min(H,y+T))) for x in range(0,W,T) for y in range(0,H,T) if rg[y:y+T,x:x+T].any()]
    with Pool(4) as p: r=p.starmap(run,J,chunksize=1)
    for n in R:
        D=np.load(f'{W0}p_{n}.npz');a,b=float(D['a']),float(D['b']);o=[];
        for (m,t),q in zip(J,r):
            if m==n: o+=[v for v in q if t[0]<=(v[0]-a)*2<t[2] and t[1]<=(v[1]-b)*2<t[3]]
        o.sort(key=lambda v:-v[6]);keep=[]
        pl=[Polygon([(v[0]+np.cos(v[2])*i*v[3]/2-np.sin(v[2])*j*v[4]/2,v[1]+np.sin(v[2])*i*v[3]/2+np.cos(v[2])*j*v[4]/2) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))]) for v in o];tr=STRtree(pl)
        for i,p_ in enumerate(pl):
            if all(j>=i or p_.intersection(pl[j]).area<.1*p_.area for j in tr.query(p_)): keep.append(o[i])
        json.dump(keep,open(f'{W0}r_{n}.json','w'));print(n,len(keep),'m2',round(sum(q[3]*q[4] for q in keep)))
# ---- избор
def izberi():
    R1=dict(R);R1['ar']=[(-420,-2212),(-368,-2222),(-367,-2239),(-346,-2238),(-330,-2233),(-215,-2232),(-165,-2223),(-145,-2220),(-108,-2200),(-105,-2062),(-150,-2078),(-215,-2090),(-240,-2108),(-330,-2124),(-350,-2120),(-360,-2124),(-425,-2137)]
    Y=[Polygon(r).buffer(0) for r in json.load(open('data/edu-drop.json'))['yards']]
    NO=[box(*b) for b in[(2730,-1394,2765,-1362),(2825,-1397,2893,-1370),(2688,-1400,2732,-1366),(2712,-1502,2728,-1483),(2788,-1498,2862,-1460),(2618,-1418,2655,-1390),(2888,-1537,2962,-1517),(2948,-1593,2974,-1579),(2582,-1354,2627,-1328),(2710,-1322,2726,-1246),(2757,-1290,2775,-1240),(2640,-1302,2664,-1206),(2610,-1274,2662,-1194),(2600,-1068,2655,-1035),(2771,-1175,2783,-1148),(2758,-1348,2794,-1318),(2710,-1350,2756,-1343),(2648,-1062,2670,-1022),(2612,-1168,2642,-1143),(2966,-1585,2992,-1395)]]+[Point(-2376,-1828).buffer(20),Point(2556,-1322).buffer(13),Point(2562,-1358).buffer(12)]+Y
    NO=unary_union(NO);HI=[]
    for e in G['b']:
        if e['h']>=11:
            p=Polygon(e['r']).buffer(0)
            for dx,dz in((0,0),(-.11,-.07),(-.22,-.14),(-.03,-.16),(-.06,-.32)): HI.append(translate(p,dx*e['h'],dz*e['h']).buffer(1))
    HI=unary_union(HI);low=[Polygon(e['r']).buffer(0) for e in G['b'] if e['h']<11];lt=STRtree(low)
    def poly(v): c,s=np.cos(v[2]),np.sin(v[2]);return Polygon([(v[0]+c*i*v[3]/2-s*j*v[4]/2,v[1]+s*i*v[3]/2+c*j*v[4]/2) for i,j in((-1,-1),(1,-1),(1,1),(-1,1))])
    OUT={}
    for n in R1:
        rg=Polygon(R1[n]).buffer(0);r=[v for v in json.load(open(f'{W0}r_{n}.json')) if rg.contains(Point(v[0],v[1]))];P=[poly(v) for v in r];k=[]
        for v,p in zip(r,P):
            a=v[3]*v[4];
            if p.intersects(NO) and p.intersection(NO).area>.2*p.area: continue
            if (HI if n=='st' else Polygon()).intersection(p).area>.15*p.area: continue
            if a<12: continue
            k.append((v,p))
        tr=STRtree([p for _,p in k]);o=[]
        for i,(v,p) in enumerate(k):
            a=v[3]*v[4];q=p.buffer(1.2);nb=sum(low[j].intersects(q) for j in lt.query(q))+sum(j!=i and k[j][1].intersects(q) for j in tr.query(q))
            if a<20 and nb<1: continue # отделна кола или петно трева
            if a<17 and v[6]<1.75: continue
            if a<30 and any(low[j].area>350 and low[j].intersects(q) for j in lt.query(q)): continue # ръб на голям покрив
            col=[int(v[5][i:i+2],16) for i in(1,3,5)];br=sum(col)/3
            if nb<2 and col[0]-col[2]>32 and br<165 and col[0]<col[1]*1.22: continue # суха трева
            o.append(v)
        OUT[n]=o;a=np.array([q[3]*q[4] for q in o]);print(n,len(r),'->',len(o),'от тях >=24:',(a>=24).sum(),'m2',a.sum())

    # ---- къщи (кадастър и големи покриви) и пристройки
    E=json.load(open('data/edu-drop.json'));DR={q['id'] for q in E['dropb']};A=[];S=[];ROOF=[(140,143,144),(138,90,72),(111,115,119),(155,150,137),(119,96,79),(215,215,212)]
    def rgb(h): return [int(h[i:i+2],16) for i in(1,3,5)]
    for n in R1:
        rg=Polygon(R1[n]).buffer(0);D=np.load(f'{W0}p_{n}.npz');P=D['P'];a0,b0=float(D['a']),float(D['b']);m=0
        IM=load(n)[0][::2,::2][:P.shape[0],:P.shape[1]]
        for q in L:
            if not rg.contains(Point(q['x'],q['z'])) or q['c'] in(240,250,340,350,330) or q['a']<16: continue
            if any(f"k{round(q['x']*2)+i}_{round(q['z']*2)+j}" in DR for i in(-1,0,1) for j in(-1,0,1)): continue
            p=Polygon(q['p'][0]).buffer(0)
            if p.intersects(NO) and p.intersection(NO).area>.2*p.area: continue
            k=Image.new('L',(P.shape[1],P.shape[0]));ImageDraw.Draw(k).polygon([((u-a0)*2,(v-b0)*2) for u,v in q['p'][0]],fill=1);k=np.array(k)>0
            if not k.any() or P[k].mean()<.35*255: continue
            c=np.median(IM[k],0);A.append({'x':q['x'],'z':q['z'],'f':q['f'],'c':q['c'] if q['c'] in(100,110,120,190,200,410,420,475) else 100,'q':'#%02x%02x%02x'%tuple(int(v) for v in c),'p':q['p']});m+=1
        h=0
        for v in OUT[n]:
            c=rgb(v[5]);red=c[0]-c[2]>14 and c[0]>c[1]*1.045
            if v[3]*v[4]>=26 and v[4]>=4:
                p=[[round(x,2),round(y,2)] for x,y in list(poly(v).exterior.coords)[:-1]];A.append({'x':v[0],'z':v[1],'f':2 if v[3]*v[4]>=45 and red and (int(v[0]*7+v[1]*13)%10)<4 else 1,'c':100,'q':v[5],'r':(1+(v[3]>v[4]*1.25)) if red else 0,'p':[p]});h+=1
            else: S.append([v[0],v[1],v[2],v[3],v[4],int(np.argmin([sum((x-y)**2 for x,y in zip(c,r)) for r in ROOF]))])
        print(n,'от кадастъра',m,'по покрива',h)
    open('data/mahali-kashti.json','w').write('[\n'+',\n'.join(json.dumps(x,separators=(',',':')) for x in A)+'\n]\n')
    open('data/mahali-pristroyki.json','w').write('[\n'+',\n'.join(json.dumps(x,separators=(',',':')) for x in S)+'\n]\n');print(len(A),len(S))
if __name__ == '__main__': snimka(); pokriv(); podredi(); izberi()
