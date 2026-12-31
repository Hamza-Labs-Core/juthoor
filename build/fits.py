"""Whether the letters of a word can come from a root. Used where a book puts a word under a root: build/word_roots.py, pipelines/relations/qfilt.py"""
import re
WEAK = '[ءأإآؤئاىويٱ]'
def fits(w, r):                                  # 2: the letters of the root in their order, with only letters that Arabic adds, and a weak letter or a hamza in the place of another: رَأْي is under ر و ي too, and تُفَة under ت ف ه. 1: so, but with something rare: a weak letter of the root is not where it stands in it (أَجْل is hardly of ج ل ي), or a ه stands before the root, a ل after it or a hamza inside it (هَراق of ر ي ق, طَيْسَل of ط ي س, مَأْجَل of م ج ل). 0: not at all
    t = re.sub('[\u064b-\u0650\u0652\u0670]', '', w); t = t[2:] if t[:2] == 'ال' and len(t) > 4 and r[0] not in 'ءل' else t; x = re.sub('(.)\u0651', r'\1\1', t); s = [c for c in r if not re.match(WEAK, c)]
    if x[-1:] == 'ة' and s[-1:] == ['ه'] and (re.search(WEAK, r) or not re.search('.[أؤئء]', x)): x = x[:-1] + 'ه'
    weak, round_ = re.search(WEAK, x), x[-1:] == 'ة'; x = re.sub('ة', '', x); L = [(i, c) for i, c in enumerate(x) if not re.match(WEAK, c)]; W_ = lambda a, b: any(re.match(WEAK, c) for c in x[a:b])
    twice = len(L) == 4 and [c for _, c in L[:2]] == [c for _, c in L[2:]]      # زَقْزَقَة
    if x[0] == 'و' and not re.match(WEAK, r[0]): return 0
    def added(i, n, j):                          # may the letter be one that is added to a root, where it stands
        c, before = x[i], x[:i]
        return n and (c == L[n - 1][1] or twice or j == len(s) and [c] == s[-1:]) or c == 'ل' and i == len(x) - 1 and n > 1 or c == 'م' and i <= 1 or c == 'ت' and (i <= 2 or before[-1:] == 'س' or len(L) > n + 1 and n <= 2 or i == len(x) - 1) or c == 'س' and x[i + 1:i + 2] == 'ت' and i <= 1 or c == 'ه' and (i == 0 or i == len(x) - 1) or c == 'ن' and i > 0 and (re.fullmatch('[امتي]|ال', before) or i == len(x) - 1 and n >= len(s) or n == len(s) and i > 1 or n in (1, 2) and len(L) > 3)
    def ways(n, j, at):                          # every way to find the root in the word: the ت of وتر is the second one of تَوَاتُر
        if n == len(L):
            if j == len(s): yield at
            return
        i, c = L[n]
        if j < len(s) and c == s[j]: yield from ways(n + 1, j + 1, at + [i])
        if added(i, n, j): yield from ways(n + 1, j, at)
    def placed(at):                              # a weak letter of the root shows where it stands in it, or is one that Arabic drops there
        if len(x) < 3 or not s: return True
        first, last = at[0], at[-1]
        if x[0] == 'ه' and first or x[-1] == 'ل' and s[-1] != 'ل' or not re.search(WEAK, r) and re.search('[^ا][أؤئء].', x): return False
        if len(r) != 3: return True
        end = len(x) - (2 if last < len(x) - 1 and x[-1] == 'ن' and re.match('[اوي]', x[-2]) else 0)
        return not (re.match(WEAK, r[2]) and not (round_ or W_(last + 1, end) or x[0] == 'ا' and len(x) == 3) or re.match(WEAK, r[0]) and not (round_ or W_(0, first) or 'ت' in x[:first]) or re.match(WEAK, r[1]) and len(s) > 1 and not W_(first + 1, last))
    found = [at for at in ways(0, 0, []) if weak or len(at) != len(L) - 1 or at[-1] != len(x) - 2 or x[-1] != x[-2] or len(set(s)) != len(s) or len(s) > 2]      # قُرَّة has no letter that could be the و of و ق ر
    return 2 if any(placed(at) for at in found) else 1 if found else 0
