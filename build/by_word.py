"""Puts a book that is arranged by words, and not by roots, among the entries of the others: المنجد في اللغة goes by the parts of the body, then animals, birds, arms and the sky, and then by the first letters of the word as it is written.
Each word goes under its root, by rule at every build and from no list: the root under which the other books have that very word, in the most of them. A paragraph that goes on to a word of another root opens an entry there.
usage: by_word.py TEXT BOOKS_DIR [QURAN]        TEXT is changed in place, after build/roots.py. BOOKS_DIR/<id>.jsonl for each id of build/books.json that has the rule "word", as importers/shamela4.py writes them. A book with no file is left out. QURAN is the folder of the Quran's text, by which the numbers of its verses are checked
An entry says that its root was inferred (1), since the book prints none. Where no other book has the word, its root is read from the words around it; where nothing tells, the paragraphs stay with the word before them. Nothing is dropped, and the count of letters must agree.
The book takes its place among the others by the year its author died. So the numbers of the books are settled here: texts/roots.tsv and the steps before this one count them without it, and all later steps read them from index.json.
SHOW=file writes what each paragraph was given, to be read by eye"""
import glob, json, math, os, re, sys
from collections import Counter, defaultdict
from multiprocessing import get_context
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ar import NAMES, dediac, pin, pins
from fits import fits
J = lambda p: json.load(open(p, encoding='utf-8')); D = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
V = '\u064b-\u0652\u0670'; TOK = re.compile(f'[\u0621-\u063a\u0641-\u064a\u0671][\u0621-\u063a\u0641-\u064a\u0671{V}]*'); PAIR = re.compile(f'([\u0621-\u063a\u0641-\u064a\u0671])([{V}]*)'); PAGE = re.compile(r'⟦\d+:\d+⟧')
bare = lambda w: re.sub(f'[{V}]', '', w).replace('ٱ', 'ا'); VERSE = re.compile(r' \.\.\. ')
plain = lambda w: re.sub('ى$', 'ا', bare(w)).replace('آ', 'أا')
marks = lambda w: [(c, re.sub('[\u0652\u0670]', '', v)) for c, v in PAIR.findall(w)]
def forms(t):
    """the word itself, without what may be joined before it: [(letters, its harakat)], the whole first"""
    L = PAIR.findall(t); out = []; b = ''.join(c for c, _ in L)
    for m in {'', *(re.match(x, b)[0] for x in ('[وف]', '[وف]?[بك]?ال', '[وف]?لل', '[وفبكل]') if re.match(x, b))}:
        if len(b) - len(m) >= 2: l = L[len(m):]; l[0] = (l[0][0], l[0][1].replace('\u0651', '') if m.endswith('ل') else l[0][1]); out.append(''.join(c + v for c, v in l))
    return sorted(out, key=len, reverse=True)
def agree(x, y):
    """2: the harakat inside are the same as far as both are printed, and one at least is printed in both; 1: nothing speaks against it; 0: another word. A shadda is a letter; the ending is not looked at"""
    if len(x) != len(y): return 0
    both = 0; v, w = x[-1][1], y[-1][1]
    if v and w and ('\u0651' in v) != ('\u0651' in w): return 0                      # الأَلَفُّ is no ألف
    for (a, v), (b, w) in zip(x[:-1], y[:-1]):
        if ('\u0651' in v) != ('\u0651' in w) and v and w: return 0
        v, w = v.replace('\u0651', ''), w.replace('\u0651', '')
        if v and w:
            if v != w: return 0
            both += 1
    return 2 if both else 1
doubled = lambda w: re.sub(f'[ً-ِْٰ]', '', w).replace('ٱ', 'ا').replace('آ', 'أا')
def of(w, r):
    "can the word come from the root? Where no harakat are printed, two letters may be a doubled root"
    return max(fits(w, r), fits(w + 'ّ', r) if len(w) == 2 else 0)
