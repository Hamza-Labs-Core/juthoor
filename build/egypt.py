"""The spoken words of Egypt about a century ago, out of Ahmad Taymur's dictionary of them (he died in 1348 AH), for the عامية part of a root. build/library.py calls it, and nothing of it is a list that somebody typed: every card is made at every build from the entry as the book prints it.
A card: [word as printed, volume, page, root or "", how its root is known, [[how, word, 1 if it opens a page, 1 if the book is not sure], ...], [[language, the word there or "", 1 if not sure], ...], the heading that it sends to or "", 1 if the book says that it went out of use, 2 if nearly, [its meaning, paragraph by paragraph], [the rest of the entry]]
how its root is known: b the book names a word of it, l worked out from the letters, "" no root.
how a word of the books is tied to it, always in the book's own terms: r صوابه, f محرف عن, o أصله, k في اللغة, l يرادفه, m أي or هو."""
import re, itertools
from letters import letters
BOOK, FIRST = 150964, 2          # its first volume is about sounds and forms, chapter by chapter; the words begin with the second
H = '[\u064b-\u0652\u0670]*'; marks = re.compile('[\u064b-\u065f\u0670]'); bare = lambda s: marks.sub('', s); v = lambda p: re.sub('([\u0621-\u064a])', lambda m: m[1] + H, p); END = '(?![\u0621-\u0652])'; BEG = '(?<![\u0621-\u0652])'
# A sentence that sends to a book or to another place, and with it all that follows, is the author's own references
REFERS = re.compile('[0-9٠-٩]|' + BEG + '(?:و|ف)?(?:انظر|راجع|ذكر|ذكرت|ذكرنا|ذكرناه|ذكرناها|مادة|القاموس|اللسان|المصباح)' + '(?![\u0621-\u064a])|شفاء الغليل|الجبرتي|المخصص|الدرر المنتخبات|فقه اللغة')
NOTE = re.compile('\\s*[\ue000-\uf8ff]+'); tidy = lambda p: re.sub(' +', ' ', re.sub(r'\s+(?=[.،؛,])', '', NOTE.sub('', p)))          # the places of the editor's notes, which are not shown
def split(ps):
    say, rest = [], []
    for p in map(tidy, ps):
        p = re.sub(r'\s*\([0-9٠-٩]+\)\s*', lambda m: ' ' if m.end() < len(p) else '', p).strip(' :،'); got = ''
        if not p: continue
        if not rest:
            for s in re.split(r'(?<=[.؛])(?=\s)', p):
                if REFERS.search(bare(s)): break
                got += s
        if got.strip(): say.append(got.strip())
        if len(got) < len(p): rest.append(p[len(got):].strip())
    return say, rest
