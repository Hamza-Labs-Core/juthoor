"""The last step: meanings as whole passages. usage: whole.py RELATIONS TEXT OUT [ids of hidden books, with commas]
build/site.sh runs it too, so that hiding a book leaves what the others say.
The steps before cut each entry into short passages and join those that say the same thing, which is how a repeat is found. A short passage read
alone often starts in the middle of a thought. Here each entry is put back into units: from the words that open a subject to where the next one opens,
also across a paragraph. Units that share most of their passages are one meaning. Its lead is one book's own words, whole and unbroken.
m   as before, and: a place may run on into a later paragraph (j2); "o": where each paragraph of the lead begins in t, in letters; "k": other words the unit explains
x r d s   as before, with the new numbers of the meanings
Nothing that a book says is left out in silence. An entry that no step before this one read (those that came later, build/roots.py) gives its own paragraphs as meanings. What a later book adds is kept when it is new to that meaning, or when two of its words stand in no meaning of the root;
what repeats the rest in other words stays in the book's whole entry, and is counted in the last line"""
import json,re,os,sys,glob,shutil
from collections import defaultdict
from multiprocessing import get_context
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from lib import DIA,PM,derived
REL,TXT,OUT=sys.argv[1:4] if len(sys.argv)>3 else (None,)*3; HIDE=set(); MAQ=-1      # the number of مقاييس, set from the manifest
LET=re.compile('[\u0621-\u063a\u0641-\u064a]'); TOK=re.compile('[\u0621-\u063a\u0641-\u064a]+')
F=str.maketrans({'أ':'ا','إ':'ا','آ':'ا','ٱ':'ا','ى':'ي','ة':'ه','ؤ':'و','ئ':'ي','ء':''})
J=lambda o:json.dumps(o,ensure_ascii=False,separators=(',',':')); L=lambda s:''.join(LET.findall(DIA.sub('',s))).translate(F)
NOTHEAD=set(w.translate(F) for w in 'وقال قال وقوله قوله وقولهم قولهم وقيل قيل ويقال يقال وتقول تقول وهو وهي هو هي وفي في ومن من وما ما وان ان وانما وهذا وكذلك وذلك واما اما وقد ولا وان كان وكان ايضا اي وليس والجمع وجمعه والواحد واصله اصله ومنه وله ولها'.split())
SAY=set(w.translate(F) for w in 'ويقال يقال وتقول تقول وقولهم قولهم وقوله قوله'.split())
STOPS=re.compile(r'(?<!\.)\.(?!\.)|[؛؟!]'); words=lambda t:[re.sub('^[وف]?(?:ال)?','',w.translate(F)) for w in TOK.findall(DIA.sub('',t)) if len(w)>2]
VOW=re.compile(r'بال(?:فتح|ضم|كسر|تحريك|تشديد|مد|قصر|هاء)|محركة|مثلثة|كسحاب|كغراب|ككتاب|كصبور|كأمير')
SITE=re.compile(r'[(و]*[ء-ي]+[)،:( ]+(?:[^:.؛]{0,22}: ?)?\(?(?:اسم )?(?:ع|د|ة|ماء|ماءة|موضع|جبل|جبلان|قرية|بلد|بلدة|واد|حصن|ناحية|مدينة|محلة|رجل|قبيلة|بطن|فرس)(?: ?\(|[ :،.)])')        # a place or a man of that name: after what the word means
NAME=re.compile('(?:ا?بن|ابنه|بنت|ابو|ابي|ابا|بنو|بني)$')
def inside(s,a):
    "is a between a bracket and its close?"
    m=re.search(r'[()«»\[\]]',s[a:a+70]); b=re.findall(r'[()«»\[\]]',s[max(0,a-160):a].rstrip(' ([«"')); return bool(m and m[0] in ')»]' and b and b[-1] in '(«[' and s[max(0,a-3):a].rstrip()[-1:] not in tuple('(«['))
