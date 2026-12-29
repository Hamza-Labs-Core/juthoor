"synonyms, opposites, addad and the rest: each said once, with all its books"
import json,re,pickle,sys,os
from collections import defaultdict,Counter
from multiprocessing import Pool
from lib import DIA,PM,H,derived,omap
from mgrp import B,BN,LET,TOK,bare,stem,F,vconf,vfull
NL=re.compile('[^\u0621-\u063a\u0641-\u064a]'); ROOTS=set()
def L(s): return NL.sub('',DIA.sub('',s))
def nw(w):
    w=L(w).translate(F)
    if len(w)>4 and w.startswith(('وال','فال')): w=w[1:]
    w=re.sub('^ال(?=..)','',w); return re.sub('(?<=..)ا$','',w)
def show(w):
    w=re.sub(r'\s+',' ',PM.sub('',w)).strip(' ،:.()[]«»"'); 
    return w
def waw(w,root):
    b=L(w)
    return re.sub('^[وف][\u064b-\u0652]*','',w) if len(b)>3 and b[0] in 'وف' and root[0]!=b[0] else w
def norm_root(x):
    if not x: return ''
    x=x.translate(H)
    for y in (x,re.sub('ا','ء',x),re.sub('و$','ي',x),re.sub('ا$','ي',x)):
        if y in ROOTS: return y
    return ''
def addfix(x):
    "head of a both-ways word: nearest clear word of the root; None when it cannot be told"
    from mgrp import STOP
    q=x['q']; r=x['r']; b=bare(q); m=None
    for m in re.finditer(r'(?<![ء-ي])(?:ضد[هاا]?|[اأ]?لا?ل?[اأ]?ضداد|الأضداد|الاضداد)(?![ء-ي])',b): 
        break
    if not m: return x if L(x['w']).translate(F) not in STOP else None
    if re.match(r'\s*:',b[m.end():]): return None
    if re.search('(?:ليس|ليست|لا|وليس) (?:هو )?من ال[أاإ]ضداد|توهم|وليس (?:هذا )?ب?ضد',b): return None
    if m[0].startswith('ضد') and re.match(' ال',b[m.end():]) and not re.search('الأضداد|الاضداد',b): return None
    pre=b[:m.start()]; om=omap(q); wl=L(x['w']); W=[(z.start(),z.end(),z[0]) for z in TOK.finditer(pre)]
    wi=max([k for k,z in enumerate(W) if z[2]==wl or z[2].lstrip('وف')==wl.lstrip('وف')],default=None)
    if wi is None: 
        return None
    ws=W[wi][0]
    if W[wi][2][0]=='ك' and r[0]!='ك' : return None
    f0=W[0]; c0=pre.find(':')
    if len(f0[2])>2 and derived(f0[2],r) and f0[2].translate(F) not in STOP and 0<c0<=45 and '.' not in pre[:c0] and ws!=f0[0] and not any(z[0]>c0 and pre[z[1]:z[1]+2].strip()==':' for z in W): return {**x,'w':q[om[f0[0]]:om[f0[1]]]}
    if ws and pre[max(0,ws-1)]=='ك': return None
    mid=pre[W[wi][1]:]
    if len(TOK.findall(mid))<1 and ws>=max(pre.rfind('.'),pre.rfind('؛')) and re.match(r'\s*:',mid): return None
    if re.search(r'(?:^|[ .،؛])و?ك(?!ل |ان|ذ|ما )[ء-ي]+[^:.]{0,25}:',mid): return None
    k=max(pre.rfind('.'),pre.rfind('؛'))
    if ws<k or wl.translate(F) in STOP:
        c=[z for z in W if z[0]>k and len(z[2])>2 and derived(z[2],r) and z[2].translate(F) not in STOP]
        if c: x={**x,'w':q[om[c[0][0]]:om[c[0][1]]]}
        elif wl.translate(F) in STOP: return None
    return x
def toroot(w,xr):
    b=re.sub('^ال(?=..)','',re.sub('(?<=...)ا$','',L(w))).translate(H); z=norm_root(xr)
    return b if z and len(b)==3 and 'ا' not in b and b[0] in 'لكبوف' and b[0] not in z and b in ROOTS else z
