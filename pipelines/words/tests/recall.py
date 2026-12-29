"""Against the relations data: headwords, plurals, verb forms, places found by other code on the same books."""
import json,glob,sys,collections,random,re
import os; HERE=os.path.dirname(os.path.dirname(os.path.abspath(__file__))); sys.path.insert(0,HERE); DATA=os.environ['DATA']; WORDS=os.environ['WORDS']
from extract import *
W={}
for l in open(WORDS):
    r=json.loads(l); d=collections.defaultdict(list)
    for w in r['words']: d[skeleton(parse(w['w']))].append(w)
    W[r['root']]=d
D=DATA+'/relations/'
tot=collections.Counter(); hit=collections.Counter(); miss=collections.defaultdict(list)
print(json.dumps(json.load(open(sorted(glob.glob(D+'s/*'))[50])),ensure_ascii=False)[:1500]) if len(sys.argv)>1 else 0
S={(int(k[0]),k[2:]):v for k,v in json.load(open(HERE+'/shapes.json')).items()}
rd=Reader(S)
def test(root,h,kind):
    root=root.split('#')[0]; h=h.strip(' :،.()')
    ls=parse(h)
    if not ls or not carries(ls,root): return
    d=W.get(root,{}); tot[kind]+=1; near=False
    for r in rd.read(h,root):
        c=third(r,root) if r['k']=='v' else [(r['ls'],0)]
        cc=list(c)
        if r['k']=='n':
            b=bare(r['ls'])
            for e,put in NOUNEND:
                if b.endswith(e) and len(b)-len(e)>=2:
                    t=cp(r['ls'][:-len(e)]); t[-1][2]=''
                    if put: t.append(['ة','',''])
                    cc.append((t,0))
        for t,_ in cc:
            s=skeleton(t); ks={s,s[:-1]+'ى',s[:-1]+'ا'}
            for x in ks:
                if x in d:
                    near=True
                    if any(agree(marks(t),marks(parse(w['w']))) for w in d[x]): hit[kind]+=1; return
    if not kind or any(r['k']=='p' for r in rd.read(h,root)[:1]): tot[kind]-=1; tot['present']+=1; return
    miss[kind].append((root,h,near))
for f in glob.glob(D+'m/*.json')[::4]:
    for k,v in json.load(open(f)).items():
        for m in v['m']:
            if m['h'] and len(m['h'].split())==1: test(k,m['h'],'head')
for f in glob.glob(D+'s/*.json'):
    for k,v in json.load(open(f)).items():
        for kind,items in (v.items() if isinstance(v,dict) else []):
            for it in items if isinstance(items,list) else []:
                if isinstance(it,dict):
                    if isinstance(it.get('w'),str) and len(it['w'].split())==1: test(k,it['w'],kind)
                    for x in ([it.get('to')] if isinstance(it.get('to'),str) else it.get('to') or []):
                        if isinstance(x,str) and len(x.split())==1: test(k,x,kind)
for k in tot: print(k,tot[k],round(hit[k]/tot[k],4)); random.seed(2); print('   ',' '.join(f'{h}/{r}{"~" if b else ""}' for r,h,b in random.sample(miss[k],min(45,len(miss[k])))))
