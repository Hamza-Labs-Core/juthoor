"""Finds entries that ran on into the next one: in القاموس the whole of توج stands under تنج, because the source gives it no mark.
usage: run_on.py TEXT > build/run_on.json
A paragraph opens an entry of its own when it begins with a root that is not this entry's, and the other books have the words of the paragraphs from there on under that root and not under this one: at least four runs of three words, and three times as many as under this root.
"""
import json,glob,re,collections,sys
D=sys.argv[1].rstrip('/')+'/'
idx=json.load(open(D+'index.json')); B=[b['id'] for b in idx['books']]
M=re.compile('[\u064b-\u065f\u0670\u0640\u06d6-\u06ed]'); 
def ws(s):
    s=re.sub(r'⟦\d+:\d+⟧','',s); s=M.sub('',s); s=re.sub('[إأآٱ]','ا',s).replace('ى','ي')
    return re.findall('[\u0621-\u064a]+',s)
E=[]
for f in sorted(glob.glob(D+'e-*.json')):
    n={}
    for e in json.load(open(f)):
        k=(e[0],e[1]); n[k]=n.get(k,-1)+1; E.append((e[0],e[1],n[k],e[2],e[3:6],e[6]))
has=collections.defaultdict(set)
for e in E: has[e[0]].add(e[1])
G=collections.defaultdict(set)   # shingle -> {(root,book)}
for r,b,n,h,p,ps in E:
    w=ws(' '.join(ps))
    for i in range(len(w)-2): G[hash((w[i],w[i+1],w[i+2]))].add((r,b))

plain=lambda s:M.sub('',re.sub(r'⟦\d+:\d+⟧','',s))
HZ=str.maketrans('أإؤئآا','ءءءءءء')
wk=lambda x:x.replace('و','ي').replace('ء','ي')
roots=set(has)
def heads(p):
    t=plain(p).strip(' ()[]•*'); m=re.match(r'([ء-ي]+)((?:[ ،و]+[ء-ي]+){0,2}) ?([:.(،_؛]|\()?',t)
    if not m: return None
    w=re.sub('ى$','ي',m[1]); al=re.sub('^ال','',w)
    return w,al,t
def rootword(w):
    for z in (w.translate(HZ), w.replace('ا','و').translate(HZ)):
        if z in roots and len(z)>=3: return z
F=[]
def votes(b,r,x,ps):
    a=o=t=0; ex=0
    for q in ps:
        w=ws(q)
        for i in range(len(w)-2):
            rs={x_ for x_,y in G[hash((w[i],w[i+1],w[i+2]))] if y!=b}
            if len(rs)>4: continue
            t+=1; a+=x in rs; o+=r in rs
    return a,o,t
for ei,(r,b,n,h,p,ps) in enumerate(E):
    cuts=[]
    for k in range(1,len(ps)):
        if len(plain(ps[k]))<8 and k==len(ps)-1: continue
        hd=heads(ps[k]); 
        if not hd: continue
        x=rootword(hd[0]) or None
        if not x or x==r or wk(x)==wk(r): continue
        prev=plain(ps[k-1]).rstrip(' _"(')
        if '...' in ps[k][:120] or '*' in ps[k][:120]: continue
        strong=re.match(r'[ء-ي]+(?:[ ،و]+[ء-ي]+){0,1} ?[:.)\]]',hd[2])
        if prev.endswith(':') and not (strong and ':' in hd[2][:16]): continue
        if b in has[x] and not (strong and B[b] in ('tahdhib','ayn','mujmal','taj','sihah','maqayis')): continue
        cuts.append((k,x,hd))
    for i,(k,x,hd) in enumerate(cuts):
        z=len(ps)
        for k2,x2,_ in cuts[i+1:]:
            if x2!=x: z=k2; break
        a,o,t=votes(b,r,x,ps[k:z])
        if a>=4 and a>3*o and (not F or F[-1][0]!=ei or F[-1][2]!=x): F.append((ei,k,x,a,o,t,hd[2][:90],b in has[x],z))

import itertools
NOT={'لهزم','هلقم','يءء'}; out=[]                # read by eye: a line of poetry, twice, and a section of the letter ي
for ei,k,x,a,o,t,s,p,z in F:
    if x in NOT: continue
    r,b,n,h,pp,ps=E[ei]; q=plain(ps[k-1]).strip(' ()[]_')
    if k>1 and re.fullmatch(r'([ء-ي]هـ?|[ء-ي])( [ء-ي]هـ?| [ء-ي]){2,3}',q): k-=1      # (ه ك ش) over its entry
    out.append([b,r,n,k,z,x])
out.sort(key=lambda t:t[:4]); fix=[]
for t in out:
    if fix and fix[-1][:3]==t[:3] and fix[-1][4]>t[3]: fix[-1][4]=t[3]
    fix.append(t)
print('[\n'+',\n'.join(json.dumps(t,ensure_ascii=False) for t in fix)+'\n]')
