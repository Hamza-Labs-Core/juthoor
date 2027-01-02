"""The words that the academies of the Arabic language and ALECSO published in their lists of terms (texts/all-words/academies.tsv.xz, academies.json). A word alone, with its list, its body and its year: no meaning is taken.
usage: academies.py PAGE_DATA_DIR          after rule.py. Writes ac/NNN.json, cut as w/NNN.json is: { letters: [[word, what it is, the word of the list it is a form of (or two or three, with | between, when it can be of each), [numbers of lists]], ...] }, and ac/lists.json: { bodies, lists: [{ body, title, year }] }
what it is: h a word of the list; r a word that the list had only as made by rule; n a word no source here had (nv a verb, nm a name); p a plural, a dual or an adverb of the word beside it; v its present tense; n after it (hn, rn): the same letters and harakat are a verb too, and a list of terms means the noun; l written without the harakat that would tell which of several words it is: said of the letters alone
The new words (n) are also put in r/NNN.json with the layer c, so that they open when they are looked for. They have no root from a source, and hang on no tree. A word that was only possible by rule and that a list gives is found now: how far it was found becomes 6.
To take all of them out, delete the two files and build again. To take out one list or one body, name it in "academies": { "without_lists": [numbers], "without_bodies": [numbers] } in site.json."""
import collections, json, lzma, os, re, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from letters import letters, said, shard
OUT = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__)); ALL = os.path.join(HERE, '..', 'texts', 'all-words'); shutil.rmtree(f'{OUT}/ac', ignore_errors=True)
if not os.path.exists(f'{ALL}/academies.tsv.xz'): sys.exit()
site = os.path.join(HERE, '..', 'site.json'); off = (json.load(open(site, encoding='utf-8')) if os.path.exists(site) else {}).get('academies', {}); A = json.load(open(f'{ALL}/academies.json', encoding='utf-8'))
out_ = set(off.get('without_lists', [])) | {i for i, l in enumerate(A['lists']) if l['body'] in off.get('without_bodies', [])}
at = [collections.defaultdict(list) for _ in range(256)]; n = collections.Counter(); new = collections.defaultdict(list); was = collections.defaultdict(set); G = {}
def listed(i):
    f = f'{OUT}/w/{i:03d}.json'
    if i not in G: G[i] = json.load(open(f, encoding='utf-8')) if os.path.exists(f) else {}
    return G[i]
for line in lzma.open(f'{ALL}/academies.tsv.xz', 'rt', encoding='utf-8'):
    w, k, of, ls = line.rstrip('\n').split('\t'); ls = [x for x in map(int, ls.split()) if x not in out_]
    if not ls: n['left out'] += 1; continue
    c = letters(w); i = shard(c); n[k[0]] += 1
    if k in 'hr': kinds = {r[2][-1:] for r in listed(i).get(c, []) if said(r[0]) == said(w)}; k += 'n' if 'w' in kinds or ('v' in kinds and len(kinds) > 1) else ''
    at[i][c].append([w, k, of, ls])
    if k[0] == 'r': was[i].add((c, said(w)))
    if k[0] == 'n': new[i].append((c, w, 'c' + k[1:]))
os.makedirs(f'{OUT}/ac'); J = lambda f, d: open(f, 'w', encoding='utf-8').write(json.dumps(d, ensure_ascii=False, separators=(',', ':')))
size = sum(J(f'{OUT}/ac/{i:03d}.json', d) for i, d in enumerate(at)); J(f'{OUT}/ac/lists.json', A)
for i in range(256):                                                 # a word that the list or the rule files have by now is not put in twice
    f = f'{OUT}/r/{i:03d}.json'; r = json.load(open(f, encoding='utf-8')) if os.path.exists(f) else {}; have = listed(i)
    for c, w in was[i]:
        for x in r.get(c, []):
            if said(x[0]) == w and len(x) > 3 and x[3] > 3: x[3] = 6; n['were only possible'] += 1
    for c, w, k in new[i]:
        if any(said(x[0]) == said(w) for x in [*r.get(c, []), *have.get(c, [])]): n['had by now'] += 1; continue
        r.setdefault(c, []).append([w, '', k]); n['open when looked for'] += 1
    os.makedirs(f'{OUT}/r', exist_ok=True); J(f, r)
print('words of the academies:', dict(n), size // 1000, 'thousand letters in 256 files')
