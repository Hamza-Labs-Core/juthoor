"""The other language books, for the places of a word: poetry, proverbs, what other books say of the root, grammar by particle and صرف by measure. usage: python3 build/library.py SETS DATA OUT WHICH HIDDEN QURAN
SETS: a folder with set-1, set-2 ... and editions-1.tsv, out of the private store (docs/LIBRARY.md says what is in them). DATA: page/data, to leave out the lines of poetry that the site has under the same root. OUT: page/data/lib. WHICH: the sets that the page shows, with commas. HIDDEN: Shamela's numbers of the books that site.json hides, with commas.
None of the text is in the repository, and on the site the pieces (c-, e-, l-, n-, p-, t-, v-, w-) are read from the private store (build/store/pack.py).
man.json    { books: [[title, author, 0 if its page numbers are not the printed ones]], v, p, e, w: [what each file begins with], m: { measure: how many }, g: { particle or matter: [chapters, those about it alone, a matter's vowels as the books print them] }, n: "root lines proverbs passages", where a root that begins like the one before it gives how many letters they share and then the rest ("كتب 5 1 2", "2ل 3 0 1"), and the modern books' entries where there are any, t, kind: the modern books' kinds (d in the order of roots, s of one subject, q on the Quran, p on poetry, g grammar, l studies of the language) }
books.json  [[title, author, editor, publisher, edition, year, 1 if its digital text has lost pages], ...]: the credits
v-NNN  { root: [[line, word, [[book, volume, page], ...], poet or 0], ...] }. A root with more than one piece can hold has a list in place of its lines, and they stand in l-NNN, one array a file, which the page reads as the reader goes on:
       { f: [word, how many lines, word, how many, ...] in the order of the lines, s: a letter for each line, its worth (base 36: the number of its books up to 9, and 10 more if its poet is named), a: the number of its first file, b: [the first line of each file], t: [[poet, line, steps to the next ones ...], ...] for each poet with two lines or more }
p-NNN  { root: [[proverb, word, book, volume, page, [what is said of it]], ...] }    e-NNN  { root: [[book, head, volume, page, [paragraphs], 1 if the head is to be shown over them], ...] }, and for a root of more than one piece { o: [[book, how many, [head, how many, ...]], ...], a: the number of its first file n-NNN, b: [the first passage of each file] }
y-NNN  the spoken words of Egypt a century ago, and i-NNN  the way to them by the letters of a word (build/egypt.py, docs/LIBRARY.md)
t-NNN  { root: [[book, word as the book prints it or "" for the whole root, [[volume, first page, last page], ...]], ...] }: where the books of today's authors speak of it (the set `modern`). Names of books, words and page numbers, and none of their text
w-NNN  { measure: [[book, heading, volume, page, [[root, example], ...], paragraph], ...] }    g.json  { particle: [[book, heading, volume, page, file, place, letters, particles in its heading], ...] }, the text in c-NNN"""
import json, os, re, sys, glob, collections
import egypt
from letters import letters
from scripture import Quran, note
SETS, DATA, OUT, WHICH = sys.argv[1:5]; HIDE = {int(x) for x in (sys.argv[5] if len(sys.argv) > 5 else '').split(',') if x}; os.makedirs(OUT, exist_ok=True); [os.remove(f) for f in glob.glob(OUT + '/*')]
def rows(n):
    for s in WHICH.split(','):
        if not os.path.isdir(f'{SETS}/{s}'): sys.exit(f'site.json shows {s} of the other books, and it is not in {SETS}')
        f = f'{SETS}/{s}/{n}.jsonl'
        if os.path.exists(f): yield from map(json.loads, open(f, encoding='utf8'))
