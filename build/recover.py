"""The passages of the books that the first cut (build/split.py) left out: whole chapters on words of four letters and more, chapters on small words, entries whose chapter it did not understand.
usage: recover.py BLOCKS SITE OUT.jsonl [LEFT.tsv]
BLOCKS: what importers/shamela4.py makes of Shamela's export. SITE: page/data as it is built now (s/ and w/). OUT: the entries, in the form of added.jsonl (build/roots.py): [root, book number, heading, volume, page, 1, [paragraphs]]. They are put behind added.jsonl, so that every place that is known already stays where it is.
LEFT: what was given no root, with why and how many letters. Prefaces and closing essays of a book are not entries, and stay out.
Nothing is made up: a passage goes under the root that is printed over it, or the one under which the other books have its word, or, when it goes on from the passage before it, under that one's.
"""
import glob, json, os, re, sys
from collections import Counter, defaultdict
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import mend as M
from ar import DIA, NAMES, PIN, dediac, key, letters
src, site, out = sys.argv[1:4]; left = open(sys.argv[4], 'w', encoding='utf-8') if len(sys.argv) > 4 else None
BOOKS = json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/books.json', encoding='utf-8')); load = lambda f: json.load(open(f, encoding='utf-8'))
L, K = 'ء-ي', 14; let = lambda s: re.sub(f'[^{L}]|ـ', '', s); PG = re.compile(r'⟦(\d+):(\d+)⟧'); FOLD = str.maketrans('أإآٱىؤئ', 'ءءءايءء'); fold = lambda s: letters(s).replace('ى', 'ي')
# where the dictionary of a book begins and ends (volume, page): before it is the preface, after it an essay on grammar or the lists of the editor
BODY = {'ayn': ((1, 60), (9, 0)), 'tahdhib': ((1, 51), (15, 476)), 'muhkam': ((1, 52), (99, 0)), 'lisan': ((1, 23), (99, 0)), 'taj': ((1, 127), (99, 0)), 'mufradat': ((1, 55), (1, 895)), 'maqayis': ((1, 8), (99, 0)), 'misbah': ((1, 1), (2, 685)), 'mukhtar': ((1, 12), (99, 0)), 'nihaya': ((1, 13), (99, 0)), 'qamus': ((1, 34), (1, 1362)), 'asas': ((1, 15), (99, 0)), 'sihah': ((1, 34), (99, 0))}
flat = lambda w: fold(w).replace('ء', 'ا')
STOP = {flat(w) for w in 'المعنى معنى اخر آخر ومع قد ثم تم هذا ئها اصله كلاهما هذه هاتان تلك كقولك معناها المراة المرء انشدني حسبنا وحسبنا الطبعة اهملت كلاهما كلهم تطلب نضرب تعالى افع ينجلب فعل وفعل يفعل فاعل مفعول الله والله مع انشده وانشده فيقول ويقول ارادوا اي وكان كان قال وقال قالوا قلت وقلت يقال ويقال وقيل قيل انشد وانشد ومنه منه وفي فيه وفيه اي يعني وقوله قوله تقول يقول ويقول وتقول فقال وروي روي ومن من والاصل وهو هو وهي هي قالت باب فصل حرف كتاب والجمع الجمع وكذلك ومثله مثله وجمعه ويروى يروى والمعنى معناه ومعناه وقالوا الحديث وقرئ فيقال فاما واما اما احدها احدهما والثاني الثاني الاول والاول الثالث والثالث الرابع والرابع الخامس قولهم وقولهم مقلوبه اراد واراد احدها احدهم احداهما وجمعها ومنها فمنها فمنه ومنهم ومنهن وكانها وكانه الاصمعي الليث التهذيب الازهري الجوهري الفراء الكسايي المازني ابواب باب سمعت رجل رايت جاء تفسير تصغير مضافين نحو ونحو الاخر والاخر ابو ابن واصله تقدير تقديره مثل وانما انما فان وان كما وكما'.split()}
# ---- what stands on the site
ents, R, heads = defaultdict(list), set(), defaultdict(Counter)
for f in sorted(glob.glob(site + '/s/e-[0-9]*.json')):
    for e in load(f): ents[e[1]].append(e); R.add(e[0]); heads[fold(e[2])][e[0]] += 1
