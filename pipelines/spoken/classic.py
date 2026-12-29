"""Which spoken words stand, letter for letter, in the classical entries of a root.
usage: classic.py LINKED.jsonl SITE_ENTRIES_DIR OUT.json      SITE_ENTRIES_DIR is page/data/s of the dictionary"""
import sys, os, json, re, glob
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import skey
want = {}
for l in open(sys.argv[1], encoding='utf-8'):
    r = json.loads(l)
    if ' ' in r['w']: continue
    for k in {r.get('rk'), r.get('mr')} - {None}: want.setdefault(k, set()).add(skey(r['w']))
TOK = re.compile('[ء-ي\u064b-\u0652\u0670]+')
def one(p):
    got = {}
    for e in json.load(open(p, encoding='utf-8')):
        w = want.get(e[0])
        if not w: continue
        for t in TOK.findall(' '.join(e[6])+' '+e[2]):
            k = skey(t)
            for v in (k, re.sub('^[وفب]?ال', '', k), re.sub('^لل', '', k), k[1:] if k[:1] in 'وفبلك' else k):
                if v in w: got.setdefault(e[0], set()).add(v)
    return got
if __name__ == '__main__':
    out = {}
    with Pool(4) as p:
        for g in p.imap_unordered(one, sorted(glob.glob(sys.argv[2]+'/e-*.json')), 8):
            for k, v in g.items(): out.setdefault(k, set()).update(v)
    json.dump({k: sorted(v) for k, v in out.items()}, open(sys.argv[3], 'w', encoding='utf-8'), ensure_ascii=False); print(len(out), sum(map(len, out.values())))
