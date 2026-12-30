"""Gives every entry, and every part of one, the root that the books give it: texts/roots.tsv, made by the audit of all roots.
In the source some headings are words and not roots (ريهقان), some are misprinted or have their letters in another order, and some fell out, so that a whole chapter stood under one root.
usage: roots.py RELATIONS TEXT FAMILY OUT [ADDED.jsonl]        runs after run_on.py, and writes OUT/relations, OUT/text and OUT/family
roots.tsv: root, book number, place of the entry among those of this root and book, first paragraph, paragraph after the last (- for the whole entry), its root, why. No text of the books.
           14:55 for a paragraph is a place inside it, after its 55th letter: some pages of the source have no breaks, and several roots stand in one paragraph of it
           with - for the book: the words of today's list that stand under this root go to another, or stay where they are when that is the same root
           a root that begins with = is no root: the entry is of a foreign word or a name that no book gives a root, and = stands before its spelling
ADDED.jsonl: entries of the books that stood nowhere in the data, found by the same audit: [root, book number, heading, volume, page, 1, [paragraphs]] a line. It quotes the books, so it is in the private data. Without it nothing is added
OUT/text/old.json    { a root that is gone: [the roots its entries went to, the one with most text first] }, for old addresses
OUT/text/names.json  [ the keys that are words and no roots ]
Everything that was quoted from a passage (meanings, examples, synonyms, notes) moves with it. Nothing is dropped: the count of letters before and after must agree.
"""
import glob, json, os, re, sys
from collections import Counter, defaultdict
rel, text, fam, out = sys.argv[1:5]; here = os.path.dirname(os.path.abspath(__file__)); table = os.environ.get('ROOTS') or here + '/../texts/roots.tsv'; more = sys.argv[5] if len(sys.argv) > 5 and os.path.exists(sys.argv[5]) else ''
J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')); load = lambda f: json.load(open(f, encoding='utf-8'))
LET = re.compile('[\u0621-\u063a\u0641-\u064a]'); DIA = re.compile('[\u064b-\u065f\u0670\u0640]'); PAGE = re.compile(r'⟦(\d+):(\d+)⟧'); HMZ = str.maketrans('أإؤئآ', 'ءءءءء')
flat = lambda s: ''.join(LET.findall(DIA.sub('', s if isinstance(s, str) else ' '.join(s))))
rows, names, today = defaultdict(list), set(), {}
place = lambda s, none: (none, 0) if s == '-' else (*map(int, s.split(':')), 0)[:2]
for l in open(table, encoding='utf-8'):
    if l[0] == '#' or not l.strip(): continue
    r, b, n, k, z, to = l.rstrip('\n').split('\t')[:6]
    if b == '-': today[r] = to; continue
    if to[0] == '=': to = to[1:].replace(' ', '').translate(HMZ); names.add(to)
    rows[r, int(b), int(n)].append((k, z, to))
# ---- the text
files = sorted(glob.glob(text + '/e-*.json')); idx = load(text + '/index.json'); file_of = {r: f for r, f, _ in idx['r']}; old = defaultdict(list)
for f in files:
    for e in load(f): old[e[0]].append(e)