# pages that a set names as no part of the book's own text in order: its indexes, or loose rules after its last letter
LEAVE = collections.defaultdict(list); [LEAVE[n].append((str(v), a, z)) for n, v, a, z in rows('leave')]; out_ = lambda n, v, p: n in HIDE or n in LEAVE and str(p).isdigit() and any(a <= int(p) <= z and str(v or 1) == v_ for v_, a, z in LEAVE[n])
SHORT = {n for n, in rows('short')}                    # the digital text of these has lost pages, and the credits say so
cards = {int(c[0]): [*map(str.strip, c[1:9])] for c in (l.split('\t') for f in sorted(glob.glob(SETS + '/editions-*.tsv')) for l in open(f, encoding='utf8').read().split('\n')[1:] if l)}; books, credit, num = [], [], {}
def b(n):
    if n not in num:
        t, who, ed, pub, print_, year, _, printed = cards[n]; t = re.sub(r'\s*\([^()]*\)$', '', t); num[n] = len(books); books.append([t, who] if printed == '1' else [t, who, 0]); credit.append([t, who, ed, pub, print_, year] + [1] * (n in SHORT))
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
# A poet's name as it stands alone, whatever the sentence made of it: «لأبي ذؤيب» and «أبو ذؤيب» are one, and of «قالت الخنساء ترثي أخاها» the name is «الخنساء». What names nobody («بعضهم», «أخته») is no name
# a metre, a kind of poem, or the word before a line: «قرأت», «القصيدة»
NONE = re.compile(r'(?:ال)?(?:شاهد|[أاآ]خرى?|طويل|كامل|بسيط|وافر|خفيف|متقارب|سريع|منسرح|رمل|رجزا?|مجزوء|مخلع|لغز|حماسة)$|(?:ال)?(?:قصيدة|قصيدتك|معلقة|موشحة)(?:\s|$)|(?:[أا]نشد(?:ني|نا|ك)?|زاد|وقال|قرأت|أحسنت|بديهة|بديعي?تي)(?:\s|$)')
def named(n):
    n = re.sub(r'\s+(?:ترثي|ترثيه|يرثي|يرثيه|يهجو|يمدح|يصف|وهي|وهو)(?:\s.*)?$', '', re.sub(r'^ت\s+', '', n.strip())); n = re.sub('^أبي(?= )', 'أبو', re.sub('^امر[ئأ](?= )', 'امرؤ', n))
    return '' if re.match(r'(?:ال)?(?:شعر|شاعر|آخر|راجز|أول|ثانية|ثالثة|رابعة)ك?(?:\s|$)', n) or re.match(r'(?:بعض|أخت|أم|أب|بنت|ابنت|زوج|حاضنت|غير)(?:ه|ها|هم)(?:\s|$)', n) or re.match('(?:ترثي|يرثي)', n) or NONE.match(n) else n
V, holy = {}, Quran(sys.argv[6])
def keep(kind, t, who, n, *at):          # no verse of the Quran stands among the lines or the proverbs, and what may be one is left for a look (build/scripture.py)
    d = holy.judge(t, who); d == 'line' or note(d, kind, t, cards[n][0], *at); return d == 'line'
# Half a line of poetry is ten words at most, twelve where they are very short. Where more stand between the dots, the books' own words stand beside the line: those before it end at a colon, and those after it begin at a bracket, a stop or the name of the metre. What is left is the line, if it has two halves of a like length. Where the rule can't find it, it is left for a look and not shown
count_ = lambda s: len(re.findall('[\u0621-\u064a]+', dia.sub('', s).replace('\u0640', ''))); PROSE = re.compile(r'[:؛؟]|(?:^|\s)[وف]?(?:قال|قوله|يقول|يقال|أي|يعني|يريد|إلخ|الخ|أنشد|أنشده|البيت|صدره|عجزه|صدر بيت|عجز بيت|إلى آخر|الى آخر)(?![\u0621-\u064a])')
METRE = re.compile(r'من\s*(?://)?\s*(?:مجزوء |مخلع )?ال(?:طويل|كامل|بسيط|وافر|خفيف|متقارب|سريع|منسرح|رمل|رجز|هزج|مديد|مجتث|متدارك)[\s/:\]]*$')
def line_of(t, signed):
    p = [x for x in re.split(r'\s*(?:\.{3}|…)[\s.…]*', t) if count_(x)]; n = [*map(count_, p)]
    if max(n, default=0) <= 10 or len(p) == 1 and signed and n[0] <= 18 and not PROSE.search(dia.sub('', t)): return t
    if len(p) > 1 and max(n) <= 12 and not PROSE.search(dia.sub('', t)): return t
    if len(p) > 2 and (p[0].rstrip(' ("«').endswith(':') or METRE.search(dia.sub('', p[0]))): p = p[1:3]
    if len(p) == 2:
        p[0] = re.split(r':', p[0])[-1].strip(' ("«'); p[1] = re.split(r'[()«»"]|//|[.؛:]', p[1].lstrip(' ("«'))[0].strip(); n = [*map(count_, p)]
        if 2 <= min(n) and max(n) <= 10 and max(n) <= 2 * min(n) and not any(PROSE.search(dia.sub('', x)) or METRE.search(dia.sub('', x)) or '[' in x for x in p): return ' ... '.join(p)
