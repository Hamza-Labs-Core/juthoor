"""One root's entries -> the words the books give for it.

Every word is a printed word: its joined small words (and, by, the ...), its case ending and its pronouns are taken off,
nothing is put on, except the two rules named in lemma_verb(). See README.md for the record.
"""
import re
from collections import Counter, defaultdict
from arabic import *

SPEECH = set('قال قالت قالوا يقال ويقال وقال يقول وقيل قيل يقولون تقول وتقول قلت وقلت فقال فقيل روى وروى أنشد وأنشد انشد وانشد حكى وحكى'.split())
FUNC = set('''من مما ممن عن عنه عنها إلى الى إليه اليه على عليه عليها في فيه فيها ما ماء لا لم لن إن أن ان إذا اذا إذ اذ أو او أم ام أي اى أى اي أما اما إما بل ثم قد وقد هو هي هم هما هن أنا انا أنت انت نحن هذا هذه ذلك تلك كما كل كلا بعد قبل عند مع غير غيره غيرها غيرهم بين بينهم بينه بينها بينهما حتى حتي لو لولا ليس كان كانت كأن كان كأنه كأنها به بها له لها لهم لك لي بي منه منها منهم إنه أنه انه إنها أنها انها إنما انما وهو وهي فهو فهي الذي التي الذين اللذين إلا الا ألا أيضا ايضا أيضاً هنا كذا وكذا كذلك لكن مثل اسم ابن ابنة بن أبو ابو أبي ابي أبا بنت بني بنو ذو ذات ذي ذا أول أحد احد يا ها هل أين كيف متى لما فلما إلي علي عليهم إليها إليهم أنهم إنهم وإن وأن فإن فأن بأن لأن لأنه لأنها أى فلا ولا وما فما ولم فلم وإذا فإذا بما لنا لكم'''.split())
REV = {'جمع': ('pl', 'one'), 'تصغير': ('dim', ''), 'مصدر': ('msd', ''), 'مؤنث': ('fem', ''), 'تأنيث': ('fem', ''), 'واحد': ('one', 'pl'), 'واحدة': ('one', 'pl')}
SPEC = re.compile(r'(?:ب(?:ال)?(?:فتح|كسر|ضم|تحريك|تشديد|تخفيف|سكون|مد|قصر|همز|تصغير|تاء|هاء|ثاء|باء|ياء|نون|كسرتين|ضمتين|فتحتين|فتحات|كسرات)|محرك|مثلث|مثال|بوزن|على (?:وزن |مثال |لفظ |بناء |تقدير )?(?:است|ان|ال|من|مت|[اأإتمي])?ف[ء-ي]{0,2}ع[ء-ي]{0,3}ل|على (?:وزن|مثال|بناء)|مضموم|مفتوح|مكسور|ممدود|مقصور|مشدد|مخفف|ساكن|مصغر|مهموز|مسكن|وزان|وزن|زنة|ك[ء-ي]{3,})')
SAYING = set('قول قوله قولهم قولها قولك قولي قال قالت قالوا قلت قيل يقال يقول تقول يقولون القول'.split())
CUE = {}
for k, ws in {'pl': 'والجمع الجمع وجمعه وجمعها جمعه جمعها والجميع الجميع ج يجمع ويجمع ويجمعان تجمع وتجمع جموعه الجموع جج وجمعوه جمعوا', 'one': 'الواحدة الواحد والواحدة والواحد واحدته واحدتها واحدهم فواحدهم واحده وواحده واحدها وواحدها وواحدته وواحدتها الواحدةُ', 'dim': 'تصغيره وتصغيره تصغيرها وتصغيرها والتصغير مصغر مصغرا', 'fem': 'والأنثى الأنثى والانثى والمؤنث مؤنثه والمؤنثة أنثى وأنثى', 'msd': 'والمصدر المصدر مصدره ومصدره والمصدران مصدر', 'name': 'والاسم الاسم الإسم والإسم'}.items():
    for w in ws.split(): CUE[w] = k
LEAD = set('يقال ويقال وقد قد فهو فهى فهي وهو وهى وهي هو هي هى والفعل ومنه لغة لغتان لغات وتقول تقول قولهم وقولهم ويقولون يقولون وقيل قيل والعامة وأصله أصله أصلها وأصلها أي أيضا وهما وهم وهن فهم رجل ورجل امرأة وامرأة'.split())
PERSON = set('رجل رجلا امرأة ورجل وامرأة ناقة بعير فرس جمل شيء شئ قوم أرض ارض ماء ثوب دابة كلب سيف بئر ليلة يوم مكان موضع إبل ابل نخلة شاة وناقة وبعير وفرس وجمل وشيء وقوم وأرض وماء وثوب ودابة وليلة ويوم ومكان وإبل وشاة وقد'.split()) - {'وقد'}
ASNOUN = {w.lstrip('وف') for w in PERSON} | set('هو هي هم هن من في عن على إلى الى بين ذو ذات'.split())
PLACE = re.compile(r'^(?:هو |هي |اسم |وهو |وهي |أيضا |ناحية |قيل |من )*(?:موضع|مواضع|موضعان|قرية|قريتان|قري|بلد|بلدة|بلدتان|مدينة|جبل|جبلان|جبال|واد|وادي|ماء|ماءة|ماءان|مياه|حصن|قلعة|كورة|محلة|ناحية|صقع|نهر|جزيرة|بئر|منزل|ع|ة|د|ع،|رستاق|هضبة|أرض|رملة|عين)(?![ء-ي])')
MAN = re.compile(r'^(?:هو |هي |اسم |وهو |وهي |أيضا |لقب |جد |والد |بن )*(?:بن|ابن|ابنة|أبو|ابو|أبي|أم|رجل من|رجل،|رجل\.|رجل$|امرأة|لقب|محدث|محدثون|محدثة|صحابي|صحابية|صحابيان|تابعي|شاعر|فقيه|حي|بطن|قبيلة|أبو قبيلة|جماعة|بنو|علم|ملك|قوم من|شيخ|جد|والد)(?![ء-ي])')
NOT_NAME = re.compile(r'^(?:اسم )?(?:رجل|امرأة) ')
PRE = [('', ''), ('و', 'a'), ('ف', 'a')]
ART = [('', 0), ('ب', 0), ('ل', 0), ('ك', 0), ('ال', 1), ('بال', 1), ('كال', 1), ('لل', 1)]
PRON = ['', 'ه', 'ها', 'هم', 'هما', 'هن', 'ك', 'كم', 'ي', 'نا']
SUBJ = {'ت': 'c', 'نا': 'c', 'تم': 'c', 'تن': 'c', 'ن': 'c', 'وا': 'u', 'و': 'u', 'ا': 'a', 'تا': 'f'}      # c: after a silent letter
OBJ = ['', 'ه', 'ها', 'هم', 'هما', 'هن', 'ك', 'ني', 'نا', 'كم']


def cp(ls): return [x[:] for x in ls]


def fronts(ls, root):
    """The word without the small words joined to its front: (letters, has the article, how much was taken)."""
    b = bare(ls); out = []
    for p, _ in PRE:
        if p and not (b[0] == p and ls[0][2] in ('', A) and not ls[0][1]): continue
        if not p and b.startswith('وو') and ls[0][2] in ('', A) and ls[1][2] != O and len(b) > 3 and root[:2] != 'وو': continue      # and + a word in و
        for a, art in ART:
            if not b.startswith(a, len(p)): continue
            n = len(p) + len(a)
            if len(b) - n < 2 or ls[n][0] in 'ئؤىة': continue
            if a and not art:
                v = ls[len(p)][2]
                if ls[len(p)][1] or (a in 'بل' and v not in ('', I)) or (a == 'ك' and v not in ('', A)): continue
            s = cp(ls[n:])
            if art and a != 'لل' and ls[n - 1][2] in (A, U, I) and s[0][0] != 'ا': s[0][2] = ''         # الُمَ for المُ
            if s[0][2] == O: s[0][2] = ''                     # no word starts on a silent letter: a misprint
            if s[0][0] == 'أ' and s[0][2] == I: s[0][0] = 'إ'
            s[0][1] = ''                                      # a doubling at the very front only joins it to the word before
            out.append((s, art, len(p) * .15 + (0 if art or not a else .45)))
    return out


