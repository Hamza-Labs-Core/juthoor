"""Takes out of the roots' lists what is no word of theirs.
Verbs that an ending or a command cut short: ذَرَت is ذَرَا, not a verb ذَر; وانْعَ is نَعَى, سُطْ is سَاطَ and عِد is وَعَدَ. The root's list has the whole verb, and the books of the cut one go to it.
And the words that a book uses in an article to explain another: المَخَاض under خ و ض. Where the letters of the word can't come from the root, build/word_roots.py sees that by itself (build/fits.py). strays.json has only those whose letters fit both roots, each read in the books.
usage: strays.py FAMILY_DIR"""
import json, os, re, sys
bare = lambda w: re.sub('[\u064b-\u0652\u0670]', '', w).translate(str.maketrans('أإآ', 'ااا')); weak = 'ويء'
READ = {('صري', 'صُر'), ('صور', 'صُر'), ('صير', 'صُر')}      # فَصُرْهُنَّ: the books speak of this very form, and give it all three roots
def whole(root, w, l, own=()):
    "the verb of the list that this one is cut from"
    if len(root) != 3 or w[1] != 'v' or '\u0651' in w[0] or (root, w[0]) in READ or w[0] in own: return None
    said = lambda t: re.sub('^اِ', 'ا', re.sub('\u0652|[\u064b-\u0650]+$', '', t))
    if any(x[1] != 'v' and said(x[0]) == said(w[0]) for x in l): return None      # ابْن is اِبْن, which the list has as the noun it is
    b = bare(w[0]); b = b[1:] if len(b) == 3 and w[0][0] == 'ا' and root[2] in weak and root[0] != 'ء' else b; verbs = [x for x in l if x[1] == 'v' and x is not w]; r = root.replace('ء', 'ا'); find = lambda p: next((x for x in verbs if re.fullmatch(p, bare(x[0]))), None)
    if root[2] in weak and root[1] not in weak and root[0] != root[1] and b[-1] == root[1]: return next((x for x in verbs if len(bare(x[0])) == len(bare(w[0])) + 1 and bare(x[0])[:-1] == bare(w[0]) and bare(x[0])[-1] in 'اىيئء'), None) or (find(f'{r[0]}{r[1]}[اىيئء]') if b == r[:2] else None)
    if root[1] in 'وي' and root[2] not in weak and root[0] != root[2] and b == r[0] + r[2]: return find(f'{r[0]}ا{r[2]}')
    if root[0] in 'وء' and root[2] not in weak and root[1] not in weak and b == r[1:] and w[0][0] != 'أ': return find(f'[واأ]{r[1:]}')
    return None
if __name__ == '__main__':
    top = sys.argv[1]; out = {tuple(x) for x in json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'strays.json'), encoding='utf-8'))}; seen = set(); m = 0
    all_ = {f: json.load(open(os.path.join(top, f), encoding='utf-8')) for f in sorted(os.listdir(top))}
    own = {w[0] for d in all_.values() for k, l in d.items() for w in l if w[1] == 'v' and len(k) == 3 and k.replace('ء', 'ا') == bare(w[0])}      # أَثَف, which some put under ث ف ي, is whole: a verb of أ ث ف
    for f in sorted(all_):
        p = os.path.join(top, f); d = all_[f]; new = {}
        for k, l in d.items():
            seen |= {(k, w[0]) for w in l} & out; l = [w for w in l if (k, w[0]) not in out]; keep = []
            for w in l:
                v = whole(k, w, l, own)
                if v is None: keep.append(w); continue
                m += 1; v += [0] * (7 - len(v)); v[6] |= w[6] if len(w) > 6 else 0
                if os.environ.get('SHOW_CUT'): print(k, w[0], v[0], file=sys.stderr)
            if keep: new[k] = keep
        if new != d: json.dump(new, open(p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
    print(f'{len(seen)} words of other roots taken out, of {len(out)} listed; {m} verbs that an ending had cut'); left = sorted(out - seen)
    if left: print('no longer in the lists, so they can leave strays.json:', left)
    if len(left) > len(out) * .1: sys.exit('the list of strays no longer fits the words')