words = defaultdict(Counter)
for f in glob.glob(site + '/w/*.json'):
    for k, l in load(f).items():
        if isinstance(l, list):
            for w in l:
                if isinstance(w, list) and w[1]: [words[fold(w[0])].update({r: 1 + bin(int(re.match('[0-9a-f]*', w[2])[0] or '0', 16)).count('1')}) for r in w[1].split(' ') if r in R]


def fits(r, s, n=220):
    """the text uses the letters of the root"""
    c = [x for x in r if x not in 'ءوياى']; c = c[:-1] if len(c) > 1 and c[-1] == c[-2] else c
    for w in re.findall(f'[{L}]+', dediac(s)[:n]):
        i = 0
        for x in letters(w): i += i < len(c) and x == c[i]
        if i == len(c): return True
    return False


def bare(w): return re.sub(r'^[وف]?ال(?=..)', '', fold(w))


def small(w, text):
    """a word of two to four letters: what the other books stand it under"""
    f = fold(w)
    if flat(w) in STOP or len(f) > 4: return None
    c = Counter({r: n for r, n in (heads.get(f) or {}).items() if n > 1})
    if c: return c.most_common()[0][0], 'head'
    if len(f) == 2 and f[1] in 'وي' and f[0] + 'وي' in R and fits(f[0] + 'وي', text): return f[0] + 'وي', 'head'
    c = Counter({r: n for r, n in (words.get(f) or {}).items() if n > 2}) if len(f) > 2 else None
    return (c.most_common()[0][0], 'word') if c else None


def skeleton(w):
    """the letters of a long word without its long vowels: خشارم, خشرم"""
    w = re.sub('ه$', '', bare(w)) if len(bare(w)) > 4 else bare(w); w = re.sub('(ان|اء|ي|ا|يه)$', '', w) if len(w) > 5 else w
    w = re.sub('ته$', '', w) if len(w) > 5 else w; w = w[1:] if w[0] == 'و' and len(w) > 4 else w; s = w[:1] + re.sub('[اوي]', '', w[1:])
    if s[0] == 'ا': return s[1:] if len(s) > 4 else 'ء' + s[1:]                 # ازرأم is of زرأم
    return s[1:] if len(s) > 4 and s[0] == 'م' or len(s) == 4 and s[0] == 'ء' and s[1:] in R else s                 # مجلخذ is of جلخذ, and أرنب of رنب


def n_new(w, book):
    """a root that no other book has is believed only where it is printed as a root: without harakat, and not as a verb or after a particle"""
    return book in ('mujmal', 'maqayis', 'muhkam') and not re.match('و(?!ال)', fold(w)) or not DIA.search(w) and not re.match('[وفلينتا]', fold(w)) and not fold(w).endswith('ت')


def root_of(w, text, big, printed, book=''):
    """(root, how), or None. printed: the book prints the root itself, and not a word of it"""
    b = bare(w)
    if printed is True and book not in ('mujmal', 'maqayis', 'mukhtar', 'qamus', 'muhkam') and re.match('و?ال...', fold(w)): return None      # these print the root, and never with an article
    if flat(w) in STOP or flat(b) in STOP or flat(re.sub('^[وف]', '', fold(w))) in STOP or len(b) < 2: return None
    k = key(w if not re.match('و?ال...', fold(w)) else b, R)
    if printed and len(k) > 2 and k in R and fits(k, text): return k, 'printed'
    if len(fold(w)) < 4 and not big and (c := Counter({r: n for r, n in (heads.get(fold(w)) or {}).items() if n > 1})): return c.most_common()[0][0], 'head'
    for q, how in ((fold(w), 'word'), (b, 'word'), (re.sub('^و', '', b), 'word')):
        c = Counter({r: n for r, n in (words.get(q) or {}).items() if not big or len(r) > 3}) or (Counter({r: n for r, n in (words.get(q) or {}).items() if n > (2 if len(b) > 4 else 3)}) if len(b) > 3 else None)
        if c:
            l = c.most_common(); return (l[0][0], how if len(l) == 1 or l[0][1] > l[1][1] else 'either')
    if len(b) < 5 and (not big or len(b) < 4):
        c = Counter({r: n for r, n in (heads.get(b) or heads.get(fold(w)) or {}).items() if n > 1 or len(b) > 2})
        if c: return c.most_common()[0][0], 'head'
        if len(b) == 2 and b[1] in 'وي' and b[0] + 'وي' in R and fits(b[0] + 'وي', text): return b[0] + 'وي', 'head'
    s = skeleton(w)
    if (len(s) > 3 or s in R and len(b) > 4 and big) and s in R and fits(s, text): return s, 'letters'
    if big and len(s) > 3:                                     # one letter of five or more is added: جحنفل stands under جحفل
        m = [s[:i] + s[i + 1:] for i in range(1, len(s)) if s[i] in 'نمتهسل' and len(s) > 4 and s[:i] + s[i + 1:] in R]
        if len(set(m)) == 1: return m[0], 'letters'
        t = re.sub('ي$', '', s) if len(s) > 4 else s; m = [t] if t in R else [t[:i] + t[i + 1:] for i in range(1, len(t)) if t[i] == 'ن' and len(t) > 4 - (t != s) and t[:i] + t[i + 1:] in R]      # سبنتى stands under سبت, and هبرزي under هبرز
        if len(set(m)) == 1 and len(m[0]) > 2: return m[0], 'letters'
        # a root that no other book has: only when no root of the books has the letters of the word
        if len(t) in (4, 5) and t[0] not in 'اء' and t[-1] not in 'اه' and n_new(w, book): return t, 'new'
    return None


