"""Names the poet of each line of poetry, from the books themselves.
usage: poets.py RELATIONS TEXT OUT [HIDDEN]
Reads relations/x (the lines) and the entries they stand in, and writes RELATIONS again to OUT with more poets in it. No name comes from anywhere but the site's books and the notes of their editors, and none from memory.
A line that has no poet is looked at in every place where it stands, in this order:
  1  the words that lead to it: قال فلان، في قول فلان، وأنشد ثعلب لفلان، ويعزى إلى فلان
  2  the words after it: البيت لفلان، هو لفلان
  3  وقبله، وبعده، وقال أيضا: the poet of the line just before
  4  the editor's note on it: القائل فلان
  5  the same line where another entry names its poet. A half line that two poets share is not enough: the other half has to be the same too, or missing
What it adds to a line: by (as before); bn [name, place, 'note' or 'line', root] where the name comes from a note or from another entry; un, what the book does say when it names nobody: رجل من بني أسد، أنشده ثعلب.
"""
import json, os, re, sys, glob
from collections import Counter, defaultdict
LET = re.compile('[\u0621-\u063a\u0641-\u064a]'); DIA = re.compile('[\u0640\u064b-\u065f\u0670]'); TR = str.maketrans('أإآٱىة', 'اااايه')
METER = re.compile(f'\\[[ء-ي\u064b-\u0652 ]{{0,40}}?(?:{"|".join(x for x in "الطويل المديد البسيط الوافر الكامل الهزج الرجز الرمل السريع المنسرح الخفيف المضارع المقتضب المجتث المتقارب المتدارك".split())})[ء-ي\u064b-\u0652 ]{{0,40}}\\]')      # [الطويل]: the metre, as the editor of المنجد has it between the poet and his line
def nmap(s):
    """the text without vowels, in plain letters, and where each letter stood"""
    o, m, i, n = [], [], 0, len(s)
    while i < n:
        c = s[i]
        if c == '[' and (q := METER.match(s, i)):
            i = q.end()
            if o and o[-1] != ' ': o.append(' '); m.append(i - 1)
            continue
        if c == '⟦':
            j = s.find('⟧', i); i = (j if j > 0 else i) + 1; c = ' '
            if o and o[-1] != ' ': o.append(' '); m.append(i - 1)
            continue
        if not DIA.match(c):
            c = c.translate(TR) if '\u0621' <= c <= '\u064a' or c == 'ٱ' else c if c in '.؛:،|' else ' '
            if c != ' ' or (o and o[-1] != ' '): o.append(c); m.append(i)
        i += 1
    return ''.join(o), m