def opens(s,a,root,start,size=0):
    """does a new subject open at offset a of the bare entry s?  2: with the word it explains, 1: a sentence of its own, 0: it leans on what is before it"""
    z=s[a:a+170]; T=list(TOK.finditer(z))[:12]
    if not T or inside(s,a): return 0
    pre=s[max(0,a-12):a].rstrip(' ([{«"\n'); full=start or not pre or pre[-1] in '.؟!' ; half=full or pre[-1] in '؛)]»:'
    w=T[0][0]; k=1 if w=='و' and len(T)>1 else 0; w=T[k][0]
    if NAME.match(w.translate(F)) and not k and not start: return 0                       # "Abu so and so said": a man's name, not the word
    if w.translate(F) not in NOTHEAD and derived(w,root):
        if w.startswith('ال') and re.search(r'\($',s[max(0,a+T[k].start()-3):a+T[k].start()].rstrip()) and re.match(r'\) (?!و[ ء-ي])',z[T[k].end():]) and re.search(r'[.،؛] ?(?:و ?)?\(?$',s[max(0,a-7):a+T[k].start()].rstrip()): return 2
        if size>450 and not re.search('[.؛،]',s[max(0,a-260):a]): return 2              # a book printed without stops
        rest=z[T[k].end():T[k].end()+48]; g=re.match(r'[^.؛،]{0,44}?:',rest) or VOW.search(rest[:34]) or re.match(r'\)',rest)
        if full or (half and g) or (g and ':' in rest[:14]): return 2
    if full and T[0][0].translate(F) in SAY and any(derived(x[0],root) and x[0].translate(F) not in NOTHEAD for x in T[1:9]): return 1
    return 0
HOW=set(w.translate(F) for w in 'ايضا محركة مثلثة مشددة مشدد مخففة مخفف ممدود ممدودة مقصور مقصورة مهموز مثل'.split())
def names(t,root):
    "does this unit only name its word, or how it is read, with nothing said of it?"
    if re.search('[:=⟦«"]',t.rstrip(' :')) or len(t)>90: return False
    T=[w.translate(F) for w in TOK.findall(DIA.sub('',t))]; T=[w for w in T if w!='و']
    return len(T)<2 or all(w in HOW or VOW.fullmatch(w) or re.match('و?(?:بال(?:فتح|ضم|كسر|تحريك|تشديد|مد|قصر|تخفيف|سكون))',w) or (w not in NOTHEAD and derived(w,root)) for w in T)
