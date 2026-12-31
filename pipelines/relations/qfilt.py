import pickle,json,re,os,sys
sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../build')); from fits import fits
from collections import Counter
R=pickle.load(open('quran1.pkl','rb')); wr=json.load(open('qwr.json')); c=Counter()
FN=set('من الى الي لا لو ان انا انه انها انهم ما في هل بل ام اما قد اذ اذا عن على علي لم لما الا كلا ثم حتى حتي لن لولا الذين الذي التي التى بالتي بلى بلي فان ومن فمن وان فلن مما ممن عليها منها منهم منه وما ولا ولو فلو فلولا كانهن مع كل يا هو هي ذا اي مولى فيه فيها عليه عليهم اليه الينا ايان'.split())
def b(w): return re.sub('[إأآٱ]','ا',re.sub('[^ء-يٱ]','',w))
def f(w):
    x=b(w); return x in FN or (x[:1] in 'وف' and x[1:] in FN)
W=str.maketrans('ويء','ووو')
QT={}
for s,v,t in json.load(open('quran.json')): QT[s,v]=t.split(' ')
def word(s,v,w): return re.sub('[^\u0621-\u0652\u0670]','',(QT[s,v][w-1] if w<=len(QT[s,v]) else '').replace('\u0670','ا').replace('ٱ','ا'))
def ok(g,r,w,at,pre):
    if g==r: return True
    if g and len(g)==len(r) and g.translate(W)==r.translate(W): return True
    x=re.sub('^[وف][\u064b-\u0650]?(?=...)','',word(*at)); core=re.sub('(?:هم|هن|ها|كم|نا|ه|ك|وا|ون|ين|ان|ات|ت)[\u064b-\u0652]*$','',x)
    if g and any(len(y)>1 and fits(y,r)==2 for y in {word(*at),x,core}): return True          # the book gives the word this root, and its letters agree: يَزِفُّونَ under و ز ف
    if not g and f(w): return bool(re.search('(?<![ء-ي])[وف]?'+re.sub('^[وف](?=..)','',b(w)).replace('ا','[اأإآ]')+'(?![ء-ي])',pre))      # a particle, in the entry that speaks of it just before
    if not g: return not f(w) and not any(ch in 'ءوي' and 0 for ch in r) and len(b(w))>=len(r)-1 and all(ch in b(w).replace('ا','ء').replace('ئ','ء').replace('ؤ','ء').replace('ى','ي') or ch in 'ءوي' for ch in r) and sum(ch not in 'ءوي' for ch in r)>=2
    return False
out=[]
for r in R:
    vs=[]
    for s,v,ws in r['vs']:
        k=[w for w in ws if ok(wr.get(f'{s}:{v}:{w}'),r['r'],r['w'] if not wr.get(f'{s}:{v}:{w}') else '',(s,v,w),r['pre'])]
        if k: vs.append([s,v,k])
    if vs: r['vs']=vs; out.append(r); c['keep']+=1
    else: c['drop']+=1
print(c,len({r['r'] for r in out}),len({(v[0],v[1]) for r in out for v in r['vs']}),'verses quoted'); pickle.dump(out,open('quran2.pkl','wb'))