EV = {}
def scan(a):
    f, need = a; out = defaultdict(lambda: defaultdict(int)); met = {}; can = {}
    for r, b, head, v, p, inf, paras in J(f):
        if b in OFF: continue
        for t in paras:
            ms = list(TOK.finditer(PAGE.sub('', t))); t_ = PAGE.sub('', t)
            for i, m in enumerate(ms):
                if m[0] not in met: met[m[0]] = [(plain(w), marks(w), doubled(w)) for w in forms(m[0]) if plain(w) in need]
                for k, x, z in met[m[0]]:
                    if (z, r) not in can: can[z, r] = of(z, r)
                    if not can[z, r]: continue
                    tells = i == 0 or t_[m.end():m.end() + 2].lstrip()[:1] in (':', ')') or i + 1 < len(ms) and t_[ms[i + 1].end():ms[i + 1].end() + 2].lstrip()[:1] == ':'
                    for n, y in need[k]:
                        g = agree(y, x)
                        if g: out[n][r, b] = max(out[n][r, b], g + 2 * tells)
    return {k: dict(v) for k, v in out.items()}
# what opens a sentence and is not the word that it tells of
LEAD = set('على الذي عند قول وقول واحد و ف ابن وابن ويقال يقال ويقل ويروى يروى ويقولون يقولون وتقول تقول وقولهم قولهم وقالوا قالوا وقال قال وقالت قالت وقيل قيل وكذلك كذلك وأما فأما أما وقد قد إذا وإذا هو وهو هي وهي هم وهما وهذا هذا وهذه هذه ومنه منه في وفي ما وما من ومن لا ولا رجل ورجل الرجل امرأة وامرأة المرأة فرس وفرس ناقة وناقة جمل بعير وبعير قوم وقوم القوم أيضا وأنشد أنشد وأنشدوا والجميع والجمع وجمعه وجمعها الواحد والواحد الواحدة واحدها وواحدها واحدته يعني أي الشاعر الراجز والعرب العرب تسمي ويسمى يسمى يدعى إنه إن وإن إنها إنما له لها لفلان فلان وفلان به بها عليه ثوب أرض وأرض ماء يوم ويوم عام شيء كل وكل بل لقيته'.split())
SPEAKS = re.compile(r'\W*(?:و|ف)?(?:قالت?|أنشدنا|أنشد|أنشدوا|أنشدني|يروى|أراد|يريد|يعني|أي|كذلك|الأصل|أصله)(?![ء-ي])'); OPENS = re.compile(r'(?:\[[^\]]*\]|:|قال)\W*$')     # "the poet says": what follows is his line. OPENS: a line of verse comes next
titles = []; AYA = re.compile(r'(﴿([^﴾]*)﴾[^\[﴿]{0,4}\[سور[ةه])([^\]]*)'); NUM = re.compile('[٠-٩]{2,}'); VERSES = {}
bones = lambda t: re.sub('[اأإآٱىيءؤئوـة]', '', re.sub(f'[^\u0621-\u064a\u0671]', '', t))
def quran(folder):
    "{number of a verse: the letters of every verse that has it}, without the letters that are written in two ways"
    for p in glob.glob(folder + '/*.json'):
        for i, t in enumerate(J(p), 1): VERSES.setdefault(i, []).append(bones(t))
def aya(t):
    """the number of a verse after its words: Shamela has most of those of المنجد back to front, ٦١ for ١٦. One is turned round only where the verse of that number has the words, and the verse of the number as it stands has not"""
    def one(m):
        q = bones(m[2]); has = lambda n: any(q in v for v in VERSES.get(int(n), ()))
        return m[1] + NUM.sub(lambda n: n[0][::-1] if len(q) > 3 and not has(n[0]) and has(n[0][::-1]) else n[0], m[3])
    return AYA.sub(one, t)
