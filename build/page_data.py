"""Entries -> small files the page loads one at a time.
usage: page_data.py ENT_DIR PAGE_DATA_DIR
index.json  {"books": [...], "r": [[root, file number, bitmask of books], ...]}
e-NNN.json  one array, one entry a line: [root, book number, head as printed, volume, page, 1 if the root was inferred, [paragraphs]]
n-NNN.json  the editors' notes on the entries of e-NNN.json, a line for each entry that has some: [root, book number, place of the entry
            among those of the same root and book in e-NNN.json, from 0, [[paragraph, place in it, number, text], ...]]. Written even when empty.
"""
import glob, json, os, sys
from collections import Counter, defaultdict
src, dst = sys.argv[1:3]
here = os.path.dirname(os.path.abspath(__file__))
books = [b for b in json.load(open(here + '/books.json', encoding='utf-8')) if b['rule'] != 'word']      # those that go by words come later: build/by_word.py
os.makedirs(dst, exist_ok=True)
for f in glob.glob(dst + '/[en]-*.json'): os.remove(f)
by, feet = defaultdict(list), {}
for i, b in enumerate(books):
    for l in open(f"{src}/{b['id']}.jsonl", encoding='utf-8'):
        e = json.loads(l)
        by[e['r']].append([e['r'], i, e['h'], e['v'], e['p'], e.get('chk', 0), e['x']]); feet[id(by[e['r']][-1])] = e.get('n')
CAP = 640_000
idx, cur, notes, size, n = [], [], [], 0, 0
def flush():
    global cur, notes, size, n
    if cur:
        open(f'{dst}/e-{n:03d}.json', 'w', encoding='utf-8').write('[\n' + ',\n'.join(cur) + '\n]')
        open(f'{dst}/n-{n:03d}.json', 'w', encoding='utf-8').write('[\n' + ',\n'.join(notes) + '\n]'); n += 1
    cur, notes, size = [], [], 0
for r in sorted(by):
    ls = [json.dumps(e, ensure_ascii=False, separators=(',', ':')) for e in by[r]]
    sz = sum(len(x.encode()) for x in ls)
    if size and size + sz > CAP: flush()
    m, seen = 0, Counter()
    for e in by[r]:
        if feet[id(e)]: notes.append(json.dumps([r, e[1], seen[e[1]], feet[id(e)]], ensure_ascii=False, separators=(',', ':')))
        m |= 1 << e[1]; seen[e[1]] += 1
    idx.append([r, n, m]); cur += ls; size += sz
flush()
for i, b in enumerate(books): b['n'] = sum(1 for r in by for e in by[r] if e[1] == i); b['notes'] = sum(len(feet[id(e)] or ()) for r in by for e in by[r] if e[1] == i); b.pop('rule'); b.pop('order')
json.dump({'books': books, 'r': idx}, open(dst + '/index.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(n, 'files', len(idx), 'roots', sum(b['n'] for b in books), 'entries', sum(os.path.getsize(f) for f in glob.glob(dst + '/e-*.json')) / 1e6, 'MB,', sum(b['notes'] for b in books), 'notes', sum(os.path.getsize(f) for f in glob.glob(dst + '/n-*.json')) / 1e6, 'MB')
