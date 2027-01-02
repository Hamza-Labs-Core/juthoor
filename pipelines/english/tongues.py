"""The other languages: gives each word of the trees its meanings in them, from pairs.jsonl (langs.py).
usage: python3 -I tongues.py PAIRS.jsonl SOURCES.jsonl.xz WORDS.jsonl SITE_DATA_DIR OUT_DIR LANGUAGE...
A pair is taken as it stands when its source says it of that meaning: an article of the French Wiktionary, a word of the German one that lists the Arabic, a meaning of a wordnet.
The tables of the English Wiktionary say only which words translate an English word, not in which of its meanings. So a word is taken from them only when two English words of this Arabic word lead to it, or when the English word has one meaning,
or when it has one word alone in this language and the Arabic is not in doubt: no other Arabic word stands beside that English word, or the French, German or Polish Wiktionary lists this Arabic word with that meaning.
"""
import sys, os, re, json, lzma, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from norm import *
pairs, sfile, wfile, site, out = sys.argv[1:6]; WANT = sys.argv[6:]; os.makedirs(out, exist_ok=True)
SRC = [json.loads(l) for l in (lzma.open if sfile.endswith('.xz') else open)(sfile, 'rt', encoding='utf-8')]; WORDS = [json.loads(l) for l in open(wfile, encoding='utf-8')]
def gloss(t): return re.sub(r'^(?:to be|to|an?|the|be) (?=\w)', '', re.sub(r'\s+', ' ', re.sub(r'\([^)]*\)|\[[^\]]*\]', '', t)).strip(' .').lower())
def glosses(d, p):
    """The English words of an Arabic word, as plain as a headword"""
    g = set()
    for s, l in (d or (p[0][5] if p and len(p[0]) > 5 and p[0][5] else {}) or {}).items():
        if s == 'lane': continue
        for i in l:
            for t in SRC[i].get('en', []): g |= {gloss(x) for x in re.split(r'[,;/:]', t) if len(x) < 40}
    return g - {''}
KEY = lambda w, k: (bare(hamza(norm(w))), k == 'v')
at = collections.defaultdict(list)
for i, r in enumerate(WORDS): at[KEY(r[1], r[2])].append(i)
G = {}
def gl(i):
    if i not in G: G[i] = glosses(WORDS[i][3], None)
    return G[i]
def who(w, k, english):
    """The words of the trees that this Arabic word may be: the harakat agree, and among several the English decides"""
    n = norm(w); o = []
    for v in ((False, True) if not k else (k == 'v',)):
        for i in at.get((bare(hamza(n)), v), ()):
            m = norm(WORDS[i][1])
            if m == n: o.append((i, 2))
            elif fits(n, m) or fits(hamza(n), hamza(m)): o.append((i, 1))
    best = [i for i, x in o if x == 2]
    if best: return best
    o = [i for i, _ in o]; seen = [i for i in o if gl(i) & english]
    return seen or (o if len({norm(WORDS[i][1]) for i in o}) == 1 and not (english and gl(o[0])) else [])
WD = []; P = collections.defaultdict(list); heads = collections.defaultdict(lambda: collections.defaultdict(set))
XZ = '.xz' if pairs.endswith('.xz') else ''; read = lambda f: (lzma.open if XZ else open)(f, 'rt', encoding='utf-8')
for l in read(pairs):
    e = json.loads(re.sub(r'\[\[(?:[^\[\]|]*\|)?([^\[\]]*)\]\]', r'\1', l)) if '[[' in l else json.loads(l)
    e['t'] = [x for x in (x[2:] if x.startswith('[[') else x for x in e['t']) if x.strip() and not re.search(r'\[\[|\]\]|\{\{|<\w', x)]          # a link that the table cut in the middle is no word
    if not e['t']: continue
    if e['l'] in WANT: P[e['l']].append(e)
    if e['s'] == 'wd': WD.append(e)
