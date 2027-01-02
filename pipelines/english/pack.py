"""What the page loads for the other languages: data/tr/NNN.json, a root's words with their meanings in every language, only when a reader opens the translations.
usage: python3 -I pack.py WORDS.jsonl TONGUES_DIR SITE_DATA_DIR LANGUAGE...
A file: { root: { word or "v:" + word: [{ language: [[sources, [words, or whole definitions]], ...] }, [[what, word it is made from, "v" or "", how], ...] or absent] } }
source: 0 an article of the French Wiktionary on the Arabic word 1 a Wiktionary whose own word lists the Arabic 2 a wordnet 3 the tables of the English Wiktionary
"""
import sys, os, json, collections, shutil
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from norm import *
wfile, tdir, site = sys.argv[1:4]; WANT = sys.argv[4:]; FILES = 128; WORDS = [json.loads(l) for l in open(wfile, encoding='utf-8')]; has = collections.defaultdict(dict)
def shard(s):
    h = 0
    for x in s: h = (h * 31 + ord(x)) & 0xffffffff
    return h % FILES
for c in WANT:
    for l in open(f'{tdir}/{c}.jsonl', encoding='utf-8'): i, m = json.loads(l); has[i][c] = [[s, t] for s, t, _ in m]
at = {(WORDS[i][0], norm(WORDS[i][1]), WORDS[i][2] == 'v'): i for i in sorted(has, reverse=True)}; F = [{} for _ in range(FILES)]; N = collections.Counter(); any_ = 0
for i, r in enumerate(WORDS):
    own = has.get(i, {}); up = []; known = set(own)
    for p in r[5]:
        j = at.get((r[0], norm(p[1]), p[2] == 'v'))
        if j is not None and j != i and set(has[j]) - known: up.append([p[0], WORDS[j][1], 'v' if p[2] == 'v' else '', p[3]]); known |= set(has[j])
    if not known: continue
    any_ += 1; N.update(known); N.update(c + ' own' for c in own); F[shard(r[0])].setdefault(r[0], {})[('v:' if r[2] == 'v' else '') + r[1]] = [own, up] if up else [own]
d = site + '/tr'; shutil.rmtree(d, ignore_errors=True); os.makedirs(d)
for i, x in enumerate(F): json.dump(x, open(f'{d}/{i:03}.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
json.dump({c: N[c] for c in WANT}, open(tdir + '/counts.json', 'w')); print(any_, 'of', len(WORDS), 'words have a meaning in another language'); [print(c, N[c], f'{N[c] / len(WORDS):.1%}', 'own', N[c + ' own']) for c in sorted(WANT, key=lambda c: -N[c])]
