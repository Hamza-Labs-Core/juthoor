"meaning groups: split entries into passages, join those that say the same thing. grp.py N of M chunks"
import json,re,pickle,sys,math,os
from collections import Counter,defaultdict
from multiprocessing import get_context; Pool=get_context('fork').Pool          # Python 3.14 starts a worker without what this file has read
from lib import DIA,PM,omap,derived
I=json.load(open('s/index.json')); B=[b['id'] for b in I['books']]; BN={b:i for i,b in enumerate(B)}
LET=re.compile('[\u0621-\u063a\u0641-\u064a]'); TOK=re.compile('[\u0621-\u063a\u0641-\u064a]+'); VTOK=re.compile('[\u0621-\u063a\u0640-\u065f\u0670\u0671]+')
F=str.maketrans({'أ':'ا','إ':'ا','آ':'ا','ٱ':'ا','ى':'ي','ة':'ه','ؤ':'و','ئ':'ي','ء':''})
def bare(s): return DIA.sub('',PM.sub(lambda m:' '*len(m[0]),s))
STOP=set('''في من الي علي عن ان انه انها انهم او ام اي ثم قد لقد ما لا لم لن هو هي هم هن هما ذلك تلك هذا هذه هذان هولا هاولا الذي التي الذين اللذان اللاتي كل بعض ايضا كما كذا كذلك وكذا نحو مثل مثله ومثله اذا اذ لو حتي بل بين عند عنده منه منها منهم فيه فيها فيهم عليه عليها عليهم به بها بهم له لها لهم اليه اليها كان كانت يكون تكون كانه كانها كانما وقيل قيل يقال ويقال تقول وتقول يقول ويقول قال وقال قالوا وقالوا قالت قلت قولهم وقولهم قوله وقوله قول وقول يعني اراد يريد معناه معني بمعني المعني اسم والاسم الاسم الواحد الواحده الواحد واحد واحده واحدته واحدها والجمع الجمع والجميع الجميع جمع جمعه وجمعه وجمعها يجمع ويجمع مصدر المصدر مصدره ج انشد وانشد وانشدني انشدني انشدوا وانشدوا الشاعر الراجز شاعر راجز اخر غيره حكي حكاه وحكي روي وروي ويروي رواه ذكر ذكره ذكرها وذكر هنا هناك ههنا غير الا اما فاما واما انما وانما فان وان لان لانه لانها ايا يا وهو وهي وهم فهو فهي وفي ومن وما ولا ولم فلا فلم الضم بالضم بالفتح بالكسر الفتح الكسر والضم والفتح والكسر محركه بالتحريك التحريك ككتف كغراب ككتاب كسحاب كغني كامير كصبور بضم بفتح بكسر بسكون بتشديد التشديد مشدده مخفف باب بابه وبابه ضرب نصر قوم وقوم الناس العرب عرب كلام كلامهم لغه لغات لغتان الليث الازهري الجوهري الاصمعي الفراء الكسائي اللحياني شمر ثعلب سيبويه يعقوب المبرد الزجاج الاخفش كراع الخليل النضر المفضل الراغب الزمخشري الصاغاني الصغاني المصنف شيخنا التهذيب الصحاح المحكم العباب التكمله الاساس اللسان القاموس الحديث حديث وحديث النبي رسول الله تعالي عز وجل صلي وسلم رضي عنه عنها عنهما التنزيل العزيز المجاز مجاز هه ه ا فلان فلانا وفلان الرجل رجل رجلا اخري ليس وليس ليست لست حين حيث قبل بعد اول شي الشي شيا'''.split())
STOP|=set('ربما وربما قاله نقله حكاه انشده ذكره وقاله ونقله عندهم اسما بمنزله اعني هكذا اصله لكن ولكن والله اعلم'.split())
STOP={w.translate(F) for w in STOP}
KUN=re.compile(r'^(?:و|ف|ل|ب)?(?:ابن|ابو|ابي|ابا|بن|بنت|ام)$')
NEG=re.compile(r'^(?:و|ف|ب|ل)?(?:لا|لم|لن|ليس|ليست|غير|ضد|نقيض|خلاف|دون|بلا|عدم)$')
SETS=[set(x.split()) for x in ('ثلاث ثلاثه اربع اربعه خمس خمسه ست سته سبع سبعه ثمان ثماني ثمانيه تسع تسعه عشر عشره عشرون ثلاثون اربعون خمسون ستون سبعون ثمانون مايه الف','اعلي سفلي عليا اسفل سفل علو','ذكر انثي مذكر مونث','يمين يسار شمال جنوب ايمن ايسر','صغير كبير صغار كبار عظيم','طويل قصير طول قصر','اول اخر','ابيض اسود احمر اصفر اخضر ازرق بياض سواد حمره صفره خضره','ليل نهار','شتا صيف ربيع خريف','مشرق مغرب شرق غرب','حار بارد','خير شر','سمين مهزول هزال سمن','قليل كثير قله كثره','قوي ضعيف قوه ضعف','ظاهر باطن','جديد خلق بالي','مقدم موخر قدام خلف','فرح حزن','يابس رطب','صباح مسا عشي غداه','راس رجل يد عين اذن انف فم بطن ظهر','ابل بقر غنم خيل فرس بعير ناقه شاه حمار ضان معز')]
SETOF={}
def stem(w):
    w=w.translate(F)
    if len(w)>3 and w[0] in 'وف' and not w.startswith(('وال','فال')) and len(w)>4: w=w[1:]
    for p in ('وبال','وكال','فال','وال','بال','كال','ولل','لل','ال'):
        if w.startswith(p) and len(w)-len(p)>=2: w=w[len(p):]; break
    else:
        if len(w)>4 and w[0] in 'بلك' : w=w[1:]
    for s in ('هما','هم','هن','ها','ات','ون','ين','يه','ه','ا'):
        if w.endswith(s) and len(w)-len(s)>=(3 if len(s)>1 else 2): w=w[:-len(s)]; break
    return w