def noun_ends(s, art, root):
    """The noun without its case ending or pronoun: (letters, tanwin or case, pronoun taken)."""
    out = []; last = s[-1]; weakend = root[-1] in WEAK
    if last[0] == 'ا' and len(s) > 2 and (last[2] == AN or s[-2][2] == AN) and not art:
        t = cp(s[:-1]); t[-1][2] = ''; out.append((t, 'T', 0)); 
        if weakend and s[-2][0] != 'ء' and fold(s[-2][0]) != 'ي' and (len(s) == 3 and not s[-2][1] or len(s) > 3 and s[-2][1] and s[0][0] == 'م'): u = cp(s); u[-1][2] = ''; u[-2][2] = A; out.append((u, 'T', 0))
        return out
    t = cp(s); v = last[2]; t[-1][2] = ''
    if last[0] in 'ىا' and len(s) > 2 and s[-2][2] == AN: t[-2][2] = A; v = AN
    if v == IN and not art and not last[1] and weakend and last[0] not in 'ةىيء' and fold(last[0]) != 'ء' and not (last[0] == 'ت' and s[-2][0] == 'ا' and len(s) > 3 or len(s) == 3 and s[1][2] == O and (s[0][0] not in 'مأ' or root[0] == ('ء' if s[0][0] == 'أ' else 'م')) or s[0][0] == 'إ'): out.append((t + [['ي', '', '']], 'Ty', 0)) if t[-1].__setitem__(2, I) is None else None
    else: out.append((t, 'T' if v and v in TAN else {A: 'a', U: 'u', I: 'i', O: '-'}.get(v, ''), 0))
    if last[0] == 'ا' and len(s) > 3 and not last[2] and not art and bare(s)[-3:] != 'ايا' and s[-2][2] == '' and (not weakend or fold(s[-2][0]) in 'ي'):
        w = cp(s[:-1]); out.append((w, 'T', .08)); out[-1] = (w, 'T', .08 if not any(x[2] for x in s) or s[-3][2] == O or s[-3][0] in LONG else .35); out[0] = (out[0][0], out[0][1], .3)
    if last[0] == 'ا' and len(s) > 3 and bare(s)[-3:] != 'ايا' and root[-1] not in WEAK and (art or s[-2][2] == A) and not last[2]:
        w = cp(s[:-1]); w[-1][2] = ''; out.append((w, 'a', .3))
    if not art and not (v and v in TAN):
        b = bare(s)
        for p in PRON[1:]:
            if b.endswith(p) and len(b) - len(p) >= 2:
                w = cp(s[:-len(p)]); c = {A: 'a', U: 'u', I: 'i'}.get(w[-1][2], '')
                if p == 'ي' and s[-1][1]: continue                 # a doubled ي is part of the word
                w[-1][2] = ''
                if w[-1][0] == 'ي' and len(w) > 3 and w[-2][2] == A and root[-1] not in WEAK: w = w[:-1]; w[-1][2] = ''
                if w[-1][0] == 'ت' and s[len(w) - 1][2] != O and (len(w) < 3 or w[-2][2] != O): y = cp(w[:-1]) + [['ة', '', '']]; off = settle(y, root); out.append((y, c, 1.1 if off else .5))       # a silent ت, and one after a silent letter, is a verb's: صَوَّحَتْهُ, رَضَّيْتُهُ. After a misplaced vowel it is that of ة only where the word is there already
                if w[-1][0] in 'ؤئ' : w[-1][0] = 'ء' if len(w) > 1 and w[-2][0] in 'اوي' else w[-1][0]
                if w[-1][0] == 'ا' and weakend: y = cp(w); y[-1][0] = 'ى'; out.append((y, c, .54))
                out.append((w, c, .55))
    return out


def settle(ls, root):
    """The letter before ة has a fatha or is a long alif, in every word. Another mark there is one that the print put on the wrong letter: النُغْبُةُ is النُغْبَةُ,
    النَّطِيَحُة is النَّطِيحَة. Sets it right for the reading alone, not in the book's text, and says whether it did."""
    if len(ls) < 3 or ls[-1][0] != 'ة' or ls[-2][0] in 'اى' or ls[-2][2] in ('', A): return False
    x, y = ls[-2], ls[-3]; v = x[2]
    if root[-1] == 'ه' and 'ه' not in bare(ls[:-1]) and v == I and x[0] != 'ء': ls[-1][0] = 'ه'; return False          # نَمِةٌ of ن م ه: the dots are the slip
    if x[0] == 'ت' and root[-1] != 'ت' and v != O: ls[-1][0] = 'ه'; return False                       # مُطْفِئَتُة: the same
    if len(ls) > 3 and y[0] in 'وي' and not y[1] and y[2] in (A, U if y[0] == 'و' else I) and ls[-4][2] == (U if y[0] == 'و' else I): y[2] = ''
    elif v == O and not y[2] and y[0] not in LONG: y[2] = O
    x[2] = A; return True


def apart(a, b):
    """In how many marks two spellings of the same letters differ: a vowel that is another one, a letter doubled in one only. A mark slips one letter, not further:
    with two different vowels away from the end they are two words (صِغْوَة, صَغْوَة)."""
    if any(x[2] and y[2] and x[2] != y[2] and O not in (x[2], y[2]) for x, y in zip(a[:-3], b[:-3])): return 9
    return sum(bool(x[2] and y[2] and x[2] != y[2]) + (bool(x[1]) != bool(y[1])) for x, y in zip(a[:-1], b[:-1]))


VERB = {3: {'123': 'I', '1ا23': 'III', 'أ123': 'IV', 'ت123': 'V', 'ت1ا23': 'VI', 'ان123': 'VII', 'ا1ت23': 'VIII', 'ا1ط23': 'VIII', 'ا1د23': 'VIII', 'ا123': 'IX', 'است123': 'X', 'اس123': 'X', 'ا12و23': 'XII', 'ا12ا3': 'XI', 'ا12و3': 'XIII', 'ا12ن3': '', 'ا12ن33': '', '1و23': '', '1ي23': '', '12و3': '', '12ي3': '', '1ن23': '', 'ت1و23': '', 'ت1ي23': '', 'ت12و3': '', 'ت1ن23': '', '123ى': '', 'م123': '', 'تم123': '', '1212': '', 'ا123ى': '', 'ا12ن3ى': '', 'ه123': '', '1ه23': '', '123م': '', '123ن': '', 'ا12ا33': ''},
        4: {'1234': 'I', 'ت1234': 'II', 'ا12ن34': 'III', 'ا1234': 'IV'}}
VERB[5] = VERB[6] = {}


def canon(sh, n):
    """The shape with a root letter put back that a weak or doubled root does not write."""
    if n != 3: return sh
    if '3' not in sh and sh.endswith('2'): return sh + '3'
    if '2' not in sh and sh.endswith('13'): return sh[:-1] + '23'
    if '3' not in sh and sh.endswith('1ت2'): return sh + '3'
    if '2' not in sh and sh.endswith('1ت3'): return sh[:-1] + '23'
    if '1' not in sh and sh in ('ات23', 'ت23'): return 'ا1ت23' if sh[0] == 'ا' else sh
    return sh


