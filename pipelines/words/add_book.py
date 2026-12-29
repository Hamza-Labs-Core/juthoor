"""Adds any Shamela book that is arranged by root to the text the words are read from.
usage: add_book.py REPO DUMP_DIR SHAMELA_DIR NUMBER KEY TEXT_IN TEXT_OUT [--rule NAME] [--title T --author A --died N --edition E]
REPO is a copy of the juthoor code. DUMP_DIR holds NUMBER.page.jsonl and NUMBER.title.jsonl, as importers/ShamelaDump writes them.
TEXT_IN is not touched. The way the book marks its roots is found by trying every way the code knows and keeping the one whose
entries use their own root most often; a book where none does is refused, because its words would land on wrong roots."""
import argparse, glob, json, os, shutil, sys, tempfile
from collections import Counter
a = argparse.ArgumentParser(); [a.add_argument(x) for x in 'repo dump shamela number key text_in text_out'.split()]
[a.add_argument('--' + x, default='') for x in 'rule title author died edition'.split()]; a = a.parse_args()
sys.path.insert(0, a.repo + '/build'); sys.path.insert(1, a.repo + '/importers')
import shamela4
from ar import key
src = open(a.repo + '/build/split.py', encoding='utf-8').read(); i = src.rindex('\nmain(')
split = type(sys)('split'); split.__file__ = a.repo + '/build/split.py'; exec(compile(src[:i], split.__file__, 'exec'), split.__dict__)
if os.path.exists(a.text_out): sys.exit(a.text_out + ' is there already')
ix = json.load(open(a.text_in + '/index.json', encoding='utf-8')); inv = {r[0] for r in ix['r']}
if any(str(b.get('shamela')) == a.number for b in ix['books']): sys.exit('this book is in the text already')
tmp = tempfile.mkdtemp(); shamela4.convert(a.dump, a.shamela, tmp, a.key, a.number); bl = split.load(tmp, a.key); split.KNOWN.update(inv)
def cut(rule):
    split.START_MUF[0] = -1; book = {'id': a.key, 'rule': rule, 'order': 'none'}; blocks = [dict(b) for b in bl]
    if rule == 'lines':                                   # the root stands on a line of its own, not marked as a heading: ص وع:
        for b in blocks:
            if b['k'] == 'p' and split.re.fullmatch(r'\W*(?:[ء-ي]{1,2}\s+){1,4}[ء-ي]{1,2}\s*:?\s*', b['t']): b['k'] = 'h'; b['x'] = 1; b['t'] = b['t'].strip(' :'); b['raw'] = b['raw'].strip(' :')
        book['rule'] = 'spaced'
    if rule in ('ayn', 'tahdhib', 'mujmal'): es, _ = split.build_line(book, blocks, inv)
    elif rule == 'lisan_run': es, _ = split.build_simple(book, blocks, inv)
    else:
        es, _ = split.build_simple(book, blocks, inv)
    out = []
    for e in es:
        e['x'], _ = split.clean(book, e)
        if e['x'] and len(e['r']) >= 3: out.append(e)
    return out
best = None; whole = sum(len(b['raw']) for b in bl)
for rule in [a.rule] if a.rule else ['bracket', 'paren', 'spaced', 'bare', 'muhkam', 'lisan', 'lisan_run', 'tahdhib', 'mujmal', 'lines']:
    try: es = cut(rule)
    except Exception as x: print(f'{rule}: {type(x).__name__}'); continue
    good = sum(split.fits(e['r'], e['x'], 250) for e in es); known = sum(e['r'] in inv for e in es); size = sum(len(x) for e in es for x in e['x'])
    print(f'{rule}: {len(es)} entries, {good} use their root, {known} known roots, {size / max(1, whole):.0%} of the book'); s = good - 3 * (len(es) - good); share = size / max(1, whole)
    if best is None or s * share > best[0]: best = (s * share, rule, es, good, known, share)
_, rule, es, good, known, share = best; n = max(1, len(es))
if n < 100 or good < .9 * n or known < .8 * n or share < .5:
    sys.exit(f'NOT ADDED. The best reading is "{rule}": {n} entries, {good / n:.0%} use their own root, {known / n:.0%} have a root the other books know, and they hold {share:.0%} of the book. '
             'It needs 100 entries, 90%, 80% and 50%. Either the book is not arranged by root, or it marks its roots in a way the code does not know')
print('read as', rule); os.makedirs(a.text_out); at = {r[0]: r for r in ix['r']}; n = len(ix['books']); by = {}
for e in es: by.setdefault(e['r'], []).append([e['r'], n, e['h'], e['v'], e['p'], e.get('chk', 0), e['x']])
D = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':')); last = max(r[1] for r in ix['r'])
for f in glob.glob(a.text_in + '/*.json'): shutil.copy(f, a.text_out)
for f in range(last + 1):
    p = f'{a.text_out}/e-{f:03d}.json'; rows = json.load(open(p, encoding='utf-8')); out = []
    for i, r in enumerate(rows):
        out.append(r)
        if (i + 1 == len(rows) or rows[i + 1][0] != r[0]) and r[0] in by: out += by[r[0]]; at[r[0]][2] |= 1 << n
    if len(out) != len(rows): open(p, 'w', encoding='utf-8').write('[\n' + ',\n'.join(map(D, out)) + '\n]')
new = sorted(k for k in by if k not in at)
if new:
    open(f'{a.text_out}/e-{last + 1:03d}.json', 'w', encoding='utf-8').write('[\n' + ',\n'.join(D(r) for k in new for r in by[k]) + '\n]'); open(f'{a.text_out}/n-{last + 1:03d}.json', 'w').write('[\n\n]')
    ix['r'] = sorted(ix['r'] + [[k, last + 1, 1 << n] for k in new])
ix['books'].append({'id': a.key, 'title': a.title or a.key, 'author': a.author, 'died': int(a.died or 0), 'ed': a.edition, 'shamela': int(a.number), 'n': len(es), 'notes': 0})
json.dump(ix, open(a.text_out + '/index.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':')); shutil.rmtree(tmp)
print(len(es), 'entries,', len(by), 'roots, of them new:', len(new))