mend = collections.Counter()
for t, ws, at, poets in rows('verses'):
    own = line_of(t, any(named(n) for n, _ in poets))
    if own != t:
        if own: vowel = dia.sub('', own); ws = [x for x in ws if dia.sub('', x[1]) in vowel]
        if not own or not ws: mend['left for a look'] += 1; note('prose', 'poetry', t, cards[at[0][0]][0], *at[0]); continue
        mend['the line alone'] += 1; t = own
    if not keep('poetry', t, any(named(n) for n, _ in poets), *at[0]): continue
    k = vk(t); g = V.setdefault(k, [clean(t), ws, [], collections.Counter()]); g[2] += [x for x in ([b(a), v, p] for a, v, p in at if not out_(a, v, p)) if x not in g[2]]
    for n, l in poets:
        if named(n): g[3][named(n)] += len(l)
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
print('lines of poetry with words of prose in them:', dict(mend))
# A root with thousands of lines is half a megabyte. Its lines go into files of their own, the forms of one word side by side, and what stays is the list by which the page picks them
LONG, PART = 60_000, 24_000; lfiles = 0; bare = lambda w: re.sub('[^\u0621-\u064a]', '', dia.sub('', w)).translate(str.maketrans('إأآى', 'اااي')); core = lambda w: re.sub('^لل', '', re.sub('^[وفبلك]?ال', '', bare(w)))
def parted(l):
    global lfiles
    size = collections.Counter(core(x[1]) for x in l); l = sorted(l, key=lambda x: (-size[core(x[1])], core(x[1]), x[1], not x[3], -len(x[2]))); f, at, cur, z, who = [], [], [], 0, {}; first = lfiles
    def flush():
        global lfiles
        open(f'{OUT}/l-{lfiles:03}.json', 'w', encoding='utf8').write(D(cur)); lfiles += 1
    for i, x in enumerate(l):
        if f and f[-2] == x[1]: f[-1] += 1
        else: f += [x[1], 1]
        if x[3]: who.setdefault(x[3], []).append(i)
        n = len(D(x).encode())
        if z and z + n > PART: flush(); cur, z = [], 0
        if not z: at.append(i)
        cur.append(x); z += n
    flush(); return {'f': f, 's': ''.join('0123456789abcdefghij'[min(9, len(x[2])) + 10 * bool(x[3])] for x in l), 'a': first, 'b': at, 't': [[k, n[0], *(b - a for a, b in zip(n, n[1:]))] for k, n in who.items() if len(n) > 1]}
lines = {r: len(l) for r, l in v.items()}; v = {r: parted(l) if len(D(l).encode()) > LONG else l for r, l in sorted(v.items())}; print(sum(isinstance(l, dict) for l in v.values()), 'roots with their lines in', lfiles, 'files of their own')
print('on the site already:', had)
p = collections.defaultdict(list)
for t, ws, n, vol, pg, say in rows('proverbs'):
    if out_(n, vol, pg) or not keep('proverb', t, True, n, vol, pg): continue
    for r, w in ws: p[r].append([clean(t), w, b(n), vol, pg, [clean(s) for s in say]])