nrm = lambda s: nmap(s)[0].strip()
SCHOLAR = 'ابن الاعرابي;ثعلب;ابن بري;سيبويه;الاصمعي;الليث;شمر;ابو عمرو;الجوهري;يعقوب;ابو حنيفه;ابو زيد;الفراء;ابو عبيد;الازهري;ابن السكيت;ابن دريد;ابو عبيده;الاخفش;الكسائي;ابن جني;الفارسي;ابو الهيثم;المفضل;اللحياني;ابن سيده;الصاغاني;المبرد;ابن فارس;المازني;ابو زياد;ابن شميل;ابو حاتم;النضر;الخليل;ابو العباس;ابو الغوث;ابو نصر;الاموي;ابو علي;ابن خالويه;الرياشي;ابو سعيد;قطرب;ابو تراب;الزجاج;ابن كيسان;الزمخشري;القزاز;السكري;ابن الكلبي;ابن الانباري;ابو عمرو بن العلاء;احمد بن يحيي;ابن قتيبه;الهروي;ابن الاثير;ابو العميثل;الشيباني;ابو عمرو الشيباني;الباهلي;الاحمر;الراغب;الحربي;الخطابي;ابن عباد;كراع;ابن هشام;السيرافي;القناني;ابو مهدي;ابو ثروان;عرام;ابو مالك;ابو الدقيش;ابن حبيب;الزجاجي;ابو عدنان;يونس;المفضل الضبي;ابو الحسن;ابو بكر;ابو اسحاق;ابن القطاع;الحراني;المنذري;ابن بزرج;ابو خيره;خلف;ابو محمد;الاسدي;ابو سهل;ابو ليلي;ابو الجراح;الحماسي;العباس;الزبير;ابن مالك;القالي;ابن قتيبه;ابو معاذ;الصغاني;ابن هاني;ابن هانئ;ابو طالب;الهجري;ابن الاجدابي;البصريون;الكوفيون'.split(';')
SC = set(SCHOLAR)
SHOW = {'ثعلب': 'ثعلب', 'سيبويه': 'سيبويه', 'ابن الاعرابي': 'ابن الأعرابي', 'ابن بري': 'ابن بري', 'الاصمعي': 'الأصمعي', 'الليث': 'الليث', 'شمر': 'شمر', 'ابو عمرو': 'أبو عمرو', 'الجوهري': 'الجوهري', 'يعقوب': 'يعقوب', 'ابو حنيفه': 'أبو حنيفة', 'ابو زيد': 'أبو زيد', 'الفراء': 'الفراء', 'ابو عبيد': 'أبو عبيد', 'الازهري': 'الأزهري', 'ابن السكيت': 'ابن السكيت', 'ابن دريد': 'ابن دريد', 'ابو عبيده': 'أبو عبيدة', 'الاخفش': 'الأخفش', 'الكسائي': 'الكسائي', 'ابن جني': 'ابن جني', 'الفارسي': 'الفارسي', 'ابو علي': 'أبو علي', 'ابو الهيثم': 'أبو الهيثم', 'المفضل': 'المفضل', 'اللحياني': 'اللحياني', 'ابن سيده': 'ابن سيده', 'الصاغاني': 'الصاغاني', 'المبرد': 'المبرد', 'الخليل': 'الخليل', 'كراع': 'كراع', 'الزجاج': 'الزجاج', 'قطرب': 'قطرب', 'الاحمر': 'الأحمر', 'ابن الانباري': 'ابن الأنباري', 'الشيباني': 'الشيباني', 'الاموي': 'الأموي', 'ابن فارس': 'ابن فارس', 'ابو العباس': 'أبو العباس', 'المازني': 'المازني', 'النضر': 'النضر', 'ابن شميل': 'ابن شميل', 'الزمخشري': 'الزمخشري', 'ابو حاتم': 'أبو حاتم', 'الرياشي': 'الرياشي', 'السيرافي': 'السيرافي', 'يونس': 'يونس', 'ابو سعيد': 'أبو سعيد', 'ابو نصر': 'أبو نصر', 'ابن دريد ': 'ابن دريد'}
LOOSE = set('قيس;عمرو;الحارث;صخر;سليمان;كعب;بلال;الاسود;ليلي;جندل;قرط;خلف;الاعلم;بشر;اوس;الانصاري;الضبي;العبدي;الغنوي;الفزاري;التغلبي;الطائي;الحارثي;الايادي;الكلابي;الاشجعي;مالك;زيد;علي;عمر;سعد;خالد;يزيد;عبد الله;محمد;احمد;ابو العباس;ابو بكر;الشاعر;الراجز;اخر;ابو سفيان;ابو طالب;العباس;النابغه الجعدي وغيره'.split(';'))      # a bare first name says too little to be looked for inside a sentence
BADNAME = re.compile(r'(?:^| )(?:فيمن|فيما|وقول|لبعض|يازح|غيره|عنه|يقال|ترثيه|انشد|قوله|صاحب كتاب)(?: |$)| لا?بي ')
GEN = 'رجل;امراه;غلام;شاعر;راجز;اعرابي;اعرابيه;جاريه;فتي;شيخ;شاعره;صبي'
def pos(p, n):
    c = 0
    for m in LET.finditer(p):
        if c == n: return m.start()
        c += 1
    return len(p)
