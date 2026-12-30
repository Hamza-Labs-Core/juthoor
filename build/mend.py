"""Mends what a file of Shamela damaged and no printed book says.
In its copy of تاج العروس the words of the blessing on the Prophet were once put in place of a sign, and took the space after it with them: وسلمقال. In six places the sign stood for something else, a letter, and the blessing cut a word in two; the other books that quote the same line, or the word itself, say which letter.
The same copy, and three lines of تهذيب اللغة, have an alif after the name الله that carries the vowel of its last letter.
usage: mend.py RELATIONS TEXT OUT        writes OUT/relations, OUT/text and OUT/stuck.txt, the joined words that were never words and how often each stood there. Places in the books and marks in the examples move with the letters.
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
# where الصحاح goes on after a * with its own words, and they were taken for the second half: the root, and the first word after the *
NOT_HALF = {tuple(w.split(' ')) for w in 'جود بإرسال;رءي وقال;قرط وقال;صبح وهذا;متي وربما;هرج وهرج'.split(';')}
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
def main(rel, text, out):
    J = lambda o: json.dumps(o, ensure_ascii=False, separators=(',', ':')); load = lambda f: json.load(open(f, encoding='utf-8')); link = lambda a, b: os.symlink(os.path.realpath(a), b); os.makedirs(out + '/text'); os.makedirs(out + '/relations')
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
    said = Counter()
    def place(r, p):
        """a place in a book: [book, volume, page, entry, paragraph, first letter, last + 1, paragraph where it ends]"""
        a = old.get((p[0], r, p[3], p[4])); b = old.get((p[0], r, p[3], p[7])) if len(p) > 7 else a
        if a: p[5] = shift_letters(*a, p[5], False)
        if b: p[6] = shift_letters(*b, p[6], True)
    def walk(o, r):
        """every word quoted in o, and every place in it"""
        if isinstance(o, str): E = edits(o); said['quotes'] += bool(E); return mend(o, E) if E else o
        if isinstance(o, list): return [walk(x, r) for x in o]
        if not isinstance(o, dict): return o
        own = o.get('tr') if o.get('f') else r
        if isinstance(o.get('r'), list):
            for p in o['r']: place(own, p)
        if isinstance(o.get('w'), list) and o.get('k') == 'h' and (E := edits(o['t'])): o['w'] = [[shift(E, a), shift(E, b, True)] for a, b in o['w']]
        if isinstance(o.get('w'), list) and o.get('k') == 'p': o['w'] = [[h, shift(E, a), shift(E, b, True)] if (E := edits(o['t'][h])) else [h, a, b] for h, a, b in o['w']]
        return {k: v if k == 'r' and isinstance(v, list) and v and isinstance(v[0], list) and isinstance(v[0][0], int) or k == 'w' and isinstance(v, list) else walk(v, own if k == 'e' else r) for k, v in o.items()}
    def verse(o, r):
        """In الصحاح a * parts the halves of a line, and now and then the line from what the book says of it. False when the words are of the Quran, whose * comes after its bracket: the verse is among the examples already"""
        if o.get('k') != 'p' or not any(p[0] == 2 for p in o['r']): return True
        t = o['t']; two = len(t) == 2 and (r, MARKS.sub('', t[1]).split(' ')[0]) in NOT_HALF
        if not two and '*' not in t[0]: return True
        said['words after a line'] += 1
        if re.search(r'\) ?\*', t[0]): return False
        lead = len(t[0]) - len(t[0].lstrip('* ')); line = t[0].lstrip('* ').split('*')[0].rstrip(' ،'); n = len(LET.findall(line)); o['t'] = [line]
        o['w'] = [[0, a - lead, b - lead] for h, a, b in o['w'] if h == 0 and b - lead <= len(line)]
        for p in o['r']:
            if p[0] == 2: p[6:] = [p[5] + n]
        return True
    for d in 'mxrds':
        os.makedirs(f'{out}/relations/{d}')
        for f in sorted(os.listdir(f'{rel}/{d}')):
            a = load(f'{rel}/{d}/{f}'); was = J(a); a = {k: walk(v, k.split('#')[0]) for k, v in a.items()}; b = J({k: [o for o in v if verse(o, k.split('#')[0])] for k, v in a.items()} if d == 'x' else a)
            if b != was: open(f'{out}/relations/{d}/{f}', 'w', encoding='utf-8').write(b)
            else: link(f'{rel}/{d}/{f}', f'{out}/relations/{d}/{f}')
    for f in os.listdir(rel):
        if not os.path.exists(f'{out}/relations/{f}'): link(f'{rel}/{f}', f'{out}/relations/{f}')
    open(out + '/stuck.txt', 'w', encoding='utf-8').write(''.join(f'{w}\t{k}\n' for w, k in sorted(stuck.items())))
    print('mended:', ', '.join(f'{v} {k}' for k, v in n.items()) + f'; in {len(old)} paragraphs and {said["quotes"]} quotes from them; {said["words after a line"]} lines of الصحاح freed of what the book says after them')
if __name__ == '__main__': main(*sys.argv[1:4])
