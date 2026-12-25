# Клонки с истински снимани листа (ambientCG LeafSet, CC0) за короните: public/pbr/leaves.webp, 4x2 клетки. Пускане: python -I scripts/leaves.py
import os,math,random;from PIL import Image,ImageDraw,ImageFilter
S='data/raw/leaves/z';C=512;K=2;N=C*K
def sheet(n,cols,rows,mean,turn=0,keep=None):
    c=Image.open(f'{S}{n}/Color.jpg').convert('RGB');o=Image.open(f'{S}{n}/Opacity.jpg').convert('L');W,H=c.size;out=[]
    for j in range(rows):
        for i in range(cols):
            if keep and (j*cols+i) not in keep: continue
            b=(i*W//cols,j*H//rows,(i+1)*W//cols,(j+1)*H//rows);a=o.crop(b);bb=a.point(lambda v:255 if v>60 else 0).getbbox()
            if not bb: continue
            q=c.crop(b).crop(bb);a=a.crop(bb).point(lambda v:0 if v<90 else 255 if v>170 else (v-90)*3)
            if turn: q=q.rotate(turn,expand=True);a=a.rotate(turn,expand=True)
            h=q.resize((1,1),Image.BOX,None).getpixel((0,0));t=Image.composite(q,Image.new('RGB',q.size,h),a).resize((1,1),Image.BOX).getpixel((0,0))
            ch=[p.point(lambda v,m=mean[k]/max(1,t[k]):min(255,int(v*m))) for k,p in enumerate(q.split())];r=Image.merge('RGB',ch);r.putalpha(a);out.append(r)
    return out
def leaf(D,L,x,y,ang,size,li,R):
    s=R.choice(L);w,h=s.size;k=size/h;s=s.resize((max(3,int(w*k*R.uniform(.7,1.08))),max(4,int(size))),Image.LANCZOS);rgb=Image.merge('RGB',[p.point(lambda v:min(255,int(v*li))) for p in s.split()[:3]]);rgb.putalpha(s.split()[3])
    c=Image.new('RGBA',(int(size*2.4),)*2,(0,0,0,0));m=c.size[0]//2;c.paste(rgb,(m-s.size[0]//2,m-s.size[1]));c=c.rotate(-math.degrees(ang),Image.BICUBIC);D.alpha_composite(c,(int(x)-m+N,int(y)-m+N))
def spray(L,seed,size,twigs,step,spread=.95,ln=.4,bark=(70,58,42),droop=0,dens=1,lead=.8):
    R=random.Random(seed);D=Image.new('RGBA',(N*3,N*3),(0,0,0,0));d=ImageDraw.Draw(D);bend=R.uniform(-.16,.16);P=lambda t:(N*(.5+bend*math.sin(t*2.4)),N*(1-t*lead));todo=[];lines=[]
    lines.append(([P(i/20) for i in range(21)],7))
    for i in range(twigs):
        t=.1+.88*(i+.5)/twigs;s=1 if i%2 else -1;a=s*(R.uniform(.55,1.)*spread)*(1.12-t*.55);l=N*ln*(1.1-abs(t-.45)*.9)*R.uniform(.7,1.12);x,y=P(t);pts=[(x,y)];n=max(3,int(l/step))
        for k in range(n):
            a+=R.uniform(-.09,.09)+droop*s;x+=math.sin(a)*step;y-=math.cos(a)*step;pts.append((x,y))
            for q in range(dens): todo.append((x,y,a+R.choice((-1,1))*R.uniform(.25,1.25),size*R.uniform(.72,1.12)))
        todo.append((x,y,a,size));lines.append((pts,3))
        for m in range(1,n,2): # втори ред вейки
            a2=a+R.choice((-1,1))*R.uniform(.5,1.);X,Y=pts[m];p2=[(X,Y)]
            for k in range(R.randint(2,4)): X+=math.sin(a2)*step;Y-=math.cos(a2)*step;p2.append((X,Y));todo.append((X,Y,a2+R.choice((-1,1))*R.uniform(.2,1.2),size*R.uniform(.7,1.05)))
            lines.append((p2,2))
    for i in range(int(18*dens)): t=R.uniform(.12,1);x,y=P(t);todo.append((x,y,R.choice((-1,1))*R.uniform(.3,1.3),size*R.uniform(.7,1)))
    R.shuffle(todo);n=len(todo);cut=n//3
    for i,(x,y,a,z) in enumerate(todo[:cut]): leaf(D,L,x+R.uniform(-9,9),y+R.uniform(-9,9),a,z,R.uniform(.42,.62),R)
    for pts,w in lines: d.line([(x+N,y+N) for x,y in pts],fill=bark+(255,),width=w,joint='curve')
    for i,(x,y,a,z) in enumerate(todo[cut:]): leaf(D,L,x,y,a,z,.66+.32*(i/(n-cut))+R.uniform(-.08,.08),R)
    return D.crop((N,N,2*N,2*N))
def strands(L,seed): # върба: висящи нишки, горният край е закачен
    R=random.Random(seed);D=Image.new('RGBA',(N*3,N*3),(0,0,0,0));d=ImageDraw.Draw(D)
    for s in range(17):
        x=N*(.09+.82*((s*7)%17)/16)+R.uniform(-14,14);y=R.uniform(0,N*.1);e=N*R.uniform(.62,.97);li=.5+.55*s/16;w=R.uniform(-.03,.03);pts=[]
        while y<e: pts.append((x,y));x+=w*20+R.uniform(-2.5,2.5);y+=17
        d.line([(a+N,b+N) for a,b in pts],fill=(96,92,48,255),width=3)
        for i,(a,b) in enumerate(pts): leaf(D,L,a,b,math.pi+(1 if i%2 else -1)*R.uniform(.2,.62),R.uniform(74,108),li*R.uniform(.85,1.12),R)
    return D.crop((N,N,2*N,2*N))
def fir(L,seed,narrow=False):
    R=random.Random(seed);D=Image.new('RGBA',(N*3,N*3),(0,0,0,0));d=ImageDraw.Draw(D);d.line([(N*1.5,N*2),(N*1.5,N*1.16)],fill=(66,50,36,255),width=9);todo=[]
    for i in range(15): t=i/15;s=1 if i%2 else -1;todo.append((N*.5,N*(1-.8*t),s*(R.uniform(.62,.95) if not narrow else R.uniform(.25,.5)),N*(.52-.28*t)*(1 if not narrow else .8),.55+.5*R.random()))
    todo.append((N*.5,N*.3,0,N*.3,1));R.shuffle(todo)
    for x,y,a,z,li in todo: leaf(D,L,x,y,a,z,li,R)
    return D.crop((N,N,2*N,2*N))
if __name__=='__main__':
    maple=sheet('010',2,2,(76,94,42));beech=sheet('024',3,3,(82,104,48),keep=range(6));elm=sheet('014',3,2,(90,110,52));heart=sheet('023',2,3,(88,110,48),turn=90);box=sheet('002',3,2,(74,98,44));firs=sheet('019',1,3,(58,82,54),turn=-90);wil=sheet('013',6,1,(112,126,62),keep=(3,4,1));lan=sheet('022',3,2,(84,106,50),keep=(1,2,4,5))
    G=[spray(maple,3,96,13,50,1.08,.43),spray(maple,8,86,13,46,1.2,.46),spray(beech+heart,5,58,17,30,1.1,.43),spray(elm,12,62,17,31,1.2,.45),fir(firs,4),fir(firs,9,True),strands(wil,6),spray(box+lan[:1],7,74,16,34,1.1,.43)]
    A=Image.new('RGBA',(C*4,C*2))
    for i,g in enumerate(G):
        g=g.resize((C,C),Image.LANCZOS);a=g.split()[3];m=Image.new('L',(C,C),0);m.paste(255,(3,3,C-3,C-1 if i!=6 else C-3)); a=Image.composite(a,Image.new('L',(C,C),0),m)
        # цветът се разлива под прозрачното, за да няма ръб
        acc=g.convert('RGB');cur=g.copy();fill=None
        for r in (2,5,12,30,80):
            b=g.filter(ImageFilter.GaussianBlur(r));pm=Image.merge('RGB',g.split()[:3]);bl=Image.new('RGB',(C,C));bl.paste(pm,mask=a);bl=bl.filter(ImageFilter.GaussianBlur(r));al=a.filter(ImageFilter.GaussianBlur(r));px=bl.load();ap=al.load();o=Image.new('RGBA',(C,C),(0,0,0,0));op=o.load()
            for y in range(C):
                for x in range(C):
                    v=ap[x,y]
                    if v>6: q=px[x,y];op[x,y]=(min(255,q[0]*255//v),min(255,q[1]*255//v),min(255,q[2]*255//v),255)
            fill=o if fill is None else Image.alpha_composite(o,fill)
        base=Image.new('RGBA',(C,C),(80,100,48,255));base=Image.alpha_composite(base,fill).convert('RGB');base.paste(g.convert('RGB'),mask=a.point(lambda v:255 if v>200 else 0));base.putalpha(a);A.paste(base,((i%4)*C,(i//4)*C))
        h=a.histogram();print(i,'cover',round(sum(h[107:])/C/C,2))
    A.save('public/pbr/leaves.webp',quality=84,alpha_quality=90,method=6,exact=True);print(os.path.getsize('public/pbr/leaves.webp'))
