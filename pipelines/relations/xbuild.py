"examples of a root: Quran, poetry, hadith, each once with all its books, its wordings and the explanation the books give"
import json,re,pickle,sys,os
from collections import defaultdict,Counter
from multiprocessing import get_context; Pool=get_context('fork').Pool          # Python 3.14 starts a worker without what this file has read
from lib import DIA,PM,H,derived,omap
from mgrp import vconf,B,BN,LET,TOK,bare,stem,F
NL=re.compile('[^\u0621-\u063a\u0641-\u064a]')
def L(s): return NL.sub('',DIA.sub('',s))
def clean(s): return re.sub(r'\s+',' ',PM.sub('',s)).strip(' ،')
def sk(s): return re.sub('[اويءآأإؤئىةه]','',L(s))
def toks(s): return [stem(w) for w in TOK.findall(bare(s))]
FW={x.translate(F) for x in 'من عن ان أن إن انه هل كان كانت كما الا إلا ما لا لم لو قد هو هي هم ثم او أو اي أي على الى في منه منها عنه له لها به بها ذا ذو انا اذا إذا'.split()}
def marks(s,root): return [[w.start(),w.end()] for w in re.finditer(r'[\u0621-\u063a\u0640-\u0652\u0670\u0671]+',s) if derived(w[0],root) and re.sub('^[وف](?=..)','',bare(w[0]).translate(F)) not in FW]
CUE=re.compile(r'(?:قرئ|قرىء|قرئت|وقرا[ء-ي]*|قرا|قراءه|قراءة|القراءه|القراءة)(?![ء-ي])[^.؛﴿﴾]{0,60}$')
def sq(w): return re.sub('^[وف](?=..)','',re.sub('[اٱوي]','',re.sub('[^\u0621-\u063a\u0641-\u064a]','',DIA.sub('',w)).translate(F)))
def uv(w): return re.sub('[\u06d6-\u06ed\u0653\u0654\u0655]','',w).replace('ٱ','ا')
def work(c):
    roots,E=pickle.load(open(f'ge/{c}.pkl','rb')); G=pickle.load(open(f'go/{c}.pkl','rb')); Q,V,HD=pickle.load(open(f'gx/ex{c}.pkl','rb')); out={}; st=Counter()
    QT={f'{a}:{b}':t for a,b,t in json.load(open('quran.json'))}
    for r in roots:
        P,EX,GR=G[r]; gi={i:k for k,g in enumerate(GR) for i in g['g']}
        n={};cnt=Counter()
        for ei in roots[r]: n[ei]=cnt[E[ei][1]]; cnt[E[ei][1]]+=1
        by=defaultdict(list)
        for i,p in enumerate(P): by[p['ei']].append((p['pl'][4],p['pl'][5],i))
        for l in by.values(): l.sort()
        LT={}
        def let(ei,j):
            if (ei,j) not in LT: LT[ei,j]=L(E[ei][6][j])
            return LT[ei,j]
        def page(ei,j,f):
            e=E[ei]; v,p=e[3],e[4]
            for jj in range(j): 
                for m in PM.finditer(e[6][jj]): v,p=int(m[1]),int(m[2])
            for m in PM.finditer(e[6][j]):
                if len(L(e[6][j][:m.start()]))<=f: v,p=int(m[1]),int(m[2])
            return v,p
        def place(ei,j,txt,j2=None,t2=None,hint=0):
            s=let(ei,j); k=L(txt); f=s.find(k,hint)
            if f<0: f=s.find(k)
            if f<0: return None
            t=f+len(k); v,p=page(ei,j,f); pl=[E[ei][1],v,p,n[ei],j,f,t]
            if j2 is not None: pl[6]=t2; pl.append(j2)
            return pl
        def under(pl,ei):
            b=None
            for j,f,i in by[ei]:
                if (j,f)<=(pl[4],pl[5]): b=i
                else: break
            return gi.get(b)
        items=[]
        # quran
        D={}
        for q in Q.get(r,()):
            pl=place(q['e'],q['j'],q['x'])
            if not pl: st['qmiss']+=1; continue
            around=bare(E[q['e']][6][q['j']]); om=None
            t0=E[q['e']][6][q['j']]; zb=bare(t0[max(0,q['s'][0]-110):q['s'][0]]); rd=bool(CUE.search(zb))
            for s,a,ws in q['vs']:
                it=D.setdefault((s,a),dict(k='q',s=s,a=a,w=set(),r=[],pe=[],v=[]))
                it['w']|=set(ws); 
                if pl not in it['r']: it['r'].append(pl); it['pe'].append(q['e'])
                if rd:
                    vw=[w for w in QT[f'{s}:{a}'].split() if TOK.search(w)]; qw=[(sq(w),w) for w in re.findall('[\u0621-\u063a\u0640-\u0655\u0670\u0671]+',q['x']) if derived(w,r)]
                    mine=[(sq(vw[i-1]),vw[i-1]) for i in ws if i<=len(vw)]
                    if qw and mine and not any('\u0654' in z for _,z in mine):
                        x,w=qw[0]
                        if all(x!=y or vconf(w,uv(z)) for y,z in mine) and not any(x==y and not vconf(w,uv(z)) for y,z in mine): it['v'].append([len(it['r'])-1,clean(q['x'])])
        for k in sorted(D): it=D[k]; it['w']=sorted(it['w']); items.append(it)
        # poetry
        idx={};PO=[]; tk=defaultdict(list)
        for run in V.get(r,()):
            M=[(i,marks(clean(a),r),marks(clean(b),r)) for i,(a,b) in enumerate(run['L'])]
            keep=[x for x in M if x[1] or x[2]] or M[:1]
            for i,ma,mb in keep:
                a,b=(clean(x).strip(' ()') for x in run['L'][i])
                ma,mb=marks(a,r),marks(b,r)
                js=run['js'][i] if run['js'] else [run['j']+i] if run['b']!='sihah' or '...' in E[run['e']][6][min(run['j']+i,len(E[run['e']][6])-1)] else [run['j']]
                if js[0]>=len(E[run['e']][6]): st['pmiss']+=1; continue
                pl=place(run['e'],js[0],a+(b if len(js)==1 else ''),*( (js[1],len(let(run['e'],js[1]))) if len(js)>1 else ()))
                if not pl: st['pmiss']+=1; continue
                ka,kb=sk(a),sk(b); ta=toks(a+' '+b); g=None
                for k in (ka,kb):
                    if len(k)>6 and k in idx: g=idx[k]; break
                if g is None and len(ta)>=4:
                    c2=Counter(q for w in set(ta) for q in tk[w])
                    for q,m in c2.most_common(3):
                        o=PO[q]; ln=min(len(set(ta)),len(o['T'])); 
                        if m>=4 and m/ln>=.7: g=o; break
                if g is None:
                    g=dict(k='p',L=[],r=[],pe=[],by=[],T=set(ta)); q=len(PO); PO.append(g)
                    for w in set(ta): tk[w].append(q)
                for k in (ka,kb):
                    if len(k)>6: idx.setdefault(k,g)
                if pl in g['r']: continue
                g['r'].append(pl); g['pe'].append(run['e']); g['L'].append((a,b,ma,mb)); 
                if run['poet']: g['by'].append((run['poet'],len(g['r'])-1))
        PR={'sihah':-1}
        for g in PO:
            full=[q for q,x in enumerate(g['L']) if x[0] and x[1]] or range(len(g['L']))
            q=max(full,key=lambda q:(len(re.findall('[\u064b-\u0652]',g['L'][q][0]+g['L'][q][1]))/max(1,len(L(g['L'][q][0]+g['L'][q][1]))),-q))
            a,b,ma,mb=g['L'][q]; order=[q]+[x for x in range(len(g['r'])) if x!=q]; pos={o:i for i,o in enumerate(order)}
            A,Bk=re.sub('[اآأإٱءؤئى]','',L(a)).replace('ة','ه'),re.sub('[اآأإٱءؤئى]','',L(b)).replace('ة','ه'); v=[]
            for o in order[1:]:
                x=g['L'][o]; A2,B2=[re.sub('[اآأإٱءؤئى]','',L(y)).replace('ة','ه') for y in x[:2]]
                if x[1]=='' :
                    if A2 in (A,Bk): continue
                elif A2==A and B2==Bk: continue
                vv=[x[0],x[1]] if x[1] else [x[0]]
                for e in v:
                    if [L(z) for z in e[1]]==[L(z) for z in vv]: e[2].append(pos[o]); break
                else: v.append([pos[o],vv,[pos[o]]])
            nm=[]
            for p,o in sorted(g['by'],key=lambda x:-len(x[0])):
                t=set(re.sub('[أإآ]','ا',p).split())-{'بن','ابن'}
                for e in nm:
                    if t<=e[2] or (len(t)==1 and next(iter(t)) in e[2]): e[1].append(pos[o]); break
                else: nm.append([p,[pos[o]],t])
            nm=[[p,sorted(q)] for p,q,_ in nm]
            items.append(dict(k='p',t=[a,b] if b else [a],w=[[0,*m] for m in ma]+[[1,*m] for m in mb],by=nm,r=[g['r'][o] for o in order],pe=[g['pe'][o] for o in order],v=[[e[2] if len(e[2])>1 else e[2][0],e[1]] for e in v]))
        # hadith
        HG=[];tri=defaultdict(list)
        for h in HD.get(r,()):
            x=clean(h['x'])
            if x.count('(')!=x.count(')'): x=clean(re.sub(r'[()]','',x))
            m=marks(x,r)
            if not m or re.match('(?:معنى|معنا|نقيض|جمع|ضد)',L(x)): continue
            ei,j=h['e'],h['j']; pl=place(ei,j,h['x'])
            if not pl and j+1<len(E[ei][6]):  # runs over two paragraphs
                pl=place(ei,j+1,h['x'])
                if not pl:
                    s=let(ei,j)+let(ei,j+1); f=s.find(L(h['x']))
                    if f>=0 and f<len(let(ei,j)): v,p=page(ei,j,f); pl=[E[ei][1],v,p,n[ei],j,f,f+len(L(h['x']))-len(let(ei,j)),j+1]
            if not pl: st['hmiss']+=1; continue
            w=[re.sub('[اويء]','',z.translate(H)) for z in TOK.findall(bare(x))]; T={tuple(w[i:i+3]) for i in range(len(w)-2)} or {tuple(w)}
            g=None
            for t in T:
                if tri[t]: g=HG[tri[t][0]]; break
            if g is None: g=dict(L=[],r=[],pe=[]); HG.append(g)
            for t in T:
                if not tri[t]: tri[t].append(next(i for i,y in enumerate(HG) if y is g))
            if pl in g['r']: continue
            g['r'].append(pl); g['pe'].append(ei); g['L'].append((x,m,clean(h['intro']),h['t'],w))
        for g in HG:
            q=max(range(len(g['L'])),key=lambda q:(g['L'][q][3]=='quoted',min(len(g['L'][q][4]),25),B[g['r'][q][0]]=='nihaya',-q)); order=[q]+[x for x in range(len(g['r'])) if x!=q]; pos={o:i for i,o in enumerate(order)}
            x,m,intro,t,w=g['L'][q]; v=[]; W=set(w)
            for o in order[1:]:
                y=g['L'][o]; d=[z for z in y[4] if z not in W]
                if len(d)>=1 and len(d)/len(y[4])>.0 and L(y[0]) not in L(x) and L(x) not in L(y[0]):
                    if any(L(e[1])==L(y[0]) for e in v): continue
                    v.append([pos[o],y[0]])
            it=dict(k='h',**{'in':intro},t=x,w=m,r=[g['r'][o] for o in order],pe=[g['pe'][o] for o in order],v=v)
            if all(y[3]=='open' for y in g['L']): it['o']=1
            items.append(it)
        # explanations and meaning links
        pos=defaultdict(list)
        for i,it in enumerate(items):
            for q,(pl,ei) in enumerate(zip(it['r'],it['pe'])):
                pos[ei].append(((pl[7] if len(pl)>7 else pl[4]),pl[6],i,q))
            gs=Counter(g for pl,ei in zip(it['r'],it['pe']) for g in [under(pl,ei)] if g is not None); it['g']=[g for g,_ in gs.most_common(3)]
        for l in pos.values(): l.sort()
        for x in EX:
            if x[0]!='c': continue
            _,ei,j,nn,b,f,t,prev,txt=x; best=None
            for p in pos[ei]:
                if p[:2]<=(j,f+2): best=p
                else: break
            if best is None or j-best[0]>2: st['cfree']+=1; out.setdefault(('free',r),[]).append((x,)); continue
            it=items[best[2]]; T={w for w in toks(txt) if len(w)>1}; v,p=page(ei,j,f)
            for e in it.setdefault('e',[]):
                if len(T&e['T'])>=.7*min(len(T),len(e['T'])) and len(T)<=1.6*len(e['T']): e['r'].append([b,v,p,nn,j,f,t]); break
            else: it['e'].append(dict(t=txt,T=T,r=[[b,v,p,nn,j,f,t]]))
        for it in items:
            it.pop('pe')
            for e in it.get('e',()): e.pop('T')
        out[r]=items; st['items']+=len(items); st.update(it['k'] for it in items); st['places']+=sum(len(it['r']) for it in items); st['expl']+=sum(len(it.get('e',())) for it in items)
    pickle.dump(out,open(f'xo/{c}.pkl','wb')); return st
if __name__=='__main__':
    os.makedirs('xo',exist_ok=True); of=json.load(open('of.json')); X=[[defaultdict(list) for _ in range(3)] for _ in range(32)]
    for i,f in enumerate(('quran2.pkl','poe3.pkl','had.pkl')):
        for q in pickle.load(open(f,'rb')): X[of[q['r']] if q['r'] in of else of[str(q['e'])]][i][q['r']].append(q)
    for c in range(32): pickle.dump(tuple(dict(x) for x in X[c]),open(f'gx/ex{c}.pkl','wb'))
    s=Counter()
    with Pool(4) as p:
        for x in p.imap_unordered(work,range(32)): s+=x
    print(s)
