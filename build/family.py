"""Lexicon -> the words of each root, for drawing a root's family.
usage: family.py MORPH_EXPORT_DIR page/data/family
f-XX.json, by the first letter of the root: {root: [[word, kind, form, English, common], ...]}
kind: v verb, n noun, a adjective. form: the verb form I to X that a word belongs to by its pattern, or "" when the
pattern doesn't tell. common: 1 when the lexicon has a frequency for the word. Names are left out.
"""
import collections, glob, json, os, re, sys
src, dst = sys.argv[1:3]
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ar import key
S, WEAK, ALIF = '\u0651', 'ويء', 'اوىيءئؤأإ'
SHAPES = [('X', '^(است|مست)12?3?'), ('VII', '^(ان|من)12'), ('VIII', '^(ا|م)1[تطد]2?3?'), ('VI', '^(مت|ت)1ا2'), ('V', f'^(مت|ت)1{S}?2{S}'), ('III', '^م?1ا2(3|ة)'), ('II', f'^(م?12{S}|ت12ي3|ت12[يو]?ة$)'), ('IV', '^(أ12|إ12?ا|أ1ا3|إ1ا3)'), ('I', '^(1ا2|م12و3$|1ا3$|1ا?ئ3)')]
def places(w, root, i=0, at=0):
    """Every way to find the root's letters in the word, in order. A weak letter may show as another one, or not at all."""
    if i == len(root): yield (); return
    for k in range(at, len(w)):
        if w[k] == root[i] or (root[i] in WEAK and w[k] in ALIF): yield from ((k,) + p for p in places(w, root, i + 1, k + 1))
    if root[i] in WEAK: yield from ((None,) + p for p in places(w, root, i + 1, at))
def form(w, pos, root):
    """The verb form by the word's shape alone, and only where regular derivation fixes it. Anything else stays unnamed."""
    if len(root) != 3 or root[1] == root[2] or root[0] == root[1]: return ''
    b = re.sub('[\u064b-\u0650\u0652\u0670]', '', w.replace('ٱ', 'ا').replace('آ', 'أا'))
    if pos == 'a' and b.endswith('ي' + S) and len(b) > 5: b = b[:-2]
    best = None
    for p in places(b, root):
        at = {k: str(i + 1) for i, k in enumerate(p) if k is not None}; t = ''.join(at.get(k, c) for k, c in enumerate(b))
        for n, (f, sh) in enumerate(SHAPES):
            if not re.search(sh, t): continue
            if f == 'I' and pos == 'v' and not re.search('^1ا?2?3?$', t): continue
            if f in ('VII', 'IV') and pos == 'a': continue
            if pos != 'v' and (f == 'III' and b[0] != 'م' or f == 'II' and b[0] not in 'مت'): continue
            if f == 'I' and pos != 'v' and t.startswith('1ا2') and '\u0650' not in w[2:5]: continue   # عالَم is no participle
            exact = sum(b[k] == root[i] for i, k in enumerate(p) if k is not None); c = (exact, len(at), -n)
            if best is None or c > best[0]: best = (c, f)
            break
    if best: return best[1]
    return 'I' if pos == 'v' and len(b) <= 3 else ''
fam = collections.defaultdict(dict)
KIND = {'verb': 'v', 'noun': 'n', 'adj': 'a', 'adj_comp': 'a', 'noun_quant': 'n', 'noun_num': 'n', 'adj_num': 'a'}
for f in sorted(glob.glob(src + '/s-*.json')):
    for lex, root, gloss, pos, lp in json.load(open(f, encoding='utf-8'))['l']:
        k = KIND.get(pos); r = key(root) if re.fullmatch('[\u0621-\u064a]{2,6}', root) else ''
        if not k or not r: continue
        w = lex.replace('ٱ', 'ا'); o = fam[r].get(w)
        if o and (o[4] >= lp or k == 'a'): continue
        fam[r][w] = [w, k, form(lex, k, root), gloss.split(';')[0].strip(), lp]
out = collections.defaultdict(dict)
for r, ws in fam.items():
    out[r[0]][r] = [x[:4] + [int(x[4] > -50)] for x in sorted(ws.values(), key=lambda x: (-x[4], len(x[0]), x[0]))]
os.makedirs(dst, exist_ok=True)
for c, d in out.items(): json.dump(d, open(f'{dst}/f-{ord(c):x}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(fam), 'roots', sum(map(len, fam.values())), 'words', sum(os.path.getsize(f) for f in glob.glob(dst + '/f-*.json')) // 1000, 'KB')
if len(sys.argv) > 3:
    for r in sys.argv[3:]: print(r, ' | '.join(f'{x[0]}:{x[1]}{x[2]}' for x in out[r[0]].get(r, [])))