W = '[\u0621-\u0652\u0670\u06af]+'; one = re.compile(r'\s*[:«(\[]?\s*(' + W + r')[»)\]]?'); few = re.compile(r'\s*[:,،]?\s*[«(\[]?\s*(' + W + r'(?: ' + W + r'){0,2}?)(?![\u0621-\u0652])\s*[»)\]]?(?=STOP)'.replace('STOP', HALT := r'\s*(?:[.,،؛:)\[\]«»¶-]|$|(?:أي|وهو|وهي|بمعنى|وجمعه|وجمعها|أو|فقلب|فحرف|فصغرته|فصحف|فأبدل|وقلب|وحذف|بحذف|بزيادة|بقلب|ب(?:فتح|كسر|ضم)(?:ها|ه)?|بالفتح|بالكسر|بالضم|عند|عندهم|وفي|وعند|لأنه|لأنها|لأن|كما|ولكن|ولعل|ثم|فيما|على|قال|قالوا|مثل|أيضا)(?![\u0621-\u064a]))')); STOP = re.compile(r'\s*(?:[.,،؛:)\[\]«»¶-]|$|(?:أي|وهو|وهي|بمعنى|وجمعه|وجمعها|أو|فقلب|فحرف|وقلب|وحذف|بحذف|بزيادة|بقلب|عند|عندهم|وفي|وعند|لأنه|لأنها|لأن|كما|ولكن|ولعل|ثم|فيما|على ما)' + '(?![\u0621-\u064a]))')
DOUBT = re.compile('(?:لعل|يظهر|الظاهر|ربما|يمكن|يجوز|يبعد|أظن|نظن|قيل|يقال إن|بعضهم|يحتمل|يشبه|كأن|قد يكون|قد تكون|الغالب|الراجح|الأرجح|أو هي|أو هو|أو من)')
TIES = [('r', '(?:و|ف)?(?:صوابه|صوابها|الصواب)(?: فيه| فيها)?(?: أنه| أنها)?(?: في اللغة)?'), ('f', '(?:و|ف)?(?:محرفا|محرف|محرفة|تحريف|مقلوب|مقلوبة|مصحف|مصحفة|تصحيف)(?: عن| من)?'), ('k', '(?:و|ف)?(?:(?:هو|هي|يسمى|تسمى|يقال له|يقال لها|اسمه|اسمها) (?:في اللغة|في الفصيح|في العربية)|(?:في اللغة|في الفصيح) (?:هو|هي|يسمى|تسمى|اسمه|اسمها)|فصيحه|فصيحها|الفصيح)(?: هو| هي)?'), ('o', '(?:و|ف)?(?:أصله|أصلها)(?: من)?(?: في اللغة)?'), ('l', '(?:و|ف)?(?:يرادفه|يرادفها|مرادفه|مرادفها)(?: أيضا)?(?: في اللغة| من الفصيح| الفصيح)?')]
TIES = [(k, re.compile(BEG + v(p) + END)) for k, p in TIES]; AND = re.compile(r'\s*(?:,|،|أو)\s*(?:و|أو )?' + H)
TONGUES = {'تركي': 'التركية', 'فارسي': 'الفارسية', 'يوناني': 'اليونانية', 'رومي': 'الرومية', 'إيطالي': 'الإيطالية', 'ايطالي': 'الإيطالية', 'تلياني': 'الإيطالية', 'طلياني': 'الإيطالية', 'فرنسي': 'الفرنسية', 'فرنساوي': 'الفرنسية', 'إفرنجي': 'الإفرنجية', 'افرنجي': 'الإفرنجية', 'أفرنجي': 'الإفرنجية', 'إفرنكي': 'الإفرنجية', 'أفرنكي': 'الإفرنجية', 'افرنكي': 'الإفرنجية', 'إنجليزي': 'الإنجليزية', 'انجليزي': 'الإنجليزية', 'إنكليزي': 'الإنجليزية', 'انكليزي': 'الإنجليزية', 'قبطي': 'القبطية', 'عبري': 'العبرية', 'عبراني': 'العبرية', 'سرياني': 'السريانية', 'هندي': 'الهندية', 'لاتيني': 'اللاتينية', 'لاطيني': 'اللاتينية', 'إسباني': 'الإسبانية', 'اسباني': 'الإسبانية', 'ألماني': 'الألمانية', 'روسي': 'الروسية', 'أرمني': 'الأرمنية', 'حبشي': 'الحبشية', 'بربري': 'البربرية', 'نوبي': 'النوبية'}
ANY = '(' + '|'.join(v(k) for k in sorted(TONGUES, key=len, reverse=True)) + ')' + H + '(?:ة)?' + H
FROM = re.compile(BEG + v('(?:(?:و|ف)?(?:أصله|أصلها|أصل الكلمة|أصل اللفظ|هي|هو|كلمة|لفظة|لفظ|اللفظ|واللفظ|معرب|معربة|محرفة|محرف|مأخوذ|مأخوذة|أخذوه|أخذوها|دخيل|دخيلة|لعلها|لعله|أنها|أنه|إنها|إنه)(?: من| عن)?(?: كلمة| لفظة| لفظ| اللغة)?|من|عن|أو) (?:ال)?') + ANY + END)
AFTER = re.compile(r'(?:^|[,،.:-])\s*(?:و|ف)?' + H + ANY + END + r'(?=\s*(?:[.,،:(-]|$|معناه|معناها|ومعناه|ومعناها|معرب|بمعنى|أصلها|أصله|يرادف|من |مركبة|الأصل))')
OF = re.compile(BEG + v('(?:و|ف)?(?:من|عن|أصله|أصلها)') + r' [(«]?(?!ال)(' + W + '(?: ' + W + r')?)[)»]? ?ال' + ANY + END); ITS = re.compile(BEG + v('(?:و)?') + '(' + '|'.join(v(k) for k in ('تركيته', 'تركيتها', 'فارسيته', 'فارسيتها')) + ')' + r'\s*:\s*(' + W + ')')
PLAIN = re.compile('(?:و|أو|ف)?(?:أو|في|لأن|عرب|أخذ|أخذت|حرف|تقال|يقال|يقول|تستعمل|يستعمل|تطلق|يطلق|بعض|أصل|صار|صوابه|لعل|معنا|بمعنى|أي|يراد|هي|هو|عند|دخلت|نسبة|الأصل|من|مركبة|يرادف|بال|له|لها|قد|العرب|العامة)'); AMISS = re.compile('ليس|ليست|غلط|خطأ|وهم')
GONE = re.compile('(?:بطل|بطلت|درس|درست|اندرس|اندرست|أميت|أميتت|عدم|انقطع|انقطعت)(?: [\u0621-\u064a]+){0,2} الآن|الآن (?:بطل|بطلت|درس|درست)|(?:بطل|ترك|أميت) استعماله'); NEARLY = re.compile('(?:كاد|كادت|أوشك|أوشكت)(?: [\u0621-\u064a]+){0,3} (?:تبطل|يبطل|تندرس|يندرس|تدرس|يدرس|درس|أميت|أميتت|بطل|بطلت)|(?:أميتت|أميت|بطل|بطلت|درس|درست)(?: الآن)? أو كاد')
SEE = re.compile(r'(?:انظر|راجع|راجعه في|راجعها في|ذكر في|ذكرت في|انظره في|انظرها في|ذكرناه في|ذكرناها في|ذكر هذا في)\s*\(([\u0621-\u0652 ]+)\)')
NOT = {letters(x) for x in 'بالكسر بالفتح بالضم الكسر الفتح الضم ضم فتح كسر أوله تخفيفه تشديده بالتشديد بالتخفيف بالهمز عربي عربية العربية تركي تركية كلمة لفظ لفظة ذلك هذا هذه هو هي من في ما عن على له لها أن أنه أنها لا لم غير كما قولهم قول عندهم العامة أهل الفصيح اللغة أصل بالميم بالباء بالسين بالصاد بالقاف بالهاء أيضا عند اسم جمع شيء قد كان لعله لعلها بعض عنه عنها منه منها همزة ألف باء تاء ثاء جيم حاء خاء دال ذال راء زاي سين شين صاد ضاد طاء ظاء عين غين فاء قاف كاف لام ميم نون هاء واو ياء لغة معروف معروفة مشهور فصيح فصيحة كسره كسرها فتحه فتحها ضمه ضمها وجود معنى أعجمي أعجمية'.split()} | {letters(k + e) for k in 'تركي فارسي يوناني رومي إيطالي تلياني فرنسي إفرنجي إفرنكي إنجليزي قبطي هندي عبري سرياني لاتيني'.split() for e in ('', 'ة')}
plain = lambda w: re.sub('^(?:و' + H + ')?(?:ال|ٱل)' + H, '', w)
def another(head, p):                                    # a paragraph that opens with a word of its own, unlike the head: an entry that the print runs on into this one
    m = re.match('(?:و' + H + ')?(' + W + r')\s*:', p); return bool(m) and len(set(letters(plain(m[1]))) & set(letters(plain(head))) - set('اوية')) < 2
