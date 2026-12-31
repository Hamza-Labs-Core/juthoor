"""Words that open only when they are looked for: possible by the rules of Arabic and hardly found in books, or not at all; names and borrowed words that no dictionary here has (texts/all-words/rule.tsv.xz). They hang on no tree, and the page asks for them only when the list has no answer.
usage: rule.py PAGE_DATA_DIR          after word_roots.py. Writes f/NNN.json (below) and r/NNN.json, cut as w/NNN.json is: { letters: [[word, its root or roots, layer, how far it was found, the word it is made from, how], ...] }"""
import collections, glob, json, lzma, os, re, shutil, sys
from letters import letters, shard
OUT = sys.argv[1]; ALL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'texts', 'all-words', 'rule.tsv.xz')
if not os.path.exists(ALL): sys.exit()
V = '\u064b-\u0650'; roots = {k for l in open(f'{OUT}/s/roots.txt', encoding='utf-8') for k in l.split()}; was = json.load(open(f'{OUT}/s/old.json', encoding='utf-8')).get('old', {})
plain = lambda w: re.sub('[\u064b-\u065f\u0670]', '', w); sure = lambda w: re.sub(f'[{V}]+$', '', w.replace('\u0652', ''))
have = {}
for f in sorted(glob.glob(f'{OUT}/w/*.json')):
    for c, l in json.load(open(f, encoding='utf-8')).items():
        if c not in ('!', '+'): have[c] = [(sure(r[0]), r[1]) for r in l]      # every root that the books give the word goes to what is made from it: a word of two roots has no first one
root_of = {}
for l in have.values():
    for w, r in l: root_of.setdefault(w, r)
at = [collections.defaultdict(list) for _ in range(256)]; n = collections.Counter()
for line in lzma.open(ALL, 'rt', encoding='utf-8'):
    w, l, r, *made = line.rstrip('\n').split('\t'); c = letters(w)
    if any(x == sure(w) for x, _ in have.get(c, [])): n['the list has it'] += 1; continue
    r = root_of.get(sure(made[1]), r) if made else r; r = ' '.join(dict.fromkeys(k for k in (x if x in roots else was.get(x, x) for x in r.split()) if k in roots))
    at[shard(c)][c].append([w, r, l, *([int(made[0]), *made[1:]] if made else [])]); n[l[0]] += 1
shutil.rmtree(f'{OUT}/r', ignore_errors=True); os.makedirs(f'{OUT}/r'); size = 0
for i, d in enumerate(at):
    for l in d.values(): l.sort(key=lambda r: r[3] if len(r) > 3 else .5)
    s = json.dumps(d, ensure_ascii=False, separators=(',', ':')); size += len(s.encode()); open(f'{OUT}/r/{i:03d}.json', 'w', encoding='utf-8').write(s)
# written forms that the page cannot take apart, each with its word; two words run together; likely slips (build/spellings.mjs): f/NNN.json, { spelling: ["w" | "t" | "s", words] }
SP = ALL.replace('rule.tsv', 'spellings.tsv'); shutil.rmtree(f'{OUT}/f', ignore_errors=True)
if os.path.exists(SP):
    os.makedirs(f'{OUT}/f'); sp = [{} for _ in range(256)]; m = 0
    for line in lzma.open(SP, 'rt', encoding='utf-8'): w, *l = line.rstrip('\n').split('\t'); sp[shard(letters(w))][w] = l; m += 1
    z = 0
    for i, d in enumerate(sp): s = json.dumps(d, ensure_ascii=False, separators=(',', ':')); z += len(s.encode()); open(f'{OUT}/f/{i:03d}.json', 'w', encoding='utf-8').write(s)
    print(m, 'written forms that need a list,', z // 1000, 'KB in 256 files')
print('words that open only when looked for:', dict(n), size // 1000, 'KB in 256 files')
