"writes data/: small files by root, one family per tab. pack.py OUT"
import json,re,pickle,sys,os,shutil,gzip
from collections import defaultdict,Counter
from multiprocessing import get_context; Pool=get_context('fork').Pool          # Python 3.14 starts a worker without what this file has read
from lib import DIA,PM
from mgrp import bare,TOK,F,B,LET
from rbuild import waw,L
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../build')); from scripture import Quran,words,note,LEAD,PLACE,CITED
OUT=sys.argv[1] if len(sys.argv)>1 else 'data'; CAP=100_000
SECT={'synonym':('r','المترادفات'),'opposite':('r','ضدّ الكلمة'),'contrary':('r','الأضداد: كلمة واحدة لمعنيين متضادّين'),'shade':('r','الفرق بين المتقاربين'),'form':('r','صيغ من الجذر بمعنى واحد'),
'dialect':('d','لغات القبائل والأقاليم'),'variant':('d','لغات لم تُنسب إلى قبيلة'),
'plural':('s','الجموع'),'verb':('s','تصريف الفعل ومصادره'),'feminine':('s','المؤنّث'),'diminutive':('s','التصغير'),'figure':('s','المجاز'),'proverb':('s','الأمثال'),'origin':('s','المعرّب والدخيل'),'itba':('s','الإتباع'),'place':('s','المواضع والبلدان'),'name':('s','الأعلام والقبائل'),'plant':('s','النبات'),'animal':('s','الحيوان'),'error':('s','ما نُبّه على الخطأ فيه'),'dispute':('s','ما اختلف فيه العلماء')}
SCH='الليث|الاصمعي|الازهري|الجوهري|الفراء|الكسائي|اللحياني|شمر|ثعلب|سيبويه|يعقوب|المبرد|الزجاج|الاخفش|كراع|الخليل|النضر|المفضل|الراغب|الزمخشري|الصاغاني|الصغاني|قطرب|المازني|السيرافي|الفارسي|الهروي|الخطابي|الحربي|القتيبي|الاموي|الاحمر|يونس|الشافعي|مجاهد|قتاده|الحسن|عكرمه|الضحاك|الكلابي|العدبس|الباهلي|الرياشي|السكري|القالي|الهجري'
NAME=r'(?:(?:ابن|ابو|ابي|ابا) (?!ه )[ء-ي]+(?: [اأ]لا?[ء-ي]+ي(?![ء-ي]))?|'+SCH+')'
SRC=re.compile(r'(?:^|(?<![ء-ي]))(?:و?قال(?:ه)?|و?حكاه|و?حكي|و?نقله|و?ذكره|و?انشد|عن|و?زعم|و?رواه) \(?('+NAME+r')(?![ء-ي])')
T2=str.maketrans({'أ':'ا','إ':'ا','آ':'ا','ى':'ي','ة':'ه'})
def srcs(t):
    b=bare(t); z=b.translate(T2); o=[]
    for m in SRC.finditer(z):
        s=b[m.start(1):m.end(1)].strip()
        if s not in o: o.append(s)
    for m in re.finditer(r'^\(?('+NAME+r')(?: عن ('+NAME+'))?[^:،.]{0,18}:',z):
        for g in(1,2):
            if m[g]:
                s=b[m.start(g):m.end(g)]
                if s not in o: o.append(s)
    return [re.sub('^أ?بي |^ابي |^أبي ','أبو ',s) for s in o][:4]
