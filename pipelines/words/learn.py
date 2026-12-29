"""Learn the word shapes: how many roots have a noun of each shape among the books' own headwords (with the article, before a colon).
usage: learn.py TEXT_DIR shapes.json"""
import glob, json, re, sys
from collections import defaultdict
from multiprocessing import Pool
from arabic import *
from extract import SPEC, fronts, noun_ends, seats, rshape
H = re.compile(r'\s*(?::|،\s*' + SPEC.pattern + ')')
def job(f):
    C = defaultdict(set)
    for r in json.load(open(f, encoding='utf-8')):
        root = r[0]
        for p in r[6]:
            q = re.sub(f'[{MARKS}]', '', p)
            for m in WORD.finditer(p):
                ls = parse(m[0])
                if 'ال' not in bare(ls)[:3] or not carries(ls, root) or not p[m.end():m.end() + 2].lstrip(' )').startswith((':', '،')): continue
                best = None
                for s, art, c0 in fronts(ls, root):
                    if not art: continue
                    for t, e, c1 in noun_ends(s, art, root):
                        for c, st in seats(t, root):
                            k = (c + .12 * (len(t) - len(st)) + c0, rshape(t, st, root))
                            if best is None or k < best: best = k
                if best and best[0] < 1.5: C[min(len(root), 5), best[1]].add(root)
    return C
if __name__ == '__main__':
    T = defaultdict(set)
    for d in Pool().imap_unordered(job, glob.glob(sys.argv[1] + '/e-*.json')):
        for k, v in d.items(): T[k] |= v
    json.dump({f'{n} {s}': len(v) for (n, s), v in sorted(T.items(), key=lambda x: -len(x[1])) if len(v) >= 2}, open(sys.argv[2], 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
    print(len(T), 'shapes,', sum(len(v) >= 2 for v in T.values()), 'kept')
