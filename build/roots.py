"""Gives every entry, and every part of one, the root that the books give it: texts/roots.tsv, made by the audit of all roots.
In the source some headings are words and not roots (ريهقان), some are misprinted or have their letters in another order, and some fell out, so that a whole chapter stood under one root.
usage: roots.py TEXT FAMILY OUT [ADDED.jsonl]        runs after run_on.py, and writes OUT/text and OUT/family
roots.tsv: root, book number, place of the entry among those of this root and book, first paragraph, paragraph after the last (- for the whole entry), its root, why. No text of the books.
           14:55 for a paragraph is a place inside it, after its 55th letter: some pages of the source have no breaks, and several roots stand in one paragraph of it
           with - for the book: the words of today's list that stand under this root go to another, or stay where they are when that is the same root
           a root that begins with = is no root: the entry is of a foreign word or a name that no book gives a root, and = stands before its spelling
ADDED.jsonl: entries of the books that stood nowhere in the data, found by the same audit: [root, book number, heading, volume, page, 1, [paragraphs]] a line. It quotes the books, so it is in the private data. Without it nothing is added
OUT/text/old.json    { a root that is gone: [the roots its entries went to, the one with most text first] }, for old addresses
OUT/text/names.json  [ the keys that are words and no roots ]
The notes of a passage move with it. Nothing is dropped: the count of letters before and after must agree.
"""
import glob, json, os, re, sys
from collections import Counter, defaultdict
text, fam, out = sys.argv[1:4]; here = os.path.dirname(os.path.abspath(__file__)); table = os.environ.get('ROOTS') or here + '/../texts/roots.tsv'; more = sys.argv[4] if len(sys.argv) > 4 and os.path.exists(sys.argv[4]) else ''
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
os.makedirs(out + '/text'); by = defaultdict(list)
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
print(f'roots: {len(old)} before, {len(new)} now ({len(gone)} gone, {len(set(new) - set(old))} new, {len(names)} of them words without a root); {len(used)} entries moved, whole or in part; {len(added)} added')
