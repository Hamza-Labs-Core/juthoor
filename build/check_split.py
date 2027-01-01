"""juthoor-check's word lists cut finer, so that checking one word brings little. usage: check_split.py CHECK_DATA OUT [STUCK [COUNTED]]
STUCK is stuck.txt of mend.py: a word found nowhere but there is no word, and is left out
COUNTED holds w/, the words of the books and in how many of them each stands, as pipelines/words/words.py counted them in the text of this build. So a new book counts, and a hidden one does not"""
import json, os, sys, glob, shutil
src, out = sys.argv[1:3]; stuck = dict(l.rstrip('\n').split('\t') for l in open(sys.argv[3], encoding='utf-8')) if len(sys.argv) > 3 else {}; false = lambda l: (r := l.split('\t'))[0] in stuck and int(r[1]) <= int(stuck[r[0]]); shutil.rmtree(out, ignore_errors=True); os.makedirs(out + '/w'); os.makedirs(out + '/p')
for d in 'wp':
    at = sys.argv[4] if d == 'w' and len(sys.argv) > 4 else src; ix = json.load(open(f'{at}/{d}/index.json')); L = [l for f in sorted(glob.glob(f'{at}/{d}/*.txt')) for l in open(f, encoding='utf-8').read().split('\n') if l]; had = len(L); L = [l for l in L if d == 'p' or not false(l)]; frm, cur, z, n = [], [], 0, 0
    def flush():
        global cur, z, n
        open(f'{out}/{d}/{n:03}.txt', 'w', encoding='utf-8').write('\n'.join(cur)); frm.append(cur[0].split('\t')[0]); n += 1; cur, z = [], 0
    for l in L:
        s = len(l.encode()) + 1
        if cur and z + s > 34000: flush()
        cur.append(l); z += s
    flush(); assert frm == sorted(frm) and n < 1000; ix['from'] = frm; json.dump(ix, open(f'{out}/{d}/index.json', 'w'), ensure_ascii=False, separators=(',', ':')); print(d, len(L), had - len(L), 'left out', n, {k: v for k, v in ix.items() if k != 'from'})
for f in ('quran.txt',): shutil.copy(f'{src}/{f}', out)
# what the API needs in memory from its first moment, in one file
J = lambda p: open(p, encoding='utf-8').read()
json.dump({n: J(f'{out}/{n}') for n in ('w/index.json', 'p/index.json', 'quran.txt')} | {'top.txt': J(f'{src}/top.txt')}, open(out + '/worker.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