flat = lambda s: ''.join(LET.findall(s)).translate(TR).replace('ء', '').replace('ؤ', 'و').replace('ئ', 'ي')
ALIAS = {'ابو داود': 'ابو دواد', 'ابو دؤاد': 'ابو دواد', 'ابو وجره': 'ابو وجزه', 'العجاح': 'العجاج', 'روبه': 'رؤبه', 'خنساء': 'الخنساء', 'مرقش': 'المرقش', 'مهلهل': 'المهلهل', 'ابن الاحمر': 'ابن احمر', 'الطفيل الغنوي': 'طفيل الغنوي', 'عمرو بن معد يكرب': 'عمرو بن معدي كرب', 'سويد اليشكري': 'سويد بن ابي كاهل'}      # one name in two spellings, or misprinted
canon = lambda n: (lambda k: ALIAS.get(k, k))(re.sub(r'^(?:امرئ|امريء|امرؤ|امرو) ', 'امرؤ ', re.sub(r'(^| )(?:ابي|ابا) ', r'\1ابو ', re.sub('^(?:ذي|ذا) ', 'ذو ', n))).replace(' ابن ', ' بن ').replace('الحرث', 'الحارث'))

class Names:
    def __init__(self, lines):
        c, disp = Counter(), defaultdict(Counter)
        for x in lines:
            for n, l in x.get('by') or []:
                k = canon(nrm(n)); c[k] += len(l); disp[k][n] += len(l)
        self.c = c; self.show = {k: v.most_common(1)[0][0] for k, v in disp.items()}; self.ok = {k for k in c if k not in SC and not BADNAME.search(k) and len(k) > 3}
        self.first = defaultdict(list)
        for k in self.ok: self.first[k.split()[0]].append(k.split())
        for l in self.first.values(): l.sort(key=len, reverse=True)
    def at(self, words, i, glued=False):
        """the longest known name that begins at word i. glued: the word carries ل, as in لزهير and للعجاج"""
        w = words[i:i + 9]
        if not w: return None
        heads = [w[0]]
        if glued:
            if w[0].startswith('لل'): heads = ['ال' + w[0][2:], w[0][1:]]
            elif w[0].startswith('ل') and len(w[0]) > 3: heads = [w[0][1:]]
            else: return None
        for h in heads:
            t = [re.sub('^(?:ابي|ابا)$', 'ابو', h) if h in ('ابي', 'ابا') else 'ذو' if h in ('ذي', 'ذا') else 'امرؤ' if h in ('امرئ', 'امريء', 'امري') else h, *w[1:]]; t = canon(' '.join(t)).split()
            for k in self.first.get(t[0], ()):
                if t[:len(k)] == k: return ' '.join(k), len(k)
        return None

SAY = r'(?:و|ف|ك|ل|ب|ول|وك|فل|وب|فب)?'
TO = re.compile(r'^(?:و|ف)?(?:يعزي|تعزي|ينسب|تنسب|نسب|نسبه|نسبت|عزاه|عزي|نسبوه)$')
def cut(q):
    """the last sentence of what leads to a line"""
    q = q.rstrip(' |:،.؛'); return re.split(r'[.؛|:]', q)[-1].strip(' ،')
