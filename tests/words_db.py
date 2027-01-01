"""Does the database of words say what the site says, and does every place in it lead to its words in the pieces? usage: words_db.py PAGE_DATA words.db word-roots.db"""
import glob, json, re, sqlite3, sys, collections
PAGE, DB, SITE = sys.argv[1:4]; c = sqlite3.connect(DB); s = sqlite3.connect(SITE); bad = collections.Counter(); n = collections.Counter(); LET = re.compile('[\u0621-\u063a\u0641-\u064a]'); show = lambda *x: bad[x[0]] < 4 and print('NOT', *x)
def no(*x): show(*x); bad[x[0]] += 1
books = [b['id'] for b in json.load(open(PAGE + '/s/index.json', encoding='utf-8'))['books']]; num = {k: i for i, k in c.execute('select id,key from source')}; ours = [num[b] for b in books]; place = {i: n for n, i in enumerate(ours)}      # the site counts its books by their age, and the database gives each a number that stays
root = dict(c.execute('select id,root from root')); text = {}; by_piece = collections.defaultdict(list)
for i, r, b, nth, head, v, p, inf, piece in c.execute('select * from entry'): by_piece[piece].append((i, root[r], place[b], nth, head, v, p, inf))
for piece, l in by_piece.items():
    seen = collections.Counter(); at = {}
    for r, b, head, v, p, inf, paras in json.load(open(f'{PAGE}/{piece}.json', encoding='utf-8')): at[r, b, seen[r, b]] = (head, v, p, inf, paras); seen[r, b] += 1
    if len(at) != len(l): no('entries of a piece', piece)
    for i, r, b, nth, head, v, p, inf in l:
        e = at.get((r, b, nth)); n['entries'] += 1
        if not e or e[:4] != (head, v, p, inf): no('entry', piece, r, b, nth)
        else: text[i] = e[4]
for i, e, j, f, t in c.execute('select w.word,entry,paragraph,start,stop from word_root w where entry is not null and paragraph is not null'):
    n['places in the text'] += 1
    if j >= len(text[e]) or (t is not None and t > len(LET.findall(text[e][j]))): no('place', i, e, j, f, t)
def sig(rows):
    d = collections.defaultdict(set)
    for w, r, b, v, p, how in rows: d[w].add((r, b, v, p, how))
    return collections.Counter((w, frozenset(x)) for w, x in d.items())
a = sig((w, r, None if b is None else ours[b], *x) for w, r, b, *x in s.execute('select w.word||"/"||w.nth,r.root,book,volume,page,how from word_roots l join words w on w.id=l.word join roots r on r.id=l.root')); b = sig(c.execute('select w.word||"/"||w.nth,r.root,source,volume,page,how from word_root l join word w on w.id=l.word join root r on r.id=l.root where w.on_site=1 and (source is null or source in (' + ','.join(map(str, ours)) + '))'))
n['words with their roots, books and pages'] = sum(a.values())
for k in (a - b): no('word of the site that the database has otherwise', k[0])
listed = collections.defaultdict(set)
for w, r in c.execute('select word,root from word join word_root on word_root.word=word.id where on_site=1'.replace('select word,root', 'select word.word,root')): listed[w].add(root[r])
for f in glob.glob(PAGE + '/w/*.json'):
    for k, l in json.load(open(f, encoding='utf-8')).items():
        if not isinstance(l, list) or k in '!+': continue                     # not rows: the words of the Quran, and which reading is usual
        for row in l:
            if not row[1] or (len(row) > 3 and row[3].get('l') and not int(row[2][:-1], 16)): continue
            n['words of the page'] += 1
            if not set(row[1].split()) <= listed.get(row[0], set()): no('word of the page', row[0], row[1])
print(dict(n)); print('wrong:', dict(bad)); sys.exit(1 if bad else 0)
