"""What the page loads: data/en/NNN.json, the English of a root's words in one file, only when a reader has turned English on; data/enl/NNN.json, Lane's entries whole, only when the English tab is opened.
usage: python3 -I shards.py SOURCES.jsonl WORDS.jsonl SITE_DATA_DIR LEAD.jsonl...      LEAD: which of the English meanings the other Wiktionaries have in mind (tongues.py)
A file: { "r": { root: { word or "v:" + word: row } }, "w": { letters: { word: row } } }
row: [label, [[source, [meanings], place, word there if another], ...], [what, parent, "v" or "", source of the link, number of links more] or absent]
source: 0 Wiktionary 1 Camel Morph 2 VICAV 3 Wikidata 4 Salmoné 5 Lane (here only his first meaning, when no other source has the word)
"""
import sys, os, re, json, glob, lzma, collections, shutil, urllib.parse
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from norm import *
sfile, wfile, site = sys.argv[1:4]; LEAD = collections.defaultdict(collections.Counter); [LEAD[(r, k)].update(q) for f in sys.argv[4:] for r, k, q in map(json.loads, open(f, encoding='utf-8'))]; ORDER = ['wikt', 'camel', 'vicav', 'wikidata', 'salmone', 'lane']; FILES = 128
SRC = [json.loads(l) for l in (lzma.open if sfile.endswith('.xz') else open)(sfile, 'rt', encoding='utf-8')]
def shard(s):
    h = 0
    for x in s: h = (h * 31 + ord(x)) & 0xffffffff
    return h % FILES
letters = lambda w: re.sub('^ا[ءئويت]ت(?=..)', 'ات', re.sub('ى', 'ي', re.sub('ى$', 'ا', re.sub('[أإآٱ]', 'ا', bare(w)))))
AR = '[\u0600-\u06ff]+'
SEE = re.compile(r'^[\s\[(]*(?:and|or)?\s*(?:[Ss]ee|q\. v|syn\. with|same as|the same as)\b.{0,60}$')
POINT = re.compile(rf'^(?:(?:\([^)]*\) )?(?:elative degree|verbal noun|active participle|passive participle|instance noun|feminine|plural|diminutive|singulative|alternative form|alternative spelling|noun of place|relative adjective|causative|passive) of {AR}[^:;,]*)(?:[:;,]\s*|$)')
ONLY = re.compile(rf'^[\u0600-\u06ff\s,;]*(?:(?:synonym|rare form|alternative form|alternative spelling|plural|feminine|verbal noun|active participle|passive participle|instance noun|singulative|diminutive|fem|pl|inf)\b\.?)? ?(?:of|for) {AR}[\u0600-\u06ff\s]*(?:\([^)]*\))?[\s.]*$')          # a line that only names another word says nothing of what this one means
def senses(e):
    if 'z' not in e: e['z'] = senses_(e)
    return e['z']
def senses_(e):
    l = [x for x in e.get('en', []) if not (e['s'] == 'lane' and SEE.match(x))]
    if e['s'] == 'salmone': l = [re.sub('^[IVX]+\\], ?', '', x.replace('اْ', 'ا').replace('يْ', 'ي').replace('وْ', 'و') if re.search('[\u064f\u0650][وي]\u0652|ا\u0652', x) else x) for x in l]; l = [y for x in l for y in [re.sub(r'^[\s,;.\]]+', '', re.sub(r'\[ ?coll\. ?\],? ?', '(colloquial) ', re.sub(r'^(?:[A-Z]|[IVX]+|\d+|alif|Egy\.)$', '', re.sub(r'^([^\[\]]{1,22}?) ?\]$', r'\1', re.sub(r'^[^\[\]]{0,20}\][\s,]*(?=\S)', '', re.sub(r' ([IVX]+\b|\d+t?)\]?$', '', x))))))] if re.search('[a-z]{2}', y.replace('(colloquial)', ''))]
    if e['s'] == 'lane': l = [re.sub(r'^\((?:[A-Z][\w.]*|&c\.?|and|in|art\.|the|some|copies|of|[\s,;*\u0600-\u06ff]|\[[^\]]*\])+\)\s*', '', x) for x in l]
    l = [re.sub(r' ?\[Egy\.?\]?$', '', x) for x in l]
    return list(dict.fromkeys(y for x in l if x and not ONLY.match(x) and re.search('[A-Za-z]', y := re.sub(r'[\s,;:]+$', '', x)) and y != 'Egy.]'))