size = sum(len(p) for l in old.values() for e in l for p in e[6])
new, at, gone_to = defaultdict(list), {}, defaultdict(Counter)                    # at: (root, book, entry, paragraph) -> the piece it is in now
seen = Counter(); used = set(); pieces = []                                       # a piece: [root, entry as it is now, came from elsewhere, order]
for r in sorted(old):
    for e in old[r]:
        n = seen[r, e[1]]; seen[r, e[1]] += 1; key = (r, e[1], n); ps = e[6]; mine = [(place(k, 0), place(z, len(ps)), to) for k, z, to in rows.get(key, ())]
        cuts = {p for k, z, _ in mine for p in (k, z) if p[1]}; parts = []           # a part: [paragraph, its first letter, its first character], and its text
        for j, t in enumerate(ps):
            c = [(0, 0)]; l = [m.start() for m in LET.finditer(t)] if any(p[0] == j for p in cuts) else []
            for o in sorted(o for i, o in cuts if i == j):
                if o >= len(l): sys.exit(f'{key}: no letter {o} in paragraph {j}')
                c.append((o, len(t[:l[o]]) - len(re.search(r'[\[(]*$', t[:l[o]])[0])))
            parts += [([j, *a], t[a[1]:b[1] if b else len(t)]) for a, b in zip(c, c[1:] + [None])]
        ps = [t for _, t in parts]; where = [r] * len(ps)
        for k, z, to in mine:
            used.add(key)
            if not (0, 0) <= k < z <= (len(e[6]), 0): sys.exit(f'{key}: no such paragraphs {k} to {z}')
            where = [to if k <= tuple(p[:2]) < z else x for (p, _), x in zip(parts, where)]
        made = {}
        for j, to in enumerate(where):
            first = to not in made or (to != r and where[j - 1] != to)            # what stays is one entry; what goes is one entry for each run of paragraphs
            if first:
                if j == 0: head, vol, page = e[2], e[3], e[4]
                else:
                    pages = PAGE.findall(' '.join(ps[:j])); vol, page = map(int, pages[-1]) if pages else e[3:5]; w = re.match(r'[^\u0621-\u064a]*([\u0621-\u065f\u0670]+)', PAGE.sub('', ps[j])); head = e[2] if to == r else w[1] if w else to
                made[to] = [to, [to, e[1], head, vol, page, 1 if to != r else e[5], []], to != r]; pieces.append(made[to])
            p = made[to]; at.setdefault((*key, parts[j][0][0]), []).append((p, len(p[1][6]), *parts[j][0][1:])); p[1][6].append(ps[j])
            if to != r: gone_to[r][to] += len(ps[j])
lost = [k for k in rows if k not in used]
if lost: sys.exit(f'{len(lost)} entries of {table} are not in the text: {lost[:5]}')
added = [json.loads(l) for l in open(more, encoding='utf-8')] if more else []
for e in added: pieces.append([e[0], e, True]); size += sum(map(len, e[6]))
for p in pieces: new[p[0]].append(p)
number = {}
for r, l in new.items():
    l.sort(key=lambda p: (p[1][1], p[2])); c = Counter()                          # by book, a book's own entries of the root before those that came to it
    for p in l: number[id(p)] = c[p[1][1]]; c[p[1][1]] += 1
def move(r, b, n, j, o=0, u=2):
    """where letter o (with u 3: character o) of a paragraph stands now: root, entry, paragraph, and what to take from the count"""
    p = next(p for p in reversed(at.get((r, b, n, max(j, 0))) or at[(r, b, n, 0)]) if p[u] <= max(o, 0)); return p[0][0], number[id(p[0])], (p[1] if j >= 0 else j), p[u]
if sum(len(x) for l in new.values() for p in l for x in p[1][6]) != size: sys.exit('text was lost')
order = sorted(new); f = 0
for r in order:                                                                   # a new root stands in the file of the one before it
    f = file_of.get(r, f); file_of[r] = f
os.makedirs(out + '/text'); os.makedirs(out + '/relations'); by = defaultdict(list)
for r in order: by[file_of[r]] += [p[1] for p in new[r]]
for f in files: n = int(re.search(r'e-(\d+)', f)[1]); open(f'{out}/text/e-{n:03d}.json', 'w', encoding='utf-8').write('[\n' + ',\n'.join(map(J, by.get(n, []))) + '\n]\n')
feet = defaultdict(lambda: defaultdict(list))
for f in sorted(glob.glob(text + '/n-*.json')):
    for r, b, n, l in load(f):
        for q in l: to, m, j, o = move(r, b, n, q[0], q[1], 3); feet[to][b, m].append([j, q[1] - o, *q[2:]])
bynotes = defaultdict(list)
for r in order:
    for (b, n), l in sorted(feet.get(r, {}).items()): bynotes[file_of[r]].append([r, b, n, l])
for f in files: n = int(re.search(r'e-(\d+)', f)[1]); open(f'{out}/text/n-{n:03d}.json', 'w', encoding='utf-8').write('[\n' + ',\n'.join(map(J, bynotes.get(n, []))) + '\n]\n')
idx['r'] = [[r, file_of[r], sum(1 << b for b in {p[1][1] for p in new[r]})] for r in order]
for i, b in enumerate(idx['books']):
    if 'n' in b: b['n'] = sum(p[1][1] == i for p in pieces)
open(out + '/text/index.json', 'w', encoding='utf-8').write(J(idx))
gone = {r: [t for t, _ in gone_to[r].most_common()] for r in sorted(set(old) - set(new))}
open(out + '/text/old.json', 'w', encoding='utf-8').write(J(gone)); open(out + '/text/names.json', 'w', encoding='utf-8').write(J(sorted(names)))
for f in os.listdir(text):
    if not os.path.exists(f'{out}/text/{f}'): os.symlink(os.path.abspath(f'{text}/{f}'), f'{out}/text/{f}')
