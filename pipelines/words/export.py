"""words.jsonl -> the database and the small files the site loads.
usage: export.py WORDS.jsonl TEXT_DIR FAMILY_DIR OUT_DIR
OUT/juthoor-words.db     everything, with the passages. SQLite
OUT/site/family/f-XX.json  the word lists of data/family with the books' words added: the same five columns first
OUT/site/words/NNNN.json   the words of some roots, each with its places; OUT/site/words/index.json says which file"""
import glob, json, os, re, sqlite3, sys
from collections import defaultdict
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from arabic import *
SRC, TEXT, FAM, OUT = sys.argv[1:5]
J = lambda p: json.load(open(p, encoding='utf-8')); D = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
os.makedirs(OUT + '/site/family', exist_ok=True); os.makedirs(OUT + '/site/words', exist_ok=True)
for f in glob.glob(OUT + '/site/*/*.json'): os.remove(f)
ix = J(TEXT + '/index.json'); books = ix['books']; order = {r[0]: i for i, r in enumerate(ix['r'])}
recs = {}
for l in open(SRC, encoding='utf-8'): r = json.loads(l); recs[r['root']] = r
fam = {k: v for f in sorted(glob.glob(FAM + '/f-*.json')) for k, v in J(f).items()}
db = OUT + '/juthoor-words.db'
if os.path.exists(db): os.remove(db)
c = sqlite3.connect(db); c.executescript("""
create table books(id integer primary key, key text, title text, author text, died integer, edition text, shamela integer);
create table roots(root text primary key, words integer, printed integer, had_list integer);
create table words(id integer primary key, root text, word text, letters text, kind text, form text, passive integer, present text, plural integer, masdar integer, name text, tags text,
  sure integer, why text, vowels integer, built integer, books integer, printed integer);
create table places(word integer, book integer, volume integer, page integer, entry integer, paragraph integer, at integer, start integer, stop integer, printed text, explains integer, passage text);
create table set_aside(root text, why text, printed text, book integer, times integer);
""")
byfile = defaultdict(dict)
for k in recs: byfile[next(r[1] for r in [ix['r'][order[k]]])][k] = recs[k]
def letters_at(p):
    return [m.start() for m in LETTERS.finditer(p)]
PG = re.compile(r'⟦\d+:\d+⟧ ?'); wid = 0; site = []
for fn in sorted(byfile):
    text = defaultdict(lambda: defaultdict(list))
    for e in J(f'{TEXT}/e-{fn:03d}.json'):
        if e[0] in byfile[fn]: text[e[0]][e[1]].append(e)
    W, P, S = [], [], []; memo = {}
    for k in sorted(byfile[fn], key=order.get):
        r = byfile[fn][k]; lines = []
        for w in r['words']:
            wid += 1; tags = w['tags']; name = next((t for t in tags if t in ('place', 'person')), None); mine = [a for a in w['at'] if not a[10]]
            W.append((wid, k, w['w'], skeleton(parse(w['w'])), w['k'], w['form'] or None, int(w['pas']), ' '.join(w['pr']) or None, int('pl' in tags), int('msd' in tags), name, ' '.join(tags) or None, w['sure'], w.get('why'), int(w['full']), int(w['built']), len(w['at']), w['n']))
            pl = []
            for b, v, p, n, j, at, f, t, raw, h, infl in w['at']:
                e = text[k][b][n]; jj = max(j, 0); key = (k, b, n, jj)
                if key not in memo: memo[key] = letters_at(e[6][jj])
                L = memo[key]; q = e[6][jj]; psg = q[L[min(f, len(L) - 1)]:(L[min(t, len(L)) - 1] + 1)] if L else ''
                m = re.match(f'[{MARKS}]*', q[L[min(t, len(L)) - 1] + 1:]) if L else None
                P.append((wid, b, v, p, n, j, at, f, t, raw, h, PG.sub('', psg + (m[0] if m else ''))))
                pl.append([b, v, p, n, j, at, f, t])
            if w['sure'] == 3: lines.append([w['w'], w['k'], (('p' if w['pas'] else '') + w['form']) or 0, ' '.join(tags) or 0, '/'.join(w['pr']) or 0, pl])
        g = defaultdict(int)
        for why, raw, b in r['lost']: g[why, raw, b] += 1
        S += [(k, why, raw, b, n) for (why, raw, b), n in g.items()]
        c.execute('insert into roots values(?,?,?,?)', (k, sum(w['sure'] == 3 for w in r['words']), r['seen'], int(k in fam)))
        if lines: site.append((k, lines))
    c.executemany('insert into words values(' + ','.join('?' * 18) + ')', W); c.executemany('insert into places values(' + ','.join('?' * 12) + ')', P); c.executemany('insert into set_aside values(?,?,?,?,?)', S)