SETS=[{stem(w) for w in x} for x in SETS]
for i,x in enumerate(SETS):
    for w in x: SETOF[w]=i
def hstem(w):
    w=w.translate(F)
    for p in ('وال','فال','ال'):
        if w.startswith(p) and len(w)-len(p)>=2: return 'ال'+w[len(p):]
    if len(w)>3 and w[0] in 'وف': w=w[1:]
    return re.sub('ا$','',w) if len(w)>3 else w
V='[\u064b-\u0652\u0670]*'
def vow(w):
    "per letter vowels (last letter's left out)"
    w=PM.sub('',w).replace('\u0640',''); L=[(m[1],''.join(sorted(m[2]))) for m in re.finditer('([\u0621-\u063a\u0641-\u064a\u0671])('+V+')',w)]
    if len(L)>1 and L[0][0] in 'وف' and len(L)>3: L=L[1:]
    if len(L)>2 and L[0][0] in 'اأٱ' and L[1][0]=='ل': L=L[2:]; L and L.__setitem__(0,(L[0][0],L[0][1].replace('\u0651','')))
    if L: L[-1]=(L[-1][0],'\u0651' if '\u0651' in L[-1][1] else '-' if re.search('[\u064b-\u0650]',L[-1][1]) else '')       # of the last letter only whether it is doubled: '-' is a letter that has a vowel and no shadda
    return L
def vconf(a,b):
    A,Bb=vow(a),vow(b)
    if len(A)!=len(Bb): return False
    if A and {A[-1][1],Bb[-1][1]}=={'\u0651','-'}: return True
    for (x,p),(y,q) in zip(A[:-1],Bb[:-1]):
        if p and q and ('\u0651' in p)!=('\u0651' in q): return True       # a shadda is a letter: غَفَّار is not غَفَار
        p=p.replace('\u0670',''); q=q.replace('\u0670','')
        if p and q and p!=q and x not in 'اوي': 
            if p.replace('\u0651','')!=q.replace('\u0651','') and p.replace('\u0651','') and q.replace('\u0651',''): return True
    return False
def vfull(s):
    n=len(LET.findall(s)); return len(re.findall('[\u064b-\u0652]',s))/n if n else 0
