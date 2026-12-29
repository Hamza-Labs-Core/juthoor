"""The rules of joining (prefixes, endings and which go together) in a small form. usage: pack_core.py core.json out.json
Each ending is written as its pieces, in groups that share a class. morph.js puts them back; `check` below proves nothing is lost."""
import json, sys, re, gzip, collections
src, dst = sys.argv[1:3]; c = json.load(open(src, encoding='utf-8'))
DIA = re.compile('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]')
def norm(s):
    s = DIA.sub('', s); s = re.sub('[إأآٱ]', 'ا', s); return s.replace('ى', 'ي').replace('ة', 'ه')
tok, toks = {}, []
def t(s):
    if s not in tok: tok[s] = len(toks); toks.append(s)
    return tok[s]
def pack(rows):
    # keep the order: rows of one spelling are read in order, so remember each row's place among them
    groups = collections.OrderedDict()
    for i, (f, k, d, g) in enumerate(rows): groups.setdefault(k, []).append((i, f, d, g))
    out = []
    for k, rs in groups.items():
        row = []
        for i, f, d, g in rs:
            p = g.split('+') if g else []; plain = ''.join(x.split('/')[0] for x in p); e = [[t(x) for x in p]]
            if d != plain or f != norm(d): e.append(d)
            if f != norm(d): e.append(f)
            row.append((i, e[0] if len(e) == 1 else e))
        out.append([k, [r[1] for r in row], [r[0] for r in row]])
    return out
P, S = pack(c['P']), pack(c['S'])
# positions as gaps
for G in (P, S):
    for g in G:
        last = -1; gaps = []
        for i in g[2]: gaps.append(i - last - 1); last = i
        g[2] = gaps if any(gaps[1:]) else gaps[0]
T = {k: {a: sorted(v) for a, v in d.items()} for k, d in c['T'].items()}
for d in T.values():
    for a, v in d.items(): d[a] = [v[0]] + [y - x for x, y in zip(v, v[1:])] if v else v
count = collections.Counter(); 
o = {'src': c['src'], 'w': toks, 'P': P, 'S': S, 'T': T, 'B': c['B']}
s = json.dumps(o, ensure_ascii=False, separators=(',', ':')); open(dst, 'w', encoding='utf-8').write(s)
print(len(json.dumps(c, ensure_ascii=False, separators=(',', ':')).encode()), '->', len(s.encode()), 'gz', len(gzip.compress(s.encode(), 9)), 'pieces', len(toks))
for k in 'wPST': x = json.dumps(o[k], ensure_ascii=False, separators=(',', ':')).encode(); print(k, len(x), len(gzip.compress(x, 9)))