stem=lambda w:(lambda x:re.sub('(?<=...)(?:هما|ها|هم|هن|ات|ان|ون|ين|وا|نا|ه|ا|ت|ي)$','',x))(re.sub('^[وفبكل]?(?:ال)?(?=...)','',w))      # a word without what is joined to it, only to tell a new word from one that is there
key_=lambda w:re.sub('^(?:وال|فال|ال|و)','',L(w))
def root_(a):
    root,M,ents,n0=a; E={}; by=defaultdict(list)
    for g,m in enumerate(M):
        for q,p in enumerate(m['r']):
            if p[0] not in HIDE: by[p[0],p[3]].append((p[4],p[5],p[7] if len(p)>7 else p[4],p[6],g,q))
    U=[]
    for (b,n),ps in by.items():
        paras=ents[b][n]; raw=[PM.sub('',x) for x in paras]; cum=[0]; at=[0]; S=[]
        for i,x in enumerate(raw):
            c=DIA.sub('',x); cum.append(cum[-1]+len(LET.findall(c))); S.append(c)
        s=''; brk=[]                 # one bare text for the entry. a paragraph that ends without a stop runs on into the next
        for i,c in enumerate(S): brk.append(len(s)); s+=c+'\n'
        pos=[m.start() for m in LET.finditer(s)]; N=len(pos)
        ps.sort(); P=[(cum[j]+f,cum[j2]+t,g,q) for j,f,j2,t,g,q in ps if j<len(raw) and j2<len(raw)]
        cur=None; mine=[]
        for f,t,g,q in P:
            if f>=N: continue
            size=f-cur['f'] if cur else 0; o=opens(s,pos[f],root,f==0,size)
            pre=s[max(0,pos[f]-6):pos[f]].rstrip(' ([«"\n')[-1:]
            if cur and not o and size>220 and pre in ('.','؟','!') and M[g]['h'] and key_(M[g]['h']) not in L(s[pos[cur['f']]:pos[f]]): o=1      # a new sentence about a word not yet named
            if cur is not None and inside(s,pos[f]): pass
            elif cur is None or (o and f>=cur['e']-2) or (size>900 and pre in ('.','؟','!') and f>=cur['e']-2) or (size>1500 and pre=='؛' and f>=cur['e']-2):
                if cur: cur['z']=f
                cur={'b':b,'n':n,'f':f if mine or f>60 else 0,'e':t,'z':N,'o':o,'p':[]}; mine.append(cur)
            cur['p'].append((f,t,g,q)); cur['e']=max(cur['e'],t)
        # A book names several words and then says once what they mean: "the X. And the Y and the Z: ...". A unit that only names its word goes on into the one that says it, and at the end of an entry back into the one before
        at_=lambda u:s[pos[u['f']]:pos[u['z']-1]+1]; i=0
        while i<len(mine):
            if len(mine)>1 and names(at_(mine[i]),root):
                k=i+1 if i+1<len(mine) else i-1; x,y=mine[min(i,k)],mine[max(i,k)]; x['z']=y['z']; x['e']=max(x['e'],y['e']); x['p']+=y['p']; x['o']=max(x['o'],y['o']); mine.remove(y); i=max(0,min(i,k))
            else: i+=1
        for u in mine:                                          # its words, from first to last letter, with what closes them
            u['pos']=pos; u['s_']=s; j=next(i for i in range(len(raw)) if cum[i+1]>u['f']); z=u['z']
            j2=next(i for i in range(len(raw)) if cum[i+1]>=z); u['j']=j; u['j2']=j2; u['cum']=cum; u['raw']=raw; U.append(u)
    def text(u,f=None,t=None):
        f=u['f'] if f is None else f; t=u['z'] if t is None else t; cum,raw=u['cum'],u['raw']; out=[]; o=[]; c=0
        for j in range(len(raw)):
            if cum[j+1]<=f or cum[j]>=t: continue
            x=raw[j]; a=max(0,f-cum[j]); z=min(cum[j+1],t)-cum[j]; k=0; i0=None; i1=len(x)
            for i,ch in enumerate(x):
                if LET.match(ch):
                    if k==a: i0=i
                    k+=1
                    if k==z:
                        i1=i+1
                        while i1<len(x) and not LET.match(x[i1]) and (DIA.match(x[i1]) or z==cum[j+1]-cum[j] or x[i1] in '.؟!)]»"﴾،؛: '): i1+=1
                        break
            if i0 is None: continue
            while i0>0 and x[i0-1] in '([«"﴿': i0-=1
            y=re.sub(r'\s+',' ',x[i0:i1]).strip(); o.append([j,c]); c+=z-a; out.append(y)
        return ' '.join(out),o
    clean=lambda t: re.sub(r'[\s،؛:(\[«"]+$','',re.sub(r'(?:[\s،؛]+[(\[]?و[\u064b-\u0652]*[\s(\[]*)$','',t.strip()))
    for u in U:
        u['w']=sum(max(1,t-f) for f,t,_,_ in u['p']); u['g']={g for *_,g,_ in u['p']}; u['n_']=sum(min(len({p[0] for p in M[g]['r']}),14)*max(1,t-f) for f,t,g,_ in u['p'])/u['w']
        r=u['raw']; s=''.join(r[u['j']:u['j2']+1]); n=len(LET.findall(s)) or 1; u['v']=min(1,len(re.findall('[\u064b-\u0652]',s))/n)
        u['s']=(min(u['w'],900)+.25*max(0,min(u['w'],1500)-900))*(.75+.35*u['v'])*(1 if u['o']==2 else .8 if u['o'] else .6)
    U.sort(key=lambda u:(-u['s'],u['b'],u['n'],u['f'])); has=defaultdict(list)
    for i,u in enumerate(U):
        for g in u['g']: has[g].append(i)
    done=set(); K=[]
    for i,u in enumerate(U):
        if i in done: continue
        done.add(i); kids=[]
        for k in sorted({k for g in u['g'] for k in has[g]}-done):
            v=U[k]; sh=sum(max(1,t-f) for f,t,g,_ in v['p'] if g in u['g'])/v['w']
            if sh>=.6: kids.append(k); done.add(k)
        K.append((i,kids))
    new={}; R=[]; over=0; lead={i:clean(text(U[i])[0]) for i,_ in K}; every={stem(x) for t in lead.values() for x in words(t)}
    for i,kids in K:
        u=U[i]; t,o=text(u); t=clean(t); full=L(t); kids.sort(key=lambda k:(U[k]['b'],U[k]['n'],U[k]['f'])); grp=[i]+kids; add=[]; ys=[]; xs=[]; heads=[]; said=[full]
        def place(v):
            q=v['p'][0]; p0=M[q[2]]['r'][q[3]]; j,j2=v['j'],v['j2']; p=[v['b'],p0[1],p0[2],v['n'],j,v['f']-v['cum'][j],v['z']-v['cum'][j2]]; return p+[j2] if j2>j else p
        known=set(words(t))
        def fresh(w):
            l=L(w); q=words(w)
            nonlocal over; more=[x for x in q if x not in known]; own={stem(x) for x in more}-every      # own: words of it that no meaning of the root has
            if len(l)<5 or any(l in x for x in said): return False
            if len(more)<max(2,.4*len(q)) and len(own)<2: over+=len(more)>1; return False
            said.append(l); known.update(q); every.update(own); return True
        def sentence(v,f,e):                                    # from the stop before it to the stop after it
            pos,s=v['pos'],v['s_']; a=pos[f]; z=pos[min(e,len(pos))-1]+1
            while f>v['f'] and not (STOPS.search(s[pos[f-1]+1:pos[f]])): f-=1
            while e<v['z'] and not (STOPS.search(s[pos[e-1]+1:pos[e]])): e+=1
            return f,e
        for q,k in enumerate(grp):
            v=U[k]; run=None
            for f,e,g,pq in v['p']:
                m=M[g]
                for x in m.get('x',()): xs.append((0 if q==0 else 1,x))
                for a in m.get('a',()):
                    if a[0]==pq and q and len(a)>2: add.append([q,a[1],'h'])
                    elif a[0]==pq and q and g in u['g']: add.append([f,e,q])
                for a in m.get('y',()):
                    if a[0]==pq and a[1] not in {y[1] for y in ys}: ys.append([q,a[1]])
                if q==0 and m['h']: heads.append(m['h'])
            for f,e,g,pq in v['p'] if q else ():                 # what this book says beyond the lead, in unbroken stretches
                if g in u['g']: run=None; continue
                if run and f-run[1]<60: run[1]=e; continue
                run=[f,e,q]; add.append(run)
        A=[]
        for a in add:
            if len(a)==3 and isinstance(a[1],int):
                v=U[grp[a[2]]]; w=clean(text(v,*sentence(v,a[0],a[1]))[0])
                if fresh(w): A.append([a[2],w])
            else: A.append(a)
        T=[x for x in TOK.finditer(DIA.sub('',t))][:5]; h=''
        for x in T:
            w=x[0]
            if len(w)>1 and derived(w,root) and w.translate(F) not in NOTHEAD: h=re.match(r'(?:.[\u064b-\u065f\u0670\u0640]*){%d}'%len(w),t[_at(t,x.start()):]); h=h[0] if h else ''; break
        g0=M[u['p'][0][2]]; h0=next((M[g]['h'] for f,e,g,pq in u['p'][:1] if M[g]['h'] and M[g]['h'] in t[:len(M[g]['h'])+12]),'') or h
        if h0==h and len(h)>4: h0=re.sub(r'^[وف][\u064b-\u0652]*(?=[\u0621-\u064a])','',h) if not re.sub('[^ء-ي]','',DIA.sub('',root)).startswith(DIA.sub('',h)[0]) else h
        r=[place(U[k]) for k in grp]; key=key_; ks=[]; seen={key(h0)}
        for w in heads:
            if key(w) not in seen and key(w) in full: seen.add(key(w)); ks.append(w)
        m={'h':h0,'t':t,'r':r}
        if A: m['a']=A
        if ys: m['y']=ys
        ex=[]; [ex.append(x) for _,x in sorted(xs) if x not in ex]
        if ex: m['x']=ex
        if len(o)>1: m['o']=o
        if ks: m['k']=ks[:12]
        frag=u['o']<2 or not (':' in t[:80] or ' أي' in t[:90] or 'أَي' in t[:90])
        b0=DIA.sub('',t[:120])
        R.append(((-len({p[0] for p in r})-(2.5 if u['f']==0 and u['b']!=MAQ else 0)-(4.5 if re.match(r'\(?ال',b0) else 0)+(5 if SITE.match(b0) else 0)+(1.5 if u['o']==0 else .9 if frag else 0),len(t)>1500,min(u['g'])),m,u['g'],{g for k in kids for g in U[k]['g']},u['o']))
    R.sort(key=lambda x:x[0]); 
    for i,x in enumerate(R):
        for g in x[2]: new.setdefault(g,i)
    for i,x in enumerate(R):
        for g in x[3]: new.setdefault(g,i)
    return root,[x[1] for x in R],new,[x[4] for x in R],over