SPL=re.compile(r'[.؛؟!]+|\n')
def cuts(b,s,root,par1):
    "bare offsets where a new passage starts"
    C={0}
    for m in SPL.finditer(s):
        if s[m.start()-2:m.start()+2].count('.')>1: continue
        C.add(m.end())
    for m in re.finditer(':',s):
        lo=max(0,m.start()-70); z=s[lo:m.start()]; k=max(z.rfind(c) for c in '.؛:؟')+1; z=z[k:]; lo+=k
        W=list(TOK.finditer(z))[-9:]; best=None
        for q in range(len(W)-1,-1,-1):
            w=W[q][0]; gap=z[W[q-1].end():W[q].start()] if q else '.'
            f=w.translate(F)
            if len(w)==1 and w=='و' and q+1<len(W) and derived(W[q+1][0],root) and W[q+1][0].translate(F) not in STOP: best=W[q].start(); break
            atb=bool(re.search('[،()]',gap)) ; v=w[1:] if w[0]=='و' and len(w)>3 else None
            if v and derived(v,root) and v.translate(F) not in STOP: best=W[q].start(); break
            if atb and derived(w,root) and f not in STOP: best=W[q].start(); break
        if best is not None:
            c=lo+best
            while c>0 and s[c-1] in '(': c-=1
            C.add(c)
    for m in re.finditer(r'(?<![\u0621-\u064a])(?:و|او )?قيل(?![\u0621-\u064a])',s): C.add(m.start())
    if B[b] in('misbah','mukhtar','muhkam','mujmal','asas','sihah'):
        for m in re.finditer(r'(?<![\u0621-\u064a])\(?و\(?ا?[\u0621-\u064a]{3,}\)?|(?<![\u0621-\u064a])و \([\u0621-\u064a]{3,}\)',s):
            w=TOK.findall(m[0])[-1]
            if derived(w,root): C.add(m.start())
    if B[b]=='qamus':
        g=False
        for m in re.finditer('[:.]|[،)]\\s*(?=\\(?(?:و(?![ا-ي]* ?[فب]ي ?[ا-ي]*:)|او ))',s):
            if m[0]==':': g=True
            elif m[0]=='.': g=False
            elif g and m.start()>0:
                C.add(m.end()); QC.add(m.end())
    return sorted(C)
QC=set()
CM=re.compile(r'(?:و|ف)?(?:اي|أي|يعني|معناه|اراد|أراد|يريد|يقول|يصف|قال يعني)(?![\u0621-\u064a])')
def nxt(s,e):
    m=TOK.search(s,e); return m.start() if m else -1
def trim(t):
    while t.startswith('(') and ')' not in t: t=t[1:].strip()
    if t.count(')')>t.count('(') and t.rstrip(' .').endswith(')'): t=t.rstrip(' .')[:-1].strip()
    return t
_ex={}
def spans(chunk):
    p=f'gx/{chunk}.pkl'; return pickle.load(open(p,'rb'))
