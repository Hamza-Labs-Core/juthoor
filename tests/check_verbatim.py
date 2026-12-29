"""Are the entries word for word what the source says?
Letters AND vowel marks of every sampled entry are searched for, in order, in the source text.
usage: check_verbatim.py ENT_DIR SOURCE_DIR [per_book]     (0 = every entry)
SOURCE_DIR holds NUMBER.page.jsonl from ShamelaDump.java, or OpenITI <book>.txt files (no vowel marks there)."""
import json, os, random, re, sys
here = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [here + '/../build', here + '/../importers']
from shamela4 import plain
random.seed(4)
ent, src = sys.argv[1:3]; per = int(sys.argv[3]) if len(sys.argv) > 3 else 400
num = {b['id']: b['shamela'] for b in json.load(open(here + '/../build/books.json', encoding='utf-8'))}
KEEP = '[^ء-ي\u064b-\u065f\u0670]'
bad_all = N = 0; out = {}
for f in sorted(os.listdir(ent)):
    if not f.endswith('.jsonl'): continue
    b = f[:-6]; dump = f'{src}/{num[b]}.page.jsonl'
    if os.path.exists(dump): raw = ' '.join(plain(json.loads(l)['body'] or '') for l in open(dump, encoding='utf-8'))
    else:
        raw = open(f'{src}/{b}.txt', encoding='utf-8-sig').read().split('#META#Header#End#')[-1]
        raw = re.sub(r'PageV\d+P\d+|\bms\d+\b', ' ', raw)
        if b in ('misbah', 'mukhtar'): raw = re.sub(r'\[?ص: ?\d+\]?', ' ', raw)              # page labels inside two of the files
    L = re.sub(KEEP, '', raw)
    es = [json.loads(l) for l in open(f'{ent}/{f}', encoding='utf-8')]
    s = random.sample(es, min(per, len(es))) if per else es; bad = []
    for e in s:
        t = re.sub(KEEP, '', re.sub(r'⟦\d+:\d+⟧', '', ''.join(e['x'])))
        if t not in L: bad.append(e)
    N += len(s); bad_all += len(bad); out[b] = [len(s), len(bad)]
    print(b, len(s), 'checked', len(bad), 'differ', [(e['r'], e['v'], e['p']) for e in bad[:4]])
print(N, 'entries,', bad_all, 'differ')
json.dump(out, open(here + '/verbatim.json', 'w'))
