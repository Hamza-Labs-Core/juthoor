"""Gives an entry that ran on into the next one back to its own root.
In the source some entries have no mark of their own, and their text stands at the end of the entry before: in القاموس the whole of توج stands under تنج.
usage: run_on.py RELATIONS TEXT OUT        reads build/run_on.json and writes OUT/relations and OUT/text
run_on.json: [book, root, entry, first paragraph, paragraph after the last, its own root], and no text. pipelines/relations/run_on.py finds them.
The paragraphs become an entry of their own root, and everything that was quoted from them (meanings, examples, synonyms, notes) moves with them.
"""
import json, os, re, sys, glob
from collections import defaultdict
rel, text, out = sys.argv[1:4]; here = os.path.dirname(os.path.abspath(__file__)); J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')); LET = re.compile('[\u0621-\u063a\u0641-\u064a]'); DIA = re.compile('[\u064b-\u065f\u0670\u0640]'); PAGE = re.compile(r'⟦(\d+):(\d+)⟧')
cut = defaultdict(list)
for b, r, n, k, z, x in json.load(open(here + '/run_on.json', encoding='utf-8')): cut[(b, r, n)].append((k, z, x))
for l in cut.values(): l.sort()
load = lambda f: json.load(open(f, encoding='utf-8'))
os.makedirs(out + '/text'); os.makedirs(out + '/relations')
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
# what was quoted from it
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
paras = {}; c = defaultdict(int)
for l in E.values():
    for e in l: paras[(e[1], e[0], c[(e[1], e[0])])] = e[6]; c[(e[1], e[0])] += 1
def places(r, x):
    """the places of a thing said, by the root they belong to: root -> [(old number, new place)]"""
    o = defaultdict(list)
    for i, p in enumerate(x['r']):
        q = p[:]; to, q[3], q[4] = move(r, p[0], p[3], p[4])
        if len(p) > 7:
            t2, n2, j2 = move(r, p[0], p[3], p[7])
            if t2 == to and n2 == q[3]: q[7] = j2
            else: q = q[:7]; q[6] = len(LET.findall(paras[(p[0], to, q[3])][q[4]]))
        o[to].append((i, q))
    return o
def part(x, l):
    """the same thing with only these places"""
    at = {i: n for n, (i, _) in enumerate(l)}; y = {**x, 'r': [q for _, q in l]}
    if len(l) == len(x['r']): return y
    for k in 'ay':
        if isinstance(y.get(k), list):
            y[k] = [[at[e[0]], *e[1:]] for e in y[k] if e[0] in at]
            if not y[k]: del y[k]
    if isinstance(y.get('v'), list):
        v = []
        for n, w in y['v']:
            m = [at[i] for i in (n if isinstance(n, list) else [n]) if i in at]
            if m: v.append([m if isinstance(n, list) else m[0], w])
        y['v'] = v
        if not v: del y['v']
    if x.get('k') == 'p' and isinstance(y.get('by'), list):
        y['by'] = [[n, [at[i] for i in m if i in at]] for n, m in y['by'] if any(i in at for i in m)]
        if not y['by']: del y['by']
    return y
flat = lambda s: ''.join(LET.findall(DIA.sub('', s if isinstance(s, str) else ' '.join(s))))
def join(l, y):
    """adds an example to a root, or its places to the same example there. Returns its number"""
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
roots = {r for _, r, _ in cut}; touched = set(roots); moved = defaultdict(int)
for r in sorted(roots):
    M, X, num, nux = R['m'].get(r, {}).get('m', []), R['x'].get(r, []), {}, {}; keepM, keepX = [], []; later = []
    for i, m in enumerate(M):
        for to, l in places(r, m).items():
            y = part(m, l); touched.add(to); L = keepM if to == r else R['m'].setdefault(to, {'has': {}, 'n': 0, 'm': []})['m']; num[(i, to)] = len(L); L.append(y); later.append((to, y, 'm')); moved['meanings'] += to != r
    for i, x in enumerate(X):
        for to, l in places(r, x).items():
            y = part(x, l); e = [part(z, places(r, z)[to]) for z in x.get('e', []) if to in places(r, z)]; y.pop('e', None)
            if e: y['e'] = e
            touched.add(to)
            if to == r: nux[(i, to)] = len(keepX); keepX.append(y); later.append((to, y, 'x'))
            else:
                y['g'] = [num[(g, to)] for g in x.get('g', []) if (g, to) in num]; y['g'] or y.pop('g'); nux[(i, to)] = join(R['x'].setdefault(to, []), y); moved['examples'] += 1
    for to, y, f in later:
        if f == 'm' and 'x' in y: y['x'] = sorted({nux[(i, to)] for i in y['x'] if (i, to) in nux}); y['x'] or y.pop('x')
        if f == 'x' and 'g' in y: y['g'] = [num[(i, to)] for i in y['g'] if (i, to) in num]; y['g'] or y.pop('g')
    if r in R['m']: R['m'][r]['m'] = keepM
    if keepX: R['x'][r] = keepX
    else: R['x'].pop(r, None)
    for f in 'rds':
        for s, l in list(R[f].get(r, {}).items()):
            keep = []
            for x in l:
                for to, q in places(r, x).items():
                    y = part(x, q); touched.add(to)
                    if 'g' in y: y['g'] = [num[(g, to)] for g in x['g'] if (g, to) in num]; y['g'] or y.pop('g')
                    if to == r: keep.append(y)
                    else: R[f].setdefault(to, {}).setdefault(s, []).append(y); moved['the rest'] += 1
            if keep: R[f][r][s] = keep
            else: del R[f][r][s]
        if r in R[f] and not R[f][r]: del R[f][r]
SEC = {'q', 'p', 'h'}
for r in touched:
    v = R['m'][r]; h = v.setdefault('has', {}); v['n'] = len(v['m']); secs = {s: len(l) for f in 'rds' for s, l in R[f].get(r, {}).items()}
    for s in [k for k in h if k not in ('quran', 'am')]: h.pop(s)
    h |= {k: n for k in SEC if (n := sum(x['k'] == k for x in R['x'].get(r, [])))} | secs; v.pop('parts', None)
for f in 'mxrds':
    os.makedirs(f'{out}/relations/{f}'); keys = sorted(R[f])
    for i in range(0, len(keys), 60): open(f'{out}/relations/{f}/{i // 60:04d}.json', 'w', encoding='utf-8').write('{\n' + ',\n'.join(J(k) + ':' + J(R[f][k]) for k in keys[i:i + 60]) + '\n}\n')
for f in os.listdir(rel):
    if not os.path.exists(f'{out}/relations/{f}'): os.symlink(os.path.abspath(f'{rel}/{f}'), f'{out}/relations/{f}')
print(sum(map(len, cut.values())), 'entries given back to their own roots,', dict(moved))