def passages(root,ents,X):
    P=[];EX=[]; cnt=Counter()
    for ei,e in ents:
        b=e[1]; n=cnt[b]; cnt[b]+=1; v,p=e[3],e[4]; head=None; prev=None; lastex=None
        for j,t in enumerate(e[6]):
            s=bare(t); mk=X.get((ei,j),()); 
            pages=[(m.start(),int(m[1]),int(m[2])) for m in PM.finditer(t)]
            if not TOK.search(s):
                if pages: v,p=pages[-1][1:]
                continue
            om=omap(t); inv=None
            # letters before a bare offset
            lc=[0]; c=0
            for ch in s: c+=1 if LET.match(ch) else 0; lc.append(c)
            # masks in original offsets -> bare
            import bisect
            M=[]
            for k,a,z in mk: M.append((k,bisect.bisect_left(om,a),bisect.bisect_left(om,z)))
            for m in re.finditer('﴿[^﴾]*﴾?',s): M.append(('q',m.start(),m.end()))
            for m in re.finditer(r'\[[^\]\[]*/[^\]\[]*\]',s): M.append(('r',m.start(),m.end()))
            if any(k=='V' for k,_,_ in M):   # whole paragraph is verse
                EX.append(('V',ei,j,n,b,lc[0],lc[-1],prev,'')); lastex=('para',j)
                if pages: v,p=pages[-1][1:]
                continue
            QC.clear(); cs=cuts(b,s,root,j==0)+[len(s)]; qc=set(QC)
            # never cut inside a masked example
            cs=[c for c in cs if c in(0,len(s)) or not any(a<c<z for _,a,z in M)]
            seg=[]; T0=TOK.search(s).start()
            for a,z in zip(cs,cs[1:]):
                T=[(m.start()+a,m.end()+a,m[0]) for m in TOK.finditer(s[a:z])]
                if not T: 
                    if seg: seg[-1][1]=z
                    continue
                if seg and len(T)<=2 and not (':' in s[a:z]) and a not in qc and not re.search('[.؛]\\s*$',s[max(0,a-3):a]) and T[-1][2]!='و': seg[-1][1]=z; seg[-1][2]+=T
                elif seg and len(seg[-1][2])==1 and seg[-1][2][0][2]=='و': seg[-1][1]=z; seg[-1][2]+=T
                else: seg.append([a,z,T])
            if len(seg)>1 and len(seg[-1][2])==1 and seg[-1][2][0][2]=='و': seg.pop()
            for a,z,T in seg:
                a0=a
                if len(T)>2 and T[0][2]=='و': T=T[1:]
                while T and a<T[0][0] : a+=1
                q=T[-1][1]
                # closing punctuation
                m=re.match(r'[\s)\]»"،:.؛؟!]*',s[q:z]); end=q+len(m[0].rstrip(' ،:؛')) if m else q
                st=T[0][0]
                while st>0 and s[st-1] in '([«"': st-=1
                H=None
                for x,y,w in T[:5]:
                    if len(w)>1 and derived(w,root) and w.translate(F) not in STOP: H=(x,y,w); break
                own=H is not None
                hv=t[om[H[0]]:om[H[1]]] if H else ''
                C=[];skip=False;src=[];neg=set()
                for i,(x,y,w) in enumerate(T):
                    if any(A<=x<Z for k,A,Z in M): continue
                    if KUN.match(w.translate(F)): skip=True; src.append((x,y)); continue
                    if NEG.match(w.translate(F)): neg.add(re.sub('^[وفبل](?=..)','',w.translate(F)) if len(w)>3 else w)
                    if skip: skip=False; src.append((x,y)); continue
                    f=w.translate(F)
                    if f in STOP or (f[:1] in 'وف' and f[1:] in STOP): continue
                    k=stem(w)
                    if len(k)<2: continue
                    C.append((k,x,y,bool(H and x==H[0]) or derived(w,root)))
                nd=sum(not d for *_,d in C)
                masked=any(A<z and Z>a for _,A,Z in M)
                vp=(v,p)
                for o,V1,P1 in pages:
                    if o<om[st]: vp=(V1,P1)
                txt=PM.sub('',t[om[st]:om[end]]).strip()
                pl=(b,vp[0],vp[1],n,j,lc[st],lc[end])
                txt=trim(txt)
                pre=s[max(0,a0-1):a0]
                if CM.match(s[st:end]) and lastex==(j,st) or (CM.match(s[st:end]) and st==T0 and lastex==('para',j-1)):
                    EX.append(('c',ei,j,n,b,lc[st],lc[end],prev,txt)); lastex=(j,nxt(s,end)); continue
                hit=None
                for k,A,Z in M:
                    if k in 'hqv' and A>=st and Z<=end and CM.match(s[Z:end].lstrip(' »)،.؛:"”[]')): hit=(A,Z)
                if hit and sum(1 for k_,x,y,d in C if x<hit[0] and not d)<=1:
                    o=TOK.search(s,hit[1]).start(); EX.append(('c',ei,j,n,b,lc[o],lc[end],prev,trim(re.sub(r'\s+',' ',PM.sub('',t[om[o]:om[end]])).strip()))); lastex=(j,nxt(s,end)); continue
                gl=''
                if H:
                    c_=s.find(':',H[1],H[1]+45); c_=c_ if c_>0 else next((m.start() for m in re.finditer(' [أا]ي ',s[H[1]:H[1]+45])),-1)+H[1]
                    if c_>H[1]: gl=next((k_ for k_,x,y,d in C if x>c_),'')
                rec=dict(gl=gl,inh=a0 in qc,pl=pl,ei=ei,t=re.sub(r'\s+',' ',txt),h=hv,hs=hstem(H[2]) if H else '',own=own,hx=H[0] if H else None,sv=s[st:end],C=C,neg=neg,nd=nd,s0=st,s1=end)
                intro=nd==0 or (nd<=1 and re.search('(?:قال|قوله|انشد|شاعر|راجز|قول|حديث|بيت)',s[a:z]) and s[a:z].rstrip().endswith(':'))
                if intro and (masked or re.search('[:]$',s[a:z].rstrip()) or not own) and prev is not None:
                    EX.append(('i',ei,j,n,b,lc[st],lc[end],prev,'')); lastex=(j,nxt(s,end)) if masked else lastex; continue
                if not own and head: rec['h']=head[0]; rec['hs']=head[1]
                elif own: head=(hv,rec['hs'])
                prev=len(P); P.append(rec)
            if pages: v,p=pages[-1][1:]
    return P,EX