def lead(names, q):
    w = q.replace('،', ' ، ').split()
    for i in range(len(w) - 1, -1, -1):
        if re.fullmatch(SAY + r'(?:قالت?|قول|يقول|تقول|بيت|شعر|قصيده?|رجز|ارجوزه)', w[i]):
            j = i + 1
            if w[j:j + 1] in (['الشاعر'], ['الراجز']) and w[j + 1:j + 3] == ['،', 'وهو']: j += 3
            elif w[j:j + 2] in (['الشاعر', 'وهو'], ['الراجز', 'وهو']): j += 2
            elif w[j:j + 1] in (['الشاعر'], ['الراجز']) and w[j + 1:j + 2] == ['،']: j += 2
            g = names.at(w, j)
            if g and tail(w[j + g[1]:]) and (g[0] not in LOOSE or not w[j + g[1]:] or w[j + g[1]] in ('،', 'يصف')): return g[0]
            return None
        if re.fullmatch(r'(?:و|ف)?(?:انشده?|انشدني|انشدنا|انشدوا|ينشد|انشدت)', w[i]):
            for j in range(i + 1, min(len(w), i + 7)):
                g = names.at(w, j, True)
                if g and g[0] not in LOOSE and tail(w[j + g[1]:]): return g[0]
            return None
        if TO.match(w[i]) and w[i + 1:i + 2] in (['الي'], ['ل']):
            g = names.at(w, i + 2); return g and g[0]
    return None
def tail(w): return len(w) < 14 and not any(re.fullmatch(r'(?:و|ف)?(?:قالت?|انشده?|قول|يقول|اخر|الاخر|غيره|احسبه|اظنه)', x) for x in w)
AFTER = re.compile(r'^[ |:،.(]*(?:(?:و|ف)?قال (?:ابن بري|ابن سيده|الصاغاني|الجوهري|الازهري|الصغاني|ابو عمرو|ابن السكيت|غيره)?[ :،]*)?(?:هكذا [^.|]{0,40}[،.] )?(?:و|ف)?(?:ان )?(?:هذا )?(?:ال(?:بيت|رجز|شعر)|هو|هذا البيت|قائله|قايله|يعزي الي|ينسب الي|نسبه [^ ]+ [^ ]* ?الي)(?: هو)? (.{3,90})')
def after(names, q):
    m = AFTER.match(q)
    if not m: return None
    w = m[1].replace('،', ' ، ').replace(':', ' : ').split(); g = names.at(w, 0, True)
    if not g and re.search(r'قا[ئي]له|الي', q[:m.start(1)]): g = names.at(w, 0)
    return g[0] if g and g[0] not in LOOSE else None
NO = re.compile('لم نهتد|غير منسوب|بلا نسبه|بلا عزو|لم نعثر|لم اعثر|لم نجد|لم اجد|لم ينسب|غير معزو|بغير عزو|دون عزو|دون نسبه|لم نقف')
def note(names, t):
    q = nrm(t)
    if NO.search(q): return None
    q = re.sub(r'^(?:و|ف)?(?:هو|القائل|الشاعر|الراجز|البيت|الرجز|الشعر|قائله|يعني)(?: هو)?[ :،]*', '', q); w = q.replace('،', ' ، ').replace(':', ' : ').replace('.', ' . ').split()
    if not w: return None
    for glued in (False, True):
        g = names.at(w, 0, glued)
        if g:
            rest = w[g[1]:]; k = g[0]
            if not rest or rest[0] in ('.', '،') and (len(rest) < 3 or rest[1] in ('ديوانه', 'والبيت', 'ديوان', 'والرجز', 'وقبله', 'وبعده', 'وصدره', 'وعجزه', 'في', 'يصف')) or rest[0] in ('ديوانه', 'والبيت', 'والرجز', 'في', 'يصف', 'كما', 'وقبله', 'وصدره', 'وعجزه', 'وبعده', 'يهجو', 'يمدح', 'يرثي') or glued: return k if k not in LOOSE or not rest or rest[0] == '.' or 'ديوانه' in rest[:2] else None
    return None
