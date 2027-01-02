"""How two spellings of one word with its harakat are found equal, across books that print them differently.
norm(w): the word without the harakah of its ending, sukun, and the harakah that a long vowel already says. A shadda stays.
"""
import re, unicodedata, functools
F, D, K, S, O = '\u064e', '\u064f', '\u0650', '\u0651', '\u0652'
TAN = '\u064b\u064c\u064d'
MARK = '\u064b-\u0652\u0670'
@functools.lru_cache(None)
def clean(w):
    w = unicodedata.normalize('NFC', w).replace('\u0640', '').replace('\u0671', 'ا').replace('\ufeff', '')
    w = w.replace('\u0670', F + 'ا') if '\u0670' in w and 'ى\u0670' not in w else w.replace('\u0670', '')
    w = re.sub(f'([{F}{D}{K}{TAN}])({S})', r'\2\1', w)          # shadda before the harakah
    return w
@functools.lru_cache(None)
def norm(w):
    w = clean(w).strip()
    w = re.sub(f'اً$|{TAN[0]}ا$', 'ا', w) if re.search(f'ً?ا\u064b?$', w) and '\u064b' in w and len(w) < 0 else w
    if re.search(f'[^{MARK}]\u064d$', w) and not w.endswith('ي\u064d') and not re.search(f'[{F}{D}{K}{O}اويى].?{S}?\u064d$', w) : pass
    w = re.sub(f'[{F}{D}{K}{O}{TAN}]+$', '', w)
    w = re.sub(f'{TAN[0]}(?=[اى]$)', F, w)                       # عَصًا, فَتًى
    w = re.sub(f'ى(?={S}?$)', lambda m: 'ي' if (m.start() and w[m.start()-1] == K) or m.end() != len(w) else 'ى', w)      # Lane writes ذِى and نَبِىّ
    w = re.sub(f'ى(?=.)', 'ي', w)
    w = w.replace(O, '')
    w = w.replace(F + 'ا', 'ا').replace(F + 'ى', 'ى').replace(K + 'ي', 'ي').replace(D + 'و', 'و') if True else w
    w = re.sub(f'{F}آ', 'آ', w).replace('أ' + F + 'ا', 'آ').replace('أا', 'آ').replace('ءا', 'آ')
    w = re.sub(f'^ا[{F}{D}{K}]', 'ا', w)
    w = re.sub(f'{F}(?=ة)', '', w)
    return w
@functools.lru_cache(None)
def hamza(w):  # looser: the seat of a hamza is a matter of spelling, and so is a missing one at the head
    return re.sub('[أإؤئ]', 'ء', w).replace('آ', 'ءا') if not w[:1] in 'اإأ' else 'ا' + re.sub(f'^[{F}{D}{K}]', '', re.sub('[أإؤئ]', 'ء', w[1:]).replace('آ', 'ءا'))
@functools.lru_cache(None)
def bare(w): return re.sub(f'[{MARK}]', '', unicodedata.normalize('NFC', w))
def rkey(r):
    """A root as the site keys it: letters, every hamza as ء."""
    r = re.sub(r'[\s.\-]', '', bare(r)); r = re.sub('[أإآؤئ]', 'ء', r)
    return r.replace('ى', 'ي')
def fits(marked, full):
    """marked has fewer harakat than full, and none that disagree. Both through norm()."""
    i = j = 0; M = F + D + K + S
    while i < len(marked) or j < len(full):
        a, b = marked[i:i+1], full[j:j+1]
        if a and a == b: i += 1; j += 1; continue
        if b and b in M: j += 1; continue
        return False
    return True