def _at(t,b):
    k=0
    for i,c in enumerate(t):
        if DIA.match(c): continue
        if k==b: return i
        k+=1
    return len(t)
def load(f):
    o={}
    for n in sorted(os.listdir(f'{REL}/{f}')):
        for k,v in json.load(open(f'{REL}/{f}/{n}',encoding='utf-8')).items():
            r=k.split('#')[0]
            if r not in o: o[r]=v
            elif isinstance(v,list): o[r]+=v
            else: o[r]['m']+=v['m']
    return o
def shards(f,recs,cap=100_000):
    d=f'{OUT}/{f}'; os.makedirs(d,exist_ok=True); first=[]; buf=[]; z=0
    def flush():
        nonlocal buf,z
        if buf: open(f'{d}/{len(first):04d}.json','w',encoding='utf-8').write('{\n'+',\n'.join(J(k)+':'+v for k,v in buf)+'\n}\n'); first.append(buf[0][0]); buf=[]; z=0
    for k,v in recs:
        if z and z+len(v)>cap: flush()
        buf.append((k,v)); z+=len(v)
    flush(); return first
if __name__=='__main__':
    man=json.load(open(REL+'/manifest.json')); HIDE|={man['books'].index(b) for b in (sys.argv[4] if len(sys.argv)>4 else '').split(',') if b}; MAQ=man['books'].index('maqayis') if 'maqayis' in man['books'] else -1; M=load('m'); ents=defaultdict(lambda:defaultdict(list)); at={}
    for f in sorted(glob.glob(TXT+'/e-*.json')):
        for e in json.load(open(f,encoding='utf-8')): ents[e[0]][e[1]].append(e[6]); at[e[0],e[1],len(ents[e[0]][e[1]])-1]=e[3:5]
    # an entry that nothing was read from: each of its paragraphs is what it says
    read={(r,p[0],p[3]) for r,v in M.items() for m in v['m'] for p in m['r']}; late=0
    for r in sorted(ents):
        for b,l in sorted(ents[r].items()):
            for n,ps in enumerate(l):
                if b in HIDE or (r,b,n) in read: continue
                late+=1; v,p=at[r,b,n]
                for j,x in enumerate(ps):
                    if (k:=len(LET.findall(PM.sub('',x)))): M.setdefault(r,{'has':{},'n':0,'m':[]})['m'].append({'h':'','t':PM.sub('',x),'r':[[b,v,p,n,j,0,k]]})
                    if (k:=re.findall(r'⟦(\d+):(\d+)⟧',x)): v,p=map(int,k[-1])
    if os.path.exists(OUT): sys.exit(OUT+' is already there')
    shutil.copytree(REL,OUT,ignore=lambda d,n:[x for x in n if d==REL and x in 'mxrds']); only=os.environ.get('ROOTS_ONLY','').split(',') if os.environ.get('ROOTS_ONLY') else sorted(M)
    # each worker needs HIDE as it is now, and newer Pythons no longer hand it on by themselves
    with get_context('fork').Pool(os.cpu_count()) as p: res=list(p.imap_unordered(root_,((r,M[r]['m'],{b:l for b,l in ents[r].items() if b not in HIDE},0) for r in only if M[r]['m']),20))
    new={}; st=[0,0,0]; before=0; tot=0
    left=0
    for r,m,n,o,k in res:
        left+=k
        before+=len(M[r]['m']); M[r]['m']=m; M[r]['n']=len(m); new[r]=n; tot+=len(m)
        for x in o: st[x]+=1
    print('meanings',before,'->',tot,'| leads that lean on what is before',st[0],'a sentence of its own',st[1],'the word itself',st[2],'|',late,'entries that no step had read','|',left,'sentences of later books that say the same in other words, left to their entries')
    def recs(o,big):
        for r in sorted(o):
            v=o[r]
            if isinstance(v,dict) and 'm' in v:
                parts=[[]]; z=0; at=[0]
                for i,m in enumerate(v['m']):
                    s=len(J(m))
                    if z and z+s>big: parts.append([]); z=0; at.append(i)
                    parts[-1].append(m); z+=s
                v={k:x for k,x in v.items() if k!='parts'}
                if len(parts)>1: v['parts']={'m':at}
                yield r,J({**v,'m':parts[0]})
                for i,x in enumerate(parts[1:],2): yield f'{r}#{i:02d}',J({'m':x})
            else: yield r,J(v)
    man['files']['m']=shards('m',recs(M,90_000))
    def g(x,r):
        if isinstance(x,dict) and 'g' in x: x['g']=sorted({new[r][i] for i in x['g'] if i in new.get(r,{})}); x['g'] or x.pop('g')
    for f in 'xrds':
        o=load(f)
        for r,v in o.items():
            for l in ([v] if isinstance(v,list) else v.values()):
                for x in l if isinstance(l,list) else (): g(x,r)
        man['files'][f]=shards(f,recs(o,90_000))
    man['v']=2; open(OUT+'/manifest.json','w',encoding='utf-8').write(J(man))