c.executemany('insert into books values(?,?,?,?,?,?,?)', [(i, b['id'], b['title'], b['author'], b['died'], b['ed'], b['shamela']) for i, b in enumerate(books)])
c.executescript('create index w_root on words(root); create index w_letters on words(letters); create index p_word on places(word); create index s_root on set_aside(root);'); c.commit(); c.close()
# ---- the site's files
CAP = 60_000; cur, size, files, idx = {}, 0, 0, []
def flush():
    global cur, size, files
    if cur: open(f'{OUT}/site/words/{files:04d}.json', 'w', encoding='utf-8').write(D(cur)); files += 1
    cur, size = {}, 0
for k, lines in sorted(site, key=lambda x: order[x[0]]):
    z = len(D(lines).encode())
    if size and size + z > CAP: flush()
    if not cur: idx.append(k)
    cur[k] = lines; size += z
flush(); open(OUT + '/site/words/index.json', 'w', encoding='utf-8').write(D(idx))
def same(a, b): return skeleton(a) == skeleton(b) and agree(marks(a), marks(b))
out = defaultdict(dict); stat = defaultdict(int); got = dict(site)
for k in {*fam, *got}:
    old = [x[:5] for x in fam.get(k, [])]; new = [w for w in got.get(k, [])]; used = set(); rows = []
    P_ = [parse(w[0]) for w in new]
    for x in old:
        a = parse(x[0]); hit = [i for i, w in enumerate(new) if (w[1] == 'v') == (x[1] == 'v') and w[1] != 'p' and same(a, P_[i])]
        used.update(hit); m = 0
        for i in hit: 
            for pl in new[i][5]: m |= 1 << pl[0]
        rows.append(x + [3 if hit else 0, m]); stat['lexicon words found in the books' if hit else 'lexicon words not in the books'] += 1
    for i, w in enumerate(new):
        if i in used or w[1] == 'p': continue
        m = 0
        for pl in w[5]: m |= 1 << pl[0]
        tags = str(w[3] or '').split(); kind = 'a' if 'adj' in tags and w[1] == 'n' else w[1]; t = [x for x in tags if x in ('place', 'person', 'pl')]
        rows.append([w[0], kind, str(w[2]).lstrip('p') if len(k) == 3 and str(w[2]).lstrip('p') in 'I II III IV V VI VII VIII IX X'.split() else '', '', 0, 3, m] + ([' '.join(t)] if t else [])); stat['words added from the books'] += 1
    nb = lambda x: bin(x[6]).count('1'); isname = lambda x: len(x) > 7 and ('place' in x[7] or 'person' in x[7])
    rows.sort(key=lambda x: (-x[4], isname(x), -nb(x)))
    if rows: out[k[0]][k] = rows
for ch, d in out.items(): open(f'{OUT}/site/family/f-{ord(ch):x}.json', 'w', encoding='utf-8').write(D(d))
stat['roots with a list, before'] = len(fam); stat['roots with a list, now'] = sum(map(len, out.values()))
print(dict(stat)); print(files, 'files of places;', 'family', sum(os.path.getsize(f) for f in glob.glob(OUT + '/site/family/*')) // 1000, 'KB; words', sum(os.path.getsize(f) for f in glob.glob(OUT + '/site/words/*')) // 1000, 'KB; db', os.path.getsize(db) // 1_000_000, 'MB')