def past_ok(ls, sh, n, doubled=False):
    """The vowels are those of an active or passive past tense. ls has lost its ending. Returns 'a' active, 'p' passive, '' no, '?' too few vowels."""
    m = marks(ls + [['ت', '', A]])[:-1]; k = len(ls)
    v = [None if x[0] == 'h' or x[0] in ('u', 'i') and not ls[q][2] else x[0] for q, x in enumerate(m)]
    if not any(x[1] or x[2] for x in ls): return '?'
    if sh == 'ت123' and k == 4 and m[2][1] is False: return ''
    if sh == '123' and k == 3 and ls[1][0] == 'ي' and ls[0][2] == I and not ls[1][1] and ls[1][2] in ('', O): return 'p'       # قِيلَ
    if sh == '123' and k == 3 and ls[1][0] in 'وي' and ls[0][2] == A and not ls[1][1] and ls[1][2] in ('', O): return ''      # نَوْرَها is a noun
    if sh == '123' and k == 3 and ls[1][0] == 'و' and ls[0][2] == U and not ls[1][1] and ls[1][2] in ('', O): return ''
    if sh[0] in 'ا' : v[0] = 'x' if v[0] in ('i', None) else 'y' if v[0] == 'u' else 'n'
    w = [x for x in v[:-1] if x]           # last letter of the stem: its vowel was the ending
    if 'n' in w: return ''
    if 'y' in w or (w and w[0] == 'u'):
        r = [x for x in w if x not in '-xy']
        return 'p' if all(x in 'ui' for x in r) and (r[-1:] == ['i'] or len(r) < 2) else ''
    r = [x for x in w if x not in '-x']
    if sh == '123' and k == 3 and v[1] == '-' and ls[1][0] not in 'اويى': return ''
    if ls[-1][1] and sh in ('123', '1ا23', 'أ123', 'ت123', 'ان123', 'است123', '1234', 'ت1234') and not doubled: return ''
    if sh == 'أ123' and v[1] == 'a' and 'ا' not in bare(ls)[1:-1] and n == 3 and not doubled and k == 4 and ls[2][0] not in 'اوي': return ''
    if all(x == 'a' for x in r): return 'a'
    if sh == '123' and k == 3 and m[1][1] and not doubled: return ''
    if sh in ('123', '13', '12') and all(x == 'a' for x in r[:-1]) and r[-1] in 'iu' and v[0] in ('a', None): return 'a'
    return ''


def present_ok(t, root, n, end, pron):
    """A word that starts with ي ت ن أ and has the vowels of a present tense."""
    if t[0][0] not in 'يتنأ' or len(t) < 3: return False
    m = marks(t + [['ت', '', A]])[:-1]; v = [x[0] for x in m]
    if v[0] not in ('a', 'u') or len(v) - 1 - sum(x is not None for x in v[:-1]) > (0 if t[0][0] == 'أ' and t[-1][0] not in 'يو' else 1) or not any(v[1:-1]): return False
    b = seat_best(t[1:], root)
    if not b or b[0] > 1: return False
    weakend = root[-1] in 'يو' and t[-1][0] in 'يو'
    sh, r = canon(b[1], n), [x for x in v[1:-1] if x and x != '-']; two = any(x[1] for x in m[1:-1])
    if t[0][0] == 'أ' and not (end == 'u' and pron or v[0] == 'u' or weakend or n == 3 and root[1] in 'وي' and v[1] in ('i', 'u') and t[2][0] in 'يو' and len(t) == 4 or n == 3 and root[1] == root[2] and len(t) == 3 and v[1] in ('i', 'u')): return False
    if sh in ('123', '12', '13', '1234') or sh == '1ا23':
        if n == 3 and sh == '123':
            if two and root[1] != root[2]: return v[0] == 'u' and r[:1] == ['a'] and len(r) == 2 and r[1] in 'ia'
            if v[0] == 'u': return r[-1:] and r[-1] in 'ia' and (len(r) == 1)
            return len(r) == 1
        return v[0] == 'u' and r[-1:] and r[-1] in 'ia' if sh in ('1234', '1ا23') else len(r) == 1
    if sh[:1] == 'ت' and sh in VERB[n]: return v[0] == 'a' and all(x == 'a' for x in r)
    if 'ا' + sh in VERB[n]: return v[0] == 'a' and (r[-1:] == ['i'] or r[-1:] == ['a'] and (n == 3 and (root[1] == root[2] or root[1] in 'وي'))) or v[0] == 'u' and set(r) <= {'a'}
    return False


def seat_best(s, root, want=None):
    best = None
    for c, st in seats(s, root):
        sh = re.sub('^إ(?=ن[1-3]|ست1|1ت)', 'ا', rshape(s, st, root)); lost = sum(x < 0 for x in st)
        extra = len(s) - (len(st) - lost)
        k = c + .12 * extra + (1.2 if s[0][0] == 'ا' and s[1][0] == 'ل' and s[0][2] in ('', A) else .6 if sh[0] in 'وفبكل' else 0) + (.8 if sh[-1] in 'سلكبف' else 0) + .8 * len(re.findall('[^1-7اويءأإآؤئىةنتمسله]', re.sub('^ا1[طد]|^ست|^1[طد]', '', sh))) + .25 * max(0, sum(b - a > 1 for a, b in zip(st, st[1:]) if a >= 0 and b >= 0) - 1) - (0 if want is None else want(sh))
        if best is None or k < best[0]: best = (k, sh, st, c)
    return best


