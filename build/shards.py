"""Cuts the site's text into small files, so that opening a word brings only that word. usage: shards.py TEXT_DIR(served) FAMILY_DIR OUT [CAP]
index.json   as before, for the API
page.json    what the page needs at once: credits and books
roots.txt    every root in order, a new line where a new file begins
old.json     { old: { a root that was none: the root its entries went to }, names: [foreign words and names, which have entries and no root] }. The same two are in index.json, for the API
h-NNN.json   for the roots of file NNN: the words of the root (and what the books say of them when they belong elsewhere too: build/word_roots.py), then the start of each entry and its place in the book
family.json  the words of roots that no book has an entry for
e-NNN.json   the entries whole        n-NNN.json   the modern editors' notes, for the same roots"""
import json, os, sys, glob, re
src, fam, dst = sys.argv[1:4]; CAP = int(sys.argv[4]) if len(sys.argv) > 4 else 48_000; START = 85
os.makedirs(dst, exist_ok=True); [os.remove(f) for f in glob.glob(dst + '/*')]
J = lambda p: json.load(open(p, encoding='utf-8')); D = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
ix = J(src + '/index.json'); had = lambda n, o: J(f'{src}/{n}.json') if os.path.exists(f'{src}/{n}.json') else o; was = {'old': {r: l[0] for r, l in had('old', {}).items()}, 'names': had('names', [])}; MARK = re.compile('[\u064b-\u065f\u0670]'); bare = lambda s: MARK.sub('', s)
rows, notes = {}, {}
for f in sorted(glob.glob(src + '/e-*.json')):
    for r in J(f): rows.setdefault(r[0], []).append(r)
for f in sorted(glob.glob(src + '/n-*.json')):
    for r in J(f): notes.setdefault(r[0], []).append(r)
order = [r[0] for r in ix['r']]; files, cur, z = [], [], 0
for k in order:
    s = sum(len(D(r).encode()) for r in rows.get(k, []))
    if cur and z + s > CAP: files.append(cur); cur, z = [], 0
    cur.append(k); z += s
files.append(cur); at = {k: i for i, f in enumerate(files) for k in f}
here = J(fam + '/here.json') if os.path.exists(fam + '/here.json') else {}
family = {k: v for f in sorted(glob.glob(fam + '/f-*.json')) for k, v in J(f).items()}
def verse(p):
    i = p.find(' ... ')
    return i > 0 and p.find(' ... ', i + 1) < 0 and all(9 < len(bare(h)) < 60 for h in (p[:i], p[i + 5:]))
def head(r, seen_=[None, {}]):
    if seen_[0] != r[0]: seen_[0], seen_[1] = r[0], {}
    n = seen_[1][r[1]] = seen_[1].get(r[1], -1) + 1; mine = sum(len(x[3]) for x in notes.get(r[0], []) if x[1] == r[1] and x[2] == n)
    return start(r) + ([mine] if mine else [])
def start(r):
    out, left = [], START
    for p in r[6]:
        if left <= 0: break
        if len(bare(p)) > left:
            n = i = 0
            while i < len(p) and n < left:
                if not MARK.match(p[i]): n += 1
                i += 1
            e = p.rfind(' ', 0, i + 1); out.append(p[:e if e > 20 else i] + ' …'); left = 0; break
        out.append(p); left -= len(bare(p))
    if left <= 0 and not out[-1].endswith('…'): out[-1] += ' …'
    seen = sum(len(bare(p)) for p in out); size = sum(len(bare(p)) for p in r[6])
    return r[:6] + [[re.sub('⟦\\d+:\\d+⟧ ?', '', p) for p in out], size, sum(map(verse, r[6]))]
w = lambda n, ls: open(f'{dst}/{n}.json', 'w', encoding='utf-8').write('[\n' + ',\n'.join(map(D, ls)) + '\n]')
for i, f in enumerate(files):
    n = f'{i:03}'; w('e-' + n, [r for k in f for r in rows.get(k, [])]); w('h-' + n, [x for k in f for x in ([[k, 'words', family.get(k, []), *([here[k]] if k in here else [])]] if k in family or k in here else []) + [head(r) for r in rows.get(k, [])]]); t = [r for k in f for r in notes.get(k, [])]
    if t: w('n-' + n, t)
ix['r'] = [[r, at[r], m] for r, _, m in ix['r']]; ix |= was; open(dst + '/old.json', 'w', encoding='utf-8').write(D(was)); open(dst + '/index.json', 'w', encoding='utf-8').write(D(ix))
open(dst + '/page.json', 'w', encoding='utf-8').write(D({'about': {**ix['about'], 'said': True}, 'books': ix['books']}))
open(dst + '/roots.txt', 'w', encoding='utf-8').write('\n'.join(' '.join(f) for f in files))
rest = {k: v for k, v in family.items() if k not in at}; open(dst + '/family.json', 'w', encoding='utf-8').write(D(rest)); print(len(rest), 'roots with words only;', len(files), 'files of text')
