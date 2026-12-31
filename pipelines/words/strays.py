"""Takes out of the roots' lists the words that the morphological lexicon gives to another root with other letters, and that have no letters pattern of this one: رحمة stood under روح,
because the books explain الروح by it. strays.json names them, root and word.
And the verbs that lost the weak letter at their end to an ending: ذَرَت is ذَرَا, not a verb ذَر, and وانْعَ is نَعَى. The root's list has the whole verb, so only the cut one goes. usage: strays.py FAMILY_DIR"""
import json, os, re, sys
bare = lambda w: re.sub('[\u064b-\u0652\u0670]', '', w).translate(str.maketrans('أإآ', 'ااا')); WHOLE = {('ثفي', 'أَثَف'), ('صري', 'صُر')}      # أَثَف is a verb of its own, of أ ث ف too; and the books themselves read صُرْهُنَّ by ص ر ي
def cut(root, w, l):
    if len(root) != 3 or w[1] != 'v' or root[2] not in 'يء' or root[1] in 'ويء' or root[0] == root[1] or '\u0651' in w[0] or (root, w[0]) in WHOLE: return False
    b = bare(w[0]); return b[-1] == root[1] and not any(x[1] != 'v' and bare(x[0]) == b for x in l) and any(x[1] == 'v' and bare(x[0])[:-1] == b and bare(x[0])[-1] in 'اىيئء' for x in l)
top = sys.argv[1]; out = {tuple(x) for x in json.load(open(os.path.join(os.path.dirname(__file__), 'strays.json'), encoding='utf-8'))}; n = m = 0
for f in sorted(os.listdir(top)):
    p = os.path.join(top, f); d = json.load(open(p, encoding='utf-8')); left = {k: [w for w in l if (k, w[0]) not in out] for k, l in d.items()}; short = {k: [w for w in l if not cut(k, w, l)] for k, l in left.items()}; gone = sum(map(len, d.values())) - sum(map(len, left.values()))
    less = sum(map(len, left.values())) - sum(map(len, short.values())); m += less
    if gone or less: n += gone; json.dump({k: l for k, l in short.items() if l}, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(f'{n} words of other roots taken out, of {len(out)} listed; {m} verbs that an ending had cut')
if n < len(out) * .9: sys.exit('the list of strays no longer fits the words')