IDF=None
def idf(k): return IDF.get(k,12.)
def group(P):
    n=len(P); post=defaultdict(list); W=[]
    for i,r in enumerate(P):
        w={}
        for k,_,_,d in r['C']: w[k]=(min(4.,idf(k)) if d else idf(k))
        W.append(w)
        for k in w: post[k].append(i)
    big=max(40,n//4)
    adj=defaultdict(dict)
    dset=[{k for k,x,_,d in r['C'] if not (r['hx'] is not None and x==r['hx'])} for r in P]
    bg=[]
    for r in P:
        q=[k for k,*_ in r['C']]; bg.append(set(zip(q,q[1:])))
    for i in range(n):
        if not dset[i]: continue
        c=Counter()
        for k in dset[i]:
            L=post[k]
            if len(L)>big and len(dset[i])>2 and idf(k)<6: continue
            for o in L:
                if o>i: c[o]+=1
        for o,k in c.items():
            if k>=1 and same(P,W,dset,bg,i,o): 
                s=sum(W[i][x] for x in dset[i]&dset[o]); adj[i][o]=adj[o][i]=s
    # stars
    for i,r in enumerate(P):
        L=len(r['C']); r['q']=(1 if r['own'] else 0)+(1.5 if ':' in r['t'][:60] or ' أي' in r['t'][:60] else 0)+min(vfull(r['t']),.9)*2-(0 if 3<=L<=15 else .8 if L<45 else 2)-.25*len(re.findall('قَ?الَ?|عَ?نِ? ?ابْ?نِ?',r['t']))-(1 if len(r['t'])>600 else 0)
    free=set(range(n)); G=[]
    def val(i): 
        bs={P[o]['pl'][0] for o in adj[i] if o in free}|{P[i]['pl'][0]}; return (len(bs)+P[i]['q']*.8,-i)
    import heapq
    h=[(-val(i)[0],i) for i in range(n)]; heapq.heapify(h)
    while h:
        s,i=heapq.heappop(h)
        if i not in free: continue
        v=val(i)[0]
        if h and -v>h[0][0]+1e-9: heapq.heappush(h,(-v,i)); continue
        mem=[o for o in adj[i] if o in free]; free-={i,*mem}
        G.append([i]+sorted(mem,key=lambda o:(P[o]['pl'][0],o)))
    return G
def pt(r):
    if 'pt' not in r:
        z=r['sv'];o=set()
        for m in re.finditer(r'\(([^()]*)\)?',z):
            for w in TOK.findall(m[1]):
                f=w.translate(F)
                if f in STOP or (f[:1] in 'وف' and f[1:] in STOP) or len(stem(w))<2: continue
                o.add(stem(w))
        k=z.find(')')
        if k>0 and '(' not in z[:k]:
            for w in TOK.findall(z[:k]):
                if w.translate(F) not in STOP and len(stem(w))>1: o.add(stem(w))
        h=next((k for k,x,_,_ in r['C'] if x==r['hx']),None); o.discard(h); r['pt']=o
    return r['pt']
def same(P,W,D,bg,i,o):
    a,b=P[i],P[o]
    A,Bs=D[i],D[o]; sh=A&Bs
    wa=sum(W[i][k] for k in A); wb=sum(W[o][k] for k in Bs); ws=sum(W[i][k] for k in sh)
    if wa>wb: i,o,a,b,A,Bs,wa,wb=o,i,b,a,Bs,A,wb,wa
    cont=ws/wa if wa else 0
    if cont<.55: return False
    ds=dict((k,d) for k,_,_,d in a['C']); nn=sum(not ds.get(k) for k in sh)
    if len(sh)==1 and (len(A)==1 or len(Bs)==1):
        q=next(iter(sh)); wf=lambda r:{re.sub('(?<=...)ا$','',re.sub('^[وف]?(?:ال)?','',w)) for k_,x,y,d in r['C'] if k_==q for w in [r['sv'][x-r['s0']:y-r['s0']].translate(F)]}
        if not wf(a)&wf(b): return False
    if len(A)<=5 and any(x in SETOF and SETS[SETOF[x]]&sh for x in A^Bs): return False; nn=sum(not ds.get(k) for k in sh)
    # sign words
    if a['neg']!=b['neg']:
        if a['neg']-b['neg'] and len(A)<12: return False
        if b['neg']-a['neg'] and wb<1.6*wa: return False
        if (a['neg']^b['neg'])&{'ضد','نقيض','خلاف'}: return False
    un=A-Bs
    for k in un:
        s=SETOF.get(k)
        if s is not None and (SETS[s]&(Bs-A)): return False
    if len(A)<=3 and any(x in SETOF for x in Bs-A) and wa/wb<.7: return False
    k=len(sh); hs=a['hs'],b['hs']; eq=bool(hs[0]) and hs[0]==hs[1] or a['hs'].removeprefix('ال')==b['hs'].removeprefix('ال')!=''
    conf=eq and vconf(a['h'],b['h'])
    bs=len(bg[i]&bg[o])/max(1,len(bg[i]))
    if k>=5 and cont>=.72 and bs>=.4: return eq or bs>=.7
    if k>=4 and cont>=.7 and eq and not conf and bs>=.3: return True
    if eq and not conf and A==Bs and (nn or k>=2 or a['h'] and a['t'].startswith(a['h'])): return True
    if nn==0 and k<3: return False
    if k>=4 and cont>=.9 and bs>=.7: return True
    if k<5 and a['own'] and b['own'] and a['gl'] and b['gl'] and a['gl'] not in Bs and b['gl'] not in A: return False
    if eq and not conf and k>=2 and cont>=.99 and bs>=.99: return True
    if eq and not conf and {B[a['pl'][0]],B[b['pl'][0]]}=={'qamus','taj'}:
        t_=a if B[a['pl'][0]]=='taj' else b; Q=Bs if t_ is a else A; PT=pt(t_)-{t_['hs'].removeprefix('ال')}
        if PT and Q and len(PT&Q)>=.8*len(PT|Q)-1e-9 and all(x in PT for x in Q): return True
    if eq and not conf:
        if k>=3 and cont>=.72: return wa/wb>.2
        if k==2 and cont>=.99 and wa>=6 and wa/wb>.4 and not any(x in SETOF for x in Bs-A): return True
        if k==2 and cont>=.85 and wa>=9: return wa/wb>.45 and not any(x in SETOF for x in Bs-A)
        if k==1 and cont>=.99 and len(A)==1 and len(Bs)==1 and wa>=4.5 and (a['own'] or a['inh']) and (b['own'] or b['inh']): return True
    return False
def adds(lead,m):
    "stretches of m whose words the lead lacks"
    S={k for k,*_ in lead['C']}; out=[]; cur=[]
    for k,x,y,d in m['C']+[(None,0,0,0)]:
        if k is not None and k not in S: cur.append((x,y,d))
        else:
            if sum(not c[2] for c in cur)>=2 : out.append((cur[0][0],cur[-1][1]))
            cur=[]
    return out
def cutadd(E,m,a,z):
    t=E[m['ei']][6][m['pl'][4]]; om=omap(t); s=bare(t); lo=m['s0']; hi=m['s1']
    k=max([lo]+[s.rfind(c,lo,a)+1 for c in '،.؛:()']); 
    if len(TOK.findall(s[k:a]))<=4: a=k
    k=min([hi]+[x for x in (s.find(c,z,hi) for c in '،.؛:()') if x>=0])
    if len(TOK.findall(s[z:k]))<=4: z=k
    return re.sub(r'\s+',' ',PM.sub('',t[om[a]:om[z]])).strip(' ،:؛.()')
def work(c):
    global IDF
    IDF=pickle.load(open('idf.pkl','rb')); roots,E=pickle.load(open(f'ge/{c}.pkl','rb')); X=pickle.load(open(f'gx/{c}.pkl','rb')); out={}
    for r in roots:
        P,EX=passages(r,[(i,E[i]) for i in roots[r]],X); G=group(P); R=[]
        for g in G:
            L=P[g[0]]; ad=[]
            for q,o in enumerate(g[1:],1):
                m=P[o]
                if m['hs'].removeprefix('ال')==L['hs'].removeprefix('ال') and vconf(L['h'],m['h']): ad.append((q,m['h'],1))
                for a,z in adds(L,m): ad.append((q,cutadd(E,m,a,z)))
            R.append(dict(g=g,a=ad))
        for x in P: x.pop('C'); x.pop('nd'); x.pop('sv'); x.pop('pt',0)
        out[r]=(P,EX,R)
    pickle.dump(out,open(f'go/{c}.pkl','wb'),protocol=5)
    return c,len(roots),sum(len(x[0]) for x in out.values()),sum(len(x[2]) for x in out.values())
if __name__=='__main__':
    os.makedirs('go',exist_ok=True)
    cs=[int(x) for x in sys.argv[1:]] or range(32)
    with Pool(4) as p:
        for r in p.imap_unordered(work,cs): print(*r,flush=True)
