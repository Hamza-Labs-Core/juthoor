"""Arabic words as letters and marks, and how a word sits on its root. No book text and no word list in here."""
import re
MARKS = '\u064b-\u0652\u0670'
WORD = re.compile(f'[\u0621-\u063a\u0641-\u064a\u0671][\u0621-\u063a\u0640-\u064a\u0671{MARKS}]*')
AN, UN, IN, A, U, I, SH, O, DA = '\u064b', '\u064c', '\u064d', '\u064e', '\u064f', '\u0650', '\u0651', '\u0652', '\u0670'
TAN = AN + UN + IN
LETTERS = re.compile('[\u0621-\u063a\u0641-\u064a]')
HMZ = str.maketrans({'أ': 'ء', 'إ': 'ء', 'ؤ': 'ء', 'ئ': 'ء'})
WEAK = 'ءوي'
LONG = 'اوي'


def parse(t):
    """Word -> list of [letter, shadda, vowel]. Vowel is one mark or ''. A dagger alif counts as a written fatha."""
    out = []
    for c in t.replace('\u0671', 'ا').replace('\u0640', ''):
        if c == SH: 
            if out: out[-1][1] = SH
        elif c == DA:
            if out and not out[-1][2]: out[-1][2] = A
        elif '\u064b' <= c <= '\u0652':
            if out:
                if not out[-1][2]: out[-1][2] = c
        elif c == 'آ': out += [['أ', '', A], ['ا', '', '']]
        else: out.append([c, '', ''])
    for i in range(1, len(out)):                    # marks printed one letter too late, or that no word can have
        p, x = out[i - 1], out[i]
        if x[0] == 'ا' and x[2] in (A, U, I) and not x[1]:
            if not p[2]: p[2] = A
            x[2] = ''
        if x[0] == 'ا' and p[2] in (I, U, O) and i > 1 and i < len(out) - 1 and p[0] not in 'ال': p[2] = A
        if i < len(out) - 1 and not p[2] and not x[1] and (x[0], x[2]) in (('ي', I), ('و', U)) and p[0] not in LONG + 'ال': p[2], x[2] = x[2], ''
    if out and out[0][2] == O: out[0][2] = ''
    if len(out) > 2:                                # the two dots of a final ي are often left out, or put on a final ى
        x, p = out[-1], out[-2]
        if x[0] == 'ى' and (x[1] or p[2] == I): x[0] = 'ي'
        elif x[0] == 'ي' and p[2] == A and not x[1] and not x[2]: x[0] = 'ى'
    return out


def write(ls):
    return ''.join(c + s + v for c, s, v in ls).replace('أ' + A + 'ا', 'آ')


def bare(ls):
    return ''.join(x[0] for x in ls)


def fold(c):
    return 'ء' if c in 'أإؤئء' else 'ه' if c == 'ة' else 'ي' if c == 'ى' else c


# ---- on the root ------------------------------------------------------------------------------------------------
def seats(ls, root):
    """Every way to lay the root's letters on the word, in order: tuples of positions, -1 where a letter is not written.
    A weak letter may be written as another one or dropped; a doubled letter may be written once."""
    s = [fold(c[0]) for c in ls]; n, R = len(s), len(root); out = []
    def go(i, k, got, cost):
        if cost > 2.1 or len(out) > 60: return
        if i == R: out.append((cost, tuple(got))); return
        c = root[i]
        for j in range(k, n):
            x = s[j]
            if x == c: go(i + 1, j + 1, got + [j], cost)
            elif c in WEAK and (x in 'اويء' or ls[j][0] == 'آ'): go(i + 1, j + 1, got + [j], cost + .5)
            elif c == 'ء' and ls[j][0] == 'آ': go(i + 1, j + 1, got + [j], cost)
        if i and c == root[i - 1] and got[-1] >= 0: go(i + 1, k, got + [-1], cost + (0 if ls[got[-1]][1] else 1 if ls[got[-1]][2] else .3))
        elif c in WEAK: go(i + 1, k, got + [-1], cost + 1)
    go(0, 0, [], 0)
    return out