def work(c):
    G=pickle.load(open(f'go/{c}.pkl','rb')); X=pickle.load(open(f'xo/{c}.pkl','rb')); out={}
    for r,(P,EX,GR) in G.items():
        def key(k):
            g=GR[k]; l=P[g['g'][0]]; nb=len({P[i]['pl'][0] for i in g['g']})
            frag=not l['own'] or not (':' in l['t'][:70] or ' أي' in l['t'][:80] or 'أَي' in l['t'][:80])
            return (-nb+(.9 if frag else 0),len(l['t'])>500,g['g'][0])
        od=sorted(range(len(GR)),key=key); new={k:i for i,k in enumerate(od)}
        xs=[x for x in X.get(r,[]) if verse(x,holy)]; inv=defaultdict(list)
        for i,x in enumerate(xs):
            x['g']=[new[g] for g in x.get('g',())]
            if x['g']: inv[x['g'][0]].append(i)
        M=[]
        for i,k in enumerate(od):
            g=GR[k]; l=P[g['g'][0]]; m=dict(h=re.sub(r'\s','',waw(l['h'],r)) if l['h'] else '',t=l['t'],r=[list(P[q]['pl']) for q in g['g']])
            if g['a']: m['a']=[[a[0],a[1]] if len(a)==2 else [a[0],a[1],'h'] for a in g['a']]
            y=[[q,s] for q,e in enumerate(g['g']) for s in srcs(P[e]['t'])]; seen=set(); y=[a for a in y if not (a[1] in seen or seen.add(a[1]))]
            if y: m['y']=y
            if inv.get(i): m['x']=inv[i]
            M.append(m)
        ox=[]
        for x in xs:
            x=dict(x)
            for f in('v','g','by','e'):
                if f in x and not x[f]: x.pop(f)
            ox.append(x)
        out[r]=(M,ox)
    return out
J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':'))
def verse(x,holy):
    "a verse of the Quran that a book prints like a line of poetry or a hadith: the verse itself, in its own place. Where the book says that it is read so, its words stay as another reading. False for what may be a verse or not: it is left for a look (build/scripture.py)"
    if x['k'] not in 'ph': return True
    parts=[x['t']] if isinstance(x['t'],str) else x['t']; t=' ... '.join(parts); d=holy.judge(t,x['k']=='h' or bool(x.get('by') or x.get('bn'))); c=CITED.search(t) if d=='comment' else None
    if c: t=t[:c.start()]; parts=[t]; d='verse' if holy.find(t,2) else d
    if d=='line': return True
    b=x['r'][0]; note(d,{'p':'poetry','h':'hadith'}[x['k']],' ... '.join(parts),B[b[0]],*b[1:3]); at=d=='verse' and holy.find(t,2)
    if not at: return False
    s,a,n,_=at; lead=len(words(PLACE.sub(' ',t)))-len(holy.own(t)); w=[]; off=0
    for h,half in enumerate(parts):
        for m in x.get('w') or []:
            if len(m)==2: m=[0,*m]
            if m[0]==h and len(words(PLACE.sub(' ',half[:m[2]])))>=1: w.append(n+off+len(words(PLACE.sub(' ',half[:m[2]])))-1-lead)
        off+=len(words(PLACE.sub(' ',half)))
    read=[[0,t]] if re.match(r'[^ء-ي]*[وف]?(?:قرئ|قرا|قرأ)',DIA.sub('',t)) else None
    for k in ('t','v','un','bn','by','in','o','e'): x.pop(k,None) if k!='e' else None
    x.update(k='q',s=s,a=a,w=sorted({i for i in w if i>0}),**({'v':read} if read else {})); return True
def saying(x,holy):
    d=holy.judge(x.get('to') or x['t'],True); b=x['r'][0]; d=='line' or note(d,'proverb',x.get('to') or x['t'],B[b[0]],*b[1:3]); return d=='line'
def shards(fam,recs):
    "recs: sorted [(key, json)]"
    d=f'{OUT}/{fam}'; os.makedirs(d,exist_ok=True); first=[];buf=[];n=0;size=0
    def flush():
        nonlocal buf,size,n
        if not buf: return
        open(f'{d}/{n:04d}.json','w').write('{\n'+',\n'.join(J(k)+':'+v for k,v in buf)+'\n}\n'); first.append(buf[0][0]); n+=1; buf=[]; size=0
    for k,v in recs:
        b=len(v.encode())
        if buf and size+b>CAP: flush()
        buf.append((k,v)); size+=b
    flush(); return first
