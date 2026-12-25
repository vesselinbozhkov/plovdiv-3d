# Независима проверка на ширините: data/street-check-new.json срещу обучаващите мерки, по номер на улица и по разстояние
import json,numpy as np,statistics as st
A=json.load(open('data/raw/gov/axes.json'))
P=[np.array(a['s'],float)[:,:2] for a in A]
T=[m for f in ('manual-tune','manual-check','manual-3','manual-4','test') for m in json.load(open(f'data/street-{f}.json'))]
tk={(m[0],m[1]) for m in T};ti={m[0] for m in T}
def dist(p,c):
  a,b=c[:-1],c[1:];d=b-a;t=np.clip(((p-a)*d).sum(1)/np.maximum((d*d).sum(1),1e-9),0,1);return float(np.hypot(*(a+d*t[:,None]-p).T).min())
tr=[P[i] for i,a in enumerate(A) if (a['id'],a['k']) in tk]
D=json.load(open('data/street-check-new.json',encoding='utf8'));g={'същото парче':[],'същата улица, друго парче':[],'изцяло нова':[]}
for o in D['измерени']:
  p=np.array([o['x'],o['z']]);d=[dist(p,c) for c in P];i=int(np.argmin(d));a=A[i];o['id'],o['part'],o['near']=a['id'],a['k'],round(min(dist(p,c) for c in tr))
  c='същото парче' if (a['id'],a['k']) in tk else 'същата улица, друго парче' if a['id'] in ti else 'изцяло нова'
  o['clean']=c=='изцяло нова' and o['near']>=60;g[c].append(o)
  if d[i]>6:print('далеч от ос',o['x'],o['z'],round(d[i],1))
print('мерки за обучение',len(T),'намерени оси',len(tr))
for c,q in g.items():print(c,len(q),'%.2f м'%st.mean(abs(o['err']) for o in q) if q else '')
q=[abs(o['err']) for o in D['измерени'] if o['clean']];print('ЧИСТИ (нова улица, над 60 м от обучаваща мярка):',len(q),'средна %.2f медиана %.2f макс %.2f'%(st.mean(q),st.median(q),max(q)))
se=st.stdev(q)/len(q)**.5;print('95%% граници на средната: %.2f – %.2f'%(st.mean(q)-1.96*se,st.mean(q)+1.96*se))
json.dump(D,open('data/street-check-new.json','w',encoding='utf8',newline='\n'),ensure_ascii=False,indent=1)
