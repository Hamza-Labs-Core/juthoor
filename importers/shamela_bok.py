"""Older Shamela .bok / .mdb file (Microsoft Access) -> neutral book file.
usage: shamela_bok.py FILE.bok OUT_DIR name        needs mdbtools (mdb-tables, mdb-export)
Tables as described by the Ojuba Thwab project: b<number> (id, nass, part, page) and t<number> (id, tit, lvl, sub).
Old files are in Windows-1256, so the character set is set by hand. Not yet tried on a real .bok file.
"""
import csv, io, json, os, re, subprocess, sys
src, out, name = sys.argv[1:4]
env = dict(os.environ, MDB_JET3_CHARSET='cp1256', MDBICONV='UTF-8')
run = lambda *a: subprocess.run(a, env=env, check=True, capture_output=True).stdout.decode('utf-8', 'replace')
tabs = run('mdb-tables', '-1', src).split()
b = next(t for t in tabs if re.fullmatch(r'b\d+|book', t)); t = next((x for x in tabs if re.fullmatch(r't\d+|title', x)), None)
rows = lambda tb: [{k.lower(): v for k, v in r.items()} for r in csv.DictReader(io.StringIO(run('mdb-export', src, tb)))]
num = lambda s, d=0: int(re.sub(r'\D', '', s or '') or d)
heads = {}
for r in rows(t) if t else []: heads.setdefault(num(r['id']), []).append(r['tit'])
os.makedirs(out, exist_ok=True); n = 0
with open(f'{out}/{name}.jsonl', 'w', encoding='utf-8') as f:
    for r in sorted(rows(b), key=lambda r: num(r['id'])):
        v, p = num(r.get('part')), num(r.get('page'))
        body = re.split(r'\r?\n_{5,}\r?\n', r['nass'] or '')[0]          # footnotes sit under a line of underscores
        todo = list(heads.get(num(r['id']), []))
        for line in re.split(r'[\r\n]+', body):
            k = 'h' if todo and re.sub(r'\W', '', todo[0]) == re.sub(r'\W', '', line) else 'p'
            if k == 'h': todo.pop(0)
            if line.strip(): f.write(json.dumps({'k': k, 't': line.strip(), 'v': v, 'p': p}, ensure_ascii=False) + '\n'); n += 1
open(f'{out}/{name}.shamela4', 'w').write('bok'); print(name, n, 'blocks')