e, let = collections.defaultdict(list), lambda t: re.sub('[^\u0621-\u064a]', '', dia.sub('', t or '')).translate(str.maketrans('إأآى', 'اااي'))
# The dictionary of Egypt's spoken words is no book of the formal language: its words stand with the spoken ones (build/egypt.py), and so they are not among the passages of a root as well
known, rooted = {}, {}
for f in sorted(glob.glob(DATA + '/w/[0-9]*.json')):
    for k, l in json.load(open(f, encoding='utf8')).items():
        if k in ('!', '+'): continue
        rooted[k] = any(x[1] for x in l)
        for x in l:
            if int(x[2][:-1] or '0', 16): known.setdefault(k, []).append(x)
ALL = {r for l in known.values() for x in l for r in x[1].split()}
def spelled(w): return [(c, '\u0651' in m, re.sub('[^\u064b-\u0650\u0652]', '', m)) for c, m in re.findall('([\u0621-\u064a])([\u064b-\u0652\u0670]*)', re.sub('^(.[\u064b-\u0650]?)\u0651', r'\1', w))]
def same(a, b):                                         # no letter has another harakah in the one than in the other. The last one is the grammar's
    a, b = spelled(a), spelled(b); return len(a) == len(b) and all(x[0] == y[0] or {x[0], y[0]} <= set('اأإآى') for x, y in zip(a, b)) and all(not (x[2] and y[2] and x[2] != y[2]) and (x[1] == y[1] or not (x[2] and y[2])) for x, y in zip(a[:-1], b[:-1]))
def book_word(w):                                       # the word as the books have it, with its roots. «الكَعك» is asked for as «كعك», and its vowels choose where two words share the letters
    for t in dict.fromkeys((egypt.plain(w), w)):
        l = [x for x in known.get(letters(t), ()) if same(x[0], t)]
        if l: return l[0][0] if len({x[0] for x in l}) == 1 and dia.sub('', l[0][0]) == dia.sub('', t) else re.sub('^(.[\u064b-\u0650]?)\u0651', r'\1', t), sorted({r for x in l for r in x[1].split()})
y, ways = collections.defaultdict(list), collections.defaultdict(list)          # y, a root: its cards. ~ and letters: a word with no root. ways, letters: where the cards of that word are, and 1 if it is the word of the books that the card names
def point(k, *at):
    if [*at] not in ways[k]: ways[k].append([*at])
for c in [] if egypt.BOOK in HIDE else egypt.cards((x for x in rows('entries') if x[1] == egypt.BOOK and not out_(x[1], x[3], x[4])), book_word, ALL, {k for k, r in rooted.items() if not r}):
    own = egypt.names(c[0])
    if not own: continue
    for k in c[3].split() or ['~' + own[0]]:
        for n in own: point(n, k, len(y[k]), 0)
        for t in c[5]:
            if ' ' not in t[1] and letters(egypt.plain(t[1])) not in own: point(letters(egypt.plain(t[1])), k, len(y[k]), 1)
        y[k].append(c)
for r, n, h, vol, pg, _, ps in rows('entries'):
    if not r or out_(n, vol, pg) or n == egypt.BOOK and int(vol or 1) >= egypt.FIRST: continue
    # where the text goes on from its heading, as in «العانّ» and then «الجبل الطويل», it says nothing without it, so the page shows the heading too. Not the letters of a root, «(أ ب ك)», which are only the place in the book
    h, ps = clean(h), [clean(x) for x in ps]; alone = let(h) and ps and let(h) not in let(ps[0][:60]) and let(h) != let(r) and not re.match(r'^[(\s]*\S{1,2}(?:\s+\S{1,2})+[)\s]*$', h)
    if ps: ps[0] = re.sub(r'^[:،.\s]+', '', ps[0])
    e[r].append([b(n), h, vol, pg, ps] + [1] * bool(alone))