LINE = re.compile(rf'^\W*(?:(?:[{L}]{{1,2}}\s+){{1,5}}[{L}]{{1,2}}(?=\W|$)\W*)+(?:\(?(?:مستعمل|مهمل|[اأ]همل|استعمل)[^:]*)?\W*$|^\W*(?:[اأ]هملت?|استعمل\w*)\s+(?:\S+\s+){{0,2}}(?:وجوهها|وجوهه|وجهها)[^.]{{0,90}}\W*$|^\W*(?:[{L}]{{1,2}}\s+){{1,3}}\W*واي\S*\W*$|^\W*(?:وقد )?(?:[اأ]همل|استعمل|مستعمل|مهمل)\S*(?:\s+\S+){{0,4}}\W*$|^\W*(?:\(?[{L}]{{3,4}}\)?\s*[،,]\s*){{1,8}}\(?[{L}]{{3,4}}\)?\W*$|^\W*(?:[{L}]{{2,5}}\W+){{1,12}}\(?(?:مستعمل|مهمل)\S*(?:\s+\S+){{0,3}}\W*$')
strong = lambda r: frozenset(x for x in r if x not in 'ءوياى'); by_letters = defaultdict(list)
for q in sorted(R): by_letters[strong(q)].append(q)


def chapter(chap, text):
    """the root, among those that have the letters of the chapter, of which the text speaks"""
    l = [(r, next((k for k, w in enumerate(re.findall(f'[{L}]+', text[:400])) if fits(r, w) and len(letters(w)) < len(r) + 5), 99)) for s in chap for r in by_letters.get(s, ()) if len(r) < 4]
    l = sorted((x for x in l if x[1] < 99), key=lambda x: x[1]); return (l[0][0], 'chapter') if l and (len(l) == 1 or l[0][1] < l[1][1]) else None


def spoken_of(chap, text):
    """where several roots have the letters of the chapter: the one of most of the words of the passage, when it has at least twice as many as the next"""
    own = {r for s in chap for r in by_letters.get(s, ()) if len(r) < 4}; c = Counter(); first = ''
    for w in re.findall(f'[{L}]{{2,}}', text)[:120]:
        l = {q: k for z in {fold(w), bare(w), re.sub('^[وف]', '', fold(w))} for q, k in (words.get(z) or {}).items() if q in own}
        if l: c[max(l, key=l.get)] += 1; first = first or max(l, key=l.get)
    l = c.most_common(); return (l[0][0], 'spoken of') if l and l[0][1] > 2 and l[0][0] == first and (len(l) == 1 or l[0][1] >= 2 * l[1][1]) else None


