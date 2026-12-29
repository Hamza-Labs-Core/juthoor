"""How often does an entry's own text use its root? A mis-split or mis-rooted entry usually fails.
usage: check_entries.py ENT_DIR [samples]"""
import glob, json, os, random, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../build')
from ar import dediac, letters
random.seed(7)
W = set('ءوي')
def has(r, w):
    s = [c for c in r if c not in W]
    if len(r) == 3 and r[1] == r[2] and len(s) == 3: s = s[:2]
    i = 0
    for c in w:
        if i < len(s) and c == s[i]: i += 1
    return i == len(s)
out = {}
for f in sorted(glob.glob(sys.argv[1] + '/*.jsonl')):
    es = [json.loads(l) for l in open(f)]
    bad = []
    for e in es:
        ws = [letters(w) for w in re.findall('[ء-ي]+', dediac(' '.join(e['x']))[:600])]
        if not any(has(e['r'], w) for w in ws): bad.append(e)
    out[os.path.basename(f)[:-6]] = {'entries': len(es), 'fits_root_%': round(100 - 100 * len(bad) / len(es), 2)}
    print(os.path.basename(f), len(es), out[os.path.basename(f)[:-6]]['fits_root_%'])
    for e in random.sample(bad, min(len(bad), int(sys.argv[2]) if len(sys.argv) > 2 else 0)):
        print('   ', e['r'], '|', e['h'], '|', e['v'], e['p'], '|', e['x'][0][:90])
json.dump(out, open(sys.argv[1] + '/check.json', 'w'), indent=1)