class Reader:
    def __init__(self, nouns):
        self.root = None; self.nouns = nouns           # {(length of the root, shape): number of roots that have it}, learned from the books' own headwords

    def prior(self, n):
        import math
        return lambda sh: min(1.0, .18 * math.log(1 + self.nouns.get((n, sh), 0)))

    def read(self, raw, root):
        """Readings of one printed word on this root, the likeliest first: dicts with ls, kind, end, cost, shape."""
        if root != self.root: self.root, self.seen = root, {}
        if raw not in self.seen: self.seen[raw] = self.read_(raw, root)
        return [dict(x, ls=cp(x['ls'])) for x in self.seen[raw]]

    def read_(self, raw, root):
        ls = parse(raw); slip = settle(ls, root)
        if len(ls) < 2 or not carries(ls, root): return []
        n = min(len(root), 5); out = []; pr = self.prior(n); strong = [c for c in root if c not in WEAK]
        for s, art, c0 in fronts(ls, root):
            for t, end, c1 in noun_ends(s, art, root):
                c1_ = c1; pron = c1 >= .5
                if len(t) < 2: continue
                if bare(t).endswith('وا') and not pron and fold(root[-1]) not in 'وي' or bare(t).endswith('وا') and len(t) > 2 and t[-2][2] == '' and t[-3][2] == U: continue
                if t[0][0] == 'ت' and root[0] != 'ت' and t[-1][0] == 'ي' and end == '' and not art and root[-1] not in 'يو' and any(x[1] and x[2] == A for x in t[2:-1]): continue      # an order to a woman
                if t[-1][0] == 'ت' and not art and end not in ('T', 'Ty') and root[-1] != 'ت' and t[-2][2] in (O, A): continue
                if t[-1][0] == 'ه' and root[-1] != 'ه' and not pron: continue
                e_ = re.search('ت(?:ها?|هما?|هن|كم?|نا)?$', bare(t)); e_ = e_ and e_.start()
                if any(x[0] == 'ة' for x in t[:-1]) or root[-1] == 'ه' and root[-2:-1] != 'ت' and bare(t).endswith('ته') and len(t) > 3 and t[-3][2] == O: continue
                if e_ and carries(t[:e_], root) and (e_ < len(t) - 1 or root[-1] != 'ت' and end != 'T' and (t[0][2] != I or t[0][0] in 'اإ') and t[e_ - 1][2] in (U, I, UN, IN) or pron and t[e_ - 1][2] == O) and t[e_ - 1][2] not in ('', A): continue       # a verb with what is joined to it: حَلْحَلْتُهُم
                if n == 3 and not art and end not in ('T', 'Ty') and len(t) == 3 and t[1][1] and t[1][2] == I and root[1] not in 'وي': continue        # an order (قَتِّرْ)
                if t[0][0] == 'ا' and any(x[2] for x in t) and not re.search('.ا.', bare(t)[1:]) and 'ه' not in root[-1:] and len(t) > 3: continue      # an order (اضْرِب), not a noun
                b = seat_best(t, root, pr)
                if not b or b[0] > (1.6 if len(root) < 4 else 2.4): continue
                if re.search('[345]ن[يى]$', b[1]) and not art and end not in ('T', 'Ty'): continue          # بَجَلْنِي
                if b[1].startswith('أم') and not art or re.search('[345]ن$', b[1]) and t[0][0] in 'أيتن' and not art: continue             # لأَقْطَعَنَّ
                if b[1].endswith('ن3') and root[-1] in 'يو' and t[0][0] in 'أا' and not art: continue     # أَنْجِنِي
                if len(root) == 3 and root[1] == root[2] and b[2][2] < 0 and b[2][1] == len(t) - 1 and not t[-1][1] and end: c1 += .9           # printed without the doubling
                if not art and end not in ('T', 'Ty', 'i') and canon(b[1], n) in VERB[n] or art and b[1][0] in 'تا' and b[1] in VERB[n]:
                    pv = past_ok(t, canon(b[1], n), n, root[-1] == root[-2])
                    if pv == 'a' and b[1][0] in 'تا' and marks(t)[0][0] and full(marks(t)): continue       # no noun has these vowels
                    if pv == 'a' and end in ('', 'a') and not art and full(marks(t)) and (b[2][1] >= 0 and b[2][1] < len(t) - 1 and t[b[2][1]][1] and b[1] == '123' or t[-1][0] in 'ىا' and root[-1] in 'يو' or n == 3 and root[1] in 'وي' and b[1][0] in 'أات' and b[2][1] >= 0 and t[b[2][1]][0] == 'ا'): c1 += .42
                    if pv == 'p' and full(marks(t)): c1 += .42
                    elif canon(b[1], n) == '123' and len(t) == 3 and t[1][2] == U and t[0][2] in ('', A) and end in ('', 'a'): c1 += .5
                    elif pv == 'a' and end == 'a' and c1 < .5: c1 += .31
                if not art and end not in ('T', 'Ty', 'i') and present_ok(t, root, n, end, c1 >= .5): c1 += .9 if t[0][0] != 'أ' or t[0][2] == U or root[1] in 'وي' or root[-1] in 'وي' else .2 + (c1 >= .5)
                if t[0][0] == 'ي' and root[0] != 'ي' and not art and end not in ('T', 'Ty'): c1 += .5
                if t[-1][0] == 'ا' and len(t) > 3 and root[-1] not in WEAK and re.search('[345]ا$', b[1]): c1 += .9 if art or t[-2][2] == A else .3
                out.append({'ls': t, 'k': 'n', 'end': end, 'art': art, 'cost': b[0] + c0 + c1, 'sh': b[1], 'seat': b[3], 'pron': pron, 'st': b[2], 'slip': slip or c1_ == 1.1})
            if art or c0 > .4: continue                       # no verb after ب ل ك
            out += self.verbs(s, root, n, c0)
        out.sort(key=lambda x: x['cost'])
        return out

    def verbs(self, s, root, n, c0):
        out = []; T = VERB[n]; b = bare(s); raw_marks = ''.join(x[2] for x in s)
        if any(x in raw_marks for x in TAN): return out
        for o in OBJ:
            if o and not (b.endswith(o) and len(b) - len(o) >= 2): continue
            q = s[:-len(o)] if o else s
            if o and q[-1][2] == '' and False: continue
            for x in [''] + list(SUBJ):
                bb = bare(q)
                if x and not (bb.endswith(x) and len(bb) - len(x) >= 2): continue
                if x in ('وا', 'ا', 'تا') and o or x == 'و' and not o: continue
                t = cp(q[:-len(x)] if x else q); end = t[-1][2]
                if not x and end in (U, I, UN, IN, AN): continue
                if x and x in ('ت', 'نا', 'تم', 'تن', 'ن') and end not in ('', O) and not (x == 'ت' and end in (A,) and q[-1][2] in ('', O, I)): continue
                if x in ('وا', 'و') and end not in ('', U, A): continue
                if x == 'ا' and end not in ('', A) or x in ('ا', 'وا', 'تا') and AN in raw_marks: continue
                if x == '' and end == O and not o: continue
                t[-1][2] = ''
                sb = seat_best(t, root, lambda sh: .9 if canon(sh, n) in T else 0)
                if not sb: continue
                if sum(p < 0 for p in sb[2]) > (1 if n < 4 else 0): continue
                sh = canon(sb[1], n); form = T.get(sh)
                if form == '' and root[-1] in WEAK: form = None
                if form is None:
                    if sh[-1] not in '2345ى' or not re.fullmatch('[تاأسن]{0,3}[1-5اوين]{2,7}ى?', sh) or sb[0] > .9: continue
                    form = ''
                p = past_ok(t, sh, n, len(root) > 2 and root[-1] == root[-2])
                if sh[-1] in 'نم' and x != 'ن' and len(t) > 1 and t[-2][2] == O: continue
                if not p: continue
                if sh[0] == 'ا' and t[0][0] == 'إ': continue
                tag = {'': 'he', 'ت': 'she' if q[-1][2] in (O, I) or (o and end == A) else 'I'}.get(x, 'I' if x in ('نا', 'تم', 'تن', 'ن') else 'they')
                out.append({'ls': t, 'k': 'v', 'end': 'a' if end == A and not x else '', 'art': 0, 'cost': sb[0] + c0 + (.25 if x else 0) + (.3 if o else 0) + (.15 if not x and not o and end != A else 0) + (0 if T.get(sh) else .3) + (.1 if p == '?' else 0) + (.1 if p == 'p' else 0),
                            'sh': sh, 'seat': sb[3], 'form': '' if t[0][0] == 'أ' and t[1][0] == 'ا' else 'VIII' if sh == 'ا123' and len(t) > 1 and t[1][1] else 'II' if sh == '123' and n == 3 and sb[2][1] >= 0 and t[sb[2][1]][1] and len(t) == 3 and (root[1] != root[2] or sb[2][2] == 2) else form, 'voice': p, 'who': tag, 'obj': bool(o), 'st': sb[2], 'pron': False})
            # present tense
            if b[0] in 'يتنأ' and len(q) >= 3 and not (q[0][1]):
                t = cp(q); suf = ''
                for y in ('ون', 'ان', 'ين', 'وا', 'ن', 'و'):
                    if bare(t).endswith(y) and len(t) - len(y) >= 4 - (y == 'وا') and (y != 'ن' or t[-2][2] == O) and (y != 'و' or o) and not (o and y in ('وا', 'ن')): t = t[:-len(y)]; suf = 'x'; break
                e = t[-1][2]
                if e in (UN, IN, AN): continue
                t[-1][2] = ''; u = t[1:]
                sb = seat_best(u, root, lambda sh: .9 if ('ا' + canon(sh, n) in T or canon(sh, n) in T) else 0)
                if not sb: continue
                ps = canon(sb[1], n) if sb[1] not in ('12', '13') else sb[1]
                if not (canon(ps, n) in T or 'ا' + ps in T) or ps[0] in 'أا': continue
                m = marks(t + [['ت', '', A]]); v = m[0][0]
                if v == 'i' or v == '-': continue
                if v and any(x[0] not in (None, 'h') for x in m[1:-1]) and not present_ok(t, root, n, 'u', True): continue
                if t[0][2] == '' and not any(x[2] for x in t): vv = '?'
                else: vv = v or '?'
                if sum(x[0] == 'a' for x in m[1:-2]) and any(x[0] == 'i' for x in m[2:-3]) and sb[1] == '123' and False: continue
                out.append({'ls': t, 'k': 'p', 'end': {A: 'a', U: 'u', O: '-'}.get(e, ''), 'art': 0, 'cost': sb[0] + c0 + .12 + (.3 if o else 0) + (.15 if suf else 0) + (0 if b[0] == 'ي' else .2) + (0 if e == U or o else .1) + (.25 if vv == '?' else 0) + (.2 if e == I and not o else 0), 'sh': ps, 'seat': sb[3], 'form': '', 'st': sb[2], 'pron': False, 'who': 'he' if b[0] == 'ي' and not suf else 'other', 'v': vv})
        return out