def split(r,items,name,extra=None):
    parts=[];cur=[];size=0;i0=0
    for i,m in enumerate(items):
        b=len(J(m).encode())
        if cur and size+b>CAP: parts.append((i0,cur)); cur=[];size=0;i0=i
        cur.append(m);size+=b
    parts.append((i0,cur))
    return [(r if q==0 else f'{r}#{q+1:02d}',a,p) for q,(a,p) in enumerate(parts)]
if __name__=='__main__':
    V=defaultdict(list); [V[a].append(t) for a,b,t in json.load(open('quran.json'))]; holy=Quran.of([V[a] for a in sorted(V)])
    with Pool(4) as p: A={k:v for d in p.imap_unordered(work,range(32)) for k,v in d.items()}
    rel=pickle.load(open('rel.pkl','rb')); kind=pickle.load(open('kind.pkl','rb')); Q={f'{a}:{b}':t for a,b,t in json.load(open('quran.json'))}; qi=json.load(open('qidx.json'))
    st=Counter(); rec={k:[] for k in 'mxrds'}; has_all=Counter()
    for r in sorted(A):
        M,X=A[r]
        for x in X:
            if x['k']=='q': x['t']=Q[f"{x['s']}:{x['a']}"]
        S={**rel.get(r,{}),**kind.get(r,{})}
        if S.get('proverb'): S['proverb']=[x for x in S['proverb'] if saying(x,holy)]
        has=Counter(x['k'] for x in X); has={k:has[k] for k in 'qph' if has[k]}
        if r in qi: has['quran']=len({(s,v) for l in qi[r].values() for s,v,_ in l})
        for s in SECT:
            if S.get(s): has[s]=len(S[s])
        has_all.update(k for k in has)
        mp=split(r,M,'m'); xp=split(r,X,'x') if X else []
        head={'has':has,**({'parts':{**({'m':[a for _,a,_ in mp]} if len(mp)>1 else {}),**({'x':[a for _,a,_ in xp]} if len(xp)>1 else {})}} if len(mp)>1 or len(xp)>1 else {}),'n':len(M)}
        for q,(k,i0,l) in enumerate(mp): rec['m'].append((k,J({**(head if q==0 else {}),'m':l})))
        for q,(k,i0,l) in enumerate(xp): rec['x'].append((k,J(l)))
        for t in 'rds':
            o={s:S[s] for s in SECT if SECT[s][0]==t and S.get(s)}
            if o: rec[t].append((r,J(o)))
    for t in list(rec)+['quran']:
        if os.path.isdir(f'{OUT}/{t}'): shutil.rmtree(f'{OUT}/{t}')
    man={'v':1,'books':B,'files':{t:shards(t,rec[t]) for t in rec},'sections':{s:{'tab':t,'title':n} for s,(t,n) in SECT.items()}}
    # quran
    os.makedirs(f'{OUT}/quran/text',exist_ok=True); by=defaultdict(list)
    for a,b,t in json.load(open('quran.json')): by[a].append(t)
    for a,l in by.items(): open(f'{OUT}/quran/text/{a:03d}.json','w').write('[\n'+',\n'.join(J(t) for t in l)+'\n]\n')
    qr=[]
    for r in sorted(qi):
        o=[]
        for lem,l in qi[r].items():
            v={}
            for s,a,w in l: v.setdefault((s,a),[]).append(w)
            o.append([lem,[[s,a,w] for (s,a),w in sorted(v.items())]])
        qr.append((r,J(o)))
    man['files']['quran/roots']=shards('quran/roots',qr); man['roots']=len(A)
    json.dump({'has':has_all,'n':{t:sum(len((rel.get(r,{})|kind.get(r,{})).get(t,())) for r in A) for t in SECT}},open('packstat.json','w'),ensure_ascii=False)
    open(f'{OUT}/manifest.json','w').write(J(man)); print({t:len(f) for t,f in man['files'].items()},os.path.getsize(f'{OUT}/manifest.json'))
    print(has_all)
