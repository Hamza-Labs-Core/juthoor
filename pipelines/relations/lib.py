import re,pickle,sys,json,random
from multiprocessing import get_context; Pool=get_context('fork').Pool          # Python 3.14 starts a worker without what this file has read
DIA=re.compile('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]'); PM=re.compile(r'⟦(\d+):(\d+)⟧')
def run(fn,args=()):
    with Pool(4) as p: r=p.starmap(_j,[(fn,k,args) for k in range(4)])
    return [x for y in r for x in y]
def _j(fn,k,args):
    out=[]
    for rec in pickle.load(open(f'P{k}.pkl','rb')): out+=fn(rec,*args)
    return out
def omap(t):
    "bare offset -> original offset"
    m=[];i=0
    marks={q for x in PM.finditer(t) for q in range(*x.span())}
    for i,c in enumerate(t):
        if i in marks or not DIA.match(c): m.append(i)
    m.append(len(t)); return m
def orig(t,m,a,b):
    "original text for bare span a..b, with the vowel marks that follow its last letter"
    return t[m[a]:m[b] if b<len(m) else len(t)]
def pageat(rec,o):
    v,p=rec[4],rec[5]
    for x in PM.finditer(rec[6],0,o): v,p=int(x[1]),int(x[2])
    return v,p
H=str.maketrans({'أ':'ء','إ':'ء','ؤ':'ء','ئ':'ء','ٱ':'ا','ة':'ه','ى':'ي','آ':'ا'})
WK='اويء'; AUG=set('سءلتمونيهاطدةى')
from functools import lru_cache
SUFF='(?:(?:نا)?كمو(?:ه|ها|هم|هن)|تمو(?:ه|ها|هم|هن)|تما|تم|تن|تمو|(?:يات|وات|يان|وان|تان|تين|يين|يون|اوي|اني|انيه|يه|ات|ان|ون|ين|وا|نا|ت|تا|اء|اءه|ه|ا|ي|و|ن)?(?:هما|هم|هن|ها|ه|كما|كم|كن|ك|ني|نا|ي)?)'
def _rx(root):
    weak=[i for i,c in enumerate(root) if c in 'ويء']
    dbl={i for i in range(1,len(root)) if root[i]==root[i-1]}
    alts=[]
    for miss in [None]+weak:
        p=[]
        for i,c in enumerate(root):
            if i in dbl: p.append('[اوي]?'+re.escape(c)+'?'); continue
            if i==miss: continue
            if c in 'وي': x='[اويء]' if c=='ي' or i else '[وءات]' if c=='و' else '[اويء]'
            elif c=='ء': x='[ءاوي]'
            else: x=re.escape(c)
            if i: x='(?:[اويتطدنمء]{0,2}?)'+x
            p.append(x)
        alts.append(''.join(p))
    return re.compile('^(?:[وفبكلس]{0,2})(?:ال|لل)?(?:[ميتناءسو]{0,4}?)(?:'+'|'.join(alts)+r')(?:'+SUFF+')$')
@lru_cache(20000)
def rx(root): return _rx(root)
@lru_cache(400000)
def derived(w,root):
    w=re.sub('[^ء-ي]','',DIA.sub('',w)).translate(H)
    if len(re.sub('[اويء]','',root))==0: return False
    return bool(rx(root).match(w)) and len(w)>=2
W='[ء-ي]+'; Q=r'[ ()\[\]«»"“”*]'; S=Q+'+'; G=Q+'*'