# ---- a whole root -----------------------------------------------------------------------------------------------
PAGE = re.compile(r'⟦(\d+):(\d+)⟧')
CASE = {'he': 0, 'she': 1, 'I': 2, 'they': 3}


def zones(p, book):
    """Stretches quoted from the Quran, hadith or a poem."""
    out = [m.span() for m in re.finditer(r'﴿[^﴾]*﴾|«[^»]*»|"[^"]*"', p)]
    k = p.find(' ... ')
    if k > 0:
        a = max(p.rfind(':', 0, k), p.rfind('(', 0, k), -1) + 1; b = p.find(')', k) if '(' in p[:k] else -1
        out.append((a, b if b > 0 else len(p)))
    return out


def scan(rd, root, entries, books):
    """Every printed word that stands on the root, with what surrounds it."""
    occ = []; num = Counter()
    for r in entries:
        b, vol, page = r[1], r[3], r[4]; nth = num[b]; num[b] += 1; bid = books[b]['id']
        hd = r[2].strip(); hl = parse(hd)
        if bid in ('maqayis', 'nihaya', 'mufradat') and ' ' not in hd and len(hl) > 3 and r[6] and carries(hl, root) and (len(root) > 4 or bare(hl).startswith('ال') or skeleton(hl) != skeleton(parse(root))):
            rs = rd.read(hd, root)
            if rs: occ.append({'b': b, 'n': nth, 'j': -1, 'i': 0, 'w': 0, 'raw': hd, 't': hd, 'rs': rs, 'h': 3, 'tags': set(), 'q': False, 'chk': r[5], 'colon': True, 'spec': False, 'v': vol, 'p': page, 'start': 0, 'end': min(60, len(LETTERS.findall(r[6][0]))), 'adj': False, 'name': 0})
        lastverb = lasthead = None; cue = None; cue_left = 0; carry = False; hits = hits_art = 0
        for j, p in enumerate(r[6]):
            if cue and not carry: cue = None
            carry = False
            cue_at = 0; rev = None
            ms = list(WORD.finditer(p)); zs = zones(p, bid); pages = [(m.start(), int(m[1]), int(m[2])) for m in PAGE.finditer(p)]
            cum = [0]                                          # letters before each printed word
            for m in ms: cum.append(cum[-1] + len(LETTERS.findall(m[0])))
            toks = [LETTERS and re.sub(f'[{MARKS}\u0640]', '', m[0]) for m in ms]; prev_end = 0; found = []
            for i, m in enumerate(ms):
                gap = p[prev_end:m.start()]; prev_end = m.end(); g = PAGE.sub('', gap); t = toks[i]
                if i == 0: g = '.' + g
                stop = bool(re.search(r'[.؛:!؟]', g)) or i == 0
                nxt = PAGE.sub('', p[m.end():ms[i + 1].start()] if i + 1 < len(ms) else p[m.end():]) or ''
                if t in CUE and (t != 'ج' or ':' in nxt or '(' in g or not nxt.strip()):
                    cue, cue_left, cue_at = CUE[t], 14, i; carry = i >= len(ms) - 2; hits = 0; continue
                if t in REV and i + 1 < len(ms) and not re.search('[:.]', nxt):       # A, the plural of B
                    if occ and occ[-1]['b'] == b and occ[-1]['n'] == nth and occ[-1]['j'] == j and found and i - occ[-1]['i'] <= 3 and REV[t][0]: occ[-1]['tags'].add(REV[t][0]); occ[-1]['h'] = max(occ[-1]['h'], 2)
                    rev = (i, REV[t][1]); cue = None; continue
                if cue: 
                    cue_left -= 1
                    if cue_left <= 0 or ('.' in g and i): cue = None
                if not carries([[c, '', ''] for c in t], root): 
                    if cue and cue != 'pl' and not t.startswith('و') and t not in LEAD: cue_left -= 5
                    if cue == 'pl' and cue_left < 13 and not re.match('و', t) and not found_near(found, i): cue_left -= 3
                    continue
                rs = rd.read(m[0], root)
                if not rs: continue
                colon = nxt.lstrip(' )\u200f"').startswith(':') and t not in SPEECH
                if colon and i + 1 < len(ms) and len({y['k'] for y in rs if y['cost'] < rs[0]['cost'] + .5}) > 1:
                    z = parse(ms[i + 1][0]); zb = [q_[2] for q_ in z]
                    lean = 'n' if bare(z).startswith('ال') or zb[-1] in (U, UN, IN) else 'v' if len(z) > 2 and all(q_ in (A, O, '') for q_ in zb) and (zb[-1] == A and (zb.count(A) > 1 or z[1][0] == 'ا') or len(z) == 3 and zb[0] == A and zb[1] != O and zb[-1] == '' and z[-1][0] not in 'ةا') else ''
                    if lean:
                        for y in rs: y['cost'] += -.6 if (y['k'] == 'n') == (lean == 'n') else 0
                        rs.sort(key=lambda y: y['cost'])
                if root[-1] in 'يو' and lastverb and lastverb['j'] == j and i - lastverb['i'] == 1 and rs[0]['k'] == 'v' and t[-1] in 'اى' and t[0] not in 'وف' and gap == ' ':
                    for y in rs: y['cost'] += -.6 if y['k'] == 'n' else 0
                    rs.sort(key=lambda y: y['cost'])
                if lastverb and lastverb['j'] == j and i - lastverb['i'] == 1 and gap == ' ' and lastverb['rs'][0].get('who') == 'I' and t[0] == 'أ' and rs[0]['k'] == 'v': continue      # هِعْت أَهاع
                if i and gap.strip(' (') == '':                                # what stands before says noun or verb
                    lean = 'n' if toks[i - 1].lstrip('وف') in ASNOUN and parse(m[0])[-1][2] != A else 'v' if toks[i - 1] in ('قد', 'وقد', 'فقد', 'إذا', 'اذا') else ''
                    if lean:
                        for y in rs: y['cost'] += -.4 if (y['k'] == 'n') == (lean == 'n') else 0
                        rs.sort(key=lambda y: y['cost'])
                tail = re.sub(f'[{MARKS}]', '', p[m.end():m.end() + 160])
                spec = not colon and bool(re.match(r'\s*[)،,]?\s*[)،,(]?\s*' + SPEC.pattern, tail)) and not re.match(r'\s*ك(?:ان|ذا|ما|ذلك|ل |لا)', tail)
                q = any(a <= m.start() < z for a, z in zs)
                if root != 'قول' and t.lstrip('وف') in SAYING: continue
                if (t in FUNC or t[0] in 'وفبلك' and t[1:] in FUNC) and not (colon or spec): continue
                h = 0
                if not q or bid == 'taj' and '(' in g:
                    if colon: h = 3
                    elif spec: h = 3
                    elif '(' in g and bid in ('taj', 'mukhtar'): h = 2
                    elif stop and (rs[0]['art'] or rs[0]['k'] == 'v' or rs[0]['end'] == 'T'): h = 2
                    elif rs[0]['art'] and t[0] == 'و' and rs[0]['end'] in ('u', '') and not rs[0]['ls'][-1][2]: h = 2 if m[0].rstrip()[-1:] == U or ')' in nxt or '،' in g + nxt else 1
                    elif i and toks[i - 1] in LEAD and not (rs[0]['k'] == 'n' and rs[0]['end'] == 'i'): h = 2
                    elif rs[0]['end'] == 'T' and m[0][-1:] == UN and (re.search('[،(]', g + nxt) or i == 0): h = 2
                    elif i == 0: h = 1
                tags = set()
                if cue and hits and (colon or spec and rs[0]['art'] or rs[0]['art'] != hits_art): cue = None
                if rev and i - rev[0] == 1:
                    if rev[1]: tags.add(rev[1])
                    cue = None
                if cue and not q:
                    tags.add(cue); h = max(h, 2); hits += 1; hits_art = rs[0]['art']
                x = {'b': b, 'n': nth, 'j': j, 'i': i, 'w': cum[i], 'raw': m[0], 't': t, 'rs': rs, 'h': h, 'tags': tags, 'q': q, 'chk': r[5], 'colon': colon, 'spec': spec, 'tri': bool(re.match(r'\s*[)،,]?\s*[)،,(]?\s*مثلث[ةه]?(?![ء-ي])(?!\s*(?:ال(?!فاء|[اأ]ول)|ا?ت))', tail)),
                     'v': vol, 'p': page, 'start': cum[cue_at] if tags else cum[i], 'adj': bool(i and toks[i - 1].lstrip('وف') in PERSON), 'name': 0}
                for a, v_, p_ in pages:
                    if a < m.start(): x['v'], x['p'] = v_, p_
                if h >= 2:
                    d = re.sub(r'^\W*(?:' + SPEC.pattern + r'[^:،.]*(?:[:،]|$))?\W*', '', PAGE.sub('', tail)); 
                    if PLACE.match(d): x['name'] = 'place'
                    elif MAN.match(d) and not NOT_NAME.match(d): x['name'] = 'person'
                # verb, then its masdar: ... فَعَلَ يَفْعُلُ فَعْلاً
                if rs[0]['end'] == 'T' and not rs[0]['art'] and AN in m[0] and not q:
                    if lastverb and lastverb['j'] == j and i - lastverb['i'] <= 9 and not re.search('[.؛:]', PAGE.sub('', p[ms[lastverb['i']].end():m.start()])):
                        tags.add('msd'); x['start'] = lastverb['w']; x['h'] = max(x['h'], 2); x['of'] = lastverb
                        lastverb['h'] = max(lastverb['h'], 2)
                if rs[0]['k'] == 'v' and not q: lastverb = x
                elif rs[0]['k'] == 'p' and lastverb is None and not q: pass
                if 'pl' in tags and lasthead and lasthead['j'] >= j - 1 and lasthead['n'] == nth and lasthead['b'] == b: x['of'] = lasthead
                if x['h'] >= 2 and rs[0]['k'] == 'n' and 'pl' not in tags: lasthead = x
                found.append(i); occ.append(x); x['cum'] = cum
            if pages: vol, page = pages[-1][1:]
            # where each explanation ends
            mine = [x for x in occ[-len(found):]] if found else []
            for a, x in enumerate(mine):
                i = x['i']; e = i; n = len(ms)
                heads = {y['i'] for y in mine if y['h'] >= 2 and y['i'] > i and not y['tags']}
                while e + 1 < n and e - i < 45:
                    g = PAGE.sub('', p[ms[e].end():ms[e + 1].start()])
                    if re.search('[.؛؟]', g) and e - i >= 1 and not (x['colon'] and e == i): break
                    if e + 1 in heads and e + 1 - i > 3 and (e + 1) - max([h for h in heads | {i} if h <= e]) > 2: break
                    e += 1
                x['end'] = cum[e + 1]
    return occ


