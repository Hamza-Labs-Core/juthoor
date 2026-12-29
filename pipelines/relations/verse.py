"where verse stands: whole paragraphs and inline spans; also half lines on a line of their own (added to the poetry runs)"
import re,pickle
from poe import *
BADST=re.compile(r'^\s*(?:و|ف)?(?:اي|قال|يقال|قلت|وانشد|انشد|يعني|يريد|اراد|يصف|ويروي|روي|قوله|والجمع|جمع|معناه|هو|هي|وهو|وهي|قيل|كذا|هكذا|الواحده?|البيت|وبعده|قبله|بعده|وقبله|وفي الحديث|تعالي|عز|وجمعه|واحدته|يقول)(?![ء-ي])')
INTR=re.compile(r'(?:قال|قالت|قوله|قول|انشد[ء-ي]*|شعر|رجز|الراجز|الشاعر|بيت|بعده|قبله|ويروي|مثله|قوله)[^.؛:]{0,60}:\s*$')
NM=re.compile(r'(?:الحديث|حديث|المثل|تعالي|الفراء|عز وجل|التنزيل|قوله تعالي|النبي|سبحانه)')
import json
QS=None
def qsk(s): return re.sub('[^ء-ي]','',re.sub('[اٱآأإءؤئىيو\u0640]','',DIA.sub('',s))).replace('ة','ه').replace('ت','ه')
def inq(s):
    global QS
    if QS is None: QS='|'.join(qsk(t) for _,_,t in json.load(open('quran.json')))
    k=qsk(s); return len(k)>=5 and k in QS
def words(s): return re.findall('[ء-ي]+',s)
def short(r,first):
    s=r[7]
    if '...' in r[6] or '…' in r[6] or re.search(r'[:؛﴿«"]|\.\s*\S',s) or BADST.match(s): return False
    w=words(s); n=len(re.sub('[^ء-ي]','',s)); return 2<=len(w)<=9 and 9<=n<=42
def job2(k):
    runs=[];V=[]
    for e,ps in load(k).items():
        n=max(ps)+1; j=0; book=ps[0][2]; whole=set()
        while j<n:
            rec=ps[j]
            m=LIN.match(PM.sub('',rec[6])) if '...' in rec[6] or '…' in rec[6] else None
            if m and good(m[1],m[2]): V.append(dict(e=e,j=j,whole=True,s=(0,len(rec[6])),x=1)); whole.add(j); j+=1; continue
            if j and INTR.search(ps[j-1][7]) and not NM.search(ps[j-1][7][-45:]) and short(rec,True) and not inq(rec[7]) and not (book=='mufradat' and re.search('قوله\s*:\s*$',ps[j-1][7])):
                run=[rec]; i=j+1; L0=len(re.sub('[^ء-ي]','',rec[7]))
                while i<n and i-j<8 and short(ps[i],False) and .6<=len(re.sub('[^ء-ي]','',ps[i][7]))/L0<=1.6 and not ps[i][6].rstrip().endswith(('.',')')) : run.append(ps[i]); i+=1
                T=[PM.sub('',r[6]).strip(' ()،.') for r in run]; Bz=[re.sub('[^ء-ي]','',r[7]) for r in run]
                if len(T)%2==0 and all(Bz[a][-1]!=Bz[a+1][-1] for a in range(0,len(Bz),2)): L=[(T[a],T[a+1]) for a in range(0,len(T),2)]; js=[[run[a][1],run[a+1][1]] for a in range(0,len(T),2)]
                else: L=[(x,'') for x in T]; js=[[r[1]] for r in run]
                intro=ps[j-1]; t=TAIL.search(intro[7][-140:]); z=intro[7]; o=max(z.rfind(c,0,len(z)-3) for c in '.؛')+1; o=max(o,len(z)-130); mm=omap(intro[6]); it=PM.sub('',intro[6][mm[o]:]).strip(); nm=''
                if t:
                    q0=len(z)-min(140,len(z)); nm=PM.sub('',orig(intro[6],mm,q0+t.start('n'),q0+t.end('n'))).strip(' ()[]')
                runs.append(dict(b=book,r=rec[3],e=e,j=j,v=rec[4],p=rec[5],L=L,js=js,kw=t['k'] if t else '',nm=nm,intro=it))
                for r in run: V.append(dict(e=e,j=r[1],whole=True,s=(0,len(r[6])),x=2))
                j=i; continue
            if book=='sihah' and '*' in rec[6]:
                s=rec[7]; mm=omap(rec[6])
                for q in re.finditer(r'(?:^|[:.])\s*([^:*.﴿]{12,70}?)\s*\*\s*([^:*.﴿]{12,70}?)\s*(?:-|$)',s):
                    if good(q[1],q[2]): V.append(dict(e=e,j=j,whole=False,s=(mm[q.start(1)],mm[q.end(2)]),x=3))
            j+=1
    return runs,V
if __name__=='__main__':
    with Pool(4) as p: R=p.map(job2,range(4))
    runs=[x for r in R for x in r[0]]; V=[x for r in R for x in r[1]]
    pickle.dump(runs,open('half.pkl','wb')); pickle.dump(V,open('verse.pkl','wb'))
    print(len(runs),sum(len(r['L']) for r in runs),Counter(v['x'] for v in V)); random.seed(3)
    for r in random.sample(runs,30): print(r['b'],r['r'],'|',DIA.sub('',r['intro'])[-50:],'|',[tuple(DIA.sub('',y) for y in x) for x in r['L']])