MEANS = re.compile('(?:(' + W + '(?: ' + W + r'){0,3})\s*[:,]\s*)?(?:' + v('أي') + '|' + v('بمعنى') + '|' + v('يعني') + '|(' + v('هو') + '|' + v('هي') + '))(?![\u0621-\u0652])\\s*:?')
LONG = set('اوىيءأإآؤئ')
def stands(root, head):
    """Is the root really in the word: its letters in their order, and round them only what a form of a word adds. «باشا» is not of بشش, nor «فرمان» of رمن"""
    w = re.sub('^(.[\u064b-\u0650]?)\u0651', r'\1', plain(head.split(' ')[0].strip(',،'))); w = [(c, '\u0651' in m) for c, m in re.findall('([\u0621-\u064a])([\u064b-\u0652\u0670]*)', w)]; r = list(root)
    def go(i, j, begun):                                 # i in the word, j in the root
        if j == len(r): return all(c in 'اةىيوهنتء' for c, _ in w[i:])
        if i < len(w):
            c, twice = w[i]
            if c == r[j] or c in LONG and r[j] in LONG:
                if go(i + 1, j + 1, True) or twice and j + 1 < len(r) and r[j + 1] == r[j] and go(i + 1, j + 2, True): return True
                if j + 2 == len(r) and r[j] == r[j + 1] and all(x in 'ةه' for x, _ in w[i + 1:]) and begun and i < 3 and w[i - 1][0] == r[j - 1]: return True      # «بق», «خف»: written with no shadda
            if c in ('اوينتء' if begun else 'اتمينسأإء') and go(i + 1, j, begun): return True
        return r[j] in LONG and j == 0 and w[-1][0] in 'ةه' and go(i, 1, begun)                                                # صفة of وصف
    b = ''.join(c for c, _ in w); return go(0, 0, False) or len(r) == 3 and r[1] == r[2] and r[0] + r[1] + r[0] + r[1] in b      # خشخش stands with خشش
