"""The other language books, for the places of a word: poetry, proverbs, what other books say of the root, grammar by particle and صرف by measure. usage: python3 build/library.py SETS DATA OUT WHICH [HIDDEN]
SETS: a folder with set-1, set-2 ... and editions-1.tsv, out of the private store (docs/LIBRARY.md says what is in them). DATA: page/data, to leave out the lines of poetry that the site has under the same root. OUT: page/data/lib. WHICH: the sets that the page shows, with commas. HIDDEN: Shamela's numbers of the books that site.json hides, with commas.
None of the text is in the repository, and on the site the pieces (c-, e-, p-, v-, w-) are read from the private store (build/store/pack.py).
man.json    { books: [[title, author, 0 if its page numbers are not the printed ones]], v, p, e, w: [what each file begins with], m: { measure: how many }, g: { particle: [chapters, those about it alone] }, n: "root lines proverbs passages" }
books.json  [[title, author, editor, publisher, edition, year], ...]: the credits
v-NNN  { root: [[line, word, [[book, volume, page], ...], poet or 0], ...] }    p-NNN  { root: [[proverb, word, book, volume, page, [what is said of it]], ...] }    e-NNN  { root: [[book, head, volume, page, [paragraphs]], ...] }
w-NNN  { measure: [[book, heading, volume, page, [[root, example], ...], paragraph], ...] }    g.json  { particle: [[book, heading, volume, page, file, place, letters, particles in its heading], ...] }, the text in c-NNN"""
import json, os, re, sys, glob, collections
SETS, DATA, OUT, WHICH = sys.argv[1:5]; HIDE = {int(x) for x in (sys.argv[5] if len(sys.argv) > 5 else '').split(',') if x}; os.makedirs(OUT, exist_ok=True); [os.remove(f) for f in glob.glob(OUT + '/*')]
def rows(n):
    for s in WHICH.split(','):
        if not os.path.isdir(f'{SETS}/{s}'): sys.exit(f'site.json shows {s} of the other books, and it is not in {SETS}')
        f = f'{SETS}/{s}/{n}.jsonl'
        if os.path.exists(f): yield from map(json.loads, open(f, encoding='utf8'))
cards = {int(c[0]): [*map(str.strip, c[1:9])] for c in (l.split('\t') for f in sorted(glob.glob(SETS + '/editions-*.tsv')) for l in open(f, encoding='utf8').read().split('\n')[1:] if l)}; books, credit, num = [], [], {}
def b(n):
    if n not in num:
        t, who, ed, pub, print_, year, _, printed = cards[n]; t = re.sub(r'\s*\([^()]*\)$', '', t); num[n] = len(books); books.append([t, who] if printed == '1' else [t, who, 0]); credit.append([t, who, ed, pub, print_, year])
    return num[n]
PIN = re.compile('[\ue000-\uf8ff]'); clean = lambda t: PIN.sub('', t).strip(); dia = re.compile('[\u064b-\u065f\u0670]'); vk = lambda t: re.sub('[^\u0621-\u064a]|[اويىءأإآؤئ]', '', dia.sub('', t))
D = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
def put(fam, d, cap=60_000):
    first, cur, z = [], {}, 0
    def flush():
        nonlocal cur, z
        if cur: open(f'{OUT}/{fam}-{len(first):03}.json', 'w', encoding='utf8').write(D(cur)); first.append(next(iter(cur))); cur, z = {}, 0
    for k in sorted(d, key=lambda k: k.encode('utf-16-be')):
        s = len(D(d[k]).encode())
        if z and z + s > cap: flush()
        cur[k] = d[k]; z += s
    flush(); print(fam, len(d), 'roots', len(first), 'files'); return first
# the lines of poetry, under the words that are least usual in them, and under every word of a root that has few. A line that stands in two sets, or on the site already, comes once
V = {}
for t, ws, at, poets in rows('verses'):
    k = vk(t); g = V.setdefault(k, [clean(t), ws, [], collections.Counter()]); g[2] += [x for x in ([b(a), v, p] for a, v, p in at if a not in HIDE) if x not in g[2]]
    for n, l in poets: g[3][n] += len(l)
has = collections.defaultdict(set)
for f in glob.glob(DATA + '/said/x-*.json'):
    for r, l in json.load(open(f, encoding='utf8')).items():
        for x in l:
            if x.get('k') == 'p': has[r].add(vk(' '.join(x['t']) if isinstance(x['t'], list) else x['t'])[:22])
count = collections.Counter(r for g in V.values() for r, _ in g[1]); v, had = collections.defaultdict(list), 0
for k, (t, ws, at, poets) in V.items():
    if not at: continue
    for i, (r, w) in enumerate(ws):
        if i > 2 and count[r] > 150: continue
        if k[:22] in has[r]: had += 1; continue
        v[r].append([t, w, at, poets.most_common(1)[0][0] if poets else 0])
for l in v.values(): l.sort(key=lambda x: (not x[3], -len(x[2])))
print('on the site already:', had)
p = collections.defaultdict(list)
for t, ws, n, vol, pg, say in rows('proverbs'):
    if n in HIDE: continue
    for r, w in ws: p[r].append([clean(t), w, b(n), vol, pg, [clean(s) for s in say]])
e = collections.defaultdict(list)
for r, n, h, vol, pg, _, ps in rows('entries'):
    if r and n not in HIDE: e[r].append([b(n), clean(h), vol, pg, [clean(x) for x in ps]])
for ws, n, h, vol, pg, ps, *_ in rows('passages'):
    if n in HIDE: continue
    for r, w, sure in ws:
        if sure: e[r].append([b(n), w, vol, pg, [clean(x) for x in ps]])
# grammar: the chapters of a particle, the books of particles first (they are the shortest and speak of it alone)
g, files, cur, z = collections.defaultdict(list), 0, [], 0
def flush():
    global cur, z, files
    if cur: open(f'{OUT}/c-{files:03}.json', 'w', encoding='utf8').write(D(cur)); files += 1; cur, z = [], 0
for n, up, h, vol, pg, ws, ms, ps in rows('chapters'):
    if not ws or n in HIDE: continue
    ps = [clean(x) for x in ps if clean(x)]; size = sum(map(len, ps))
    if z and z + size * 2 > 60_000: flush()
    for w in ws: g[w].append([b(n), clean(h) or clean(up), vol, pg, files, len(cur), size, len(ws)])
    cur.append(ps); z += size * 2
flush(); m = collections.defaultdict(list)
for k, n, h, vol, pg, ex, t in rows('measures'):
    if n not in HIDE: m[k].append([b(n), clean(h), vol, pg, ex, clean(t)])
open(OUT + '/g.json', 'w', encoding='utf8').write(D(g))
man = {'v': put('v', v), 'p': put('p', p), 'e': put('e', e), 'w': put('w', m)}; man['m'] = {k: len(l) for k, l in m.items()}
alone = lambda h: ' '.join(w for w in re.sub('[^\u0621-\u064a ]', ' ', dia.sub('', h)).split() if w not in 'هذا باب فصل حرف ذكر معنى القول في'.split())
man['g'] = {k: [len(l), sum(alone(x[1]) == k for x in l)] for k, l in g.items()}
man['books'] = books; open(OUT + '/books.json', 'w', encoding='utf8').write(D(credit)); man['n'] = '\n'.join(f'{r} {len(v.get(r, []))} {len(p.get(r, []))} {len(e.get(r, []))}' for r in sorted({*v, *p, *e})); open(OUT + '/man.json', 'w', encoding='utf8').write(D(man)); print(files, 'files of grammar', len(books), 'books')
