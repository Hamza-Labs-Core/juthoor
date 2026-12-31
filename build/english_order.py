# Puts the English meanings of each word of the lexicon (page/data/morph) in the order of their use, the usual one first: الشباب is "youth" before "styptic pencil". They came in the order of the alphabet.
# A meaning moves up by how often the pairs in the modern list say it of this word, and by how common it is in English. Run once after morph_export.py and morph_split.py; the result is in the repository.
# usage: python3 build/english_order.py juthoor-all-words.db     needs the package wordfreq     a minute
import sys, os
import json, glob, unicodedata, re, math, sqlite3, collections
from wordfreq import zipf_frequency as Z
N=lambda s:re.sub('[\u064b-\u065f\u0670]','',s).replace('أ','ا').replace('إ','ا').replace('آ','ا').replace('ٱ','ا').replace('ى','ي').replace('ة','ه')
c=sqlite3.connect(sys.argv[1])
stem=lambda e:re.sub('(ies)$','y',e) if e.endswith('ies') else re.sub('(?<=[a-z]{3})(s|es|ed|ing)$','',e)
def pre(t):
    for p in ('وال','بال','كال','لل','ال','و','ب','ل'):
        if t.startswith(p) and len(t)-len(p)>2: yield t[len(p):]
    yield t
co=collections.defaultdict(collections.Counter); cw=collections.Counter()
for ar,en in c.execute("select phrase,english from phrase where english!=''"):
    E={stem(x) for x in re.findall('[a-z]+',en.lower())}; A=set()
    for t in N(ar).split(): A.update(pre(t))
    for a in A: cw[a]+=1; co[a].update(E)
STOP=set('a an the of to be in on at for with by or and one s sb sth it from up out as is not make do'.split())
def forms(lex,stems):
    return {N(x) for x in [lex,*stems]}
L={};S=collections.defaultdict(set)
for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../page/data/morph/s-*.json'))):
    d=json.load(open(f))
    for i,l in enumerate(d['l']): L.setdefault(tuple(l[:4]),l[4])
    for r in d['s']: S[tuple(d['l'][r[3]][:4])].add(r[2])
# read by eye, where the counts say another than the usual one
HAND = {'قَضَاء': 'judiciary', 'بَقِي': 'remain', 'عَرَض': 'present', 'أَقَام': 'establish', 'تَقَاسَم': 'distribute among themselves', 'سَلَّم': 'greet', 'قَدَّر': 'value', 'يَمِين': 'right side', 'ظُهْر': 'noon', 'فَرْد': 'individual', 'نَعَم': 'grazing livestock', 'وَالِد': 'father and mother', 'تَقَدَّم': 'advance', 'مُؤَلِّف': 'author'}
nfc = lambda s: unicodedata.normalize('NFC', s); HAND = {nfc(k): v for k, v in HAND.items()}
def order(k):
    lex,root,g,pos=k; gs=g.split(';'); F=forms(lex,S[k]); n=sum(cw[x] for x in F)
    def sc(x):
        w=[y for y in re.findall("[a-z]+",x.lower()) if y not in STOP]; 
        if not w: return -9
        z=min(Z(y,'en') for y in w)-.9*(len(w)-1)-(2.5 if '(' in x else 0)-(1.5 if re.match('(in|by|at|of|on|out|for|the) ',x) else 0)-(1 if '!' in x else 0)
        k=min(sum(co[f][stem(y)] for f in F) for y in w)
        return .45*z+1.6*math.log2(1+k)/math.log2(3+n)*2.2
    return sorted(gs,key=lambda x: (HAND.get(nfc(lex)) != x, -sc(x))), n

# الشباب came as the plural of شَبّ, and is a word of its own: (word, its stem) -> the word, its root, its English
OWN = {('شَبّ', 'شَبَاب', 'noun'): ['شَبَاب', 'شبب', 'youth', 'noun', -8.6]}; own = {tuple(nfc(x) for x in k): v for k, v in OWN.items()}
n = 0; new = {k: ';'.join(order(k)[0]) for k in L if ';' in k[2] and k[3] != 'noun_prop'}
for f in sorted(glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../page/data/morph/s-*.json'))):
    old = open(f, encoding='utf-8').read(); d = json.loads(old)
    for l in d['l']:
        g = new.get(tuple(l[:4])); n += bool(g and g != l[2]); l[2] = '' if l[2] == 'TBA' else g or l[2]
    for r in d['s']:
        o = own.get((nfc(d['l'][r[3]][0]), nfc(r[2]), d['l'][r[3]][3]))
        if o: d['l'].append(o); r[3] = len(d['l']) - 1; r[4], r[5] = next((x[4], x[5]) for x in d['s'] if x[5] == 'ms' and d['l'][x[3]][3] == 'noun')
    out = json.dumps(d, ensure_ascii=False, separators=(',', ':')); 
    if out != old: open(f, 'w', encoding='utf-8').write(out)
print(n, 'words with their meanings in a new order')
