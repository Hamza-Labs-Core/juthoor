"""Gives an entry that ran on into the next one back to its own root.
In the source some entries have no mark of their own, and their text stands at the end of the entry before: in القاموس the whole of توج stands under تنج.
usage: run_on.py TEXT OUT        reads build/run_on.json and writes OUT/text
run_on.json: [book, root, entry, first paragraph, paragraph after the last, its own root], and no text. pipelines/relations/run_on.py finds them.
The paragraphs become an entry of their own root, and their notes move with them.
"""
import json, os, re, sys, glob
from collections import defaultdict
text, out = sys.argv[1:3]; here = os.path.dirname(os.path.abspath(__file__)); J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')); PAGE = re.compile(r'⟦(\d+):(\d+)⟧')
cut = defaultdict(list)
for b, r, n, k, z, x in json.load(open(here + '/run_on.json', encoding='utf-8')): cut[(b, r, n)].append((k, z, x))
for l in cut.values(): l.sort()
load = lambda f: json.load(open(f, encoding='utf-8'))
os.makedirs(out + '/text')
# the text
E = {f: load(f) for f in sorted(glob.glob(text + '/e-*.json'))}; count, new, made = defaultdict(int), {}, defaultdict(list)
for l in E.values():
    for e in l: count[(e[1], e[0])] += 1
seen = defaultdict(int)
for l in E.values():
    for e in l:
        key = (e[1], e[0], seen[(e[1], e[0])]); seen[key[:2]] += 1
        if key not in cut: continue
        ps = e[6]; keep = []; at = 0
        for k, z, x in cut[key]:
            keep += ps[at:k]; own = ps[k:z]; at = z; pages = PAGE.findall(' '.join(ps[:k])); vol, page = (int(pages[-1][0]), int(pages[-1][1])) if pages else e[3:5]; w = re.match(r'[^\u0621-\u064a]*([\u0621-\u065f\u0670]+)', PAGE.sub('', own[0])); n = count[(e[1], x)]; count[(e[1], x)] += 1
            made[x].append([x, e[1], w[1] if w else x, vol, page, e[5], own]); new[(*key, k)] = n
        e[6] = keep + ps[at:]
for f, l in E.items():
    o, i = [], 0
    while i < len(l):
        j = i
        while j < len(l) and l[j][0] == l[i][0]: j += 1
        o += l[i:j] + made.pop(l[i][0], []); i = j
    E[f] = o
if made: sys.exit('no such root: ' + ' '.join(made))
def move(r, b, n, j):
    """where paragraph j of an entry stands now: root, entry, paragraph"""
    back = 0
    for k, z, x in cut.get((b, r, n), ()):
        if k <= j < z: return x, new[(b, r, n, k)], j - k
        if j >= z: back += z - k
    return r, n, j - back
for f, l in E.items(): open(f'{out}/text/{os.path.basename(f)}', 'w', encoding='utf-8').write('[\n' + ',\n'.join(map(J, l)) + '\n]\n')
where = {e[0]: os.path.basename(f)[2:] for f, l in E.items() for e in l}; notes = {os.path.basename(f)[2:]: load(f) for f in sorted(glob.glob(text + '/n-*.json'))}; extra = []
for l in notes.values():
    for e in l:
        if (e[1], e[0], e[2]) not in cut: continue
        stay = []; go = defaultdict(list)
        for q in e[3]:
            x, n, j = move(e[0], e[1], e[2], q[0]); (stay if x == e[0] else go[(x, e[1], n)]).append([j, *q[1:]])
        e[3] = stay; extra += [[*k, v] for k, v in go.items()]
for e in extra: notes.setdefault(where[e[0]], []).append(e)
for n, l in notes.items():
    if l: open(f'{out}/text/n-{n}', 'w', encoding='utf-8').write('[\n' + ',\n'.join(map(J, [e for e in l if e[3]])) + '\n]\n')
idx = load(text + '/index.json'); open(out + '/text/index.json', 'w', encoding='utf-8').write(J(idx))
for f in os.listdir(text):
    if not os.path.exists(f'{out}/text/{f}'): os.symlink(os.path.abspath(f'{text}/{f}'), f'{out}/text/{f}')
print(sum(map(len, cut.values())), 'entries given back to their own roots')
