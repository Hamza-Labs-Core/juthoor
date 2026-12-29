"""Takes out of the roots' lists the words that the morphological lexicon gives to another root with other letters, and that have no letters pattern of this one: رحمة stood under روح,
because the books explain الروح by it. strays.json names them, root and word. usage: strays.py FAMILY_DIR"""
import json, os, sys
top = sys.argv[1]; out = {tuple(x) for x in json.load(open(os.path.join(os.path.dirname(__file__), 'strays.json'), encoding='utf-8'))}; n = 0
for f in sorted(os.listdir(top)):
    p = os.path.join(top, f); d = json.load(open(p, encoding='utf-8')); left = {k: [w for w in l if (k, w[0]) not in out] for k, l in d.items()}; gone = sum(map(len, d.values())) - sum(map(len, left.values()))
    if gone: n += gone; json.dump({k: l for k, l in left.items() if l}, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f'{n} words of other roots taken out, of {len(out)} listed')
if n < len(out) * .9: sys.exit('the list of strays no longer fits the words')