BAD = re.compile(r'^(?:app|aor|pers|expl|in the CK|or|and|i\. ?e|as|accord|also|applied|used|originally|said|a word|a dial|you say|one says|see|means|signif|thus|like|namely|a certain|a sort|a kind|a species|the name|name of|a name|of|which|who|that|a pl|pl|&c|etc|a man|one|he who|the act|(?:n|inf|part|act|pass|syn|contr|dim|fem|masc|coll|quasi)\.? ?(?:n\.|of|$))\b', re.I)
STOP = set('to be or become the a an of in with for by at on and from was is it he his her one something someone make made get have had as up out not very'.split())
stems = lambda t: {re.sub('(?:ing|ed|es|s|e|y|ies|ness|er|or)$', '', x)[:7] for x in re.findall('[a-z]{3,}', t.lower())} - STOP
def cut(t, lane, most=22):
    """The first words that say the meaning, if they can stand alone"""
    t = re.sub(r'\[ ?coll\. ?\],? ?', '', t); t = re.sub(r'\((?:assumed )?tropical:\)', '', t); t = t.replace('[', '').replace(']', '') if lane else re.sub(r'\[[^\]]*\]', '', t); t = re.sub(rf'\([^()]*{AR}[^()]*\)', '', t); t = re.sub(r'\((?:ʔ|ʕ|[a-zāēīōūḥḍṭẓšṣḡġḏṯʔʕ]*[āēīōūḥḍṭẓšṣḡġḏṯʔʕ][^()]*)\)', '', t); t = re.sub(r'\s+', ' ', t).strip(' ,;:.…')
    t = re.sub(r'^\(colloquial\) *', '', t)
    if not re.search('[A-Za-z]', t): return ''
    if lane: t = re.sub(r'^(?:aor|inf|and|or)\\b.{0,140}?(?=(?:He|It|She|They|A|An|The) )', '', t)
    if lane:                                                       # Lane writes in sentences: a short one is taken whole, or not at all
        o = re.split(r'(?<=[a-z\)])(?<!\bi)(?<!\be)(?<!\bpl)(?<!\bq)(?<!\bv)[.;:](?: |$)', t)[0].strip(' ,'); return '' if len(o) > 36 or re.search(AR, o) or BAD.match(o) or o.count('(') != o.count(')') else o
    whole = re.split(';', t)[0].strip(' .,')
    if len(whole) <= most + 6 and not re.search(AR, whole) and whole.count('(') == whole.count(')') and not BAD.match(whole): return whole
    items = [x.strip(' .') for x in re.split(r'[,;](?![^()]*\))', t) if x.strip(' .')]; o = items[0] if items else ''; o = '' if re.search(r'[\[\]]', o) else o
    if len(o) > 34: o = re.sub(r'\s+', ' ', re.sub(r'\([^()]*\)', '', o)).strip()
    if len(o) > 34 or len(o) < 2 or re.search(AR, o) or BAD.match(o) or o.count('(') != o.count(')'): return ''
    for x in items[1:3]:
        if len(o) + len(x) + 2 <= most and not BAD.match(x) and not re.search(AR + '|[()]', x): o += ', ' + x
        else: break
    return o
HARSH = re.compile(r'\b(?:negro|negress|nigger|bastard|whore|slut|cripple|penis|phallus|vulva|vagina|faggot|fuck|shit)', re.I)          # an old book's word that wounds stays in the book's text, and off the tree when another says it
plainly = lambda t: re.sub(r'^(?:to be|to|an?|the|be) (?=\w)', '', re.sub(r'\s+', ' ', re.sub(r'\([^)]*\)|\[[^\]]*\]', '', t)).strip(' .').lower())
def label(es, w, lead={}):
    """A few whole words for the fruit. Never a piece of a phrase: when nothing short is whole there is none. Of a long list the meaning is taken that another source has too, so كافر is not "farmer"."""
    c = []; said = {s: set().union(*[stems(' '.join(senses(x)[:4])) for x in es if x['s'] == s]) for s in {x['s'] for x in es} - {'lane'}}
    for e in es:
        o = [x for x in senses(e)]; other = set().union(*[stems(' '.join(senses(x)[:3])) for x in es if x['s'] != e['s'] and x['s'] != 'lane'] or [set()])
        if any(not NAME(x) for x in es) and NAME(e): continue
        for j, t in enumerate(o[:6]):
            t = POINT.sub('', t); l = cut(t, e['s'] == 'lane')
            if not l or '[' in l or ']' in l or (other and len(es) > 1 and re.match(r'(?:an? )?(?:male|female)? ?(?:given name|surname)', l)): continue
            votes = sum(bool(stems(l) & v) for s, v in said.items() if s != e['s'])
            led = max([lead.get(plainly(x), 0) for x in re.split(r'[,;/:]', t)] or [0])
            c.append((e['s'] == 'lane', bool(HARSH.search(l)), -led if led > 1 else 0, -min(votes, 3) if votes > 1 else 0, -led, not (other & stems(t)) if other else False, len(c), l, e['s']))
    if not c: return ''
    *_, o, s = min(c, key=lambda x: x[:7])
    if s in ('salmone', 'lane') and not re.match(r'(?:God|Allah|I\b|[A-Z][\w-]+ [A-Z]|[A-Z]+\b)', o): o = o[0].lower() + o[1:]
    return o
