"""Arabic text helpers shared by the build scripts."""
import re
PIN = re.compile('[\ue000-\ue0ff]{2}')      # the place of an editor's note: its number in the book's list, as two private characters
DIA = re.compile('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\ue000-\ue0ff]')      # pins are dropped with the vowel marks
LET = 'ء-ي'
HMZ = str.maketrans({'أ': 'ء', 'إ': 'ء', 'ؤ': 'ء', 'ئ': 'ء', 'ٱ': 'ا', 'ة': 'ه'})
NAMES = {'الهمزة': 'ء', 'الألف': 'ء', 'الباء': 'ب', 'التاء': 'ت', 'الثاء': 'ث', 'الجيم': 'ج', 'الحاء': 'ح', 'الخاء': 'خ',
         'الدال': 'د', 'الذال': 'ذ', 'الراء': 'ر', 'الزاي': 'ز', 'السين': 'س', 'الشين': 'ش', 'الصاد': 'ص', 'الضاد': 'ض',
         'الطاء': 'ط', 'الظاء': 'ظ', 'العين': 'ع', 'الغين': 'غ', 'الفاء': 'ف', 'القاف': 'ق', 'الكاف': 'ك', 'اللام': 'ل',
         'الميم': 'م', 'النون': 'ن', 'الهاء': 'ه', 'الواو': 'و', 'الياء': 'ي', 'الواوى': 'و', 'الزاء': 'ز'}
ORDER = {c: i for i, c in enumerate('ءبتثجحخدذرزسشصضطظعغفقكلمنهوي')}


def pin(i): return chr(0xe000 + (i >> 8)) + chr(0xe000 + (i & 255))
def pins(s): return [(ord(m[0]) - 0xe000 << 8) + ord(m[1]) - 0xe000 for m in PIN.findall(s)]


def dediac(s):
    return DIA.sub('', s)


def letters(s):
    """Letters only, hamza carriers folded to a bare hamza."""
    s = dediac(s).replace('آ', 'ءا').translate(HMZ)
    return re.sub('[^ء-ي]', '', s)


def key(s, inv=None):
    """Join key for a root or a headword that is a root.

    Hamza carriers fold to ء. A final و/ي/ى/ا folds to ي, because the books
    file final-weak roots together. Two letters mean a doubled root. A middle
    alif is resolved against the inventory `inv` when one is given. When no root
    of the inventory has و or ي there, the alif stays, and nothing is invented:
    ريهقان is a word, and ر ي ه ق و ن is no root. tests/roots.mjs lets no such
    key onto the site unless texts/roots.tsv marks it as a word without a root.
    """
    r = letters(s)
    if len(r) < 2:
        return ''
    if r[0] == 'ا':
        r = 'ء' + r[1:]
    if r.startswith('ءا') and len(r) > 2:      # آدم -> ءدم
        r = 'ء' + r[2:]
    if len(r) == 2:
        if r[1] in 'اىوي' and r[0] in ORDER:
            return r[0] + 'ي'                    # not a usable root on its own
        r += r[1]
    if r[-1] in 'واىي':
        r = r[:-1] + 'ي'
    if 'ا' in r[1:-1] or 'ى' in r[1:-1]:
        i = next(i for i, c in enumerate(r) if i and c in 'اى')
        opts = [r[:i] + c + r[i + 1:] for c in 'وي']
        r = next((o for o in opts if inv and o in inv), r if inv else opts[0])
    return r


def sortkey(r, rhyme):
    n = [ORDER.get(c, 28) for c in r]
    return (n[-1], n[0], *n[1:-1]) if rhyme else tuple(n)


def lis_keep(keys):
    """Indexes of a longest non-decreasing run; the rest are out of the book's order."""
    import bisect
    tails, idx, prev = [], [], [-1] * len(keys)
    for i, k in enumerate(keys):
        j = bisect.bisect_right(tails, k)
        if j == len(tails):
            tails.append(k); idx.append(i)
        else:
            tails[j] = k; idx[j] = i
        prev[i] = idx[j - 1] if j else -1
    keep, i = set(), idx[-1] if idx else -1
    while i >= 0:
        keep.add(i); i = prev[i]
    return keep