# ---- today's words of a root that is gone
family = {k: v for f in sorted(glob.glob(fam + '/f-*.json')) for k, v in load(f).items()}; words = defaultdict(list); kept = 0
for r in sorted(family, key=lambda r: r in gone):
    to = today.get(r) or (gone[r][0] if r in gone else r); have = {w[0] for w in words[to]}; words[to] += [w for w in family[r] if w[0] not in have]; kept += to != r
os.makedirs(out + '/family'); letters = defaultdict(dict)
for r in sorted(words): letters[r[0]][r] = words[r]
for c, d in letters.items(): open(f'{out}/family/f-{ord(c):x}.json', 'w', encoding='utf-8').write(J(d))
# ---- what was quoted from it. The same rules as in run_on.py
R = {}
for f in 'mxrds':
    R[f] = {}
    for n in sorted(os.listdir(f'{rel}/{f}')):
        for k, v in load(f'{rel}/{f}/{n}').items():
            r = k.split('#')[0]; o = R[f]
            if r not in o: o[r] = v
            elif isinstance(v, list): o[r] += v
            elif 'm' in v: o[r]['m'] += v['m']
            else:
                for s, l in v.items(): o[r].setdefault(s, []).extend(l)
paras = {(p[1][1], p[0], number[id(p)]): p[1][6] for p in pieces}
def places(r, x):
    o = defaultdict(list)
    for i, p in enumerate(x['r']):
        q = p[:]; to, q[3], q[4], a = move(r, p[0], p[3], p[4], p[5]); q[5] -= a; end = p[7] if len(p) > 7 else p[4]
        t2, n2, j2, a2 = move(r, p[0], p[3], end, p[6] - 1)
        if (t2, n2) == (to, q[3]):
            q[6] -= a2
            if len(p) > 7: q[7] = j2
            elif j2 != q[4]: q.append(j2)
        else: q = q[:7]; q[6] = len(LET.findall(paras[(p[0], to, q[3])][q[4]]))      # a quote never runs on into another root
        o[to].append((i, q))
    return o
home = lambda r: gone[r][0] if r in gone else r
def part(x, l):
    at_ = {i: n for n, (i, _) in enumerate(l)}; y = {**x, 'r': [q for _, q in l]}
    if len(l) == len(x['r']): return y
    for k in 'ay':
        if isinstance(y.get(k), list):
            y[k] = [[at_[e[0]], *e[1:]] for e in y[k] if e[0] in at_]
            if not y[k]: del y[k]
    if isinstance(y.get('v'), list):
        v = []
        for n, w in y['v']:
            m = [at_[i] for i in (n if isinstance(n, list) else [n]) if i in at_]
            if m: v.append([m if isinstance(n, list) else m[0], w])
        y['v'] = v
        if not v: del y['v']
    if x.get('k') == 'p' and isinstance(y.get('by'), list):
        y['by'] = [[n, [at_[i] for i in m if i in at_]] for n, m in y['by'] if any(i in at_ for i in m)]
        if not y['by']: del y['by']
    return y
def join(l, y):
    for i, x in enumerate(l):
        if x['k'] == y['k'] and (x['k'] == 'q' and (x['s'], x['a']) == (y['s'], y['a']) or x['k'] == 'p' and flat(x['t'][0])[:18] == flat(y['t'][0])[:18]):
            n = len(x['r']); x['r'] += y['r']
            if y.get('by') and x['k'] == 'p':
                for name, m in y['by']:
                    m = [k + n for k in m]; o = next((b for b in x.setdefault('by', []) if b[0] == name), None)
                    if o: o[1] += m
                    else: x['by'].append([name, m])
            if x['k'] == 'q' and y.get('w'): x['w'] = sorted({*x.get('w', []), *y['w']})
            return i
    l.append(y); return len(l) - 1