def unnamed(q, orig):
    """what the book says of a poet that it does not name"""
    w = q.replace('،', ' ، ').split()
    for i in range(len(w) - 1, -1, -1):
        if re.fullmatch(SAY + r'(?:قالت?|قول)', w[i]):
            if i + 1 < len(w) and w[i + 1] in GEN.split(';') and w[i + 2:i + 3] == ['من']:
                n = 4 if w[i + 3:i + 4] in (['بني'], ['اهل'], ['ولد'], ['بعض']) else 3; return ('p', i + 1, i + 1 + n)
            return None
        if re.fullmatch(r'(?:و|ف)?انشد(?:ه|ني|نا)?', w[i]):
            for n in (3, 2, 1):
                k = canon(' '.join(w[i + 1:i + 1 + n]))
                if k in SHOW and len(w) >= i + 1 + n and (len(w) == i + 1 + n or w[i + 1 + n] in ('ايضا', 'في', '،', 'يصف', 'لرجل')): return ('s', SHOW[k])
            return None
    return None

def close(a, b):
    """one poet under two names: النابغة and النابغة الذبياني"""
    x, y = set(a.split()), set(b.split()); s = min(x, y, key=len); return x <= y or y <= x or len(x & y) >= max(2, len(s) - 1)
def alike(a, b):
    g = lambda s: Counter(s[i:i + 2] for i in range(len(s) - 1)); x, y = g(a), g(b); n = sum((x & y).values()); return 2 * n / max(1, sum(x.values()) + sum(y.values()))

# A name that lost its first letter to a ل that was read as the word "to", or a letter of the word before it that it kept
CUT = {'قيط': 'لقيط', 'القيط': 'لقيط', 'بيد': 'لبيد', 'قمان': 'لقمان', 'العين': 'اللعين', 'بن': 'ابن'}
TRAIL = re.compile(r' (?:بالوجهين جميعا|نفسه|نفسها|قالته|تناقضه|فأنشدني|يقوله .*)$')
def whole(n):
    n = TRAIL.sub('', re.sub('^ا بن ', 'ابن ', n)); w = n.split(' ')
    if w[0] == 'ه' and w[2:3] == ['بن']: w = w[1:]                                   # قاله خالد بن علقمة
    if w[0] in ('ه', 'إلى', 'الى'): return ''                                          # أنشده ابن دريد, not a name
    if w[0] in CUT and (w[0] != 'العين' or w[1:] == ['المنقري']): w[0] = CUT[w[0]]
    if w[1:2] == ['بن'] and w[2:3] == ['ابو']: w[2] = 'ابي'
    return ' '.join(w)
def spelled(names, text):
    """the names that were kept in plain letters, ابو نوفل and الايادي, as the books themselves write each word of them, where at least seven in ten places write it so"""
    plain = {w for n in names for w in n.split(' ') if w == nrm(w)}; seen = defaultdict(Counter)
    for f in sorted(glob.glob(text + '/e-*.json')):
        for w in re.findall(r'[ء-ي\u064b-\u065f\u0670]+', open(f, encoding='utf-8').read()):
            b = DIA.sub('', w); k = b.translate(TR)
            if k in plain: seen[k][b] += 1
    best = {k: c.most_common(1)[0] for k, c in seen.items()}; right = {k: b for k, (b, c) in best.items() if b != k and not (b[-1] == 'ى' and k[-1] == 'ي') and c >= .7 * sum(seen[k].values()) and c > 1}
    return {n: re.sub('(^| )(بن|ابن|بنت) أبو ', r'\1\2 أبي ', ' '.join(right.get(w, w) for w in n.split(' '))) for n in names}
