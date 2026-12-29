"""Lexicon files by first letter -> smaller files by first and second letter, so a lookup reads little.
usage: morph_split.py MORPH_EXPORT_DIR PAGE_MORPH_DIR
core.json gains "B": {first letter: [second letter that opens file 0, file 1, ...]}
s-XX-N.json has the shape morph_export.py writes. One-letter stems are repeated in every file of their letter,
so a lookup at one place in a word never needs more than one file.
"""
import glob, json, os, re, sys
src, dst = sys.argv[1:3]
CAP = 50_000
os.makedirs(dst, exist_ok=True)
core = json.load(open(f'{src}/core.json', encoding='utf-8')); core['B'] = {}
new = {}
for f in sorted(glob.glob(f'{src}/s-*.json')):
    code = re.search(r's-([0-9a-f]+)\.json$', f)[1]; d = json.load(open(f, encoding='utf-8'))
    size = lambda r: len(json.dumps([r[:3], d['l'][r[3]]], ensure_ascii=False).encode()) * .8
    one = [r for r in d['s'] if len(r[0]) == 1]; by = {}
    for r in d['s']:
        if len(r[0]) > 1: by.setdefault(r[0][1], []).append(r)
    files, cur, n = [], [], 0
    for c in sorted(by):
        s = sum(map(size, by[c]))
        if cur and n + s > CAP: files.append(cur); cur, n = [], 0
        cur.append(c); n += s
    if cur or not files: files.append(cur)
    core['B'][chr(int(code, 16))] = [x[0] if x else '' for x in files]
    for i, cs in enumerate(files):
        keep = set(cs); L, P, li, pi, out = [], [], {}, {}, []
        for r in d['s']:                                          # the export's own order is kept
            if len(r[0]) > 1 and r[0][1] not in keep: continue
            if r[3] not in li: li[r[3]] = len(L); L.append(d['l'][r[3]])
            if r[4] not in pi: pi[r[4]] = len(P); P.append(d['p'][r[4]])
            out.append(r[:3] + [li[r[3]], pi[r[4]], r[5]])
        new[f's-{code}-{i}.json'] = {'l': L, 'p': P, 's': out}
for f in glob.glob(f'{dst}/s-*.json'): os.remove(f)
new['core.json'] = core
for n, d in new.items(): json.dump(d, open(f'{dst}/{n}', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
z = sorted((os.path.getsize(f'{dst}/{n}'), n) for n in new if n != 'core.json')
print(len(z), 'stem files,', sum(a for a, _ in z) // 1000, 'KB in all, largest', z[-4:])
