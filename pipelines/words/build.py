"""The words of every root, from the entries. usage: build.py TEXT_DIR OUT.jsonl [root ...]"""
import glob, json, os, sys, time
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from extract import Reader, gather, finish, SLIPS, TRI
HERE = os.path.dirname(os.path.abspath(__file__))
RD = Reader({(int(k[0]), k[2:]): v for k, v in json.load(open(HERE + '/shapes.json', encoding='utf-8')).items()})
def pack(root, W, ws, occ):
    out = []
    for w in ws:
        at = []
        for b, (x, r) in w['at'].items(): at.append([b, x['v'], x['p'], x['n'], x['j'], x['w'], x['start'], x['end'], x['raw'], x['h'], int(bool(r.get('infl')))])
        out.append({**{k: v for k, v in w.items() if k != 'at'}, 'at': at})
    return {'root': root, 'seen': len(occ), 'lost': [[y, x['raw'], x['b']] for x, y in W.lost], 'words': out}
def job(a):
    f, books, only, names = a; by = {}
    for r in json.load(open(f, encoding='utf-8')): by.setdefault(r[0], []).append(r)
    out = []
    for k, es in by.items():
        if only and k not in only or k in names: continue                       # a foreign word or a name has no root, so nothing grows from it
        occ, W = gather(RD, k, es, books); out.append(pack(k, W, finish(W), occ))
    if os.environ.get('SHOW_SLIPS') and SLIPS: open(os.environ['SHOW_SLIPS'], 'a', encoding='utf-8').write(''.join('%s\t%s\t%s\t%d\t%s\n' % x for x in SLIPS) + ''.join('3\t%s\t%s\t%s\t%d\n' % x for x in TRI)); SLIPS.clear(); TRI.clear()      # to read what was joined
    return out
if __name__ == '__main__':
    t = time.time(); src, dst, *only = sys.argv[1:]; books = json.load(open(src + '/index.json', encoding='utf-8'))['books']; n = 0; names = src + '/names.json'; names = set(json.load(open(names, encoding='utf-8'))) if os.path.exists(names) else set()
    with Pool() as p, open(dst, 'w', encoding='utf-8') as o:
        for rs in p.imap(job, [(f, books, set(only), names) for f in sorted(glob.glob(src + '/e-*.json'), key=lambda f: -os.path.getsize(f))]):
            for r in rs: o.write(json.dumps(r, ensure_ascii=False, separators=(',', ':')) + '\n'); n += len(r['words'])
    print(n, 'words', round(time.time() - t), 's')