NAME = lambda e: e.get('k') == 'p' or all(re.match(r'(?:an? )?(?:male |female |unisex )?(?:given name|surname|name of)|a (?:male|female|unisex)?.{0,25}(?:given name|surname)|surname', x) for x in e.get('en') or ['x'])
def entry(e, w):
    s = ORDER.index(e['s']); at = {'lane': e.get('p'), 'salmone': e.get('p')}.get(e['s'], '') or ''
    if e['s'] == 'wikt': at = urllib.parse.unquote(e.get('url', '').split('/wiki/')[-1].split('#')[0]); at = '' if at == bare(w) else at
    return [s, senses(e), at] if at else [s, senses(e)]
plain = lambda w: re.sub('[اأإآٱؤئءى]', '', bare(w).replace('ى', 'ي'))
LEFT = []
def its_own(e, w):
    """The source has this very word at the head of its entry. Lane prints it in a phrase, or with its object: دَفَنَهُ"""
    h, x = plain(e.get('w', '').strip()), plain(w); return h == x or e['s'] == 'lane' and (h.split(' ')[0].removeprefix('ل').startswith(x) or h.startswith(x))
F = [{'r': {}, 'w': {}} for _ in range(FILES)]; L = [{'r': {}} for _ in range(FILES)]; N = collections.Counter(); used = set()
need = {}; KEEP = {'plural', 'masdar', 'same', 'feminine', 'passive'}
for line in open(wfile, encoding='utf-8'):
    root, w, k, d, p, _ = json.loads(line); key = ('v:' if k == 'v' else '') + w
    if not d and not p: N['none'] += 1; continue
    f = shard(root)
    if d:
        es = [SRC[i] for s in ORDER for i in d.get(s, [])]; [used.add(i) for l in d.values() for i in l]; es = sorted([e for e in es if senses(e) and (its_own(e, w) or LEFT.append((w, e['w'], e['s'])))], key=lambda e: NAME(e))
        if not es: N['only a reference'] += 1; continue
        lab = label(es, w, LEAD.get((root, key), {})); has = [e for e in es if e['s'] != 'lane']; row = [lab, [entry(e, w) for e in has]]
        la = [e for e in es if e['s'] == 'lane']
        if la:
            L[f]['r'].setdefault(root, {})[key] = [[senses(e), e.get('p')] for e in la]
            if not has: row[1] = [[5, senses(la[0])[:1], la[0].get('p')]]
            row.append(0); row.append(1)
        while row and row[-1] == 0: row.pop()
        N['own'] += 1; N['label'] += bool(lab); N['no label'] += not lab
    else:
        q = p[0]; row = ['', [], [q[0], q[1], 'v' if q[3] == 'v' else '', q[2]] + ([q[4][:2] + ['v' if q[4][3] == 'v' else '']] if q[4] else [])]; N['by another'] += 1
        z = q[4] or q; need[(root, ('v:' if z[3] == 'v' else '') + z[1])] = z[5]
    o = F[f]['r'].setdefault(root, {})
    if key in o: N['twice'] += 1; continue
    o[key] = row
for (root, key), d in need.items():          # a parent that is on no tree of its own: its meanings come with its child, and it says so by a last 2
    o = F[shard(root)]['r'][root]
    if key in o or not d: continue
    es = sorted([e for e in (SRC[i] for s in ORDER for i in d.get(s, [])) if senses(e)], key=NAME); has = [e for e in es if e['s'] != 'lane'] or es[:1]; N['parents brought'] += 1
    if es: o[key] = [label(es, key), [entry(e, key) if e['s'] != 'lane' else [5, senses(e)[:1], e.get('p')] for e in has], 0, 2]
# a link that leads to no meaning after all is no English
for x in F:
    for o in x['r'].values():
        find = {(k.startswith('v:'), norm(k[2:] if k.startswith('v:') else k)): k for k in reversed(o)}
        def leads(r): return any(q and (k := find.get((q[1], norm(q[0])))) and o[k][1] for q in ((r[2][1], r[2][2] == 'v'), len(r[2]) > 4 and (r[2][4][1], r[2][4][2] == 'v')))
        for k in [k for k, r in o.items() if not r[1] and len(r) > 2 and r[2] and not leads(r)]: del o[k]; N['by another'] -= 1; N['a link to nothing'] += 1
# a word that hangs on no tree: a particle, a loan, a name
rest = collections.defaultdict(list)
for i, e in enumerate(SRC):
    w = e.get('w', '')
    if i in used or not w or ' ' in w or not senses(e) or e['s'] in ('lane',) or not re.search('[\u0621-\u064a]', w): continue
    if e.get('k') == 'p': e['name'] = 1
    rest[norm(w)].append(e)
for n, es in rest.items():
    es.sort(key=lambda e: ORDER.index(e['s'])); w = clean(es[0]['w']); lab = label(es, w); N['words of no tree'] += 1
    F[shard(letters(w))]['w'].setdefault(letters(w), {})[w] = [lab, [entry(e, w) for e in es]] + ([] if any(e.get('k') != 'v' for e in es) else [0, 0, 1])
for name, X in (('en', F), ('enl', L)):
    d = f'{site}/{name}'; shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
    for i, x in enumerate(X): json.dump(x, open(f'{d}/{i:03}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
for k, v in N.most_common(): print(v, k)
print(len(LEFT), 'entries of another word left out', LEFT[:40])