for ws, n, h, vol, pg, ps, *_ in rows('passages'):
    if out_(n, vol, pg): continue
    for r, w, sure in ws:
        if sure: e[r].append([b(n), w, vol, pg, [clean(x) for x in ps]])
# What these books say of a root of many words is a megabyte. Such a root has a list in place of its passages, book by book, and the passages stand in files of their own, n-NNN, one array a file
nfiles = 0
def shelved(l):
    global nfiles
    of = collections.defaultdict(list); [of[x[0]].append(x) for x in l]; o = []; at, cur, z, i = [], [], 0, 0; first = nfiles
    def flush():
        global nfiles
        open(f'{OUT}/n-{nfiles:03}.json', 'w', encoding='utf8').write(D(cur)); nfiles += 1
    for n, q in sorted(of.items(), key=lambda x: -len(x[1])):
        q.sort(key=lambda x: (core(x[1]), x[1])); o.append([n, len(q), f := []])
        for x in q:
            if f and f[-2] == x[1]: f[-1] += 1
            else: f += [x[1], 1]
            k = len(D(x).encode())
            if z and z + k > PART: flush(); cur, z = [], 0
            if not z: at.append(i)
            cur.append(x); z += k; i += 1
    flush(); return {'o': o, 'a': first, 'b': at}
said = {r: len(l) for r, l in e.items()}; e = {r: shelved(l) if len(D(l).encode()) > LONG else l for r, l in sorted(e.items())}; print(sum(isinstance(l, dict) for l in e.values()), 'roots with their passages in', nfiles, 'files of their own')
# grammar: the chapters of a particle, the books of particles first (they are the shortest and speak of it alone)
g, files, cur, z = collections.defaultdict(list), 0, [], 0
def flush():
    global cur, z, files
    if cur: open(f'{OUT}/c-{files:03}.json', 'w', encoding='utf8').write(D(cur)); files += 1; cur, z = [], 0
# A chapter on a matter of grammar or of rhetoric (باب الحال) is found under its word, where three books have a chapter so named. The letters of the alphabet and the parts of a book are no such matter
LABEL = {'مقدمة', 'خاتمة', *'الف همزة باء تاء ثاء جيم حاء خاء دال ذال راء زاي سين شين صاد ضاد طاء ظاء عين غين فاء قاف كاف لام ميم نون هاء واو ياء'.split()}
def term(h):
    t = re.sub('^(?:(?:باب|فصل|مبحث|ذكر|القول|الكلام) +)?(?:(?:في|على) +)?', '', re.sub('[^\u0621-\u064a ]', ' ', dia.sub('', h)).strip()).strip(); x = re.fullmatch('ال([\u0621-\u064a]{2,})', t); return x[1] if x and x[1] not in LABEL else ''
terms, vowels = collections.defaultdict(set), collections.defaultdict(collections.Counter)
for n, up, h, vol, pg, ws, ms, ps in rows('chapters'):
    if not ws and not out_(n, vol, pg) and term(h): terms[term(h)].add(n)
terms = {k for k, l in terms.items() if len(l) > 2}; print('matters of grammar with chapters of their own:', len(terms))
for n, up, h, vol, pg, ws, ms, ps in rows('chapters'):
    if out_(n, vol, pg): continue
    own = not ws and term(h) in terms and term(h)
    if own: ws = [own]
    if not ws: continue
    ps = [clean(x) for x in ps if clean(x)]; size = sum(map(len, ps))
    if z and z + size * 2 > 60_000: flush()
    # does the chapter begin with its matter (الحال وصف منصوب), and how do the books vowel it: العَلَم is not العِلْم
    if own:
        said_ = re.compile('(?<![\u0621-\u0652])(?:و|ف)?[\u064e]?ا[\u064b-\u0652]*ل[\u064b-\u0652]*(' + ''.join(c + '[\u064b-\u0652]*' for c in own) + ')(?![\u0621-\u0652])')
        for x in said_.finditer(' '.join([h, *ps])[:3000]):
            f = re.sub('[\u064b-\u0650\u0652]+$', '', re.sub('^(.)([\u064b-\u0650]?)\u0651', r'\1\2', x[1]))
            f = re.sub('^ا[\u064b-\u0652]+', 'ا', f)
            if not re.search('ا[\u064b-\u0650]*\u0651', f) and len(dia.findall(f)) >= len(own) - 1 - sum(c in 'اويى' for c in own): vowels[own][f] += 1
    for w in ws: g[w].append([b(n), clean(h) or clean(up), vol, pg, files, len(cur), size, len(ws)] + [1] * bool(own and said_.search(' '.join(ps)[:60])))
    cur.append(ps); z += size * 2