def found_near(found, i): return bool(found) and i - found[-1] < 3


def third(x, root):
    """The past tense with "he": what is left after the ending is off, back to the form a dictionary heads.
    A letter is put on in two places only: the long vowel that falls out before the ending (قُلْتُ, قال), and the
    final long vowel that turns into ي or و before it (رَمَيْتُ, رمى). Returns [(letters, 1 when a letter was changed)], likeliest first."""
    t, st, who = cp(x['ls']), x['st'], x['who']; n = len(t); weak = root[-1] in 'يو'
    marked = any(c[1] or c[2] for c in t)
    if who == 'I':
        if len(root) == 3 and root[1] == root[2] and st[1] >= 0 and st[2] == st[1] + 1 == n - 1 and not t[st[1]][1]:
            u = cp(t[:-1]); u[-1][1] = SH; u[-1][2] = ''
            if x['sh'] == '123' or t[st[0]][2] != O: return [(u, 1)] + ([] if marked else [(t, 1)])
            u[st[0]][2] = A; return [(u, 1)]
        if weak and st[-1] == n - 1 and t[-1][0] in 'يو':
            v = t[-2][2]; u = cp(t); u[-1] = ['ى' if t[-1][0] == 'ي' else 'ا', '', '']
            return [(u, 1)] if v == A else [(t, 0)] if v == I else [(u, 1), (t, 1)]
        if len(root) == 3 and root[1] in WEAK and st[1] < 0 and st[2] >= 1 and st[0] >= 0:
            u = cp(t); u.insert(st[2], ['ا', '', '']); u[st[2] - 1][2] = A if u[st[2] - 1][2] else ''
            return [(u, 1)]
    if who == 'they' and weak and st[-1] == n - 1 and t[-1][0] == 'ي' and t[-2][2] == A: t[-1] = ['ى', '', '']; return [(t, 1)]
    if who == 'they' and weak and (st[-1] < 0 or t[-1][0] == 'و'): return []
    if who == 'she' and weak and st[-1] < 0:
        return [(cp(t) + [['ى', '', '']], 1)]
    if t[-1][0] == 'ا' and weak and st[-1] == n - 1 and x['obj'] and n > 3:
        t[-1][0] = 'ى'; return [(t, 1)]
    return [(t, 0)]


NOUNEND = [('ات', 'ة'), ('ات', ''), ('ون', ''), ('ين', ''), ('تان', 'ة'), ('تين', 'ة'), ('ان', ''), ('ين', 'ة'), ('تا', 'ة')]
PRESENT = {'ن123': 'ان123', '1ت23': 'ا1ت23', '1ط23': 'ا1ط23', '1د23': 'ا1د23', 'ست123': 'است123', '12ن34': 'ا12ن34', '12و23': 'ا12و23'}


class Words:
    """The words of one root, being gathered."""
    def __init__(self, root): self.root, self.by, self.lost, self.unsure = root, defaultdict(list), [], Counter()

    def key(self, ls, k):
        s = skeleton(ls)
        if k == 'v' and s[-1] in 'اى' and len(s) > 2: s = s[:-1] + 'ى'
        return k, s

    def match(self, ls, k):
        """The words with these letters whose vowels do not disagree."""
        m = marks(ls); return [w for w in self.by.get(self.key(ls, k), ()) if agree(w['m'], m)], m

    def add(self, ls, k, x, r, built=0, new=True):
        ws, m = self.match(ls, k)
        if len(ws) > 1:
            e = [w for w in ws if w['m'] == m]
            if len(e) != 1: self.unsure[self.key(ls, k)] += 1; self.lost.append((x, 'which vowels')); return None
            ws = e
        if not ws:
            if not new: return False
            w = {'k': k, 'm': m, 'ls': ls, 'occ': [], 'built': built, 'r': r}; self.by[self.key(ls, k)].append(w)
        else:
            w = ws[0]; a, b = known(m), known(w['m'])
            if not r.get('slip') and ((w['built'] and not built) or (built == w['built'] and a > b)): w['ls'], w['m'], w['built'], w['r'] = ls, m, built, r
        w['occ'].append((x, r))
        if not r.get('infl'): w.setdefault('forms', []).append((built, -known(m), write(ls), ls, r))
        return w


def first(x, r):
    """The word that opens the entry, with every letter of the root in it: it is the entry's own word, whatever its shape."""
    return x['j'] <= 0 and x['i'] < 2 and x['h'] >= 2 and r['seat'] == 0 and not x['chk'] and r['k'] == 'n'


