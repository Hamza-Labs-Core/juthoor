"""How much of the commonest words has English, before and after. usage: common.py words.jsonl rows.json ALL_WORDS.db"""
import sys, json, sqlite3, collections, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from norm import *
rows = [json.loads(l) for l in open(sys.argv[1])]; site = json.load(open(sys.argv[2]))
now, new = {}, {}
for r, s in zip(rows, site):
    k = (norm(r[1]), r[2] == 'v'); now[k] = now.get(k) or bool(s[1][3]); new[k] = new.get(k) or bool(r[3] or r[4])
c = sqlite3.connect(f'file:{sys.argv[3]}?mode=ro&immutable=1', uri=True)
for name, col in (('modern text', 'modern'), ("the owner's library", 'tokens_letters')):
    l = c.execute(f"select word.word, {col}, pos from used join word on word.id=used.word where word.shows='tree' order by {col} desc limit 20000").fetchall()
    for n in (1000, 5000, 10000, 20000):
        ks = [[(norm(w), v) for v in (True, False)] for w, _, _ in l[:n]]; a = sum(any(now.get(k) for k in x) for x in ks); b = sum(any(new.get(k) for k in x) for x in ks); 
        print(name, n, f'before {a/n:.1%} after {b/n:.1%}')
    print('  without:', [w for w, _, _ in l[:5000] if not any(new.get((norm(w), v)) for v in (True, False))][:60])