def read(path):
    """[page, the paragraph, the word of its heading or None, the letter of the chapter, volume, page where it ends], in the order of the book"""
    out, head, letter, on, title = [], None, None, False, False
    for l in open(path, encoding='utf-8'):
        b = json.loads(l); b['t'] = aya(b['t']); t = re.sub(r'\s*\[/?شع[^ ]*\s*\[?', '', b['t']); d = dediac(t)          # a tag for verse that Shamela left open
        m = b['k'] == 'h' and re.match(r'\W*(باب|فصل|حرف|أبواب)\s+(?:حرف\s+)?(\S+)', d)
        if m:
            letter = NAMES.get(m[2].strip(' :.()')); head = None; on = True; title = m[1] in ('باب', 'أبواب') and not letter; continue
        if not on: continue                                          # what the editors say before the book begins is theirs
        if title and b['k'] == 'p': titles.append(t); continue     # the title of a chapter goes on: of people, of wild beasts, of cattle
        title = False
        if b['k'] == 'h': head = (b['p'], t, b['v']) if head is None else (head[0], head[1] + ' ' + t, head[2]); continue
        if head: out.append([head[0], re.sub(r'\s+([:،.؛])', r'\1', head[1] + (' ' if t[:1] != ':' else '') + t), head[1], letter, b['v'], b['p']]); head = None
        else: out.append([b['p'], t, None, letter, b['v'], b['p']])
    return out
words = lambda t: TOK.findall(PAGE.sub('', t))
def first(t):
    """the words that a paragraph may be about: those before its first colon, and no more than seven"""
    a = re.split('[:؛.؟!]', re.sub(r'^(\W*(?:\S+ ){0,2}?[وف]?ي[ُ]?قال[ُ]?) ?:', r'\1', t), maxsplit=1)[0]; return [w for w in words(a)[:7] if bare(w) not in LEAD]
HAMZA = str.maketrans('أإآؤئٱىء', 'اااوياا'+'ا'); open_ = lambda w: plain(w).translate(HAMZA)[:1]
def own(w, letter):
    """the print without و and ال before it, when it begins with the letter of the chapter"""
    l = PAIR.findall(w); b = bare(w); out = []
    for m in {(re.match('[وف]?ال(?=..)', b) or [''])[0], '' if not re.match('[وف]?ال...', b) else None, 'و' if b[0] in 'وف' and not re.match('.ال...', b) else None} - {None}:
        if not m and re.match('[وف]?ال...', b): continue
        y = l[len(m):]
        if len(y) > 1 and (not letter or y[0][0].translate(HAMZA) == letter.translate(HAMZA)): out.append(''.join(c + (v.replace('\u0651', '') if i == 0 and m.endswith('ل') else v) for i, (c, v) in enumerate(y)))
    return sorted(out, key=len)
W = {1: .3, 2: 1, 3: 1, 4: 3}
def roots_of(y):
    """{root: how strongly} for one print: the books that have it under the root, and more where they tell of it there"""
    k = ''.join(c + v for c, v in marks(y)); sc = Counter()
    for (r, b), g in EV.get(k, {}).items(): sc[r] += (1 if of(doubled(y), r) > 1 else .35) * W[g]
    return sc
END = re.compile('(?<=..)(?:تها|تهم|ته|تني|نا|ها|هم|ه|ت|وا|ي|ا|تان|تين|ان|ين|ون|ات)$'); near = {}
def from_(w, r):
    """may this word, as it stands in a sentence, be one of the root"""
    if (w, r) not in near: near[w, r] = any(of(z, r) > 1 for y in forms(w) for z in {doubled(y), END.sub('', doubled(y))} if len(z) > 1)
    return near[w, r]
def guess(y, paras):
    """the root of a word that no other book has: the one that the letters allow and that most words of its paragraphs can be of"""
    d = {doubled(y), re.sub('(?<=...)(?:تان|ان|تين|ين)$', '', doubled(y))}; c = [r for r in ROOTS if any(of(z, r) > 1 for z in d)]
    return max(c, key=lambda r: (sum(from_(w, r) for w in {w for t in paras for w in words(t)}), ROOTS[r], r)) if c else None