def gather(rd, root, entries, books):
    occ = scan(rd, root, entries, books); W = Words(root)
    def rate(x):          # what is printed most fully comes first, so that it sets the word and the rest join it
        r = x['rs'][0]; ls = r['ls']; m = marks(ls)
        return (bool(r.get('slip')), -(full(m)), -known(m), r['cost'], -x['h'])
    clear, rest = [], []
    for x in occ:
        r = x['rs'][0]; second = next((y for y in x['rs'][1:] if y['k'] != r['k'] or skeleton(y['ls']) != skeleton(r['ls'])), None)
        good = r['cost'] < .45 and not x['chk'] or r['cost'] < .2
        noun = r['k'] == 'n' and (r['art'] or r['end'] == 'T' or r['ls'][-1][0] == 'ة') and not r['pron']
        verb = r['k'] == 'v' and r['voice'] in 'ap' and r['voice'] and r['who'] in ('he',)
        named = r['k'] == 'n' and not r['pron'] and x['h'] >= 2 and any(c[2] for c in r['ls'])
        (clear if good and (noun or verb or named) and not (second and second['cost'] - r['cost'] < .1 and not noun) else rest).append(x)
    clear.sort(key=rate)
    for x in clear:
        r = x['rs'][0]
        if r['k'] == 'v':
            t = third(r, root)
            if not t: rest.append(x); continue
            W.add(t[0][0], 'v', x, r, t[0][1])
        elif r['sh'].endswith(('ات', 'ون', 'ين', 'ان')) or (r['end'] == 'i' and r['sh'].endswith('ان')): rest.append(x)
        else: W.add(r['ls'], 'n', x, r)
    rest.sort(key=lambda x: (x['rs'][0]['k'] == 'p',) + rate(x))
    presents = []
    for x in rest:
        r0 = x['rs'][0]; done = False
        if r0['k'] == 'p': presents.append(x); continue
        for r in x['rs']:                                       # first a word that is there already
            if r['cost'] > r0['cost'] + .75: break
            if r['k'] == 'p': continue
            for ls, bl in (third(r, root) if r['k'] == 'v' else [(r['ls'], 0)]):
                w = W.add(ls, r['k'], x, r, bl, new=False)
                if w is None or w: done = True; break
            if done: break
            if r['k'] == 'n' and not r['pron'] and not (x['tags'] & {'pl'}):         # a sound plural or a dual of one
                b = bare(r['ls'])
                for e, put in NOUNEND:
                    if b.endswith(e) and len(b) - len(e) >= 2:
                        t = cp(r['ls'][:-len(e)]); t[-1][2] = ''
                        if put: t.append(['ة', '', ''])
                        if e == 'ان' and x['h'] >= 2 and r['end'] in ('u', 'T'): continue
                        w = W.add(t, 'n', x, dict(r, infl=1), 0, new=False)
                        if w is None or w: done = True; break
                if done: break
        if done: continue
        r = r0; lim = 2.2 if first(x, r) else .75 if x['h'] >= 2 else .3
        if r['cost'] > lim or (x['q'] and r['cost'] > .1): W.lost.append((x, 'unlikely form')); continue
        if r['k'] == 'v':
            t = third(r, root)
            if not t or (t[0][1] and not any(c[2] for c in r['ls'])) or (r['voice'] == '?' and x['h'] < 2 and r['who'] == 'he'): W.lost.append((x, 'verb form unclear')); continue
            W.add(t[0][0], 'v', x, r, t[0][1])
        else:
            if r['pron'] and x['h'] < 2 and not (x['tags']): W.lost.append((x, 'only with a pronoun')); continue
            if not x['colon'] and not r['art'] and r['end'] not in ('T', 'Ty') and r['ls'][-1][0] != 'ة' and r['ls'][0][0] in 'يتن' and root[0] != r['ls'][0][0] and any(y['k'] == 'p' and y['cost'] < r['cost'] + .6 for y in x['rs']):
                W.lost.append((x, 'noun or present tense')); continue
            W.add(r['ls'], 'n', x, r)
    verbs = [w for ws in W.by.values() for w in ws if w['k'] == 'v']
    for x in presents:
        r = x['rs'][0]; b = r['sh']; fits = []
        for w in verbs:
            s = w['r']['sh']
            if s in ('12', '13'): s = '123'
            u = '123' if b in ('12', '13') else b
            if w['r'].get('voice') == 'p' and r['v'] != 'u': continue
            if PRESENT.get(u) == s: fits.append(w)
            elif u == s and s != '123' and not (s[0] in 'أا'): fits.append(w)
            elif u == '123':
                two = r['ls'][r['st'][1] + 1][1] if len(r['st']) > 1 and r['st'][1] >= 0 else ''
                dbl = len(root) == 3 and root[1] == root[2]
                wd = w['ls'][w['r']['st'][1]][1] if s == '123' and w['r']['st'][1] >= 0 and w['r']['st'][1] < len(w['ls']) else ''
                if r['v'] == 'u' and s == 'أ123' and not two: fits.append(w)
                elif s == '123' and r['v'] == 'u' and two and wd and not dbl: fits.append(w)
                elif s == '123' and r['v'] == 'a' and (dbl or not wd and not two) : fits.append(w)
                elif s == '123' and r['v'] == '?' : fits.append(w)
        if fits:
            near = [w for w in fits if any(o['b'] == x['b'] and o['n'] == x['n'] and o['j'] == x['j'] and 0 < x['i'] - o['i'] < 9 for o, _ in w['occ'])]
            pick = near or fits
            if len(pick) == 1 or near:
                w = pick[-1]; w.setdefault('pr', Counter())[write(r['ls'])] += 1; w['occ'].append((x, dict(r, infl=1)))
            else: W.lost.append((x, 'which verb'))
        elif r['v'] == 'u' and any(w['r']['sh'] in ('123', '12', b) for w in verbs):         # the passive of a verb that is there
            w = next(w for w in verbs if w['r']['sh'] in ('123', '12', b)); w['occ'].append((x, dict(r, infl=1)))
        elif r['cost'] < .5 and (x['h'] >= 1 or not x['q']): W.add(r['ls'], 'p', x, r)
        else: W.lost.append((x, 'unlikely form'))
    return occ, W


def presents_of(w):
    c = w.get('pr', Counter()); he = [p for p, _ in c.most_common() if p[0] == 'ي']
    out = []
    for p in sorted(he, key=lambda p: -known(marks(parse(p)))):              # each once, the fully vowelled ones
        if not any(agree(marks(parse(p)), marks(parse(q))) and skeleton(parse(p)) == skeleton(parse(q)) for q in out): out.append(p)
    return sorted(out, key=lambda p: -c[p])[:4]


def other_root(root, ls, r, books):
    """The word fits this root only with a letter left out, and its own long vowel says that it is another root's (قائد on قدي, سهو on سهه)."""
    if len(root) != 3 or r['st'][2] >= 0 and r['st'][1] >= 0: return False
    sh = r['sh']; dbl = root[1] == root[2]
    if len(ls) == 2 and r['k'] == 'v' and not ls[1][1] and (root[2] in WEAK or dbl) and books < 2: return True
    if root[2] in WEAK and root[1] not in WEAK: return bool(re.search('1[اويئؤ]+2', sh))
    if dbl and r['st'][2] < 0 and r['st'][1] >= 0 and not ls[r['st'][1]][1] and not re.search('ّ', ''.join(c[1] for c in ls)): return bool(re.search('12[اويىئ]|1[اويئ]*[ويئ][اويئ]*2', sh)) and not re.search('12(?:ات|ان|ي)$', sh)
    return False


def clean(ls, other):
    """Is this spelling printed without a slip: every letter has its mark, none doubles a letter after a sukun or gives a vowel to a long و or ي, and the shadda of the other spelling is not moved."""
    for i, x in enumerate(ls[:-1]):
        nx = ls[i + 1]
        if x[2] in TAN or not x[2] and x[0] not in LONG and nx[0] not in 'اى' or x[2] == O and nx[1] or nx[0] in 'وي' and not nx[1] and nx[2] and nx[2] == x[2] and i + 2 < len(ls) and x[2] == {'و': U, 'ي': I}[nx[0]]: return False
    return not (any(a[1] and not b[1] for a, b in zip(ls, other)) and any(b[1] and not a[1] for a, b in zip(ls, other)))