flush()
# the books of today's authors: only where each speaks of the root. A book of grammar names many words in passing, so there a word counts that three of them have in a heading
today, kind = collections.defaultdict(list), {}
if 'modern' in WHICH.split(','):
    kind = {int(k): v for k, v in json.load(open(f'{SETS}/modern/kinds.json', encoding='utf8')).items()}; W = [x for x in rows('where') if x[2] not in HIDE]; head = collections.defaultdict(set); at_ = collections.defaultdict(list)
    for r, w, n, vol, a, z, how in W:
        if kind[n] == 'g' and how == 3: head[r, core(w)].add(n)
    for r, w, n, vol, a, z, how in W:
        if kind[n] != 'g' or how == 3 and len(head[r, core(w)]) > 2: at_[r, n, w].append([vol, a, z])
    wide = collections.Counter(n for r, n in {(r, n) for r, n, w in at_})          # of two dictionaries, the one that has more roots stands first
    for (r, n, w), l in sorted(at_.items(), key=lambda x: (cards[x[0][1]][7] == '0', -wide[x[0][1]])): today[r].append([b(n), w, l])
    print('modern books', len({x[0] for l in today.values() for x in l}), 'roots', len(today), 'places', sum(len(x[2]) for l in today.values() for x in l))
m = collections.defaultdict(list)
for k, n, h, vol, pg, ex, t in rows('measures'):
    if n not in HIDE: m[k].append([b(n), clean(h), vol, pg, ex, clean(t)])
open(OUT + '/g.json', 'w', encoding='utf8').write(D(g))
man = {'v': put('v', v), 'p': put('p', p), 'e': put('e', e), 'w': put('w', m), 'y': put('y', y), 'i': put('i', ways, 12_000)}; man['m'] = {k: len(l) for k, l in m.items()}
alone = lambda h: ' '.join(w for w in re.sub('[^\u0621-\u064a ]', ' ', dia.sub('', h)).split() if w not in 'هذا باب فصل حرف ذكر معنى القول في'.split())
man['g'] = {k: [len(l), sum(alone(x[1]) in (k, 'ال' + k) for x in l)] + [f for f, _ in vowels[k].most_common(1)] for k, l in g.items()}
if y: man['old'] = b(egypt.BOOK)                         # the number here of the book of Egypt's words
man['books'] = books
if today: man['t'] = put('t', today); man['kind'] = {num[n]: k for n, k in kind.items() if n in num}
open(OUT + '/books.json', 'w', encoding='utf8').write(D(credit)); front = lambda l: [r if not i or not (k := len(os.path.commonprefix([r, l[i - 1]]))) else f'{k}{r[k:]}' for i, r in enumerate(l)]; old = {k: len(l) for k, l in y.items() if k[0] != '~'}; names = sorted({*v, *p, *e, *today, *old}); man['n'] = '\n'.join(f'{s} {lines.get(r, 0)} {len(p.get(r, []))} {said.get(r, 0)}' + (f' {len(today.get(r, []))} {old[r]}' if r in old else f' {len(today[r])}' if r in today else '') for r, s in zip(names, front(names))); open(OUT + '/man.json', 'w', encoding='utf8').write(D(man)); print(files, 'files of grammar', len(books), 'books')