def best(ys, paras):
    """the root of a word with its paragraphs: what the books say of it counts more the more of the paragraphs go on with that root"""
    c = Counter()
    for i, y in enumerate(ys):
        for r, n in roots_of(y).items(): c[r] = max(c[r], n * (.6 if i else 1))
    if not c: return None, 0
    top = max(c.values()); each = [words(t) for t in paras]
    def go(r):                                   # and more again where the root's own و or ي is seen: النِّيب beside النَّاب
        weak = re.search('(?<!^)[وي](?!$)', r); return 1 + .1 * sum(any(from_(w, r) for w in l) for l in each) + (.15 if weak and any(re.search('.?'.join(r), bare(w)) for l in each for w in l) else 0)
    r = max((r for r in c if c[r] * 2 >= top), key=lambda r: (c[r] * go(r), r)); return r, c[r]
def head_(w, paras):
    "the word as it is printed, without the و that joins it to the word before"
    l = PAIR.findall(w); cut_ = bare(w)[0] in 'وف' and len(l) > 2 and any(plain(y) != plain(w) and roots_of(y) for y in own(w, None)[:1]); return ''.join(c + v for c, v in l[1:]) if cut_ or re.match('[وف]ال...', bare(w)) else w
# one spelling can be of two roots, and the meaning tells which: ضاع, it was lost, is of ضيع, and ضاعني, it frightened me, is of ضوع
END_ = re.compile('(?<=...)(?:تها|ها|هم|نا|ني|ه|ة|ت|ات|ان|ين|ون|وا|ا|ي|ى|ء)$'); AL = re.compile('^(?:[وف]?[بك]?ال|[وف]?لل|[وف])(?=..)')
stem = lambda w: END_.sub('', AL.sub('', bare(w))).translate(HAMZA)
def heard(a):
    """for the roots of one file: how well each says what a paragraph says of its word, near that word; and in how many roots each word stands"""
    f, ask = a; by = defaultdict(list); met = defaultdict(set); out = {}
    for r, b, head, v, p, inf, paras in J(f):
        if b not in OFF: by[r] += [[stem(w) for w in words(t)] for t in paras]
    for r, ts in by.items():
        for l in ts: met[r].update(l)
        for i, x, g in ask.get(r, ()):
            best_ = set()
            for l in ts:
                if x not in l: continue
                for k, w in enumerate(l):
                    if w == x: best_.add(frozenset(g.intersection(l[max(0, k - 4):k + 14])))
            out[i, r] = list(best_)
    return out, Counter(w for l in met.values() for w in l)
def settle(L, R, why, word, files, pool):
    """moves a paragraph to the root under which the other books say the same of the same word, where the root that it was given says nothing of it"""
    ask = defaultdict(list); of_ = {}
    for i, (p, t, head, letter, *_) in enumerate(L):
        if not R[i] or why[i] in ('', 'none') or VERSE.search(t): continue
        ws = [w for w in words(head or t) if bare(w) not in LEAD][:2] if head else first(t)[:2]
        w = next((w for w in ws if from_(w, R[i])), None) or word[i] or (ws and ws[0] in words(t)[:1] and any(y[0] == R[i][0] for y in own(ws[0], None)) and ws[0]) or None
        if not w: continue
        ys = own(w, letter) or own(w, None) if w in words(t)[:1] or re.match('[وف]?ال', bare(w)) else [w]; c = {r for y in ys for r in roots_of(y)} - {R[i]}; x = stem(w); g = {stem(z) for z in words(re.split(r'(?<![ء-ي])(?:قال|وقال|وأنشد)(?![ء-ي])', dediac(PAGE.sub('', t)))[0]) if bare(z) not in LEAD} - {x}
        g = frozenset(z for z in g if len(z) > 2)
        if not c or not g: continue
        of_[i] = (w, c)
        for r in c | {R[i]}: ask[r].append((i, x, g))
    said, df = {}, Counter()
    for a, b in pool.imap_unordered(heard, [(f, ask) for f in files], 4): said.update(a); df.update(b)
    n = len(ROOTS); pts = lambda i, r: max((sum(math.log(n / df[z]) for z in s if df[z]) for s in said.get((i, r), ())), default=0); out = {}
    kin = lambda i, r: sum(from_(x, r) for x in words(L[i][1]))
    for i, (w, c) in of_.items():
        here = pts(i, R[i]); r = max(c, key=lambda r: (pts(i, r), r)); there = pts(i, r); long = len(r) >= len(R[i])      # كَوْكَب is not given to كوب for a like meaning
        if there >= LEAST and there > 2.5 * here or long and (not here and there > 1 or there and (there == here or there > here and here < LEAST) and kin(i, r) > kin(i, R[i])): out[i] = r, w, here, there
    told = sorted(of_)
    for walk in (told, told[::-1]):                  # and the one beside it that tells of the same word, when nothing holds it back: الشَّوامِت takes الشَّامِت along
        for a, i in zip(walk, walk[1:]):
            if i in out or a not in out or R[a] != R[i] or any(L[k][2] for k in range(min(a, i) + 1, max(a, i) + 1)): continue
            r = out[a][0]; w = of_[i][0]; here, there = pts(i, R[i]), pts(i, r)
            if r in of_[i][1] and there >= here and (there or stem(w) == stem(of_[a][0])): out[i] = r, w, here, there
    for i, (r, w, here, there) in sorted(out.items()):
        was = R[i]; j = i
        while j == i or j < len(L) and why[j] in ('', 'none') and not L[j][2]: R[j] = r; j += 1
        why[i] = f'meaning {was} {here:.1f} {there:.1f}'; word[i] = w
        if j < len(L) and not word[j] and R[j] == was: word[j] = next((x for x in first(L[j][1]) if from_(x, was)), '')