def cards(rows, known, roots, rootless=frozenset()):
    """known(word) -> (the word as it opens a page, its roots), or None: a word that the books have. roots: every root that the books have. rootless: the letters of words that the site's list of words has with no root"""
    heads, out = {}, []
    one_, all_ = {}, [x for x in rows if x[1] == BOOK and int(x[3] or 1) >= FIRST]
    for x in all_: one_.setdefault((x[2], x[3], x[4], x[6][0] if x[6] else ''), (x, []))[1].append(x[0])
    rows = [x for x, _ in one_.values()]; under = {id(x): l for x, l in one_.values()}
    for x in rows: heads.setdefault(letters(plain(x[2])), x[2])
    for row in rows:
        _, _, head, vol, page, _, ps = row; say, rest = split(ps); text = ' ¶ '.join(itertools.takewhile(lambda p: p is say[0] or not another(head, p), say)); ties, tongues, seen = [], [], set()
        head = re.sub('^و' + H + '(?=ال)', '', re.sub(r'(?:\s+[0-9٠-٩]+)?\s*[:؛،]?$', '', tidy(head).strip()))
        def unsure(a, b):                       # said with «لعل» or its like, in the same clause or the one before it, or right after
            left = re.split('[.؛¶]', text[:b])[-1]; return bool(DOUBT.search(bare(','.join(left.split(',')[-2:]) + ' ' + re.split('[.,،؛¶]', text[b:])[0][:60])))
        for how, cue in TIES:
            for m in cue.finditer(text):
                at = m.end(); n = 0
                while (w := few.match(text, at)) and n < 5:          # a word, or up to three that are one thing (أبو الحصين), and nothing longer: that is the book's talk
                    x = re.sub(r'\s+', ' ', w[1].strip()); k = letters(plain(x)); first = letters(x.split(' ')[0])
                    if first in NOT or letters(plain(x)) in NOT or len(k) < 2 or re.match('بال|بفتح|بكسر|بضم|لل|ال?[ء-ي]$|أن|أي |من |محرف|هنا ', bare(x)) or how == 'k' and not x.startswith('ال'): break
                    if k == letters(plain(head)) and (how != 'r' or bare(x) == x or x == head): break          # the same letters are told only as the right vowels of the word
                    has = known(x) if ' ' not in x else None
                    if n and not has: break                             # «المنار أو المنارة قالوا»: after the first, only a word that the books have
                    if k not in seen: seen.add(k); ties.append([how, has[0] if has else x, int(bool(has)), int(unsure(m.start(), w.end()))])
                    n += 1; a = AND.match(text, w.end())
                    if not a or how in 'rfo': break
                    at = a.end()
        m = MEANS.match(text)                                 # «طَلّ من الشباك: أي أطلّ», «هو القزم»: one word of the books is what it means
        if m and not (m[1] and another(head, m[1] + ':')):
            at = m.end()
            while w := one.match(text, at):
                x = w[1]; k = letters(plain(x)); has = known(x)
                if not STOP.match(text, w.end()) or k in NOT or len(k) < 2 or k == letters(plain(head)) or not has or m[2] and not x.startswith('ال'): break
                if k not in seen: seen.add(k); ties.append(['m', has[0], 1, int(unsure(0, w.end()))])
                a = AND.match(text, w.end())
                if not a: break
                at = a.end()
        def tongue(t, x, a, b):
            had = next((o for o in tongues if o[0] == t), None); x = '' if x and (PLAIN.match(bare(x)) or letters(x.split(' ')[0]) in NOT) else x
            if AMISS.search(bare(re.split('[.,،؛¶]', text[:a])[-1])): return
            if had: had[1] = had[1] or x
            else: tongues.append([t, x, int(unsure(a, b))])
        for m in OF.finditer(text): tongue(TONGUES[bare(m[2])], m[1], m.start(), m.end())
        for m in ITS.finditer(text): tongue('التركية' if bare(m[1])[0] == 'ت' else 'الفارسية', m[2], m.start(), m.end())
        for cue in (FROM, AFTER):
            for m in cue.finditer(text):
                if bare(m[0]).strip(' ,').startswith('أو ') and not tongues: continue          # «تركية أو فارسية»
                w = None if re.match(r'\s*[,،.]', text[m.end():]) else few.match(text, m.end()); tongue(TONGUES[bare(m[1])], w[1] if w else '', m.start(), m.end())
        # the root: of the word that the book gives as the right one, and without that, the one that its letters give. A word of another tongue has none
        r, how = '', ''
        for k in 'rfok':
            for t in ties:
                if t[0] == k and t[2] and not r: l = known(t[1]); r, how = (l[1][0], 'b') if l and len(l[1]) == 1 else ('', '')
        if not r and letters(plain(head)) not in rootless and (own := ' '.join(dict.fromkeys(x for x in under[id(row)] if x in roots and stands(x, head)))) and not any(not t[2] for t in tongues): r, how = own, 'l'
        see = SEE.search(bare((text + ' ' + ' '.join(rest))[:400])); see = heads.get(letters(plain(see[1].strip()))) if see else ''; b = bare(text)
        out.append([head, vol, page, r, how, ties, tongues, '' if not see or letters(plain(see)) == letters(plain(head)) else see, 2 if NEARLY.search(b) else 1 if GONE.search(b) else 0, say, rest])
    return out
def names(head):
    """The letters by which a word is asked for. «شَكُوش أو شاكوش» is two words, and «أبو الرُّكَب» goes by both of its own and by the second"""
    out = []
    for t in re.split(r'\s*[,،]\s*|\s+أو\s+|\s*-\s*', head):
        l = [letters(plain(x)) for x in re.findall(W, t)]
        if l and not out or l and len(l) == 1: out += [''.join(letters(x) for x in re.findall(W, t))] + ([l[1]] if len(l) > 1 and l[0] in ('ابو', 'ام', 'ابن', 'بنت') else [l[0]])
    return [x for x in dict.fromkeys(out) if len(x) > 1]
