"""Gives every word of the site's trees and of the list its English, with the source of each meaning.
usage: python3 -I match.py SOURCES.jsonl SITE_DATA_DIR LINKS.tsv.xz OUT_DIR
OUT_DIR/words.jsonl: [root, word, kind, {source: [entry numbers]}, [[what, parent word, how], ...] or null, [[what, parent word, kind, how], ...] every word it may be made from], and counts on the screen
"""
import sys, os, re, json, glob, lzma, collections, pickle
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from norm import *
sfile, site, links, out = sys.argv[1:5]; os.makedirs(out, exist_ok=True)
ORDER = ['wikt', 'camel', 'vicav', 'wikidata', 'salmone', 'lane']
SRC = [json.loads(l) for l in (lzma.open if sfile.endswith('.xz') else open)(sfile, 'rt', encoding='utf-8')]
OBJ = re.compile(f'(هُ|هَا|هُم|ه|هُمَا|كَ|نِى)$')
SEE = re.compile(r'^[\s\[(]*(?:and|or)?\s*(?:[Ss]ee|q\. v|i\. q|syn\. with|same as|the same as)\b.{0,60}$')
AR = '[\u0600-\u06ff]+'; same = collections.defaultdict(set); told = collections.defaultdict(set)
by = collections.defaultdict(list); loose = collections.defaultdict(list); plur = collections.defaultdict(set); mas = collections.defaultdict(set)
for i, e in enumerate(SRC):
    w = e.setdefault('w', '')
    if e['s'] == 'lane':
        e['en'] = [x for x in e.get('en', []) if not SEE.match(x)]
        if ' ' in w and e.get('k') == 'v': w = w.split()[0]
        if e.get('k') == 'v':
            b = re.sub('[\u064e\u064f\u0650]?$', '', w); s = OBJ.sub('', w)
            if s != w and len(bare(s)) >= 3: w = s
        if re.match('[\u0600-\u06ff]+\u0650?$', w) and w.startswith('ال') and len(bare(w)) > 4: w = re.sub('^ال[\u0652]?(.)\u0651?', r'\1', w)
    if ' ' in w.strip() or not w: continue
    e['h'] = w; n = norm(w); k = e.get('k', '')
    if e['s'] == 'lane':
        for t in e.get('en', [])[:1]:
            m = re.match(rf'((?:(?:and|or) (?:↓ )?{AR},? )+)', t)
            for x in re.findall(AR, m[1]) if m else []: same[(norm(x), e.get('r', ''))].add((w, 'lane'))
        for t in e.get('en', []):
            for m in re.finditer(rf'as also ↓ ({AR}(?:,? and ↓ {AR})*)', t):
                for x in re.findall(AR, m[1]): same[(norm(x), e.get('r', ''))].add((w, 'lane'))
    if e['s'] == 'salmone':
        for what, p in e.get('of', []): told[(n, e.get('r', ''))].add((what, p, 'salmone'))
    if e.get('en'): by[n].append(i); loose[hamza(n)].append(i)
    for p in e.get('pl', []):
        if not re.search('[\u064e-\u0651]', p): continue
        plur[(norm(p), e.get('r', ''))].add((w, e['s']));
    for p in e.get('ac', []): mas[(norm(p), e.get('r', ''))].add((w, e['s']))
def ok(e, kind): k = e.get('k', ''); return (kind == 'v') == (k == 'v') if k else kind != 'v'
NAME = lambda e: e.get('k') == 'p' or all(re.match(r'(?:an? )?(?:male |female |unisex )?(?:given name|surname|name of)|a (?:male|female|unisex)?.{0,25}(?:given name|surname)|surname', x) for x in e.get('en') or ['x'])
TWO = {}; OTHER = set(); SITE = set()          # (word, root) of the site: a source that files a word under another root is still heard, if the site has no such word there
bares = collections.defaultdict(set)
for n in by: bares[bare(n)].add(n)
def direct(root, word, kind, how=None):
    """source -> entries. The harakat agree. The root agrees where the source gives one."""
    n = norm(word); got = collections.defaultdict(list); roots = set(root.split()) | TWO.get((n, root), set())
    def take(l):
        for i in l:
            e = SRC[i]; r = e.get('r', '')
            if ok(e, kind) and (not r or not roots or r in roots or loose_root(r, roots)) and i not in got[e['s']]: got[e['s']].append(i)
    l = by.get(n, ()); take(l)
    if len(got) > 1 or any(SRC[i].get('k') != 'p' for v in got.values() for i in v): got = collections.defaultdict(list, {k: [i for i in v if SRC[i].get('k') != 'p'] for k, v in got.items()})
    if not any(got.values()):
        for i in l:
            e = SRC[i]
            if ok(e, kind) and e.get('k') != 'p' and e.get('r') and (n, e['r']) not in SITE and i not in got[e['s']]: got[e['s']].append(i); OTHER.add(i)
    if not got:                                                       # أَعْلام and إِعْلام are two words: a head that is written on both sides must agree
        head = lambda x: {'إ': 'i', 'أ' + F: 'a', 'أ' + D: 'u'}.get(x[:1] if x[:1] == 'إ' else x[:2], '')
        take([i for i in loose.get(hamza(n), ()) if not (head(n) and head(norm(SRC[i]['w'])) and head(n) != head(norm(SRC[i]['w'])))])
    if not got and len(re.findall(f'[{F}{D}{K}{S}{O}]', clean(word))) * 2 < len(bare(n)) - 1:          # few harakat on the word: only when one word fits
        c = [m for m in bares.get(bare(n), ()) if fits(n, m) and any(ok(SRC[i], kind) and SRC[i].get('r', '') in roots for i in by[m])]
        if len(c) == 1: take(by[c[0]])
    return {k: v for k, v in got.items() if v}