# numbers change also at a root that only receives: what a book said there may be later in the row now, so every root with a book in two pieces is read again
roots = {k[0] for k in rows}; mine = {id(e) for e in added}; stay = {r for r in new if any(p[2] for p in new[r] if id(p[1]) not in mine) and r in old} - roots; touched = set(roots) | stay; moved = Counter()
took = {r: {f: R[f].pop(r, None) for f in 'mxrds'} for r in sorted(roots | stay)}
for r in sorted(roots | stay, key=lambda r: (r in roots, r)):                       # first those that stay whole, so that theirs come first
    T = took[r]; M, X, num, nux, later = (T['m'] or {}).get('m', []), T['x'] or [], {}, {}, []
    if T['m'] and r in new:
        h = {k: v for k, v in T['m'].items() if k != 'm'}; o = R['m'].setdefault(r, {'has': {}, 'n': 0, 'm': []}); [o.__setitem__(k, v) for k, v in h.items() if k not in ('n',)]
    elif T['m']:
        for k in ('quran', 'am'):                                                 # the Quran's words and today's words of a root that is gone go to the root that took most of it
            if (T['m'].get('has') or {}).get(k): moved[f'{k} of a root that is gone'] += 1
    for i, m in enumerate(M):
        for to, l in places(r, m).items():
            y = part(m, l); touched.add(to); L = R['m'].setdefault(to, {'has': {}, 'n': 0, 'm': []})['m']; num[(i, to)] = len(L); L.append(y); later.append((to, y, 'm')); moved['meanings'] += to != r
    for i, x in enumerate(X):
        for to, l in places(r, x).items():
            y = part(x, l); e = [part(z, places(r, z)[to]) for z in x.get('e', []) if to in places(r, z)]; y.pop('e', None)
            if e: y['e'] = e
            touched.add(to); y['g'] = [num[(g, to)] for g in x.get('g', []) if (g, to) in num]; y['g'] or y.pop('g'); L = R['x'].setdefault(to, [])
            if to == r and not any(k[1] == to for k in nux) and not L or to == r: nux[(i, to)] = len(L); L.append(y)
            else: nux[(i, to)] = join(L, y); moved['examples'] += 1
    for to, y, f in later:
        if 'x' in y: y['x'] = sorted({nux[(i, to)] for i in y['x'] if (i, to) in nux}); y['x'] or y.pop('x')
    for f in 'rds':
        for s, l in (T[f] or {}).items():
            for x in l:
                if x.get('f'): R[f].setdefault(home(r), {}).setdefault(s, []).append(x); touched.add(home(r)); continue      # said in the other word's entry: see below
                for to, q in places(r, x).items():
                    y = part(x, q); touched.add(to); moved['the rest'] += to != r
                    if 'g' in y: y['g'] = [num[(g, to)] for g in x['g'] if (g, to) in num]; y['g'] or y.pop('g')
                    R[f].setdefault(to, {}).setdefault(s, []).append(y)
# a synonym names the other word's root, tr, and with f its places are in that root's entries
for r, d in R['r'].items():
    for s, l in d.items():
        o = []
        for x in l:
            t = x.get('tr')
            if t and x.get('f') and (t in roots or t in stay):
                for to, q in places(t, x).items(): o.append({**part(x, q), 'tr': to}); touched.add(r)
            else: o.append({**x, 'tr': home(t)} if t in gone else x)
        d[s] = o
SEC = {'q', 'p', 'h'}
for r in touched & set(new):
    v = R['m'].setdefault(r, {'has': {}, 'n': 0, 'm': []}); h = v.setdefault('has', {}); v['n'] = len(v['m']); secs = {s: len(l) for f in 'rds' for s, l in R[f].get(r, {}).items()}
    for s in [k for k in h if k not in ('quran', 'am')]: h.pop(s)
    h |= {k: n for k in SEC if (n := sum(x['k'] == k for x in R['x'].get(r, [])))} | secs; v.pop('parts', None)
    if not R['x'].get(r): R['x'].pop(r, None)
for f in 'mxrds':
    os.makedirs(f'{out}/relations/{f}'); keys = sorted(R[f])
    for i in range(0, len(keys), 60): open(f'{out}/relations/{f}/{i // 60:04d}.json', 'w', encoding='utf-8').write('{\n' + ',\n'.join(J(k) + ':' + J(R[f][k]) for k in keys[i:i + 60]) + '\n}\n')
for f in os.listdir(rel):
    if not os.path.exists(f'{out}/relations/{f}'): os.symlink(os.path.abspath(f'{rel}/{f}'), f'{out}/relations/{f}')
print(f'roots: {len(old)} before, {len(new)} now ({len(gone)} gone, {len(set(new) - set(old))} new, {len(names)} of them words without a root); {len(used)} entries moved, whole or in part; {len(added)} added;', dict(moved))