LEAST = 5
def cut(L, files, pool):
    """[root, word, volume, page, [paragraphs]] for each run of paragraphs, and what each was given"""
    n = len(L); R = [None] * n; why = [''] * n; word = [''] * n; top_ = [None] * n; root = top = None; verse = False; lines = ''
    nexts = [next((j for j in range(i + 1, n) if L[j][2]), n) for i in range(n)]
    for i, (p, t, head, letter, *_) in enumerate(L):
        was, before = verse, L[i - 1][1] if i else ''
        verse = not head and (bool(VERSE.search(t)) or bool(OPENS.search(before)) and not re.search('[:.؛]', t) or was and not re.search('[:.؛،]', t))
        if head:
            w = next((w for w in words(head) if bare(w) not in LEAD), None) or words(head)[0]; ys = own(w, letter) or own(w, None) or [w]; here = [x[1] for x in L[i:nexts[i]]][:12]
            root, k = best(ys, here); why[i] = 'heading'
            if not root: root = guess(ys[0], here); why[i] = 'guess'
            top = root; word[i] = w; lines = ''
        elif verse: lines += ' ' + t
        elif root and not SPEAKS.match(dediac(t)):
            ws = first(t); m = re.match(r'\W*([^\s:،]+)(?: أيض[^\s:]+|،? بال[^\s:]+)?\s*:', t); mark = re.findall(r'\(([^\s()]+)\)', t); told = lambda w: was and bare(w)[:1] != 'و' and re.sub('^ال', '', bare(w)) in bare(lines) or was and re.sub('^[وف]?ال', '', bare(w)) in bare(before)
            cand = [(k, w, own(w, letter)) for k, w in enumerate(w_ for w_ in ws) if own(w, letter)] if letter else [(0, w, own(w, None)) for w in ([m[1]] if m and bare(m[1])[:1] == 'و' and bare(m[1]) not in LEAD else []) + (mark if len(mark) == 1 else [])]
            first_ = cand[0][1:] if letter and cand and cand[0][0] == 0 and not any(from_(x, root) and plain(own(x, None)[:1] and own(x, None)[0] or x)[:3] != plain(cand[0][2][0])[:3] for x in words(t)) else None; other = None
            if first_:                           # العَوْل after عِيال: the letters could be of the root that came before, and the books have the word under another
                sc = roots_of(first_[1][0]); r, s = best(first_[1], [x[1] for x in L[i:nexts[i]][:6]])
                if r == root and sc: r, s = max(sc.items(), key=lambda x: (x[1], x[0]))
                if r and s >= 3 and sc[root] < .25 * s and r != root and not told(first_[0]): other = r
            if other: top, root = (root if other != top else top), other; why[i] = 'other'; word[i] = first_[0]
            elif any(from_(w, root) for w in ws): why[i] = 'same'
            elif any(from_(w, top) for w in ws): root = top; why[i] = 'back'
            elif cand and not told(cand[0][1]):
                k, w, ys = cand[0]; whole = any(from_(x, root) for x in words(t)); here = []
                for x in L[i:nexts[i]][:6]: here.append(x[1])
                r, s = best(ys, here[:1] + [x for x in here[1:]])
                if letter and not r and k == 0: r = guess(ys[0], here[:1]); s = 2 if r and any(from_(x, r) for x in words(t) if x != w) else 0
                if r and s >= 1.5 and not (whole and k) and not (whole and letter and ws and bare(w) != bare(ws[0])): root = top = r; why[i] = 'paragraph'; word[i] = w
            elif not any(from_(w, root) for w in words(t)): why[i] = 'none'
            lines = lines if not why[i] in ('paragraph',) else ''
        R[i] = root; top_[i] = top
    def shown(w): return next(((r, y) for y in own(w, None)[:1] for r, k in roots_of(y).most_common(1) if k >= 3), (None, None))
    gloss = lambda i: bool(m := re.match(r'\W*(\S+?) ?:', L[i][1])) and bare(m[1]) not in LEAD
    for i in range(1, n):                            # a word that the print does not mark: two paragraphs in a row tell of it, or one that has it twice
        if why[i] != 'none' or gloss(i) or SPEAKS.match(dediac(L[i][1])): continue
        t, letter = L[i][1], L[i][3]; c = [(r, y, w) for w in first(t)[:3] if len(bare(w)) > 2 for r, y in [shown(w)] if r and not from_(w, top_[i]) and (not letter or r[0] == letter)]; same = lambda x, r, y: from_(x, r) and bare(y)[:3] in bare(x)
        f = first(L[i + 1][1])[:1] if i + 1 < n and why[i + 1] == 'none' and not gloss(i + 1) else []
        found = next(((r, w) for r, y, w in c if f and same(f[0], r, y)), None) or next(((r, w) for r, y, w in c if not re.match('[وف]?ال', bare(w)) and sum(same(x, r, y) for x in words(t)) > 1), None)
        if not found: continue
        for j in range(i, n):
            if j > i and (L[j][2] or why[j] not in ('none', '') or why[j] == 'none' and not any(from_(w, found[0]) for w in words(L[j][1]))): break
            R[j] = found[0]; why[j] = 'twice'; word[j] = found[1] if j == i else ''
    for i in range(n - 1, 0, -1):                    # "a man who has a ظهر, that is camels" stands before "and the ظهر is also": it is the next word's
        if why[i - 1] == 'none' and R[i] != R[i - 1] and any(from_(w, R[i]) and roots_of(y) for w in words(L[i - 1][1]) for y in forms(w)): R[i - 1] = R[i]; why[i - 1] = 'next'; word[i - 1], word[i] = word[i], word[i] if why[i] == 'heading' else ''
    settle(L, R, why, word, files, pool)
    out = []; last = None
    for i, (p, t, head, letter, v, *_) in enumerate(L):
        if not out or R[i] != out[-1][0] or head and why[i] in ('heading', 'guess') and out[-1][1] != word[i]: out.append([R[i], word[i] or (first(t) or words(t))[0], v, p, []])
        e = out[-1]; turn = f'⟦{v}:{p}⟧ ' if e[4] and p != last else ''; last = p
        if turn and not head and not VERSE.search(t) and not re.search(r'[.:؟!»)\]"]\s*$', dediac(e[4][-1])) and not VERSE.search(e[4][-1]): e[4][-1] += ' ' + turn + t      # a sentence that the page cut
        else: e[4].append(turn + t)
        last = L[i][5]
    return out, [(L[i][0], R[i], why[i], word[i], L[i][1]) for i in range(n)]
