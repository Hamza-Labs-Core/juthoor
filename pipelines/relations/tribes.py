"data/tribes: the index by tribe and region, and the named features with the books' own words"
import json,pickle,re,sys,os
from collections import defaultdict,Counter
from lib import DIA,PM,omap
from mgrp import B,LET,bare,TOK
from rbuild import Pl
OUT=sys.argv[1]; J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
E=json.load(open('E.json')); K=pickle.load(open('kind.pkl','rb')); R=defaultdict(list)
for i,e in enumerate(E): R[e[0]].append(i)
PL=Pl(E,R)
idx=defaultdict(lambda:[None,[]])
for r in sorted(K):
    for i,it in enumerate(K[r].get('dialect',())):
        for n,k in it['by']:
            idx[n][0]=k; idx[n][1].append([r,i])
T=[dict(name=n,kind='tribe' if k=='t' else 'region',n=len(l),items=l) for n,(k,l) in idx.items()]; T.sort(key=lambda x:-x['n'])
F=[('العنعنة',['تميم'],[(48157,29,'عنعنة تميم'),(48156,80,'عنعنة تميم'),(48146,7,'من ترك عنعنة')]),
('الكشكشة',['ربيعة','أسد','تميم'],[(59484,11,'الكشكشة لغة'),(59488,14,'الكشكشة'),(59485,0,'كشكشة بني'),(59536,0,'تياسروا')]),
('الكسكسة',['هوازن','بكر بن وائل','تميم'],[(59334,11,'كسكسة'),(59338,6,'كسكسة'),(59340,24,'الكسكسة لغة'),(59382,0,'تياسروا')]),
('العجعجة',['قضاعة'],[(44537,2,'العجعجة في'),(44545,27,'العجعجة في'),(44548,37,'العجعجة')]),
('التلتلة',['بهراء'],[(7712,16,'تلتلة'),(7720,10,'تلتلة'),(7721,16,'تلتلة بهراء')]),
('القُطعة',['طيئ'],[(56025,11,'القطعة في'),(56026,104,'القطعة في')]),
('الطمطمانية',['حمير'],[(43145,20,'طمطمانية'),(43146,38,'طمطمانية'),(43100,1,'ليس فيهم')]),
('الغمغمة',['قضاعة'],[(50234,0,'ليس فيهم')]),
('الفحفحة',['هذيل'],[(51180,7,'فحفحة')]),
('الإنطاء',['أهل اليمن'],[(69684,1,'الانطاء'),(69692,0,'انطيته')]),
('العجرفية',['ضبة'],[(44541,159,'عجرفية'),(44581,2,'عجرفية ضبة')]),
('اللخلخانية',['أهل العراق'],[(61874,0,'قال: اي'),(61824,0,'اللخلخانية'),(61831,9,'اللخلخانية: العجمة')])]
NR=str.maketrans({'أ':'ا','إ':'ا','آ':'ا','ى':'ي','ئ':'ي'})
out=[];bad=[]
for n,tb,ps in F:
    q=[]
    for e,j,st in ps:
        t=E[e][6][j]; b=bare(t).translate(NR); om=omap(t); a=b.find(st.translate(NR))
        if a<0: bad.append((n,e,j,b[:200])); continue
        z=len(b)
        for m in re.finditer(r'[.؛](?=\s|$)',b[a:]):
            if m.start()>18: z=a+m.end(); break
        if z-a>330: z=b.rfind(' ',a,a+330)
        x=t[om[a]:om[z]]; x=re.sub(r'\s+',' ',PM.sub('',x)).strip(' ،؛')
        q.append(dict(t=x,r=[PL.at(e,j,om[a],om[z])],root=E[e][0]))
    out.append(dict(name=n,by=tb,q=q))
os.makedirs(OUT+'/tribes',exist_ok=True)
open(OUT+'/tribes/index.json','w').write('[\n'+',\n'.join(map(J,T))+'\n]\n'); open(OUT+'/tribes/features.json','w').write('[\n'+',\n'.join(map(J,out))+'\n]\n')
print(len(T),bad)
for f in out:
    print('■',f['name'],f['by'])
    for q in f['q']: print('   ',B[q['r'][0][0]],q['r'][0][1:3],q['t'])