def several(t, raw):
    """the words of a heading that prints more than one: جود جيد أجد: , عدا (عندأوة) : , عزو، ع ز ي: . They have the same letters but the weak ones"""
    m = re.match(rf'^[\W\d]{{0,6}}((?:[{L}]+[\s،()]*){{2,8}}):\s*(?=\S)', t)
    if not m or DIA.search(raw[:raw.find(':')]): return None
    l = [''.join(w.split()) for w in re.findall(rf'(?:(?<![{L}])[{L}](?:\s+|(?![{L}]))){{2,5}}|[{L}]{{2,7}}', m[1])]; k = [strong(letters(w)) for w in l]
    return l if len(l) > 1 and len(l) < 6 and frozenset.intersection(*k) and len(frozenset.union(*k)) < len(min(k, key=len)) + 2 and not any(flat(w) in STOP for w in l) else None


def listed(t):
    """a line that names the roots of a chapter, and says nothing of them: سها، هسا، وهس، هاس، (يهيس ويهوس) ."""
    q = re.sub('مستعمل\\w*|مهمل\\w*', '', t); l = re.findall(f'[{L}]{{2,}}', q); k = [strong(letters(re.sub('^و(?=....)', '', w))) for w in l]
    return k if len(l) > 1 and len(t) < 160 and max(map(len, l)) < 8 and (len(l) > 2 or '،' in t) and all(k) and len(frozenset.union(*k)) < 4 and sum(x == max(k, key=k.count) for x in k) * 3 >= 2 * len(k) else None