if __name__ == '__main__':
    text, src = sys.argv[1:3]; quran(sys.argv[3]) if len(sys.argv) > 3 else None; ix = J(text + '/index.json'); ids = [b['id'] for b in ix['books']]; here = os.path.dirname(os.path.abspath(__file__)); OFF = set()
    for b in J(here + '/books.json'):
        path = f"{src}/{b['id']}.jsonl"
        if b['rule'] != 'word' or b['id'] in ids: continue
        if not os.path.exists(path): print(f"{b['title']}: no file, so it is left out"); continue
        ROOTS = Counter({r[0]: bin(r[2]).count('1') for r in ix['r']}); L = read(path); need = defaultdict(dict)
        for p, t, head, *_ in L:
            for w in {*(words(head)[:4] if head else []), *first(t), *(words(t) if len(t) < 120 else [])}:
                for y in {*forms(w), *own(w, None)}: k = ''.join(c + v for c, v in marks(y)); need[plain(y)][k] = marks(y)
        need = {k: list(v.items()) for k, v in need.items()}; files = sorted(glob.glob(text + '/e-*.json')); scan_ = files
        if os.environ.get('EVC') and os.path.exists(os.environ['EVC']): import pickle; EV.update(pickle.load(open(os.environ['EVC'], 'rb'))); scan_ = []
        with get_context('fork').Pool(4) as pool:
            for r in pool.imap_unordered(scan, [(f, need) for f in scan_], 4):
                for k, v in r.items(): EV.setdefault(k, {}).update(v)
        if os.environ.get('EVC') and scan_: import pickle; pickle.dump(EV, open(os.environ['EVC'], 'wb'))
        with get_context('fork').Pool(4) as pool: ents, show = cut(L, files, pool)
        if os.environ.get('SHOW'): open(os.environ['SHOW'], 'w', encoding='utf-8').write(''.join('\t'.join(map(str, x)) + '\n' for x in show))
        by = defaultdict(list); count = lambda t: len(re.findall('[\u0621-\u063a\u0641-\u064a]', t))
        if sum(count(x[1]) for x in L) != sum(count(t) for e in ents for t in e[4]): sys.exit(f"{b['title']}: text was lost")
        n = sum(x['died'] <= b['died'] for x in ix['books']); now = lambda i: i + (i >= n)      # the books stand in the order of their age, on the page, in the API and in the meanings: the later ones move on by one
        for r, w, v, p, paras in ents: by[r].append([r, n, head_(w, paras), v, p, 1, paras])
        at = {x[0]: x for x in ix['r']}
        if new := sorted(r for r in by if r not in at): sys.exit(f"{b['title']}: roots that no other book has: {new}")
        for x in ix['r']: m = x[2]; x[2] = m & (1 << n) - 1 | m >> n << n + 1 | (x[0] in by) << n
        for p in files:
            rows = J(p); out = []; k = 0
            while k < len(rows):
                r = rows[k][0]; z = k
                while z < len(rows) and rows[z][0] == r: rows[z][1] = now(rows[z][1]); z += 1
                out += sorted(rows[k:z] + by.pop(r, []), key=lambda e: e[1]); k = z
            os.path.islink(p) and os.remove(p); open(p, 'w', encoding='utf-8').write('[\n' + ',\n'.join(map(D, out)) + '\n]\n')
        for p in glob.glob(text + '/n-*.json'):
            rows = J(p)
            for e in rows: e[1] = now(e[1])
            os.path.islink(p) and os.remove(p); open(p, 'w', encoding='utf-8').write('[\n' + ',\n'.join(map(D, rows)) + '\n]\n')
        if by: sys.exit(f"{b['title']}: entries that found no place: {list(by)}")
        ix['books'].insert(n, {k: b[k] for k in ('id', 'title', 'author', 'died', 'ed', 'shamela')} | {'n': len(ents), 'notes': 0}); ids.insert(n, b['id'])
        print(f"{b['title']}: {len(L)} paragraphs in {len(ents)} entries under {len({e[0] for e in ents})} roots; roots read from the books: {sum(x[2] in ('heading', 'paragraph', 'other', 'twice', 'next') for x in show)}, from the letters: {sum(x[2] == 'guess' for x in show)}")
    p = text + '/index.json'; os.path.islink(p) and os.remove(p); open(p, 'w', encoding='utf-8').write(D(ix))