# which English words a foreign word translates: from the tables themselves, whatever the Arabic
for l in read(os.path.dirname(pairs) + '/heads.jsonl' + XZ):
    c, h, v, t = json.loads(l)
    if c in WANT or c in ('fr', 'de', 'pl'):
        for x in t: heads[c][(x, v)].add(h)
HARSH = re.compile(r'\b(?:negro|negress|nigger|nigga|whore|slut|faggot|fuck|cunt|retard)', re.I); BAD = {c: {x for (x, _), h in heads[c].items() if any(HARSH.search(y) for y in h)} for c in WANT}          # no slur, in any language
AGREED = collections.defaultdict(set); BESIDE = collections.defaultdict(set)
for e in WD:
    for x in e['t']: AGREED[bare(norm(e['w']))] |= heads[e['l']][(x, e['k'] == 'v')]
S = {'wf': 0, 'wd': 1, 'wn': 2, 'wt': 3}
for c in WANT:
    BESIDE.clear()
    for e in P[c]: BESIDE[(e['e'], e['k'])].add(bare(norm(e['w'])))
    R = collections.defaultdict(list); N = collections.Counter()
    for e in P[c]:
        k = e['k']; v = k == 'v'; H = heads[c]
        eng = {gloss(x) for x in e['e'].split(',')} if e['e'] else set()
        if e['s'] in ('wd', 'wf'): eng = set().union(*[H[(t, v)] for t in e['t']]) if e['s'] == 'wd' else set()
        for i in who(e['w'], k, eng):
            g = gl(i); t = e['t']
            if e['s'] == 'wt' and not e['x']: t = [x for x in t if len(H[(x, v)] & (g | eng)) > 1 or len(t) == 1 and (len(BESIDE[(e['e'], k)]) < 2 or e['e'] in AGREED[bare(norm(e['w']))] and len(H[(x, v)]) < 5)]
            elif e['s'] == 'wn':          # the word's own English must name that meaning, and a word that the tables know must be a word for it there too
                both = len(eng & g); sure = both > 1 or both * 2 > len(eng)          # "roast" alone does not make شوى mean to mock: most of that meaning's English words, or two of them, must be this word's too
                if not sure: t = [x for x in t if len(H[(x, v)] & g) > 1]; N['a wordnet against the English'] += not t
                t = sorted([x for x in t if H[(x, v)] & (g | eng)], key=lambda x: -len(H[(x, v)] & (g | eng)))
            elif e['s'] == 'wd' and g and H[(t[0], v)] and not H[(t[0], v)] & g: N['a table against the English'] += 1; continue
            if e['s'] != 'wf': t = [x for x in t if x not in BAD[c]]
            if t: R[i].append([S[e['s']], t, e['e'].split(',')[0]])
    # each meaning once: lines that share a word are one
    M = {}
    for i, l in R.items():
        o = []
        for s, t, e in sorted(l, key=lambda x: x[0]):
            if s == 0: o.append([[0], list(dict.fromkeys(t)), 1]); continue
            same = next((q for q in o if not q[2] and set(q[1]) & set(t)), None)
            if same: same[1] += [x for x in t if x not in same[1]]; same[0] += [s] if s not in same[0] else []
            else: o.append([[s], list(dict.fromkeys(t)), 0])
        M[i] = o
    with open(f'{out}/{c}.jsonl', 'w', encoding='utf-8') as f:
        for i in sorted(M): f.write(json.dumps([i, M[i]], ensure_ascii=False) + '\n')
    # which English meaning this language's own Wiktionary has in mind when it lists the Arabic word: by it the English meanings are put in order
    if c in ('fr', 'de', 'pl'):
        with open(f'{out}/lead-{c}.jsonl', 'w', encoding='utf-8') as f:
            for i, l in R.items():
                v = WORDS[i][2] == 'v'; q = sorted({h for s, t, _ in l if s == 1 for x in t for h in heads[c][(x, v)]} & gl(i))
                if q: f.write(json.dumps([WORDS[i][0], ('v:' if v else '') + WORDS[i][1], q], ensure_ascii=False) + '\n')
    print(c, len(M), 'words', dict(N))
