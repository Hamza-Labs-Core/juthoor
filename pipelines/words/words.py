"""Word files from the 14 books' text: which words they use, how often, in how many books, with their vowels.

usage: words.py TEXT_DIR OUT_DIR        TEXT_DIR holds e-NNN.json (see docs/DATA.md)
Writes OUT_DIR/w/NNN.txt, sorted, one word a line:  letters TAB times TAB books TAB vowelled spelling
and OUT_DIR/w/index.json, the first word of each file. Words met once in all the books are left out.
"""
import collections, glob, json, os, re, sys
from multiprocessing import Pool
W = re.compile('[\u0621-\u0652\u0670\u0671]+'); D = re.compile('[\u064b-\u0652\u0670\u0640]'); PER = 3000
def one(f):
    c = collections.Counter(); b = collections.defaultdict(int); v = collections.defaultdict(collections.Counter)
    for e in json.load(open(f, encoding='utf-8')):
        for p in e[6]:
            if not isinstance(p, str): continue
            for w in W.findall(re.sub('⟦[^⟧]*⟧', '', p)):
                w = w.replace('ٱ', 'ا').strip('\u0640'); k = D.sub('', w)
                if len(k) < 2: continue
                c[k] += 1; b[k] |= 1 << e[1]
                if k != w: v[k][w] += 1
    return c, dict(b), {k: x for k, x in v.items()}
def vowelled(k, v):
    """the commonest spelling among those with most of their vowels given; case endings differ, so they are joined"""
    if not v: return ''
    j = collections.Counter(); full = {}
    for w, n in v.items():
        s = re.sub('[\u064b-\u0650\u0652]+$', '', w); m = len(D.findall(s)); j[s] += n * (1 + m); full.setdefault(s, w)
    return max(j, key=lambda s: (j[s], s))
def main(src, out):
    C = collections.Counter(); B = collections.defaultdict(int); V = collections.defaultdict(collections.Counter)
    with Pool() as p:
        for c, b, v in p.imap_unordered(one, sorted(glob.glob(src + '/**/e-*.json', recursive=True))):
            C.update(c)
            for k, x in b.items(): B[k] |= x
            for k, x in v.items(): V[k].update(x)
    rows = [f'{k}\t{C[k]}\t{bin(B[k]).count("1")}\t{vowelled(k, V.get(k))}' for k in sorted(C) if C[k] > 1]
    os.makedirs(out + '/w', exist_ok=True); first = []
    for i in range(0, len(rows), PER):
        first.append(rows[i].split('\t')[0])
        open(f'{out}/w/{i // PER:03d}.txt', 'w', encoding='utf-8').write('\n'.join(rows[i:i + PER]))
    json.dump({'from': first, 'words': len(rows), 'tokens': sum(C.values()), 'left_out_met_once': sum(1 for k in C if C[k] == 1)}, open(out + '/w/index.json', 'w', encoding='utf-8'), ensure_ascii=False)
    print(len(rows), 'words,', len(first), 'files')
if __name__ == '__main__': main(*sys.argv[1:3])
