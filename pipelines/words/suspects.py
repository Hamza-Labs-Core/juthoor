"""What the words show about the text itself. usage: suspects.py WORDS.jsonl TEXT_DIR OUT.json
bare      roots that still have no certain word, and why
empty     entries in which no word stands on the entry's root: a misprinted or misplaced heading, as a rule
swallowed paragraphs of القاموس that open with a word which other books have under another root, near in the book's order"""
import glob, json, os, re, sys
from collections import defaultdict
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from arabic import *
src, T, dst = sys.argv[1:4]; J = lambda p: json.load(open(p, encoding='utf-8')); ix = J(T + '/index.json'); B = ix['books']
R = {}; roots_of = defaultdict(set)
for l in open(src, encoding='utf-8'):
    r = json.loads(l); R[r['root']] = r
    for w in r['words']:
        if w['sure'] == 3 and any(B[a[0]]['id'] in ('taj', 'lisan', 'muhkam', 'sihah') for a in w['at']): roots_of[skeleton(parse(w['w']))].add(r['root'])
q = next((i for i, b in enumerate(B) if b['id'] == 'qamus'), -1); empty, sw = [], []
SPEC = re.compile(r'\s*(?::|،\s*(?:بال|مُ?حَ?ر|ك|مُثَ?لَّ?ث))')
for f in sorted(glob.glob(T + '/e-*.json')):
    num = defaultdict(int)
    for r in J(f):
        n = num[r[0], r[1]]; num[r[0], r[1]] += 1; k = r[0]
        if not any(carries(parse(m[0]), k) for p in r[6] for m in WORD.finditer(p)) and not (B[r[1]]['id'] in ('maqayis', 'nihaya', 'mufradat') and skeleton(parse(r[2])) != skeleton(parse(k))): empty.append([k, B[r[1]]['id'], r[2], r[3], r[4]])
        elif r[1] == q:
            for j, p in enumerate(r[6][1:], 1):
                m = re.match(r'[\s(]*(' + WORD.pattern + ')', p)
                if not m or m[1][0] in 'وف' or not SPEC.match(p, m.end()): continue
                ls = parse(m[1]); 
                if bare(ls).startswith('ال'): ls = ls[2:]; ls and ls[0].__setitem__(1, '')
                if len(ls) < 3 or carries(ls, k): continue
                ls[-1][2] = ''; c = [x for x in roots_of.get(skeleton(ls), ()) if x[-1] == k[-1] and x[0] == k[0] and x != k]
                if len(c) == 1: sw.append([k, c[0], r[3], r[4], n, j, m[1]])
bare_ = {'no word of the entry stands on the root': [], 'its words are too doubtful': []}
for k, r in R.items():
    if not any(w['sure'] == 3 for w in r['words']): bare_['its words are too doubtful' if r['seen'] else 'no word of the entry stands on the root'].append(k)
json.dump({'bare': bare_, 'empty': empty, 'swallowed': sw}, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, indent=0)
print({k: len(v) for k, v in bare_.items()}, len(empty), 'entries with no word of their root;', len(sw), 'swallowed openings in', len({(x[0], x[4]) for x in sw}), 'entries of القاموس'); print(sw[:12]); print(empty[:14])