def loose_root(r, roots):
    f = lambda x: re.sub('[ويا]', 'ي', re.sub(r'(.)\1$', r'\1\1', x))
    return any(f(r) == f(q) or (len(r) == 2 and r + r[-1] == q) or (len(q) == 2 and q + q[-1] == r) for q in roots)
if __name__ == '__main__':
    rows = []
    for f in sorted(glob.glob(site + '/s/h-*.json')):
        for r in json.load(open(f, encoding='utf-8')):
            if r[1] == 'words':
                for w in r[2]: rows.append((r[0], w[0], w[1], w))
    for f in glob.glob(site + '/w/*.json'):
        for l in json.load(open(f, encoding='utf-8')).values():
            for w in l:
                if ' ' in w[1]:
                    for r in w[1].split(): TWO.setdefault((norm(w[0]), r), set()).update(w[1].split())
    SITE.update((norm(r[1]), r[0]) for r in rows)
    made = collections.defaultdict(set); wr = {}; keyed = collections.defaultdict(list)          # what each word is made from: links.py
    for l in lzma.open(links, 'rt', encoding='utf-8'):
        i, w, roots, what, p, how = l.rstrip('\n').split('\t')
        if i not in wr: wr[i] = set(roots.split()); keyed[norm(w)].append(i)
        made[i].add((what, p, how))
    res = []; memo = {}; fam = collections.defaultdict(list)
    known = collections.Counter()
    for r in rows: fam[r[0]].append((r[1], r[2])); known[(r[0], norm(r[1]), r[2] == 'v')] = bin(r[3][6]).count('1') + 20 * bool(r[3][4]) if len(r[3]) > 6 else 0
    def en(root, w, k):
        q = (root, norm(w), k == 'v')
        if q not in memo: memo[q] = direct(root, w, k)
        return memo[q]
    VERB = {'masdar', 'active participle', 'passive participle', 'one time', 'manner', 'place or time', 'active participle, feminine', 'passive participle, feminine'}
    def parents(root, w, kind, note):
        q = (root, w, kind, note)
        if q not in pmemo: pmemo[q] = parents_(root, w, kind, note)
        return pmemo[q]
    pmemo = {}
    def parents_(root, w, kind, note):
        """The word it is made from, as a source says it, else by the regular rule. [what, word, kind of the parent, how]"""
        n = norm(w); o = []
        for p, src in sorted(same.get((n, root), ())): o.append(('same', p, 'v' if kind == 'v' else 'n', src))
        if kind == 'v':
            if D in n and K in n:
                for f in fam[root]:
                    if f[1] == 'v' and bare(f[0]) == bare(w) and D not in norm(f[0]) and (S in f[0]) == (S in n): o.append(('passive', f[0], 'v', 'rule'))
            return o
        for what, p, src in sorted(told.get((n, root), ())): o.append((what, p, 'v' if what in ('masdar', 'active participle', 'passive participle', 'noun from') else 'n', src))
        for p, s in sorted(plur.get((n, root), ())): o.append(('plural', p, 'n', s))
        for p, s in sorted(mas.get((n, root), ())): o.append(('masdar', p, 'v', s))
        b = re.fullmatch(rf'(.){F}(.)(.{S}?)اء', n)
        if b:
            for f in fam[root]:
                if norm(f[0]) in (f'أ{F}{b[1]}{b[2]}{F}{b[3]}',): o.append(('feminine', f[0], 'n', 'rule'))
        if n.endswith('ة'):
            for f in fam[root]:
                if f[1] == 'a' and norm(f[0]) == n[:-1]: o.append(('feminine', f[0], 'n', 'rule'))
        if n.endswith('ات'):
            for f in fam[root]:
                if f[1] != 'v' and (norm(f[0]) == n[:-2] + 'ة' or norm(f[0]) == n[:-2]): o.append(('plural', f[0], 'n', 'rule'))
        for i in keyed.get(n, ()):
            if wr[i] and root not in wr[i]: continue
            for what, p, how in sorted(made[i]):
                if what == 'plural' and how != 'Camel Morph' and not ('pl' in note.split() or note == 'pl'): continue
                if what == 'masdar' and 'heard' in how: continue
                o.append((what, p, 'v' if what in VERB else 'n', {'Camel Morph': 'camel'}.get(how, how)))
        return o
    def doubt(what, w, p):
        """A link the rule makes and the language does not promise"""
        q = norm(p)
        if len(bare(q)) < 2 or not re.search('[\u0621-\u064a]{2}', bare(q)): return True          # a form number in a book's place of a word
        if what == 'one time' and re.fullmatch(rf'.{F}.[{K}{D}].', q): return True          # بَظِر is a state, it has no single time
        if what.startswith('nisba') and bare(norm(w)).rstrip('ة').rstrip('ي') == bare(q) and re.sub('ي[%s]?ة?$' % S, '', norm(w)).rstrip(K) != q: return True          # ثَقَفِيّ is of the tribe ثَقِيف, not of ثَقِف
        return False
    NEAR = {}
    def near(root):
        if root not in NEAR: NEAR[root] = {(norm(f[0]), f[1] == 'v'): f[0] for f in reversed(fam[root])}
        return NEAR[root]
    def line(root, w, kind, note):
        """All the words that this one is made from, the surest first, whether or not English has them: the other languages go by it"""
        strong = [x for x in root if x not in 'ءوي']; l = []
        for what, p, pk, how in parents(root, w, kind, note):
            if norm(p) == norm(w) or doubt(what, w, p): continue
            q = [what, near(root).get((norm(p), pk == 'v'), clean(p)), pk, how]
            if q[:3] not in [x[:3] for x in l]: l.append(q)
        return sorted(l, key=lambda g: (any(x not in bare(norm(g[1])) for x in strong), g[3] in ('rule', 'rule (heard)'), g[3] == 'rule (heard)', -known[(root, norm(g[1]), g[2] == 'v')]))[:4]
    def is_dim(root, p): return any(x[0] == 'diminutive' for x in parents(root, p, 'n', ''))
    def full(root, w, kind, note='', depth=0):
        d = en(root, w, kind); name = d and all(NAME(SRC[i]) for v in d.values() for i in v)
        if d and not name: return d, None
        ps = parents(root, w, kind, note); good = []
        for what, p, pk, how in ps:
            if norm(p) == norm(w) or doubt(what, w, p): continue
            if en(root, p, pk): good.append([what, p, how, pk, None, en(root, p, pk)])
        if not good and depth == 0:
            for what, p, pk, how in ps:
                if norm(p) == norm(w) or doubt(what, w, p) or (what.startswith('nisba') and is_dim(root, p)): continue
                x, y = full(root, p, pk, '', 1)
                if y: good.append([what, p, how, pk, y[0], None])
        strong = [x for x in root if x not in 'ءوي']; b0 = bare(norm(w))
        odd = lambda g: any(x not in bare(norm(g[1])) for x in strong) or (g[0] == 'masdar' and bool(re.match('[إا]..ا.$', b0)) and norm(g[1])[:1] not in 'أآاإ')
        rank = lambda g: (odd(g), g[2] in ('rule', 'rule (heard)'), g[2] == 'rule (heard)', bool(g[4]), g[0] == 'one time' and any(h[0] == 'feminine' for h in good), -known[(root, norm(g[1]), g[3] == 'v')])
        spelled = near(root)
        for g in good: g[1] = spelled.get((norm(g[1]), g[3] == 'v'), clean(g[1]))
        return ({} if good else d), (sorted(good, key=rank) or None)
    N = collections.Counter(); H = collections.Counter()
    for root, w, k, row in rows:
        d, p = full(root, w, k, row[7] if len(row) > 7 else '')
        if not d and row[3]:          # the site already takes it for the same word
            for i in by.get(norm(w), ()):
                if ok(SRC[i], k) and SRC[i].get('k') != 'p': d.setdefault(SRC[i]['s'], []).append(i)
            if d: p = None
        res.append([root, w, k, d, p, line(root, w, k, row[7] if len(row) > 7 else '')])
        N['tree'] += 1; N['tree now'] += bool(row[3]); N['tree own'] += bool(d); N['tree by another'] += bool(p)
        if p: H[(p[0][0], p[0][2])] += 1
        for s in d: N['tree ' + s] += 1
        for s in ('wikt', 'vicav', 'wikidata', 'salmone', 'lane'):
            if s in d and not row[3]: N['tree new from ' + s] += 1
        if d and not row[3] and len(d) == 1: N['tree only ' + next(iter(d))] += 1
        N['tree has now, lost'] += bool(row[3]) and not d and not p
    json.dump(N, open(out + '/counts.json', 'w'), indent=1)
    with open(out + '/words.jsonl', 'w', encoding='utf-8') as f:
        for r in res: f.write(json.dumps(r, ensure_ascii=False) + '\n')
    for k, v in N.most_common(): print(f'{v:8} {k}')
    print(H.most_common(40)); print(len(OTHER), 'entries filed under another root')
    pickle.dump(sorted(OTHER), open(out + '/other.pkl', 'wb'))
