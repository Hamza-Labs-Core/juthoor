import pickle,json,re
from collections import Counter
R=pickle.load(open('quran1.pkl','rb')); wr=json.load(open('qwr.json')); c=Counter()
FN=set('من الى الي لا لو ان انا انه انها انهم ما في هل بل ام اما قد اذ اذا عن على علي لم لما الا كلا ثم حتى حتي لن لولا الذين الذي التي التى بالتي بلى بلي فان ومن فمن وان فلن مما ممن عليها منها منهم منه وما ولا ولو فلو فلولا كانهن مع كل يا هو هي ذا اي مولى فيه فيها عليه عليهم اليه الينا ايان'.split())
def b(w): return re.sub('[إأآٱ]','ا',re.sub('[^ء-يٱ]','',w))
def f(w):
    x=b(w); return x in FN or (x[:1] in 'وف' and x[1:] in FN)
W=str.maketrans('ويء','ووو')
def ok(g,r,w):
    if g==r: return True
    if g and len(g)==len(r) and g.translate(W)==r.translate(W): return True
    if g and {g,r} in ({'رعي','رعن'},{'برهن','بره'},{'صدي','صدد'},{'سوع','سوعه'},{'لمم','هلم'},{'وسس','وسوس'},{'قرر','وقر'},{'يدي','يدد'}): return True
    if not g: return not f(w) and not any(ch in 'ءوي' and 0 for ch in r) and len(b(w))>=len(r)-1 and all(ch in b(w).replace('ا','ء').replace('ئ','ء').replace('ؤ','ء').replace('ى','ي') or ch in 'ءوي' for ch in r) and sum(ch not in 'ءوي' for ch in r)>=2
    return False
out=[]
for r in R:
    vs=[]
    for s,v,ws in r['vs']:
        k=[w for w in ws if ok(wr.get(f'{s}:{v}:{w}'),r['r'],r['w'] if not wr.get(f'{s}:{v}:{w}') else '')]
        if k: vs.append([s,v,k])
    if vs: r['vs']=vs; out.append(r); c['keep']+=1
    else: c['drop']+=1
print(c,len({r['r'] for r in out}),len({(v[0],v[1]) for r in out for v in r['vs']}),'verses quoted'); pickle.dump(out,open('quran2.pkl','wb'))