def one(i):
    book = BOOKS[i]; res, rest = [], []; n = book['id']; bl = [json.loads(l) for l in open(f'{src}/{n}.jsonl', encoding='utf-8')]; lo, hi = BODY.get(n, ((0, 0), (99, 0)))
    same = lambda s: re.sub('صلىاللهعليهوسلم|عليهالصلاةوالسلام|عليهالسلام', '', re.sub('اللها+', 'الله', s)) if n == 'taj' else s
    page, grams, own = defaultdict(str), {}, defaultdict(list)          # the letters on each page, and which root each run of letters stands under
    def put(t, r, v, p):
        for q in range(0, len(t) - K + 1): grams.setdefault(hash(t[q:q + K]), []).append((r, v, p))
    for e in ents[i]:
        v, p = e[3], e[4]; own[v, p].append(e[0]); 
        for par in e[6]:
            parts = PG.split(par); page[v, p] += same(let(parts[0])) + '|'; put(same(let(parts[0])), e[0], v, p)
            for j in range(1, len(parts), 3): v, p = int(parts[j]), int(parts[j + 1]); page[v, p] += same(let(parts[j + 2])) + '|'; put(same(let(parts[j + 2])), e[0], v, p)
    def stands(x):
        """the root under which a block stands on the site: '' when it stands nowhere, None when it is too short to say"""
        t = same(let(dediac(PG.sub('', x['raw']))))
        if len(t) >= K + 4:
            q = [next((g[0] for g in grams.get(hash(t[a:a + K]), ()) if g[1] == x['v'] and abs(g[2] - x['p']) < 3), '') for a in range(0, len(t) - K + 1, max(1, (len(t) - K) // 6))]; c = Counter(r for r in q if r)
            return c.most_common()[0][0] if sum(c.values()) * 2 >= len(q) else ''
        if len(t) < 3: return None
        near = page[x['v'], x['p']] + page[x['v'], x['p'] + 1] + page[x['v'], x['p'] - 1]; u = let(re.sub(rf'^[^{L}]*[{L}]+\s*[^{L}]*:', '', x['t'])); return None if t in near or len(u) > 2 and u in near else ''
    under = defaultdict(str)
    for e in ents[i]: under[e[0]] += same(let(e[2]) + '|' + '|'.join(let(PG.sub('', q)) for q in e[6])) + '|'
    for x in bl: x['raw'] = PIN.sub('', x['t']); x['t'] = dediac(x['raw']); x['at'] = None
    cut = []                                                      # القاموس: a heading that stands at the end of a paragraph
    for x in bl:
        m = n == 'qamus' and x['k'] == 'p' and re.search(r'\*\s*(فصل|باب)\s[^*]{2,40}$', x['t']); cut.append(x)
        if m: cut.append({**x, 'k': 'h', 't': m[0].lstrip('* '), 'raw': ''})
    bl = cut; cur = last = None; big = quad = False; chap = set(); first = final = ''; miss = 0; over = None; made = []; c = Counter()
    for j, x in enumerate(bl):
        here = (x['v'], x['p']); t = x['t']; inside = lo <= here < hi; s = stands(x) if x['raw'] else None
        if s == '' and last and x['k'] == 'p' and (same(let(t)) in under[last] or let(re.sub(rf'^[^{L}]*[{L}]+\s*[^{L}]*:', '', t)) in under[last]): s = last
        if x['k'] == 'h':
            full = re.sub(r'\s+', ' ', t); quad = bool(re.search('رباعي|خماسي|زاد على ثلاث|[اأ]كثر من ثلاث', full))
            if re.search('رباعي|خماسي|زاد على ثلاث|[اأ]كثر من ثلاث', full): big = True
            elif re.search('الثلاثي|الثنائي|ثنائي|ثلاثي|اللفيف|المضاعف|يثلثهما|كتاب|حرف ال', full) or (n not in ('ayn', 'tahdhib', 'muhkam') and re.match(r'\W*باب', full)): big = False
            m = re.match(rf'^\W*(?:مقلوب\S*\W*)?((?:[{L}]\s?){{2,7}})\W*$', t) or re.search(rf'[(\[]((?:[{L}]\s?){{2,7}})[)\]]', t); spaced = re.search(rf'(?<![{L}])((?:[{L}]{{1,2}}\s+){{1,4}}[{L}]{{1,2}})(?:\s*(?:-|،|مستعم|$))', t)
            nm = [NAMES.get(w[1:] if w.startswith('وال') else w) for w in re.findall(rf'و?ال[{L}]+', t)]; nm = [w for w in nm if w]
            if nm: chap = {strong(nm)}
            if n == 'qamus' and 'اللين' in full: first = final = ''
            elif n == 'qamus' and nm: first, final = (nm[0] if 'فصل' in full else '', final if 'فصل' in full else nm[0])
            w = (m and m[1]) or (spaced and spaced[1]) or ' '.join(nm[:4]); over = (w.strip(), full) if w and not re.match(r'\W*(فصل|باب) ?ال', full) and not (m and m[1].strip() in ('باب', 'كتاب') and '(' not in t and '[' not in t) else (None, full)
            if n == 'maqayis' or n == 'muhkam' or n == 'ayn':
                e = re.match(rf'^\W*(?:باب|مقلوب|[{L}])', full)
            cur = None; last = None
            if s != '' or len(let(t)) < 60: continue
            s = ''                                              # the tag of the heading took in the passage
        if x['k'] == 'p' and LINE.match(t) and len(t) < 200:
            l = [''.join(g.split()) for g in re.findall(rf'(?<![{L}])(?:[{L}]{{1,2}}\s+){{1,4}}[{L}]{{1,2}}(?![{L}])', t)]; l = l or [g for g in re.findall(rf'(?<![{L}])[{L}]{{3,4}}(?![{L}])', t) if g in R]; chap = {strong(letters(g)) for g in l} or chap
            if s == '': c['a line of letters'] += len(let(t)); cur = last = None
            continue
        if s == '' and x['k'] == 'p' and n in ('tahdhib', 'ayn', 'muhkam') and (l := listed(t)):
            chap = set(l); c['a line of letters'] += len(let(t)); cur = last = None; continue
        if s: cur = None; last = s; over = None if s else over; continue
        if s is None:
            if cur: cur[6].append(x)
            continue
        if not inside or x['k'] == 'h' and not over: continue
        if n == 'tahdhib' and len(t) < 90 and re.match(r'^\W*(باب|كتاب|[اأ]بواب|حرف)\s+(ال|حرف)', t): cur = last = None; c['a heading'] += len(let(t)); continue      # printed as a paragraph
        c['lost'] += len(let(t)); got = m = None; text = t + ' ' + (bl[j + 1]['t'] if j + 1 < len(bl) else '')
        m = re.match(rf'^[\W\d]{{0,6}}([{L}]{{2,8}})(?:\s*،\s*[{L}]{{2,8}}|\s+و\s*[{L}]{{2,8}})?[\])]*\s*(?:[«(]\d*[»)])?\s*:\s*(?=\S)', t) if n in ('ayn', 'tahdhib', 'mujmal', 'lisan', 'taj', 'maqayis') or big else None
        if m and n == 'lisan' and DIA.search(x['raw'][:x['raw'].find(':')]) and len(letters(m[1])) < 4: m = None
        if m: got = root_of(m[1], text, big or len(bare(m[1])) > 4, True, n)
        if not got and n in ('tahdhib', 'ayn', 'muhkam') and (l := several(t, x['raw'])):
            for w in l:
                k = key(w, R); got = (k, 'printed') if len(k) > 2 and k in R and fits(k, text) else small(w, text)
                if got and fits(got[0], text): m = [w, w]; break
                got = None
            got = got or spoken_of({strong(letters(l[0]))}, t + ' ' + ' '.join(y['t'] for y in bl[j + 1:j + 12] if y['k'] == 'p')); m = m or [l[0], l[0]]
        if not got and n == 'muhkam' and (q := re.match(rf'^\W*\[((?:[{L}]\s?){{2,6}})\]', t)):
            k = key(''.join(q[1].split()), R); got = (k, 'printed') if k in R and (len(k) < 3 or fits(k, t)) else None; m = [q[1].strip()] * 2
        if not got and n in ('tahdhib', 'ayn', 'muhkam') and (q := re.match(rf'^\W*(?:و?قال [^:]{{2,25}}:\s*)?((?:و?ال)?[{L}]{{2,6}})\W*:\s*\S', t)) and flat(q[1]) not in STOP:
            got = small(bare(q[1]), t); got = got if got and fits(got[0], t) else None; m = [q[1], q[1]]
        if n == 'qamus' and t.lstrip().startswith('•'):            # its chapters are of the last letter of the root, its sections of the first
            cur = None; tail = lambda q: not final or q[-1] == final or final in 'وي' and q[-1] in 'وي'; both = lambda q: tail(q) and (not first or q[0] == first)
            for ends in (both, tail) if final else ():                              # a section whose heading fell out: then the chapter alone
                for w in re.findall(f'[{L}]{{2,}}', t[:90])[:5 if ends is both else 1]:
                    l = Counter({q: k for z in (fold(w), bare(w), fold(w)[1:]) for q, k in (words.get(z) or {}).items() if ends(q)}); z = skeleton(w)
                    if not l and z in R and ends(z): l[z] = 1
                    if not l and ends is both and first and final not in 'وي ' and len(z) > 3 and ends(z): l[z] = 1
                    if l: m = [w, w]; got = l.most_common()[0][0], 'word'; break
                if got: break
            if not got and not final and (m := re.search(f'[{L}]{{2,}}', t)): got = root_of(m[0], text, False, False); m = [m[0], m[0]]
        if not got and big and (m := re.match(rf'^\W*(?:و?من ذلك|ومنه|و?(?:منه )?قولهم[^(]{{0,24}})?\s*\(([{L}]{{4,12}})', t)): got = root_of(m[1], text, True, False, n)
        if not got and big and (m := re.match(rf'^\W*(و?ال[{L}]{{4,10}})(?=\W)', t)):
            got = root_of(m[1], text, True, False, n)
            if got and got[1] == 'new' and not (quad or n in ('mujmal', 'maqayis')): got = None
        if not got and n == 'mukhtar' and (m := re.match(rf'^\W*\(([{L}]{{2,8}})\)', t)): got = root_of(m[1], text, False, False)
        if not got and not cur and over and n in ('lisan', 'misbah', 'mukhtar', 'mufradat', 'sihah', 'nihaya', 'tahdhib'):
            for w in re.findall(f'[{L}]{{2,5}}', re.sub(rf'و?ال[{L}]+', ' ', over[1])):
                got = small(w, text)
                if got: m = [w, w]; break
        if not got and not cur and over and over[0] and len(letters(over[0])) > 1:
            w = letters(over[0]); got = ((k := key(over[0], R)) in R and len(k) > 2 and fits(k, text) and (k, 'printed')) or (len(w) < 4 and ((r := (heads.get(fold(w)) or words.get(fold(w)))) and (r.most_common()[0][0], 'head'))) or root_of(w, text, big, False, n)
        if not got and not (cur and fits(cur[0], t, 400)) and len(let(t)) > 30:
            if big:                                                # a long word is rare, and the first one that the books know names the passage
                for w in re.findall(f'[{L}]{{5,}}', t[:300]):
                    l = {q: k for q, k in (words.get(fold(w)) or words.get(bare(w)) or {}).items()}
                    if l and all(len(q) > 3 for q in l): got = max(l, key=l.get), 'long word'; m = [w, w]; break
            elif not cur or len(chap) > 1: got = chapter(chap, t) or (not cur and n in ('tahdhib', 'muhkam') and min(map(len, chap), default=0) > 1 and not re.match(r'\W*(باب|حرف)|.*مستعملات', t) and spoken_of(chap, ' '.join(y['t'] for y in bl[j:j + 6] if y['k'] == 'p'))) or None; m = None
        if got and '...' in t and not re.match(rf'^\W*[{L}]+\W*:', t): got = m = None      # a line of verse names no passage
        miss = 0 if got or not cur or fits(cur[0], t, 400) else miss + (len(let(t)) > 20)
        if big and miss > 3: cur = last = None; miss = 0
        if got:
            if cur and cur[0] == got[0]: cur[6].append(x); c[cur[7]] += len(let(t)); continue
            cur = [got[0], i, m[1] if m and got[1] not in ('chapter', 'spoken of') else over[0] if over and over[0] and got[1] not in ('chapter', 'spoken of') else got[0], x['v'], x['p'], 1, [x], got[1]]; made.append(cur); c[got[1]] += len(let(t)); last = None; continue
        if n in ('ayn', 'tahdhib', 'mujmal') and re.match(rf'^\W*\(?[{L}]{{3,6}}\)?\W*:', t) and flat(re.search(f'[{L}]+', t)[0]) not in STOP and not got: cur = last = None
        if cur: cur[6].append(x); c[cur[7]] += len(let(t)); continue
        ahead = [t]
        for y in bl[j + 1:j + 7]:
            if y['k'] == 'h' or re.match(rf'^[\W\d]{{0,6}}[{L}]{{3,6}}\W*:', y['t']): break
            ahead.append(y['t'])
        if last and fits(last, ' '.join(ahead), 900): cur = [last, i, last, x['v'], x['p'], 1, [x], 'goes on']; made.append(cur); c['goes on'] += len(let(t)); continue
        c['no root'] += len(let(t)); rest.append([n, f"{x['v']}:{x['p']}", len(let(t)), over[1][:60] if over else '', t[:80].replace('\n', ' ')])
    for e in made:
        v, p, ps = e[3], e[4], []
        for x in e[6]:
            t = re.sub(r'\s?«\d+»|\s?\((?:\d{1,2}|\*)\)|</?span[^>]*>', '', x['raw']); t = re.sub(r'[{}﴿﴾!]', '', t) if n == 'taj' else t; t = re.sub(r'\*{2,}|(?:\* ){2,}\*?', '', t); t = re.sub(r'\s{2,}', ' ', t).strip().lstrip('•').strip(); t = M.mend(t, M.edits(t))      # what Shamela's copy damaged (build/mend.py)
            if (x['v'], x['p']) != (v, p): t = f"⟦{x['v']}:{x['p']}⟧ {t}"; v, p = x['v'], x['p']
            for a, b in PG.findall(t): v, p = int(a), int(b)
            if re.search(f'[{L}]', PG.sub('', t)): ps.append(t)
        while ps and len(let(PG.sub('', ps[-1]))) < 2: ps.pop()
        if ps and len(let(PG.sub('', ''.join(ps)))) > len(letters(e[2])) + 3: res.append([e[0], i, re.sub(r'\s+', ' ', e[2]).strip(), e[3], e[4], 1, ps, e[7]])
    print(f"{n:9} lost {c['lost']:>7}  " + '  '.join(f'{k} {v}' for k, v in c.most_common() if k != 'lost'), f' entries {len(made)}', flush=True); return res, rest, c


with Pool(4) as P: got = P.map(one, sorted(range(len(BOOKS)), key=lambda i: -len(ents[i])), 1)
res = sorted((e for g in got for e in g[0]), key=lambda e: e[1]); t = sum((g[2] for g in got), Counter())
if left: left.writelines('\t'.join(map(str, l)) + '\n' for g in got for l in g[1])
with open(out, 'w', encoding='utf-8') as f:
    for e in res: f.write(json.dumps(e[:7], ensure_ascii=False, separators=(',', ':')) + '\n')
json.dump([[*e[:5], e[7], e[6][0][:160], e[6][-1][-60:]] for e in res], open(out + '.how', 'w', encoding='utf-8'), ensure_ascii=False)
print('all', dict(t), len(res), 'entries', len({e[0] for e in res} - R), 'new roots')
