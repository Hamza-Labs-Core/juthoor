"""Mends what a file of Shamela damaged and no printed book says.
In its copy of تاج العروس the words of the blessing on the Prophet were once put in place of a sign, and took the space after it with them: وسلمقال. In six places the sign stood for something else, a letter, and the blessing cut a word in two; the other books that quote the same line, or the word itself, say which letter.
The same copy, and three lines of تهذيب اللغة, have an alif after the name الله that carries the vowel of its last letter.
usage: mend.py TEXT OUT        writes OUT/text and OUT/stuck.txt, the joined words that were never words and how often each stood there. The places of the notes move with the letters. What the tabs say is worked out from the mended text afterwards (pipelines/relations/run.sh)
Words that lost the space between them are parted, only those that texts/joined.tsv lists
"""
import json, os, re, sys, glob
from collections import defaultdict, Counter
BLESS = 'صلى الله عَلَيْهِ وسلم'; LET = re.compile('[\u0621-\u063a\u0641-\u064a]'); V = '[\u064b-\u0650]'
RULES = [                                                    # name, what is found, what stands there instead
    ('a letter given back', re.compile(f'(?<=حُجْنَ){BLESS}ن({V})(?=\u0627)'), r'ة\1 '), ('a letter given back', re.compile(f'(?<=حُجْنَ){BLESS}ن(?={V})'), 'ة'), ('a letter given back', re.compile(f'(?<=دُرَّ){BLESS}'), 'ة '), ('a letter given back', re.compile(f'(?<=لغاي){BLESS}'), 'ة '), ('a letter given back', re.compile(f'{BLESS}(?=ي )'), 'فِ'),
    ('a space before', re.compile('(?<=مُحَمَّدِ)(?=صلى الله)|(?<=عُمَرَ)(?=رضِيَ اللهُ)|(?<=عُمَرُ)(?=رضِيَ اللهُ)'), ' '),
    ('a space after', re.compile(f'(?<={BLESS})(?=[\u0621-\u063a\u0641-\u064a])'), ' '),
    ('an alif too many', re.compile(f'(?<=الله)\u0627(?={V})'), '')]
TOKEN = re.compile('[ء-غف-ْٰٱ]{6,}'); MARKS = re.compile('[ً-ٰٟ]'); LETTER = re.compile('[ء-غف-يٱ]')
JOINED = {a: int(b) for a, b in (l.rstrip('\n').split('\t') for l in open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '../texts/joined.tsv'), encoding='utf-8') if not l.startswith('#'))}
def apart(s, count=None):
    """two words that stand joined: a space goes between them, after the marks of the first (texts/joined.tsv)"""
    o = []
    for m in TOKEN.finditer(s):
        k = JOINED.get(MARKS.sub('', m[0]))
        if k: at = m.start() + [x.start() for x in LETTER.finditer(m[0])][k]; o.append((at, at, ' ')); count is not None and count.update(['two joined words parted'])
    return o
def edits(s, count=None):
    """[(from, to, new)], in order. Each rule sees only what those before it left alone"""
    o = apart(s, count)
    if 'الله' not in s: return o
    for name, rx, new in RULES:
        for m in rx.finditer(s):
            if any(m.start() < b and a < m.end() or m.start() == m.end() and a < m.start() <= b for a, b, _ in o): continue
            o.append((m.start(), m.end(), m.expand(new)))
            if count is not None: count[name] += 1
    return sorted(o)
def mend(s, E):
    out, at = '', 0
    for a, b, n in E: out += s[at:a] + n; at = b
    return out + s[at:]
def shift(E, i, end=False):
    """where position i of the old string stands in the new one. end: it closes a stretch, so a space put in just there stays outside it"""
    d = 0
    for a, b, n in E:
        if i >= b and not (end and a == b == i): d += len(n) - (b - a)
        elif i > a: return a + d + min(i - a, len(n))
    return i + d
letters = lambda s: [m.start() for m in LET.finditer(s)]
def shift_letters(s, E, k, end):
    """the same for a count of letters"""
    L = letters(s); i = (L[k - 1] + 1 if k else 0) if end else (L[k] if k < len(L) else len(s)); return len(LET.findall(mend(s, E)[:shift(E, i, end)]))
def joined(s, E):
    """the false words that the edits take apart"""
    for a, b, _ in E: yield ''.join(LET.findall(re.search('\\S*$', s[:b])[0] + re.match('\\S*', s[b:])[0]))
def main(text, out):
    J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')); load = lambda f: json.load(open(f, encoding='utf-8')); link = lambda a, b: os.symlink(os.path.realpath(a), b); os.makedirs(out + '/text')
    old, seen, n, stuck = {}, defaultdict(int), Counter(), Counter()             # the paragraphs that change: (book, root, entry, paragraph) -> what they were, and the edits
    for f in sorted(glob.glob(text + '/e-*.json')):
        l = load(f); hit = False
        for e in l:
            key = (e[1], e[0], seen[(e[1], e[0])]); seen[key[:2]] += 1
            for j, p in enumerate(e[6]):
                E = edits(p, n)
                if E: stuck.update(joined(p, E)); old[(*key, j)] = (p, E); e[6][j] = mend(p, E); hit = True
        if hit: open(f'{out}/text/{os.path.basename(f)}', 'w', encoding='utf-8').write('[\n' + ',\n'.join(map(J, l)) + '\n]\n')
    for f in sorted(glob.glob(text + '/n-*.json')):
        l = load(f); hit = False
        for e in l:
            for q in e[3]:
                p, E = old.get((e[1], e[0], e[2], q[0]), (0, 0))
                if E: q[1] = shift(E, q[1], True); hit = True
                t = mend(q[3], edits(q[3], n)); hit |= t != q[3]; q[3] = t
        if hit: open(f'{out}/text/{os.path.basename(f)}', 'w', encoding='utf-8').write('[\n' + ',\n'.join(map(J, l)) + '\n]\n')
    for f in os.listdir(text):
        if not os.path.exists(f'{out}/text/{f}'): link(f'{text}/{f}', f'{out}/text/{f}')
    open(out + '/stuck.txt', 'w', encoding='utf-8').write(''.join(f'{w}\t{k}\n' for w, k in sorted(stuck.items())))
    print('mended:', ', '.join(f'{v} {k}' for k, v in n.items()) + f'; in {len(old)} paragraphs')
if __name__ == '__main__': main(*sys.argv[1:3])