def init(r): global ROOTS; ROOTS=r
class Pl:
    def __init__(s,E,roots):
        s.E=E; s.n={}; s.c={}
        for r,l in roots.items():
            c=Counter()
            for ei in l: s.n[ei]=c[E[ei][1]]; c[E[ei][1]]+=1
    def at(s,ei,j,a,z):
        e=s.E[ei]; t=e[6][j]; v,p=e[3],e[4]
        for jj in range(j):
            for m in PM.finditer(e[6][jj]): v,p=int(m[1]),int(m[2])
        for m in PM.finditer(t,0,a+1): v,p=int(m[1]),int(m[2])
        k=(ei,j)
        if k not in s.c:
            q=[0]
            for ch in DIA_(t): q.append(q[-1]+(1 if ch else 0))
            s.c[k]=q
        q=s.c[k]; return [e[1],v,p,s.n[ei],j,q[a],q[min(z,len(t))]]
def DIA_(t):
    o=[bool(LET.match(ch)) for ch in t]
    return o
def line_at(PL,x):
    "place of the whole line that is shown, not only of the words that matched"
    e=PL.E[x['e']]; j=x['j']; pl=PL.at(x['e'],j,*x['s']); 
    if not hasattr(PL,'lt'): PL.lt={}
    s=PL.lt.setdefault((x['e'],j),L(e[6][j])); k=L(cut(x['q'])); f=s.rfind(k,0,pl[5]+len(k))
    if f<0: f=s.find(k)
    if f<0: return pl
    v,p=e[3],e[4]
    for jj in range(j+1):
        for m in PM.finditer(e[6][jj]):
            if jj==j and len(L(e[6][j][:m.start()]))>f: break
            v,p=int(m[1]),int(m[2])
    return [e[1],v,p,PL.n[x['e']],j,f,f+len(k)]
DROPX=set('صاحبه شيء شي ذلك الاول الثاني غيره هذا نفسه بعضها كله واحد فيه الاخر الشيء افراد'.split())
def bad(x): 
    b=DIA.sub('',x).strip(); return len(L(x))<2 or bare(b).translate(F) in {d.translate(F) for d in DROPX}
def under(P,by,gi,ei,j,f,t):
    b=None
    for jj,ff,i in by.get(ei,()):
        if (jj,ff)<=(j,f+1): b=i
        else: break
    return gi.get(b)
def lead(ls):
    "clearest line: fuller vowels, moderate length, starts with the word"
    def q(x): 
        n=len(x['q']); return min(vfull(x['q']),.9)*2-(0 if 12<=n<=160 else 1 if n<320 else 2.2)
    return max(range(len(ls)),key=lambda i:(round(q(ls[i]),1),-ls[i]['pl'][0]))
def merge(ls,**kw):
    i=lead(ls); o=[i]+[x for x in range(len(ls)) if x!=i]; seen=[];
    for x in o:
        if ls[x]['pl'][:5]+ls[x]['pl'][5:7] not in seen: seen.append(ls[x]['pl'])
    gs=Counter(l['g'] for l in ls if l.get('g') is not None)
    return dict(t=ls[i]['q'],r=seen,**kw,**({'g':[g for g,_ in gs.most_common(3)]} if gs else {}))