SLIPS, TRI = [], []


def finish(W):
    """Words -> records. sure: 3 explained in its place, 2 in two books or more, 1 used once, 0 doubtful."""
    out = []; self_root = W.root
    for (k, s), ws in list(W.by.items()):
        if k != 'n': continue
        for w in list(ws):
            if full(w['m']) or any(r.get('art') or r['end'] in ('T', 'Ty', 'u', 'i') or r['ls'][-1][0] == 'ة' or x['tags'] for x, r in w['occ']): continue
            v, _ = W.match(w['ls'], 'v')
            if len(v) == 1: v[0]['occ'] += w['occ']; v[0].setdefault('forms', []); ws.remove(w)
    for (k, s), ws in list(W.by.items()):
        if k == 'n' and s.endswith('ة'):
            for w in list(ws):
                if any(x['h'] >= 2 and not x['adj'] for x, r in w['occ']) or len({x['b'] for x, _ in w['occ']}) > 3: continue
                t = cp(w['ls'][:-1]); t[-1][2] = ''; base, _ = W.match(t, 'n')
                if len(base) == 1 and base[0]['r']['sh'][0] in '1م' and w['r']['sh'] not in ('123ة',): base[0]['occ'] += [(x, dict(r, infl=1)) for x, r in w['occ']]; ws.remove(w)
    # A word that only a misplaced mark made, and that no other place has so, is the word of this root with the same letters that it stands nearest to: الذُّرِيِّةُ is الذُّرِّيَّةُ
    for (k, s), ws in W.by.items():
        for w in [w for w in ws if k == 'n' and all(r.get('slip') for _, r in w['occ'])]:
            near = sorted((apart(w['ls'], y['ls']), i) for i, y in enumerate(ws) if y is not w and not all(r.get('slip') for _, r in y['occ']) and len(y['ls']) == len(w['ls']))
            if near and near[0][0] <= (3 if len(near) == 1 and len(w['ls']) > 4 else 2) and (len(near) < 2 or near[1][0] > near[0][0]): y = ws[near[0][1]]; SLIPS.append((self_root, write(w['ls']), write(y['ls']), near[0][0], ' '.join(x['raw'] + '/%d' % x['b'] for x, _ in w['occ'][:3]))); y['occ'] += w['occ']; ws.remove(w)
            else:
                if all(r.get('pron') for _, r in w['occ']): ws.remove(w)          # only ever with something joined to it, so as likely a verb: حَتَّدُته
                SLIPS.append((self_root, write(w['ls']), '', len(near), ' '.join(x['raw'] + '/%d' % x['b'] for x, _ in w['occ'][:3])))
    # مُثَلَّثةً: the book gives the first letter all three vowels, so it has the other two words too, where the root has them
    for (k, s), ws in W.by.items():
        for w in ws if k == 'n' else ():
            for x, r in [o for o in w['occ'] if o[0].get('tri')]:
                for y in ws:
                    a, b = w['ls'], y['ls']
                    if y is not w and len(a) == len(b) and a[0][2] in (A, U, I) and b[0][2] in (A, U, I) and a[0][2] != b[0][2] and not apart(a[1:] + [a[-1]], b[1:] + [b[-1]]) and not any(z['b'] == x['b'] for z, _ in y['occ']): y['occ'].append((x, r)); TRI.append((self_root, write(a), write(b), x['b']))
    for (k, _), ws in W.by.items():
        for w in ws:
            w['twin'] = 0
            if len({x['b'] for x, _ in w['occ']}) == 1 and len(w['occ']) < 2 and not any(x['spec'] for x, _ in w['occ']):
                for y in ws:
                    if y is w or not (len({x['b'] for x, _ in y['occ']}) >= 2 or len(y['occ']) > 3) or sum(a[0] is not None and b[0] is not None and a != b for a, b in zip(w['m'], y['m'])) != 1: continue
                    gap = min([abs(x['i'] - z['i']) for x, _ in w['occ'] for z, _ in y['occ'] if x['b'] == z['b'] and x['n'] == z['n'] and x['j'] == z['j'] and x['i'] != z['i']], default=9) if clean(w['ls'], y['ls']) else 9
                    if gap > 2: w['twin'] = 1
                    elif gap < 2 and k == 'n': w['beside'] = 1       # printed beside the other, the book gives both: وصَغْوَةُ وصِغْوَةُ
    for ws in W.by.values():
        for w in ws:
            best = {}; tags = Counter(); names = Counter(); adj = 0; hmax = 0; heads = 0
            for x, r in w['occ']:
                s = (x['h'] if not r.get('infl') else min(x['h'], 1)) + (.5 if not r.get('infl') and any(c[2] for c in r['ls']) else 0) - (1 if x['q'] else 0) - (.5 if r.get('pron') else 0) + (.4 if x['name'] == 0 else 0)
                if x['b'] not in best or s > best[x['b']][0]: best[x['b']] = (s, x, r)
                if not r.get('infl'):
                    tags.update(x['tags'] - {'msd'} if r['k'] != 'n' else x['tags']); hmax = max(hmax, x['h'])
                    if x['h'] >= 2: heads += 1; names[x['name']] += 1
                    adj += x['adj'] and r['k'] == 'n'
            plain = [b for b, v in best.items() if not v[2].get('infl')]
            sure = 3 if hmax >= 2 and heads else 2 if len(plain) > 1 else 1
            f = w.get('forms')
            if not f: continue
            f = [y for y in f if not y[4].get('slip')] or f
            lo = min((b, k) for b, k, *_ in f); same = [y for y in f if (y[0], y[1]) == lo]; n1 = Counter(y[2] for y in same)
            top = max(same, key=lambda y: (n1[y[2]], -y[4]['cost'])); w['ls'], w['r'], w['built'] = top[3], top[4], top[0]
            r = w['r']; c = min(y[4]['cost'] for y in same)
            if c > (.45 if len(plain) < 3 else .75) or (all(x['chk'] for x, _ in w['occ'])) or (r['k'] == 'n' and r['pron'] and len(w['occ']) < 2) or w['k'] == 'p' and hmax < 2 and len(plain) < 2: sure = 0
            if not plain: continue
            if w['twin']: sure = 0
            if not w['built'] and other_root(self_root, w['ls'], r, len(plain)): sure = min(sure, 1)
            if w['k'] == 'n' and r['sh'].endswith(('3ين', '3ون', '4ين', '4ون')) and not r['art'] : sure = min(sure, 1) if hmax < 3 else sure
            if sure == 0 and any(first(x, y) for x, y in w['occ']) and not w['twin']: sure = 3
            if w.get('beside') and not w['twin']: sure = max(sure, 3)
            t = [k for k in ('pl', 'msd', 'dim', 'fem', 'one') if tags[k] and tags[k] * 2 >= max(1, heads)]
            nm = names.most_common(1)[0][0] if names else 0
            if nm and names[nm] * 2 <= heads: nm = 0
            out.append({'w': write(w['ls']), 'k': w['k'], 'sh': r['sh'], 'form': r.get('form', ''), 'pas': r.get('voice') == 'p', 'built': w['built'], 'sure': sure, 'tags': t + ([nm] if nm else []) + (['adj'] if adj and adj * 3 >= len(w['occ']) and w['k'] == 'n' else []),
                        'pr': presents_of(w), 'full': full(w['m']), 'n': len(w['occ']), 'at': {b: (v[1], v[2]) for b, v in sorted(best.items())}, 'cost': round(c, 2), 'seat': r['seat'], 'whole': r['seat'] == 0})
    if not any(w['sure'] == 3 for w in out):              # a root whose entries explain no word in the usual way: the words in them that carry every letter of it are its words
        for w in out:
            if w['sure'] and w['k'] != 'p' and w['whole']: w['sure'], w['why'] = 3, 'the only words of the root'
    out.sort(key=lambda w: (-min(w['sure'], 3), -len(w['at']), -w['n']))
    return out