def main(rel, text, out, hidden=''):
    hide = {int(b) for b in re.findall(r'\d+', hidden or '')}; os.makedirs(out + '/x', exist_ok=True)
    for f in os.listdir(rel):
        if f != 'x' and not os.path.lexists(f'{out}/{f}'): os.symlink(os.path.abspath(f'{rel}/{f}'), f'{out}/{f}')
    files = {f: json.load(open(f'{rel}/x/{f}', encoding='utf-8')) for f in sorted(os.listdir(f'{rel}/x'))}; lines = [(k.split('#')[0], x) for d in files.values() for k, l in d.items() for x in l if x['k'] == 'p']
    raw = {b[0]: whole(b[0]) for _, x in lines for b in x.get('by') or []}; right = spelled({n for n in raw.values() if n}, text); mended = Counter()
    for _, x in lines:
        for b in x.get('by') or []: n = right.get(raw[b[0]], ''); mended[(b[0], n)] += n != b[0]; b[0] = n
        if x.get('by'): x['by'] = [b for b in x['by'] if b[0]] or x.pop('by') and None
        if 'by' in x and not x['by']: del x['by']
    print('names of poets mended:', sum(mended.values()), 'lines,', sum(c > 0 for c in mended.values()), 'names'); names = Names(x for _, x in lines); want = {(r[0], k, r[3]) for k, x in lines for r in x['r']}
    E, seen = {}, Counter()
    for f in sorted(glob.glob(text + '/e-*.json')):
        for e in json.load(open(f, encoding='utf-8')):
            key = (e[1], e[0], seen[(e[1], e[0])]); seen[key[:2]] += 1
            if key in want: E[key] = e[6]
    N = {}
    for f in sorted(glob.glob(text + '/n-*.json')):      # there are none when the site hides the notes
        for root, b, n, l in json.load(open(f, encoding='utf-8')):
            if (b, root, n) in want: N[(b, root, n)] = l
    how, had = Counter(), 0
    for k, x in lines:            # a few names that are not names
        if x.get('by'):
            x['by'] = [b for b in x['by'] if not BADNAME.search(canon(nrm(b[0]))) and canon(nrm(b[0])) not in SC]
            if not x['by']: del x['by']
            else: had += 1
    # where the lines of an entry stand, for وقبله and وقال أيضا
    order = defaultdict(list)
    for k, x in lines:
        for n, r in enumerate(x['r']): order[(r[0], k, r[3])].append((r[4], r[5], x, n))
    for l in order.values(): l.sort(key=lambda t: t[:2])
    by_at = lambda x, n: next((b[0] for b in x.get('by') or [] if n in b[1]), None); back, ctx = [], {}
    for k, x in lines:
        found = defaultdict(list); given = [b for b in x.get('by') or []]
        for n, r in enumerate(x['r']):
            if r[0] in hide: continue
            ps = E.get((r[0], k, r[3]))
            if not ps or r[4] >= len(ps): continue
            a = pos(ps[r[4]], r[5]); j2 = r[7] if len(r) > 7 else r[4]; z = pos(ps[j2], r[6]); own = ps[r[4]][:a]; pre = own if LET.search(own) else ' | '.join(ps[max(0, r[4] - 1):r[4]] + [own]); pre = pre[-420:]; q, m = nmap(pre); c = cut(q); ctx[(id(x), n)] = c
            if given: continue
            name = lead(names, c); why = 'before'
            if not name: name = after(names, nrm((ps[j2][z:] + ' | ' + ' '.join(ps[j2 + 1:j2 + 2]))[:260])); why = 'after'
            if name: found[name].append(n); how[why] += 1; continue
            if re.fullmatch(r'(?:و|ف|ثم )?(?:قال(?: ايضا| بعده| قبله)|قبله|بعده|له ايضا|قال فيها|قبل البيت|بعد البيت|وقبل هذا البيت|صدره|عجزه)', c): back.append((k, x, n, r))
            for j, at, _, t in N.get((r[0], k, r[3]), ()):
                here = (j == r[4] and (r[5] - 1 <= at <= r[5] + 1 or (j == j2 and r[6] - 1 <= at <= r[6] + 1))) or (j == j2 != r[4] and r[6] - 1 <= at <= r[6] + 1) or (r[5] < 2 and j == r[4] - 1 and at >= len(LET.findall(ps[j])) - 1)
                if here and 'bn' not in x:
                    g = note(names, t)
                    if g: x['bn'] = [names.show[g], r, 'note']; how['note'] += 1
            if 'un' not in x:
                u = unnamed(c, pre)
                if u and u[0] == 's': x['un'] = 'أنشده ' + u[1]
                elif u:
                    w = [(t.start(), t.end()) for t in re.finditer(r'[ء-ي]+|،', q)]; e0 = len(q.rstrip(' |:،.؛')); w = [t for t in w if t[1] <= e0]; cw = c.replace('،', ' ، ').split(); w = w[len(w) - len(cw):]
                    if len(w) == len(cw) and u[2] <= len(w): x['un'] = ' '.join(DIA.sub('', pre[m[w[i][0]]:m[w[i][1] - 1] + 1]).strip() for i in range(u[1], u[2]))
        if found: x['by'] = [[names.show[n], l] for n, l in found.items()]
    for k, x, n, r in back:
        if x.get('by'): continue
        prev = [t for t in order[(r[0], k, r[3])] if t[:2] < (r[4], r[5])]
        if prev and r[4] - prev[-1][0] <= 3:
            p = by_at(prev[-1][2], prev[-1][3])
            if p: x['by'] = [[p, [n]]]; how['back'] += 1
    # the same line where another entry names its poet
    half = defaultdict(list)
    for k, x in lines:
        if x.get('by') or x.get('bn'):
            for h in x['t']:
                f = flat(h)
                if len(f) > 14: half[f].append((k, x))
    for k, x in lines:
        if x.get('by') or x.get('bn'): continue
        got = {}; mine = [flat(h) for h in x['t']]
        for i, f in enumerate(mine):
            for k2, y in half.get(f, ()) if len(f) > 14 else ():
                his = [flat(h) for h in y['t']]
                if len(mine) == 2 and len(his) == 2:
                    if f not in his or alike(mine[1 - i], his[1 - his.index(f)]) < .6: how['half only'] += 1; continue
                for b in y.get('by') or [y['bn'][:2]]:
                    pl = y['r'][b[1][0]] if y.get('by') else b[1]
                    if pl[0] not in hide: got.setdefault(canon(nrm(b[0])), [b[0], pl, 'line', k2])
        keys = sorted(got, key=len, reverse=True); one = [a for a in keys if not any(b != a and set(a.split()) < set(b.split()) for b in keys)]
        if one and all(close(one[0], b) for b in one): x['_'] = got[one[0]]; how['line'] += 1
        elif one: how['two poets'] += 1; x['_'] = got[one[0]] + [got[one[1]][0]] if len(one) == 2 else None
    for k, x in lines:
        if x.get('_'): x['bn'] = x['_']
        x.pop('_', None)
        if x.get('by') or x.get('bn'): x.pop('un', None)
        if x.get('by'): x.pop('bn', None)
        if len(x.get('by') or []) > 1:      # النابغة and النابغة الذبياني, أبو ذؤيب and الهذلي are one poet, not two books that differ
            l, kept = [[b, canon(nrm(b[0]))] for b in x['by']], []
            for b, k in sorted(l, key=lambda t: (t[1] == 'الهذلي', -len(t[1]))):
                same = next((o for o, c in kept if k == 'الهذلي' or close(k, c)), None)
                if same: same[1] = sorted({*same[1], *b[1]})
                else: kept.append([[b[0], list(b[1])], k])
            x['by'] = sorted((o for o, _ in kept), key=lambda o: o[1][0])
    for f, d in files.items():
        with open(f'{out}/x/{f}', 'w', encoding='utf-8') as o: o.write('{\n' + ',\n'.join(json.dumps(k, ensure_ascii=False) + ':' + json.dumps(l, ensure_ascii=False, separators=(',', ':')) for k, l in d.items()) + '\n}')
    n = len(lines); print(json.dumps({'lines': n, 'named before': had, 'named now': sum(bool(x.get('by') or x.get('bn')) for _, x in lines), 'told of': sum(bool(x.get('un')) for _, x in lines), **how}, ensure_ascii=False)); return lines, names, ctx
if __name__ == '__main__': main(*sys.argv[1:])