def cut(q): return re.sub(r'\s+',' ',PM.sub('',q)).strip(' ،')
def work(c):
    roots,E=pickle.load(open(f'ge/{c}.pkl','rb')); G=pickle.load(open(f'go/{c}.pkl','rb')); S=pickle.load(open(f'gx/rel{c}.pkl','rb')); PL=Pl(E,roots); out={}
    for r in roots:
        P,EX,GR=G[r]; gi={i:k for k,g in enumerate(GR) for i in g['g']}; by=defaultdict(list)
        for i,p in enumerate(P): by[p['ei']].append((p['pl'][4],p['pl'][5],i))
        for l in by.values(): l.sort()
        o={}
        def rec(x):
            pl=line_at(PL,x)
            return dict(pl=pl,q=cut(x['q']),g=under(P,by,gi,x['e'],pl[4],pl[5],pl[6]))
        for fam in ('syn','opp'):
            D=defaultdict(list)
            for x in S.get((fam,r),()):
                if bad(x['x']) or bad(x['w']): continue
                if fam=='syn' and L(x['x'])[0]=='ك' and len(L(x['x']))>3 and not (norm_root(x.get('xr','')) or 'ك').startswith('ك'): continue
                x['w']=waw(show(x['w']),r); x['x']=show(x['x'])
                D[nw(x['w']),nw(x['x'])].append(x)
            L1=[]
            for (a,b),xs in D.items():
                if not a or not b or a==b: continue
                if {a,b}=={'فرادي','اقترن'} or b in('افٍ','اف'): continue
                ks={x['t'].rstrip('=') for x in xs}; bs={x['b'] for x in xs}
                # split by conflicting vowels of the headword
                hs=[]
                for x in xs:
                    for h in hs:
                        if not vconf(h[0]['w'],x['w']) and not vconf(h[0]['x'],x['x']): h.append(x); break
                    else: hs.append([x])
                for h in hs:
                    ks={x['t'].rstrip('=') for x in h}
                    if fam=='syn' and ks=={'ay'} and len({x['b'] for x in h})<2: continue
                    w=max((x['w'] for x in h),key=vfull); t=max((x['x'] for x in h),key=vfull)
                    tr=next((q for q in (toroot(x['x'],x.get('xr','')) for x in h) if q),'')
                    k=('said' if ks&{'list','bimana'} else 'gloss') if fam=='syn' else Counter(x['rel'] for x in h).most_common(1)[0][0]
                    same=all(x.get('same') for x in h) if fam=='syn' else False
                    L1.append(merge([rec(x) for x in h],w=w,to=t,tr=tr,k=k,**({'same':1} if same else {})))
            L1.sort(key=lambda i:(i['k']=='gloss',-len({p[0] for p in i['r']}),i['r'][0][:3]))
            if fam=='syn':
                o['synonym']=[i for i in L1 if not i.get('same')]; o['variant']=[{**i} for i in L1 if i.pop('same',0) or i.get('_')] if False else []
                sm=[i for i in L1 if i.get('same')]; [(i.pop('same'),i.__setitem__('tr',r)) for i in sm]; o['form']=sm
            else: o['opposite']=L1
        D=[]
        for x in S.get(('addad',r),()):
            x=addfix(x)
            if not x: continue
            w=waw(show(x['w']),r)
            if bad(w): continue
            for d in D:
                if nw(d[0]['w'])==nw(w) and not vconf(d[0]['w'],w): d.append({**x,'w':w}); break
            else: D.append([{**x,'w':w}])
        A=[]
        for d in D:
            hed=all(x['hedge'] for x in d); ss=[x['x'] for x in d if x.get('x') and ' / ' in x['x']]
            it=merge([rec(x) for x in d],w=max((x['w'] for x in d),key=vfull))
            for z in ss:
                tw=[show(y) for y in z.split(' / ')]
                if len(tw)==2 and all(2<len(L(y))<45 and not re.search('[()؛؟:.]|قال|شيخنا|فعلى|لأن|لفظ|قيل',DIA.sub('',y)) for y in tw): it['two']=tw; break
            if hed: it['k']='said by some'
            if len({x['b'] for x in d})==1 and all('near' in x['t'] for x in d): it['u']=1
            if it.get('u'):
                b=bare(it['t']); k=b.find(bare(it['w']))
                if k<0 or len(TOK.findall(b[:k]))>2: continue
            A.append(it)
        A.sort(key=lambda i:-len({p[0] for p in i['r']})); o['contrary']=A
        out[r]={k:v for k,v in o.items() if v}
    pickle.dump(out,open(f'ro/{c}.pkl','wb')); return Counter({k:sum(len(o.get(k,())) for o in out.values()) for k in('synonym','form','opposite','contrary')})
if __name__=='__main__':
    os.makedirs('ro',exist_ok=True); of=json.load(open('of.json')); X=[defaultdict(list) for _ in range(32)]
    for f,k in (('syn2.pkl','syn'),('opp2.pkl','opp'),('addad.pkl','addad')):
        for q in pickle.load(open(f,'rb')): X[of[str(q['e'])]][k,q['r']].append(q)
    for c in range(32): pickle.dump(dict(X[c]),open(f'gx/rel{c}.pkl','wb'))
    roots=[]; 
    for c in range(32): roots+=pickle.load(open(f'ge/{c}.pkl','rb'))[0]
    s=Counter()
    with Pool(4,init,(set(roots),)) as p:
        for x in p.imap_unordered(work,range(32)): s+=x
    # the other word's side
    A={}
    for c in range(32): A.update(pickle.load(open(f'ro/{c}.pkl','rb')))
    inv=Counter()
    for r in list(A):
        for k in('synonym','opposite'):
            for i in list(A[r].get(k,())):
                if i.get('f') or not i['tr'] or i['tr']==r: continue
                T=A.setdefault(i['tr'],{}).setdefault(k,[])
                if any(nw(z['w'])==nw(i['to']) and nw(z['to'])==nw(i['w']) for z in T): continue
                T.append(dict(t=i['t'],r=i['r'],w=i['to'],to=i['w'],tr=r,k=i['k'],f=1)); inv[k]+=1
    pickle.dump(A,open('rel.pkl','wb')); print(s,inv); 
    for k in('synonym','opposite','contrary','form'): print(k,'roots',sum(bool(a.get(k)) for a in A.values()),'multi-book',sum(len({p[0] for p in i['r']})>1 for a in A.values() for i in a.get(k,())))