def carries(ls, root):
    """Cheap first test: the root's strong letters stand in the word in order."""
    s = bare(ls); k = 0; last = ''
    for c in root:
        if c in WEAK or c == last: continue
        j = s.find(c, k)
        if j < 0:
            if c == 'ه' and s.endswith('ة'): j = len(s) - 1
            else: return False
        k = j + 1; last = c
    return True


def shape(ls, seat):
    """The word with 1, 2, 3 ... for the root's letters and the added letters written out."""
    at = {p: str(i + 1) for i, p in enumerate(seat) if p >= 0}
    return ''.join(at.get(i, x[0]) for i, x in enumerate(ls))


def rshape(ls, seat, root):
    """shape(), with an added letter that repeats a strong letter of the root written as that letter's number."""
    at = {p: str(i + 1) for i, p in enumerate(seat) if p >= 0}
    return ''.join(at[i] if i in at else str(root.index(x[0]) + 1) if x[0] in root and x[0] not in WEAK + 'امنتسلهب' else x[0] for i, x in enumerate(ls))


KEY = str.maketrans({'أ': 'ء', 'إ': 'ء', 'ؤ': 'ء', 'ئ': 'ء'})


def skeleton(ls):
    """One key for the ways a word's letters are written: the seat of a hamza, and a hamza left out at the front."""
    s = bare(ls).replace('آ', 'ءا').translate(KEY)
    return ('ا' + s[1:]) if s[:1] == 'ء' else s


def marks(ls, root_double=False):
    """What the printing tells about each letter: [vowel or None, doubled True/False/None], aligned with skeleton()."""
    ex = []
    for c, s, v in ls:
        if c == 'آ': ex += [['أ', s, A], ['ا', '', '']]
        else: ex.append([c, s, v])
    some = any(v or s for _, s, v in ex); out = []; n = len(ex)
    for i, (c, s, v) in enumerate(ex):
        w = {A: 'a', U: 'u', I: 'i', O: '-'}.get(v); d = True if s else (False if v else None)
        nx = ex[i + 1] if i + 1 < n else None
        if i and c == 'ا': w, d = '-', False
        if i == 0 and c == 'إ': w = 'i'
        if i == 0 and c == 'أ' and w is None: w = 'h'               # a or u
        if i == n - 1 and c in 'ىة': w, d = '-', False
        if w is None and nx:
            if nx[0] in 'اى' or nx[0] == 'ة': w = 'a'
            elif some and nx[0] == 'و' and not nx[1] and not nx[2] and (i + 2 == n or ex[i + 2][0] not in 'اىة'): w = 'u'
            elif some and nx[0] == 'ي' and not nx[1] and not nx[2] and i + 2 < n and ex[i + 2][0] not in 'اىة': w = 'i'
        if w is None and i and some and c in 'وي' and not s and i < n - 1:     # a long vowel is printed without a mark
            p = out[-1][0]
            if (c, p) in (('و', 'u'), ('ي', 'i'), ('و', 'a'), ('ي', 'a')): w = '-'; d = False if p in 'ui' else d
        out.append([w, d])
    if out: out[-1] = [None, out[-1][1] if ls[-1][1] or (n > 1 and ls[-1][2]) else None]
    return out


def agree(a, b):
    """Two printings of the same letters say nothing against each other."""
    if len(a) != len(b): return False
    return all((x[0] is None or y[0] is None or x[0] == y[0] or 'h' in (x[0], y[0]) and (x[0] in 'hau' and y[0] in 'hau')) and (x[1] is None or y[1] is None or x[1] == y[1]) for x, y in zip(a, b))


def known(m):
    return sum(x[0] not in (None, 'h') for x in m[:-1])


def full(m):
    return all(x[0] not in (None, 'h') for x in m[:-1])
