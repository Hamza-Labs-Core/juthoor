"""Every place in the database against the text of the books, letter for letter. usage: check.py WORDS.db TEXT_DIR
Says how many places were read, and any whose printed word does not stand where the place says, on the page it says."""
import json, os, re, sqlite3, sys
from collections import defaultdict
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from arabic import *
db, T = sys.argv[1:3]; c = sqlite3.connect(db); ix = {r[0]: r[1] for r in json.load(open(T + '/index.json', encoding='utf-8'))['r']}
L = lambda s: ''.join(LETTERS.findall(s)); by = defaultdict(list); n = bad = head = page = off = strange = 0; ex = []
for r in c.execute('select w.root, w.word, p.book, p.volume, p.page, p.entry, p.paragraph, p.at, p.start, p.stop, p.printed, p.passage, w.built, w.id from places p join words w on w.id = p.word'): by[ix[r[0]]].append(r)
for f, rows in sorted(by.items()):
    E = defaultdict(list)
    for e in json.load(open(f'{T}/e-{f:03d}.json', encoding='utf-8')): E[e[0], e[1]].append(e)
    memo = {}
    for root, word, b, v, p, k, j, at, a, z, raw, psg, built, _ in rows:
        n += 1; e = E[root, b][k]
        if j < 0:
            head += 1
            if L(raw) != L(e[2]): bad += 1; ex.append((root, raw, 'heading'))
            continue
        key = (root, b, k, j)
        if key not in memo:
            q = e[6][j]; pos = [m.start() for m in LETTERS.finditer(q)]; pg = [(m.start(), int(m[1]), int(m[2])) for m in re.finditer(r'⟦(\d+):(\d+)⟧', q)]
            v0, p0 = e[3], e[4]
            for i in range(j):
                for m in re.finditer(r'⟦(\d+):(\d+)⟧', e[6][i]): v0, p0 = int(m[1]), int(m[2])
            memo[key] = (q, pos, pg, v0, p0)
        q, pos, pg, v0, p0 = memo[key]; s = pos[at]
        if q[s:s + len(raw)] != raw: bad += 1; ex.append((root, raw, q[s:s + len(raw)]))
        for m, x, y in pg:
            if m < s: v0, p0 = x, y
        if (v0, p0) != (v, p): page += 1; ex.append((root, raw, (v, p), (v0, p0)))
        if not a <= at < z or L(raw) not in L(psg): off += 1; ex.append((root, raw, a, at, z))
print(n, 'places;', bad, 'where the word is not printed there;', page, 'with another page;', off, 'whose passage lacks the word;', head, 'are headings'); print(ex[:10])
sys.exit(bool(bad or page or off))
