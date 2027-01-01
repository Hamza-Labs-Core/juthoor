"""One list of words, each with its root or roots and the books behind every link. The site's files are cut from it, so nothing else works out the root of a word that is here.
usage: word_roots.py FAMILY_DIR juthoor-words.db TEXT_DIR texts/two-roots.json OUT.db OUT_FAMILY_DIR OUT_W_DIR
OUT.db          words(id, word, said, nth), roots(id, root), word_roots(word, root, book, volume, page, entry, paragraph, start, stop, how, who, quote). It quotes the books, so it stays private
                how: states (a book says that the word comes from this root), places (a book says that it is listed there), explains, has (it stands there), list (no book: the modern word list)
OUT_FAMILY_DIR  here.json, the roots whose words stand under others, or that have none: what the books say of it; f-XX.json, the words of each root, as pipelines/words/export.py writes them; a ninth column when two different words are spelled the same: 99 and which of them this is
OUT_W_DIR       NNN.json, { letters: [[word, "root root", books in base 16, more], ...] } for finding a word. more: { from: entries of another root that explain it, at: when books put it under more than one root, the books of each in base 16, two: the books' words for each root, sister: a root that no book has this very word under, and the books that have other words of the same roots there }"""
import collections, glob, json, lzma, os, re, sqlite3, sys
from fits import WEAK, fits
FAM, DB, TEXT, TWO, OUT, OFAM, OW = sys.argv[1:8]
J = lambda p: json.load(open(p, encoding='utf-8')); D = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':')); SHARDS = 256
V = '\u064b-\u0650'
def said(w):                                     # one spelling for a word however it is written. The same rule stands in page/lib/names.js
    w = re.sub('\u064e(?=[اىةٰ])', '', w); w = re.sub(f'\u064f(?=و(?![{V}]))', '', w); w = re.sub(f'\u0650(?=ي(?![{V}]))', '', w)
    w = re.sub(f'[{V}]+$', '', w.replace('\u0652', '')); w = re.sub('^[اٱ][\u064e-\u0650]', 'ا', w)
    w = re.sub(f'^ا(?:تت|ئت|ءت|يت|وت)(?=[{V}])', 'ات\u0651', w); w = re.sub('\u0651([\u064e-\u0650])', '\\1\u0651', w); return re.sub('ى$', 'ا', w)
letters = lambda w: re.sub('^ا(?:ئت|ءت|يت|وت|تت)(?=..)', 'ات', re.sub('ى$', 'ا', re.sub('[\u064b-\u065f\u0670]', '', w)).translate(str.maketrans('أإآٱى', 'ااااي')))
def shard(c):
    h = 0
    for x in c: h = (h * 31 + ord(x)) & 0xffffffff
    return h % SHARDS
LET = re.compile('[\u0621-\u063a\u0641-\u064a]'); bits = lambda n: bin(n).count('1')
index = J(TEXT + '/index.json'); books = [b['id'] for b in index['books']]; shown = {i for i, b in enumerate(index['books']) if b.get('n')}; file_of = {r[0]: r[1] for r in index['r']}
count_ = collections.Counter(); fam = {k: v for f in sorted(glob.glob(FAM + '/f-*.json')) for k, v in J(f).items()}
# particles, which have no root and hang on no tree; and the words like لبيك that never change and that the books explain by a root
LESS = J(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'texts', 'rootless.json')); off_ = collections.defaultdict(set); fixed = {said(w): r for w, r in LESS['rooted']}
two_ways = lambda w: {said(w), said(re.sub('\u0651([\u064b-\u0650])', '\\1\u0651', w)), said(re.sub('([\u064b-\u0650])\u0651', '\u0651\\1', w))}
GONE = J(TEXT + '/old.json') if os.path.exists(TEXT + '/old.json') else {}                # a root that build/roots.py took away: its particles may stand on any root that its text went to
for w, r in LESS['tools']:
    for k in [r, *GONE.get(r, [])]: off_[k] |= two_ways(w)
for r, ws in off_.items():
    if r in fam: n_ = len(fam[r]); fam[r] = [w for w in fam[r] if w[1] == 'v' or w[3] or said(w[0]) not in ws]; count_['particles taken off a tree'] += n_ - len(fam[r])
read_ = {}
def telling(w, r):                               # the books that have this very word among the words of this root
    if r not in file_of: return 0
    f = file_of[r]; read_.get(f) or read_.update({f: J(f'{TEXT}/e-{f:03d}.json')}); x = re.compile('(?<![\u0621-\u064a])[وف]?[بك]?(?:ال|لل)?' + letters(w) + '(?![\u0621-\u064a])'); return sum(1 << b for b in {books.index(e[1]) if isinstance(e[1], str) else e[1] for e in read_[f] if e[0] == r and x.search(letters(' '.join(e[6])))})
# A noun shows itself in print: ال before it, tanwin, or a damma or a kasra at its end. A word that never does and is spelled like a verb of its root is that verb, met where nothing told it: رَجَّع, أَكْرَب. So is one that has the build of a verb alone: تَرَقْرَق
NOUN = re.compile(f'[\u064b-\u064d]\u0651?[اى]?$|\u0651?[\u064f\u0650]\u0651?$'); AL = re.compile('(?:^|[^\u0621-\u0652])[وفبك]?[\u064b-\u0650]?(?:ا[\u064b-\u0652]?ل|ل[\u0650]?ل)[\u0651\u0652]?$'); a_ = '\u064e'; H_ = '[\u0621-\u064a]'
VERB = {'V': f'ت{a_}{H_}{a_}{H_}{a_}\u0651{H_}', 'VI': f'ت{a_}{H_}ا{H_}{a_}{H_}', 'VII': f'ان{H_}{a_}{H_}{a_}{H_}', 'VIII': f'ا{H_}ت{a_}{H_}{a_}{H_}', 'X': f'است{a_}{H_}{H_}{a_}{H_}', '': f'ت{a_}{H_}{a_}{H_}{H_}{a_}{H_}'}
AR = '[\u0621-\u0652\u0670]+'; FIFTH = f'ت\u064e?(?!ا){H_}\u064e?(?!ا){H_}(?:\u0651\u064e|\u064e\u0651|\u0651(?=[ىا]))(?!ة){H_}'      # no noun is built so: والتأَرَّضُ is a slip of the print for التَّأَرُّضُ. (التَّفَاوَتُ is a noun, beside التَّفَاوُت)
def seems(r, w, p, before, after):               # a print that ends as a noun does, though it is none, or tells nothing
    if re.search('ه[\u064f\u0650]$', p) and not (w[-1] in 'هة' and not re.search('ه\u064eه\u064f$', p)): return True      # وأضْغاهُ, أَخمرُهُ, وأوْجَهَهُ: the vowel is that of a pronoun
    if p[-1] == '\u0650' and after.lstrip()[:1] == 'ا' or w[0] == 'ي' and p[-1] == '\u064f' or w[0] == 'ت' and r[0] != 'ت' and p[-1] in '\u064f\u0650': return True      # رَبَتِ الأرض, يَجُدُ, تَبَعْصَصُ
    if re.search('\u064b\u0651?$', p):          # tanwin of a noun that is an object stands with an alif: وزَالً اللهُ زَوالَه and وأَطْفَأً الحَرْبَ are slips of the print for a verb
        if not re.search('[اىةء]\u0651?\u064b\u0651?$|أ\u064b$', p) or re.match('\\s*(?:ال|ل(?!\u0650))', after) or w[0] == 'أ' and r[0] != 'ء' or re.match('\\s*[\u0621-\u0652]{4,}\u064eه(?![\u0621-\u0652])', after) and w[-1] in 'أئ': return True
    if re.search('\u064d$', p) and re.fullmatch(f'{H_}\u064e?ا{H_}', w) and re.match(' ا?ل', after): return True          # وَبَاكٍ الحمار
    if w[0] == 'أ' and p[-1] == '\u064f':        # or it is I who do it: هِعْتُ أَهاعُ, أَيْأَسُ يَأْساً, لأوْجَرُ, أزكنُ، أي علمته
        own = lambda y: all(c in y for c in r if not re.match(WEAK, c)); near = re.findall(AR, before)[-3:]; then = re.findall(AR, after)[:1]
        return bool(re.match('ل\u064e?أ', p) or any(re.search('\u0652ت\u064f$', y) and own(y) for y in near) or then and re.search('\u064bا?$|ا\u064b$', then[0]) and own(then[0]) or re.match('[^\u0621-\u0652]*(?:أ\u064e?ي\u0652?|يعني)[ :]+[\u0621-\u0652]+(?:\u0652ت\u064f|ته|ته\u064f)(?![\u0621-\u0652])', after))
    return False
def signs(src, r, w, k, least=3):                 # the books that print it; those that print it as only a noun can be; and those of them that leave no doubt: with ال or tanwin. فالْضَجَعْ is no noun with ال, but فاضطجع as some said it
    all_, sure, plain = set(), set(), set()
    if k == 'n' and re.fullmatch(FIFTH, w): return 1, 0, 0
    for b, p, t in src.execute('select p.book,p.printed,p.passage from words w join places p on p.word=w.id where w.root=? and w.word=? and w.kind=? and w.sure>=?', (r, w, k, least)):
        at = t.find(p); all_.add(b); al = bool(re.match('[وفبك]?[\u064b-\u0650]?(?:ا[\u064b-\u0652]?ل|ل\u0650?ل)', p) and not re.match('ا?ل', w) and not re.match('[وف]?\u064e?[ا]?ل\u0652[تثدذرزسشصضطظن](?![\u064b-\u0650]?\u0651).*\u0652$', p)) or at > 0 and bool(AL.search(t[max(0, at - 8):at]))
        if not al and p and seems(r, w, p, t[:max(at, 0)], t[at + len(p):] if at >= 0 else ''): continue
        if al or NOUN.search(p) and not (re.fullmatch('[\u0621-\u064a][\u064b-\u0652]?ا[\u0621-\u064a]', w) and re.search('[\u064d\u0650]$', p)):
            sure.add(b); (al or re.search('[\u064b-\u064d]\u0651?[اى]?$', p) or w[0] == 'أ' and p[-1] == '\u064f' and at >= 0 and re.match(' م\u0650?ن\u0652?\u0650? ', t[at + len(p):])) and plain.add(b)      # or أَزْكَنُ مِن إياس
    return len(all_), len(sure), len(plain)
src_ = sqlite3.connect(DB); told = set(J(TWO)['words'])      # the books speak of the roots of those
for r, rows in fam.items():
    verb = {said(w[0]): w for w in rows if w[1] == 'v'}; out_ = []
    for w in rows:
        if w[1] == 'v' or w[3] or w[4] or len(w) < 7 or said(w[0]) in told: out_.append(w); continue
        v = verb.get(said(w[0])); f = None if v else 'V' if w[1] == 'n' and re.fullmatch(FIFTH, w[0]) else next((f for f, x in VERB.items() if re.fullmatch(x, said(w[0]))), None)
        if v is None and f is None: out_.append(w); continue
        n, sure, plain = signs(src_, r, w[0], w[1])
        if v is not None and w[0][-1] == 'ى' and not re.search('[\u064b-\u0652]', w[0]): continue      # الغادى is الغادي as some printings write it, and no غَادَى
        if sure > 1 or plain or w[1] == 'a' or v is None and (not n or sure): out_.append(w); continue      # a book prints it with ال or tanwin, two books with the end of a noun, or they explain it as an adjective: مَتَه and دَعِك stand beside their verbs. The page keeps every word that it is given (page/lib/dictionary.js, once)
        if v is not None: v += [0] * (7 - len(v)); v[6] |= w[6]; v[5] = max(v[5], w[5]); count_['nouns that are the verb beside them'] += 1
        else: w[1], w[2] = 'v', f; out_.append(w); count_['nouns with the build of a verb'] += 1
    fam[r] = out_
for w, r in LESS['rooted']:
    old = next((x for x in fam.get(r, []) if said(x[0]) == said(w)), None); row = old or [w, 'n', '', '', 0, 3, 0]
    if not old: fam.setdefault(r, []).append(row); count_['words like لبيك that got their root'] += 1
    row[5] = 3; row[6] |= telling(w, r)
for w, k_, was, r, *stay in LESS['moved']:         # a word that stood under a wrong root
    mine_ = [x for x in fam.get(was, []) if said(x[0]) == said(w) and (x[1] == 'v') == (k_ == 'v')]
    if not mine_: count_['words to move that were not there'] += 1; continue
    if not stay: fam[was] = [x for x in fam[was] if not any(x is y for y in mine_)]
    for x in mine_: x = list(x) + [0] * (7 - len(x)); x[5] = 3; x[6] |= telling(w, r); fam.setdefault(r, []).append(x); count_['words moved to their own root'] += 1
# the words of articles that no rule could read them out of (texts/fruit.json, read by hand). One that has a root elsewhere keeps it, and hangs here as well
FRUIT = J(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'texts', 'fruit.json')); elsewhere = {said(w[0]) for rows in fam.values() for w in rows}; also_ = collections.defaultdict(dict)
of_books = lambda r: sum(1 << b for b in {books.index(e[1]) if isinstance(e[1], str) else e[1] for e in J(f'{TEXT}/e-{file_of[r]:03d}.json') if e[0] == r})
for r, ws in FRUIT['words'].items():
    if r not in file_of or fam.get(r): continue
    for w, k in ws:
        b_ = telling(w, r) or of_books(r)
        if said(w) in elsewhere: also_[said(w)][r] = b_
        else: fam.setdefault(r, []).append([w, k, '', '', 0, 3, b_]); count_['words read by hand from an article'] += 1
common_ = {said(w) for ws in FRUIT['more'].values() for w, _, *c in ws if c}                                  # a word that the modern list knows only as a name
for r, ws in FRUIT['more'].items():
    for w, k, *_ in ws:
        if r in file_of and not any(said(x[0]) == said(w) for x in fam.get(r, [])): fam.setdefault(r, []).append([w, k, '', '', 0, 3, telling(w, r)]); count_['doubtful words brought back by hand'] += 1
        for q in fam: fam[q] = [x for x in fam[q] if q == r or said(x[0]) != said(w) or len(x) > 6 and x[6]]        # and no longer under the root that the modern list made
# A word of the modern list that a book has too, printed with the same harakat, under the same root: the word list left it out as doubtful, and here two sources agree
kept = collections.defaultdict(list); adopted = set(); ends = re.compile('(?:ا|ه|ها|هم|هن|هما|ان|ين|ون|ات)?')
for id_, r, w, k in src_.execute('select id,root,word,kind from words where sure<3'): kept[r, said(w)].append((id_, k))
def stands(p, w, k):                              # is this print the word, with no more than what is joined to a noun or a verb
    if k == 'v': return True
    if w[-1] == 'ى' and not re.search(f'[{V}]', p): return False
    a, b = letters(p), letters(w); i = a.find(b); return i >= 0 and re.fullmatch('[وف]?[بكل]?(?:ال|ل)?', a[:i]) and bool(ends.fullmatch(a[i + len(b):]))
for r, rows in fam.items():
    for w in rows:
        if len(w) > 6 and w[6] or r not in file_of: continue
        b_ = {b for id_, k in kept.get((r, said(w[0])), []) if (k == 'v') == (w[1] == 'v') for b, p in src_.execute('select book,printed from places where word=?', (id_,)) if b in shown and stands(p, w[0], k)}
        if b_: w += [0] * (7 - len(w)); w[6] = sum(1 << b for b in b_); w[5] = 3; adopted.add((r, said(w[0]))); count_['words of the modern list that a book has too'] += 1
# The grown list (texts/all-words, by build/all_words.py): words that a book explains and that the rule left out, words of other old books, and modern ones. more: { l: layer, src: where it stands }
extra, bare_, ALL = {}, [], os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'texts', 'all-words'); ours = {b['id']: i for i, b in enumerate(index['books'])}; there_ = collections.defaultdict(set)
for r, rows in fam.items():
    for x in rows: there_[said(x[0])].add(r)
for f_ in ('words', 'wiktionary'):
    if not os.path.exists(f'{ALL}/{f_}.tsv'): continue
    for line in open(f'{ALL}/{f_}.tsv', encoding='utf-8'):
        w, l, rs_, sure_, src__ = line.rstrip('\n').split('\t'); k = said(w); src__ = src__.split(); b_ = sum(1 << ours[s.split(':')[0]] for s in src__ if s.split(':')[0] in ours and ours[s.split(':')[0]] in shown); rs_ = [GONE[r][0] if r in GONE and r not in file_of else r for r in rs_.split()]
        if any(r in FRUIT['tool'] or r in FRUIT['empty'] for r in rs_): continue
        if l[0] in 'bo' and rs_:
            r = rs_[0]
            if b_:                                                                                   # a book gives it this root: it leaves the one that only the modern list made for it
                for q in there_.get(k, set()) - {r, ''}:
                    for x in [x for x in fam[q] if said(x[0]) == k and not (len(x) > 6 and x[6])]:
                        fam[q].remove(x); count_['words that left a root no book gives'] += 1
                        if not any(said(y[0]) == k and (y[1] == 'v') == (x[1] == 'v') for y in fam.get(r, [])): fam.setdefault(r, []).append([x[0], x[1], x[2], x[3], x[4], 3, b_]); there_[k].add(r); adopted.add((r, k))
            ks_ = {('v' if x == 'v' else 'n') for _, x in kept.get((r, k), [])} or {l[1:] or 'n'}
            old = [x for x in fam.get(r, []) if said(x[0]) == k]
            if old:
                for x in old:
                    if not (len(x) > 6 and x[6]) and b_: x += [0] * (7 - len(x)); x[6] = b_; x[5] = 3; adopted.add((r, k)); count_['words that got their books back'] += 1
                continue
            if there_.get(k) and not b_: continue
            for kind_ in sorted(ks_): fam.setdefault(r, []).append([w, kind_, '', '', 0, 3, b_])
            there_[k].add(r); adopted.add((r, k)); count_['words brought in, ' + l[0]] += 1
            if not b_: extra[k] = {'l': l[0], 'src': src__}
        elif k in there_: continue
        elif rs_ and l[0] in 'wn' and rs_[0] in file_of: fam.setdefault(rs_[0], []).append([w, l[1:] or 'n', '', '', 0, 1, 0]); there_[k].add(rs_[0]); extra[k] = {'l': l[0], 'src': src__}; count_['words brought in, ' + l[0]] += 1
        else: bare_.append((k, w, l, src__)); there_[k].add(''); count_['words with no root brought in, ' + l[0]] += 1
# Words that no dictionary here has and that old books use (texts/all-words/rule.tsv.xz): made by the rules of Arabic from a word of the list, or seen in the books. A made word stands under the root of the word it is made from.
# more: { l: 'r' or 'u', of: [the word it is made from, how] }. Those that the books hardly have, or not at all, stay off the trees: build/rule.py
if os.path.exists(f'{ALL}/rule.tsv.xz'):
    for line in lzma.open(f'{ALL}/rule.tsv.xz', 'rt', encoding='utf-8'):
        w, l, r, *made = line.rstrip('\n').split('\t')
        if l[0] not in 'ru' or made and made[0] != '0': continue
        k = said(w); r = GONE[r][0] if r in GONE and r not in file_of else r
        if k in there_ or not r and l[0] == 'r': continue
        if made:
            mine_ = there_.get(said(made[1]), set()) - {''}
            if mine_ and r not in mine_: r = max(sorted(mine_), key=lambda x: max((bits(y[6]) if len(y) > 6 else 0) for y in fam[x] if said(y[0]) == said(made[1])))
        if r in FRUIT['tool'] or r in FRUIT['empty']: continue
        extra[k] = {'l': l[0], **({'of': made[1:]} if made else {})}; there_[k].add(r)
        if r in file_of: fam.setdefault(r, []).append([w, l[1:] or 'n', '', '', 0, 1, 0] + (['pl'] if made and made[2][0] == 'l' else [])); count_['words brought in, ' + l[0]] += 1
        else: bare_.append((k, w, l, [])); count_['words with no root brought in, ' + l[0]] += 1
# A root that no list has a word for, in an entry that opens with its word, as the chapters on long words do: والخَذْزُوفُ: السريع. That word is its fruit, as the book prints it
names_ = set(J(TEXT + '/names.json')) if os.path.exists(TEXT + '/names.json') else set()                # foreign words and names have an entry and no root, and no tree
for r in sorted(file_of):
    if r in names_ or fam.get(r) or r in FRUIT['tool'] or r in FRUIT['empty'] or len(r) < 4 or any(r in v for v in also_.values()): continue
    for e in J(f'{TEXT}/e-{file_of[r]:03d}.json'):
        m = re.match('^[^\u0621-\u064a]*([وف][\u064b-\u0652]?)?(?:[اٱ]ل[\u0652]?)?([\u0621-\u064a][\u0621-\u0652\u0670]{3,})', e[6][0] if e[0] == r and e[6] else ''); w = m and re.sub('[\u064b-\u0650]+$', '', re.sub('^(.[\u064b-\u0650]?)\u0651', r'\1', m[2])); k = w and said(w)
        if not w or letters(w) not in letters(e[2]) or not fits(w, r): continue
        if k in there_ and there_[k] - {''}: break                                  # it hangs on the tree of another root, and the page of this one says so
        fam.setdefault(r, []).append([w, 'n', '', '', 0, 3, telling(w, r) or of_books(r)]); there_[k].add(r); adopted.add((r, k))
        count_['roots whose word is the heading of their entry'] += 1; break
# والثُّبَة is الثُّبَة with و before it, as a book went on to it, and no word of its own
AND = re.compile(f'^و[{V}]?ال(?:ْ|(?=[ء-ي][{V}]?ّ))(.+)$'); AND_ = re.compile(f'^و[{V}]?ال([^ْ].+)$')
def alone(w, r):
    m = AND.match(w) or (AND_.match(w) if not r.startswith('ول') and said((AND_.match(w) or ['', ''])[1]) in there_ else None); return re.sub(f'^(.[{V}]?)ّ', '\\1', m[1]) if m and len(letters(m[1])) > 2 else ''
for r, rows in fam.items():
    for w in [w for w in rows if w[1] != 'v' and w[0][0] == 'و' and alone(w[0], r)]:
        x = alone(w[0], r); old = next((y for y in rows if y is not w and said(y[0]) == said(x)), None); count_['words with و and ال before them, set right'] += 1; adopted.add((r, said(x)))
        if old: old += [0] * (7 - len(old)); old[6] |= w[6] if len(w) > 6 else 0; rows.remove(w)
        else: w[0] = x; there_[said(x)].add(r)
bare_ = [b for b in bare_ if not (alone(b[1], '') and said(alone(b[1], '')) in there_)]
# The lists above can bring a verb once more as a noun: تَقاوَى, اِتَّصَف. A noun that is said as a verb of its root needs the same signs
heard_ = collections.defaultdict(set)
for x_ in src_.execute("select distinct root,word,kind from words where kind<>'v'"): heard_[x_[0], said(x_[1])].add((x_[1], x_[2]))
for r, rows in fam.items():
    verb = {said(w[0]): w for w in rows if w[1] == 'v'}
    for w in [w for w in rows if w[1] in 'nl' and not w[3] and not w[4] and said(w[0]) in verb and (re.fullmatch(FIFTH, w[0]) or not any(w[7:]) and said(w[0]) not in told)]:
        ks_ = set() if re.fullmatch(FIFTH, w[0]) else heard_[r, said(w[0])]
        of_ = [signs(src_, r, x, k, 0) for x, k in ks_]
        if any(k == 'a' for _, k in ks_) or sum(n[1] for n in of_) > 1 or any(n[2] for n in of_): continue
        v = verb[said(w[0])]; v += [0] * (7 - len(v)); v[6] |= w[6] if len(w) > 6 else 0; rows.remove(w); count_['nouns of the lists that are the verb beside them'] += 1
# Words that two books or more use, with all their harakat, and that none explains: مُتَبَطِّح. They hang on the tree of the root under which they are used, and the page says that no book explains them. more: { use: 1 }
# A noun must show itself as one with ال or with tanwin; a verb must be the past that a verb is named by. What is only a form of a listed word (a dual, a plural in ون and ات, one with a pronoun, a passive) is that word
PAIR = re.compile('([\u0621-\u063a\u0641-\u064a\u0671])([\u064b-\u0652\u0670]*)'); ENDS = [('ات', '[ةه]?'), ('ان', ''), ('ين', ''), ('ون', ''), ('ه', ''), ('ها', ''), ('هم', ''), ('هن', ''), ('هما', ''), ('ك', ''), ('كم', ''), ('نا', ''), ('ي', ''), ('وا', ''), ('ت', ''), ('تا', ''), ('ة', ''), ('تان', 'ة'), ('تين', 'ة')]
def agree(x, y):                                 # the same letters, and no harakah inside that says another word
    x, y = PAIR.findall(x), PAIR.findall(y); return len(x) == len(y) and all(letters(p[0]) == letters(q[0]) and (not p[1] or not q[1] or i == len(x) - 1 or said('ب' + p[1] + 'ب') == said('ب' + q[1] + 'ب')) for i, (p, q) in enumerate(zip(x, y)))
C_ = '[\u0621-\u064a]'; PAST = re.compile('|'.join(f'(?:{x})' for x in [*VERB.values(), f'{C_}{a_}{C_}[{V}]{C_}', f'{C_}{a_}ا{C_}', f'{C_}{a_}{C_}\u0651', f'{C_}{a_}{C_}[{V}]ا', f'{C_}{a_}{C_}{a_}\u0651{C_}', f'{C_}ا{C_}{a_}{C_}', f'أ{a_}{C_}{C_}{a_}{C_}', f'أ{a_}{C_}ا{C_}', f'{C_}{a_}{C_}{C_}{a_}{C_}', f'ا{C_}{C_}{a_}{C_}\u0651', f'ا{C_}{C_}{a_}{C_}{a_}{C_}\u0651', f'ا{C_}{C_}{a_}و{C_}{a_}{C_}']))
used_ = set(); cand_ = []
for r, w, k, id_ in list(src_.execute("select root,word,kind,id from words where sure=2 and vowels=1 and built=0 and kind<>'p' and passive=0")):
    if r == 'فعل': continue                       # فِعْوَلّ is said there of a pattern
    if r not in fam or there_.get(said(w)) or w[-1] == 'ى' and k != 'v' and not re.search(f'[{V}]', w): continue
    if k == 'v' and (not PAST.fullmatch(said(w)) or w[-1] == 'ت' and r[-1] != 'ت') or w[0] == 'و' and r[0] != 'و' or re.match('أ.?أ|[بك].?ال', w): continue
    b_ = {b for (b,) in src_.execute('select distinct book from places where word=?', (id_,)) if b in shown}
    if len(b_) < 2: continue
    if k != 'v':
        n, sure, plain = signs(src_, r, w, k, 2)
        if not plain or not fits(w, r): continue
    cand_.append((r, w, k, b_))
beside_ = collections.defaultdict(list)
for r, w, k, b_ in cand_: beside_[r].append(w)
for r, w, k, b_ in cand_:
    same_ = letters(w); near_ = [x[0] for x in fam[r]] + [x for x in beside_[r] if x != w]
    if any(letters(x) == same_ and agree(x, w) and (x in beside_[r]) < 1 for x in near_): count_['used words that a list has with fewer harakat'] += 1; continue
    if any(same_.endswith(e) and any(re.fullmatch(re.escape(same_[:-len(e)]) + t, letters(x)) and len(letters(x)) > 2 for x in near_) for e, t in ENDS if e != 'ة' and (e != 'ي' or w[-1] != '\u0651') and (e != 'ت' or k == 'v')): count_['used words that are a form of one that is listed'] += 1; continue
    fam[r].append([w, k, '', '', 0, 3, sum(1 << b for b in b_)]); there_[said(w)].add(r); adopted.add((r, said(w))); extra[said(w)] = {'use': 1}; used_.add((r, w)); count_['words that books use and none explains'] += 1
if os.environ.get('SHOW_USED'): print('\n'.join(f'{r} {w}' for r, w in sorted(used_)), file=open(os.environ['SHOW_USED'], 'w'))
for r, rows in fam.items():                       # and what the lists brought in as such a noun is the verb: تعمَّق
    for w in [w for w in rows if w[1] == 'n' and not w[3] and not w[4] and re.fullmatch(FIFTH, w[0])]:
        v = next((x for x in rows if x[1] == 'v' and said(x[0]) == said(w[0])), None); count_['nouns with the build of a verb'] += 1
        if v: v += [0] * (7 - len(v)); v[6] |= w[6] if len(w) > 6 else 0; rows.remove(w)
        else: w[1], w[2] = 'v', 'V'
# the letter that ال runs into is said twice after ال alone: النَّجْم is نَجْم, and there is no نَّجْم
for rows in fam.values():
    for w in rows: w[0] = re.sub('^([\u0621-\u064a])([\u064b-\u0650]?)\u0651', r'\1\2', w[0])
lists = collections.defaultdict(lambda: collections.defaultdict(list))       # word -> root -> its rows
for r, rows in fam.items():
    for w in rows: lists[said(w[0])][r].append(w)
# a word that a book prints with no vowels is the word with the same letters that has them, when this root has one
MARKED = re.compile('[\u064b-\u0652\u0670]')
for r, rows in fam.items():
    full = collections.defaultdict(set)
    for w in rows:
        if MARKED.search(w[0]): full[letters(w[0])].add(said(w[0]))
    for w in rows:
        k = said(w[0]); to = full.get(letters(w[0]), ())
        if MARKED.search(w[0]) or 'آ' in w[0] or not to or k in to and re.fullmatch('[\u0621-\u064a]ا[\u0621-\u064a]', w[0]) or r not in lists.get(k, {}): continue      # غاب is said as غَاب: it stands in the same list already
        t_ = min(sorted(to), key=lambda t: -max(bits(x[6] if len(x) > 6 else 0) + 20 * (x[4] or 0) for x in lists[t][r]))
        if w[1] == 'n' and not w[3] and re.fullmatch(FIFTH, t_): w[1], w[2] = 'v', 'V'      # تأنق
        lists[t_][r].append(w); lists[k][r] = [x for x in lists[k][r] if x is not w]; count_['joined to the same word with its vowels'] += 1
        if not lists[k][r]: del lists[k][r]
        if not lists[k]: del lists[k]
two = J(TWO)['words']                                                         # what a book says of the root of a word: the quotes for the signs, and أصلها منه. A word that is not there has its trees all the same
odd = [w for w in two if w not in lists]                                      # a word of ours that the lists no longer have: a sign that the data moved
if len(odd) > (40 if os.environ.get('ADDED') == '0' else 5): sys.exit(f'{len(odd)} words of texts/two-roots.json are not in the lists: {odd[:5]}')
places, verb_ = collections.defaultdict(list), {}; src = sqlite3.connect(DB)
for root, w, b, v, p, n, j, f, t, ex, kind, sure in src.execute('select w.root,w.word,p.book,p.volume,p.page,p.entry,p.paragraph,p.start,p.stop,p.explains,w.kind,w.sure from words w join places p on p.word=w.id order by p.explains desc,p.book,p.entry,p.paragraph'):
    if sure == 3 or (root, said(w)) in adopted: places[said(w), root].append((b, v, p, n, max(j, 0), f, t, ex)); verb_[said(w), root, b, n, max(j, 0), f] = kind == 'v'
text = {}
def load(root):
    f = file_of[root]
    if f not in text:
        text[f] = collections.defaultdict(list)
        for e in J(f'{TEXT}/e-{f:03d}.json'): text[f][e[0], e[1]].append(e)
    return text[f]
def entry(root, b, n): return load(root)[root, b][n]
def quote(root, b, n, j, f, t):                                               # the words of the book, as it prints them
    p = entry(root, b, n)[6][j]; at = [m.start() for m in LET.finditer(p)]; q = p[at[f]:at[t - 1] + 1]; return re.sub('⟦\\d+:\\d+⟧ ?', '', q + re.match('[\u064b-\u0652\u0670]*', p[at[t - 1] + 1:])[0])
# السِّيد: الأَسَد explains another word of that article by this one, and does not put أسد under س ي د. So does وـ الأَسَدَ: طَرَدَهُ, what a verb is said of. The word before the colon is one of the article's own root, and nobody is quoted
SAY = re.compile('(?:^|\\s)[وف]?(?:[يتن]?ق[او]ل|قال|قيل|يقال|تقول|قولك|قولهم|قولهما|قالوا|يقولون|انشد|روي|حكي|سمعت|اي|معني|الاصمعي|الليث|الاعرابي|الجوهري|ابو|ابن)(?=\\s|$)'); plain_ = lambda t: re.sub('[إأآٱ]', 'ا', re.sub('[\u064b-\u065f\u0670]', '', t))
def of_root(w, r):
    s = re.sub('[ءويا]', '', r); x = iter(w := re.sub('^[وفبكل]*(?:ال|لل)?', '', w)); return bool(s) and all(c in x for c in s) and (len(w) <= 7 if len(s) == 3 else len(s) == 2 and bool(re.search('[اويىئؤء]', w)))
def gloss(r, b, n, j, f, t):
    p = entry(r, b, n)[6][j]; at = [m.start() for m in LET.finditer(p)]; before = p[max(0, at[f] - 60):at[f]]
    if re.search('فسرت?[\\s(«]*$', plain_(before)): return True                       # وبه فُسِّرت الآيةُ
    if re.search('ـ\\s*$', before) and re.match('ال[\u0621-\u0652]*\u064e(?![\u0621-\u0652])', p[at[f]:]): return True
    if not re.search(':\\s*[(]?$', before): return False
    x = re.split('[.؛:\n]', plain_(before)[:plain_(before).rstrip(' (').rfind(':')])[-1]; return not SAY.search(x) and any(of_root(w, r) for w in re.findall('[\u0621-\u064a]+', x))
def best(rows):                                                               # the plainest spelling: today's list first, and اتخذ before ائتخذ
    return min(rows, key=lambda w: (bool(re.match('^[اٱ][\u064b-\u0652]*(?:[ئءوي]\u0652?ت|ت\u0652ت)', w[0])), -(w[4] or 0), not w[3], -bits(w[6] if len(w) > 6 else 0)))
# a second root needs what a book says of the word itself: مؤتخذ is of أ خ ذ alone, though its verb اتخذ has two
FORMS = {'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'}; H = '[\u0621-\u064a]'; a, i, u, d = '\u064e', '\u0650', '\u064f', '\u0651'
SHAPE = {k: re.compile('^(?:' + v.replace('.', H) + ')$') for k, v in {                                      # their nouns, for a list that does not say of which form they are. As said() writes them
    'II': f'ت{a}..ي.|ت{a}..{i}.ة|م{u}.{a}.[{a}{i}]{d}.', 'III': f'م{u}.ا.{a}.{a}ة|م{u}.ا.[{a}{i}].', 'IV': f'إ{i}..ا.|إ{i}.ا.{a}ة|م{u}.ي.|م{u}..[{a}{i}].', 'V': f'ت{a}.{a}.{u}{d}.|م{u}ت{a}.{a}.[{a}{i}]{d}.', 'VI': f'ت{a}.ا.{u}.|م{u}ت{a}.ا.[{a}{i}].',
    'VIII': f'ا.ت{i}.ا.|ات{i}{d}.ا.|م{u}.ت{a}.[{a}{i}].|م{u}ت{a}{d}.[{a}{i}].', 'X': f'است{i}..ا.|است{i}.ا.{a}ة|م{u}ست{a}..[{a}{i}].|م{u}ست{a}.ي.'}.items()}
form = lambda w: w[2] if w[2] in FORMS else next((f for f, x in SHAPE.items() if w[1] != 'v' and x.match(said(w[0]))), '')
# and a verb and its own noun share what the books say of either: اتخذ and اتخاذ
kin = collections.defaultdict(list)
for k, rs in two.items():
    for F in {form(w) for r, _ in rs for w in lists.get(k, {}).get(r, []) if form(w)}: kin[tuple(sorted(r for r, _ in rs)), F].append(k)
for (_, F), ks in kin.items():
    if len(ks) < 2: continue
    pool = {r: list(dict.fromkeys(tuple(c) for k in ks for q, l in two[k] if q == r for c in l)) for r, _ in two[ks[0]]}
    for k in ks: two[k] = [[r, pool[r]] for r, _ in two[k]]
# Which roots a word has. No list of words decides it: each root under which a book explains the word, or that a book gives it, is one of its roots, and the page draws a tree for each.
# Left out by the text itself: an entry that only uses the word to explain another (gloss), and an entry whose root the letters of the word can't come from (fits): القِمَّة: القامة does not put قامة under ق م م
def exact(w, r):                                 # a hamza of the word is one of the root: طَارِئ is of ط ر ء before it is of ط ر ي
    return bool(re.search('.[أؤئءآ]', w)) if 'ء' in r[1:] else not re.search('[^ا\u064e][\u064b-\u0652]*[أؤئ]|[ؤئ][\u064b-\u0652]*$', w[1:])
def books_of(k, r, verb, rows):                  # the books that have this very word under a root, in bits, and whether one of them explains it there. verb: only as a verb, or only as a noun
    l = [p for p in places[k, r] if verb is None or verb_[(k, r, p[0], *p[3:6])] == verb]; tells = [p for p in l if p[7] >= 2]; good = [p for p in tells if not gloss(r, p[0], *p[3:7])]; o = 0
    for w in rows: o |= w[6] if len(w) > 6 else 0
    o = o & ~sum(1 << b for b in {p[0] for p in tells} - {p[0] for p in good}) | sum(1 << b for b in {p[0] for p in good})
    return o or (telling(rows[0][0], r) if not l and any(w[3] or w[4] for w in rows) else 0), bool(good) or not l
words = []                                                                    # (said, nth, how many share the spelling, roots, other roots whose entries explain it, rows of each root, what books say of its roots, the books of each root)
part, doubt, count = {}, [], collections.Counter()
# A book that prints a word with no harakat in an article whose letters are not its own only uses it there: نخلة in خ ل ل is نَخْلَة of ن خ ل, and no second word
# Where one word alone has these letters, with harakat and no shadda, it is that word: الأرواح in ر ي ح is أَرْوَاح of ر و ح, and gets a tree for each root
mates, forms, loose = collections.defaultdict(dict), collections.defaultdict(set), 0
for k, by in lists.items():
    for r, l in by.items():
        if l and MARKED.search(l[0][0]): mates[letters(l[0][0])][r] = max(mates[letters(l[0][0])].get(r, 0), fits(l[0][0], r)); forms[letters(l[0][0])].add(k)
for k in list(lists):
    for r in list(lists[k]):
        l = lists[k][r]
        if not l or MARKED.search(l[0][0]) or 'آ' in l[0][0] or r in mates[letters(l[0][0])] or k in two: continue
        if fits(l[0][0], r) < 2 and max(bits(w[6] if len(w) > 6 else 0) for w in l) < 3 and any(v == 2 for v in mates[letters(l[0][0])].values()): del lists[k][r]; count['words without harakat that an article only uses'] += 1
        elif len(one := forms[letters(l[0][0])]) == 1 and '\u0651' not in (to := next(iter(one))):
            lists[to][r] = lists[k].pop(r); count['words without harakat joined to the only word with their letters'] += 1
            for p in places.pop((k, r), []): places[to, r].append(p); verb_[(to, r, p[0], *p[3:6])] = verb_[(k, r, p[0], *p[3:6])]
        elif mates[letters(l[0][0])]: loose += 1
    if not lists[k]: del lists[k]
# And the other way: no verb is built like وُقُوف, مُحِبّ or جَدِيد. One that an explanation was taken for (وُقوفهم) is the noun beside it
for k, by in lists.items():
    if len(letters(k)) < 4 or not re.search(f'^م[\u064f\u0650]|^ي|[وي](?!ا){H_}\u0651?$', k): continue
    for r, l in by.items():
        n = next((w for w in l if w[1] != 'v'), None)
        for w in [w for w in l if n and w[1] == 'v' and not w[3]]: n += [0] * (7 - len(n)); n[6] |= w[6] if len(w) > 6 else 0; l.remove(w); count['verbs that are the noun beside them'] += 1
print('words without harakat that stand by themselves, though the same letters with harakat stand under another root:', loose)
# The words that the books talk with: رَوَى, قال, أصل, معنى, شيء. They stand in the articles of hundreds of roots, and that an article has one says nothing. It is one of the article's words only where the book tells of it: وبابَ فلانٌ يَبِيبُ إذا حفر كُوَّةً, and not وأصلُها الدعاء or ورَوى المنذري
TOK = re.compile('[\u0621-\u0652\u0670]+'); FORM = re.compile('(?:^|\\s)[(]?[وف]?(?:ال)?(?:جمع|جميع|اسم|مصدر|تصغير|واحد|نسبه|نعت|فاعل|مونث|منه|سمي|سميت|رجل|امراه|ناقه|فرس|ارض)[\u0621-\u064a]{0,3}[\\s:،(]*$')
def talk():                                      # the words that stand, with these very harakat, in the text of one root out of a hundred or more
    want = {k for k, by in lists.items() if len(by) > 1}; seen, known = collections.Counter(), {}
    def of(t):
        t2 = re.sub('^[وف]\u064e?(?=.{4})', '', t); return {y for x in (t, t2) for y in (said(x), said(re.sub('^ال([\u0621-\u064a])\u0651?', r'\1', re.sub('^الْ', 'ال', x)))) if y in want}
    for f in sorted({*file_of.values()}):
        by = collections.defaultdict(set)
        for e in J(f'{TEXT}/e-{f:03d}.json'): by[e[0]].update(t for p in e[6] for t in TOK.findall(p))
        for s_ in by.values():
            here = set()
            for t in s_:
                if t not in known: known[t] = of(t)
                here |= known[t]
            seen.update(here)
    print('common words:', sum(n > len(file_of) // 100 for n in seen.values())); return {w for w, n in seen.items() if n > len(file_of) // 100}
TALK = talk()
OF_ROOT = {}; strong = lambda y: re.sub(WEAK[:-1] + 'ة]', '', y)
SPELT = re.compile('[)،(\\s]*ك(?!ذا|ذلك|ما |ان|ل |قول)[\u0621-\u064a]+[)\\s]*[:،]|\\W*(?:هو )?(?:علي )?(?:وزن|مفعول|فعل|ب(?:ال)?(?:كسر|فتح|ضم|همز|تشديد|تخفيف|تحريك|وزن|مد|قصر)|محركه|مهموز|مقصور|ممدود|ك\\S*(?:فعل|سحاب|كتاب|غراب|شداد|رمان|زبير|سميه|امير)|لغه(?:$|\\W)|مثلث|معروف|حرف|اسم (?:رجل|امراه|جبل|ارض)|[^.؛:]{0,20}(?:يجوز ان|ماخوذ|مشتق))')   # the book spells the word out, or says that it is one people use
def of_verb(y, r): OF_ROOT.setdefault((y, r), fits(y, r) == 2 and (not re.search(WEAK, r) or bool(re.search('[ويا]', y[1:])))); return OF_ROOT[y, r]
def tells(b, r, w, verb):                        # 2: the book tells of the word somewhere in the article of the root. 1: it says what the word means there, as it does of anything it quotes. 0: it only talks with it
    c, weak = letters(w), 0; x_ = re.compile('(?<![\u0621-\u0652])[وف]?[\u064e]?(?:ال)?[\u0651\u0652]?' + '[\u064b-\u0652\u0670]*'.join({'ا': '[اأإآ]' if i < len(c) - 1 else '[اأإآى]', 'ي': '[يى]'}.get(q, q) for i, q in enumerate(c)) + '[\u064b-\u0652]*' + ('(?:(?:ت[\u064b-\u0652]*)?(?:ه[\u064b-\u0652]*ا?)?|ت[\u064b-\u0652]*)' if verb is not False else '(?:[\u064b]ا|ا[\u064b])?') + '(?![\u0621-\u0652])')
    for e in load(r).get((r, b), []) if r in file_of else []:
        for t in e[6]:
            for m in x_.finditer(t):
                x = re.sub('^ال[\u0651\u0652]?', '', re.sub('^[وف]\u064e?(?=.{3})', '', m[0]) if c[0] not in 'وف' else m[0])
                if not agrees(x, w): continue
                before, after = plain_(t[max(0, m.start() - 30):m.start()]), plain_(t[m.end():m.end() + 60]); near = [re.sub('^[وف](?=[يا])', '', y) for y in re.findall('[\u0621-\u064a]+', re.split('[.؛]', after)[0])[:4]]
                if re.search('(?:^|\\s)[وف]?(?:هو|هي|ليس|كان|من|في|عن|علي|كل|بلا)\\s*$', before): continue
                if verb is not False and (near[:1] and 'اذا' in near or any(re.match('ي|ا.*ه$', y) and of_verb(y, r) for y in near[:2]) or any(y[-1] == 'ا' and y != c and strong(y) == strong(c) and strong(c) for y in near)): return 2
                if SPELT.match(after): return 2
                if verb is not True and (re.search('\u064bا?$|ا\u064b$', m[0]) and any(y != c and len(strong(c)) > 1 and strong(c) in strong(y) for y in re.findall('[\u0621-\u064a]+', before)[-4:]) or FORM.search(before.translate(str.maketrans('ةؤ', 'هو'))) or re.match('\\s*[)»]?\\s*[:]', after) and len(re.findall('[\u0621-\u064a]+', x := re.split('[.؛،:\n(⟧]', before)[-1])) < 3 and not SAY.search(x) and not re.search('(?:^|\\s)[وف]?(?:امرو|ام|بن|بني|عبد)\\s*$', x)): return 2
                if verb is not True and re.match('\\W[^.؛:]{0,25}\\s[(]?اي ', after): weak = 1
    return weak
def agrees(p, w):                                # may this print be the word: the same shadda and harakat, where the print has them
    mark = lambda t: [(m[1], set(m[2])) for m in re.finditer('([\u0621-\u064a])([\u064b-\u0652\u0670]*)', t)]; a, b = mark(p)[:len(mark(w))], mark(w)
    return len(a) == len(b) and all(i == len(b) - 1 or not x or not y or x == y or x == {'\u0651'} and '\u0651' in y for i, (x, y) in enumerate((x[1] - ({'\u0651', '\u0652'} if i == 0 else {'\u0652'}), y[1] - {'\u0652'}) for i, (x, y) in enumerate(zip(a, b))))
def rooted(k, by, claims, verb):                 # the roots of a word, the root of most books first, and the books of each; and the roots whose entries explain it though its letters are not theirs
    told = {r: books_of(k, r, verb, l) for r, l in by.items()}; its = {r: x for r, (x, _) in told.items()}; talks = k in TALK
    if talks:                                    # the root whose books tell the most of it stays, and another needs a book that tells of it
        T, kinds = {}, {w[1] == 'v' for l in by.values() for w in l}; is_verb = verb if verb is not None else next(iter(kinds)) if len(kinds) == 1 else None
        for r, l in by.items():
            got = [tells(b, r, l[0][0], is_verb) for b in range(len(books)) if any((its[r] | (x[6] if len(x) > 6 else 0)) >> b & 1 for x in l)]; T[r] = got.count(2) or (got.count(1) if got.count(1) > 2 else 0)
        front = max(sorted(T), key=lambda r: (T[r] > 0 and exact(by[r][0][0], r), T[r], exact(by[r][0][0], r), bits(its[r]))); second = sorted(map(bits, its.values()))[-2:][0] if len(its) > 1 else 0
        for r, l in by.items():                  # nor does the root go that has twice the books of any other, or that today's list gives as well
            if its[r] and not T[r] and r != front and not (exact(l[0][0], r) and not any(exact(x[0][0], q) for q, x in by.items() if q != r)) and bits(its[r]) < 2 * second and not any(w[3] or w[4] for w in by[r]) and not any(q == r for q, _ in two.get(k, [])): count['roots taken off words that their books only talk with'] += 1; its[r] = 0
    said_ = [r for r, _ in claims or []]; fit = {r: fits(l[0][0], r) for r, l in by.items()}; most = max(map(bits, its.values()))
    list_ = {r for r, l in by.items() if not places[k, r] and fit[r] == 2 and most < 3 and exact(l[0][0], r) and any(w[3] or w[4] for w in l)}      # the root of today's list counts as one book where hardly any book has the word: إِيصَال is of و ص ل
    good = [r for r in by if r not in said_ and (r in list_ or its[r] and told[r][1] and (fit[r] == 2 or fit[r] and 2 * bits(its[r]) >= most))]      # تَمَكَّن is under ك و ن in half of the books
    order = lambda r: (-bits(its[r]) - (r in list_), not exact(by[r][0][0], r), -fit[r], -max(w[4] or 0 for w in by[r]), not any(w[3] for w in by[r]), r)
    if not said_ and not any(bits(its[r]) == most for r in good): good.append(min(by, key=order))      # the root of most books is one, whatever its letters
    return said_ + sorted(good, key=order), [r for r in by if r not in said_ and r not in good], its
for k, by in lists.items():
    claims = two.get(k); by = {r: l for r, l in by.items() if l}
    if len(by) == 1 and not claims and k not in also_: words.append((k, 0, 1, list(by), [], by, None, {})); count['one root'] += 1; continue
    sets = [(v, {r: [w for w in l if (w[1] == 'v') == v] for r, l in by.items() if any((w[1] == 'v') == v for w in l)}) for v in (False, True)]; sets = [(v, x) for v, x in sets if x]; C = {r for r, _ in claims or []}
    if len(sets) == 2:                           # مَلَك the angel and مَلَكَ he owned are spelled alike: a noun and a verb whose roots are not the same are two words
        mine = [bool(C & set(x)) for _, x in sets]; got = [rooted(k, x, claims if m or not any(mine) else None, v) for (v, x), m in zip(sets, mine)]
        if set(got[0][0]) != set(got[1][0]):
            l = sorted(zip(sets, got, mine), key=lambda z: max(((bits(w[6] if len(w) > 6 else 0), w[4] or 0) for r in z[1][0] for w in z[0][1].get(r, ())), default=(0, 0)), reverse=True)
            for n, ((v, x), (rs, frm, its), m) in enumerate(l): words.append((k, n, 2, rs, frm, x, claims if claims and (m or not any(mine)) else None, its)); part[k, n] = 'v' if v else 'n'; doubt += [(k, r) for r in frm if its[r]]
            count['a noun and a verb of different roots'] += 1; continue
    rs, frm, its = rooted(k, by, claims, None); rs += [r for r in also_.get(k, ()) if r not in rs]; words.append((k, 0, 1, rs, [r for r in frm if r not in rs], by, claims, its)); doubt += [(k, r) for r in frm if its[r] and r not in rs]; count['several roots' if len(rs) > 1 else 'one root, though entries of others explain it' if any(its[r] for r in frm if r not in rs) else 'one root'] += 1
# ---- the table
if os.path.exists(OUT): os.remove(OUT)
c = sqlite3.connect(OUT); c.executescript("""create table words(id integer primary key, word text, said text, nth integer); create table roots(id integer primary key, root text unique);
create table word_roots(word integer references words, root integer references roots, book integer, volume integer, page integer, entry integer, paragraph integer, start integer, stop integer, how text, who text, quote text, entry_root text);
create table books(id integer primary key, key text, title text);""")
c.executemany('insert into books values(?,?,?)', [(i, b['id'], b['title']) for i, b in enumerate(index['books'])])
roots = sorted({r for w in words for r in w[3]} | set(fam)); rid = {r: i for i, r in enumerate(roots)}; c.executemany('insert into roots values(?,?)', list(enumerate(roots)))
sisters = collections.defaultdict(lambda: collections.defaultdict(int)); several = []      # the roots that go together -> the books that have any word of theirs under each
W, L = [], []; first_ = {}                                                    # said -> the first word that is said so: its spelling, its row in the list, its rows on the roots
family, found = collections.defaultdict(list), [collections.defaultdict(list) for _ in range(SHARDS)]
for i, (k, nth, same, rs, frm, by, claims, its) in enumerate(words):
    mine = [w for r in [*rs, *frm] for w in by.get(r, [])]; name = best(mine)[0]; W.append((i, name, k, nth)); all_ = 0; more = {}
    for r in rs:
        had = False; said_ = dict(claims or []).get(r, [])
        for id_, er, n, j, f, t, how, who in said_:
            b = books.index(id_)
            if b not in shown: continue
            e = entry(er, b, n); q = quote(er, b, n, j, f, t); page = [int(x) for x in ([m for m in re.findall('⟦(\\d+):(\\d+)⟧', ''.join(e[6][:j]) + e[6][j][:[m.start() for m in LET.finditer(e[6][j])][f]])] or [(e[3], e[4])])[-1]]
            L.append((i, rid[r], b, page[0], page[1], n, j, f, t, how, who or None, q, er)); had = True; all_ |= 1 << b
            more.setdefault('two', {}).setdefault(r, []).append([b, *page, n, j, f, t, er, int(how == 'states'), who, q])
        seen = set()
        for er in [r, *(frm if r == rs[0] else [])]:
            for b, v, p, n, j, f, t, ex in places[k, er]:
                if (b, er) in seen: continue
                seen.add((b, er)); L.append((i, rid[r], b, v, p, n, j, f, t, 'explains' if ex >= 2 else 'has', None, None, er)); had = True; all_ |= 1 << b
                if claims and not said_ and er == r: more.setdefault('two', {}).setdefault(r, []).append([b, v, p, n, j, f, t, er, -1, '', ''])
        if any(w[3] or w[4] for w in by.get(r, [])) or not had: L.append((i, rid[r], None, None, None, None, None, None, None, 'list', None, None, None))
    for w in mine: all_ |= w[6] if len(w) > 6 else 0
    for er in frm:
        l = sorted({(b, n) for b, v, p, n, j, f, t, ex in places[k, er] if ex >= 2})
        if l: more.setdefault('from', {})[er] = l
    at_ = {r: its.get(r, 0) | sum({1 << z[0] for z in more.get('two', {}).get(r, [])}) | (0 if nth else also_.get(k, {}).get(r, 0)) or telling(name, r) for r in rs} if len(rs) > 1 else {}      # قِطْمِير stands in the article ق ط م of some books too. So each sign beside a tree can name its books
    if claims: rs = sorted(rs, key=lambda r: -bits(at_.get(r, 0)))                # the root under which most books have the word comes first, and the page opens with it. Where they are even, the order stays
    if len(rs) > 1: more['at'] = {r: f'{v:x}' for r, v in at_.items() if v}
    if part.get((k, nth)): more['pos'] = part[k, nth]
    if k in common_: more['common'] = 1
    if k in extra and (not all_ or 'use' in extra[k]): more |= extra[k]
    if fixed.get(k) in rs: more['whole'] = 1                                          # whoever writes these letters means this word: سعديك, and not سَعْدِيّ with a pronoun
    c1 = letters(name)
    # what the books use it as, one letter after the books: a verb, a noun, the plural of one, an adjective, or a verb and a noun
    kinds = {'v' if w[1] == 'v' else 's' if w[1] == 'a' else 'l' if len(w) > 7 and re.search('pl(?!ace)', w[7] or '') else 'n' for w in mine}; kind = 'w' if 'v' in kinds and len(kinds) > 1 else kinds.pop() if len(kinds) == 1 else 'n'
    row = [name, ' '.join(rs), f'{all_:x}{kind}', *([more] if more else [])]
    if len(rs) > 1:
        several.append((row, rs, at_))
        for r in rs: sisters[frozenset(rs)][r] |= at_.get(r, 0)
    first_.setdefault(k, (name, row, by, same, rs, at_)); found[shard(c1)][c1].append((nth, (-bits(all_), -max(w[4] or 0 for w in mine)), row))
    # the word on the tree of each of its roots: a verb and a noun that are said alike are two fruits
    for r in rs:
        for verb in (True, False):
            g = [w for w in mine if (w[1] == 'v') == verb]
            if not g: continue
            w = list(best([x for x in by.get(r, []) if x in g] or g)); w += [0] * (7 - len(w)); known = max(g, key=lambda x: (bool(x[3]), x[4] or 0)); w[0] = best(g)[0]
            if not (MARKED.search(w[0]) and MARKED.search(name)): w[0] = name
            if not w[3]: w[2], w[3], w[4] = w[2] or known[2], known[3], known[4]
            w[5] = max(x[5] if len(x) > 5 else 0 for x in g); w[6] = 0
            for x in g: w[6] |= x[6] if len(x) > 6 else 0
            if claims:
                for z in more.get('two', {}).get(r, []): w[6] |= 1 << z[0]
            if same > 1 or not MARKED.search(name): w = w[:7] + [w[7] if len(w) > 7 else '', (name, row)]      # 99 and up: a word without its vowels is asked for by its own letters
            family[r].append(w)
# no book has قِطْمِير itself under ق ط م, but some have other words of ق ط م ر there: sister, the books that do
for row, rs, at_ in several:
    near = {r: f'{sisters[frozenset(rs)][r]:x}' for r in rs if not at_.get(r) and sisters[frozenset(rs)][r]}
    if near: count['words whose sisters tell of a root'] += 1; row[3:] = [{**(row[3] if len(row) > 3 else {}), 'sister': near}]
for k, w, l, s in bare_:                                                       # a place, a name, a borrowed word, a form that a book calls wrong: it is found, and stands under no root
    c1 = letters(w); found[shard(c1)][c1].append((0, (9, 0), [w, '', '0' + (l[1:] or 'n'), {'l': l[0], **({'src': s} if s else {})}]))
# a root whose words all have more books under another root, or that has no fruit: its page says who has them here. The words that a book explains there hang on it too
here, first = {}, {x[4][0] for x in first_.values() if x[4]}
for r in file_of:
    if r in family and r in first: continue
    if r not in family and (r in FRUIT['tool'] or r in FRUIT['empty']): here[r] = 'tool' if r in FRUIT['tool'] else 'empty'; count['roots without a word: ' + here[r]] += 1; continue
    ks = list(dict.fromkeys([said(w[0]) for w in fam.get(r, [])] + [k for k, v in also_.items() if r in v])); ks = [k for k in ks if k in first_ and first_[k][4]]; at_ = {k: also_.get(k, {}).get(r) or sum({1 << p[0] for p in places[k, r] if p[7] >= 2}) for k in ks}
    if not any(at_.values()): at_ = {k: sum({1 << p[0] for p in places[k, r]}) or telling(first_[k][0], r) for k in ks}
    l, has = [], r in family
    for k in ks:
        name, row, by, same, rs, of = first_[k]; there = [[x, f'{v:x}'] for x, v in of.items() if v and x != r and (x in rs or not l)]
        if not at_[k]: continue
        rows = by.get(r) or [w for v in by.values() for w in v]; w = list(best(rows)); w += [0] * (7 - len(w)); w[0] = name; w[5] = 3; w[6] = at_[k]; w = w[:7]
        if same > 1 or not MARKED.search(name): w += ['', (name, row)]
        has or family[r].append(w); l.append([name, f'{at_[k]:x}', there or [[rs[0], row[2][:-1]]]])
    if l: here[r] = l; count['bare roots that got the words of their books'] += 1
    elif not has: here[r] = [[first_[k][0], '', [[first_[k][4][0], first_[k][1][2][:-1]]]] for k in ks] or 'empty'; count['bare roots left'] += 1; print('no fruit:', r, here[r])
for rows in family.values():
    for w in rows:
        if len(w) > 8 and isinstance(w[8], tuple):                            # its place among those that the page finds under the same spelling
            name, row = w[8]; l = [r for _, _, r in sorted(found[shard(letters(name))][letters(name)], key=lambda x: (x[0], x[1]))]; bare = not MARKED.search(name)
            w[8] = 99 + [r is row for r in l if (r[0] == name if bare else MARKED.search(r[0]) and said(r[0]) == said(name))].index(True)
c.executemany('insert into words values(?,?,?,?)', W)
c.executemany('insert into word_roots values(' + ','.join('?' * 13) + ')', L); c.executescript('create index wr_word on word_roots(word); create index wr_root on word_roots(root); create index w_said on words(said);'); c.commit()
# ---- the site's files, out of it
def clear(d, ends):
    os.makedirs(d, exist_ok=True)
    for f in glob.glob(d + ends): os.remove(f)
clear(OFAM, '/f-*.json'); clear(OW, '/*.json'); out = collections.defaultdict(dict); own = lambda x: len(x) > 7 and ('place' in str(x[7]) or 'person' in str(x[7]))
for r, rows in family.items(): rows.sort(key=lambda x: (-(x[4] or 0), own(x), -bits(x[6]))); out[r[0]][r] = rows
for ch, d in out.items(): open(f'{OFAM}/f-{ord(ch):x}.json', 'w', encoding='utf-8').write(D(d))
# what a root page says when its words belong to another root by other books, or when it has none
open(f'{OFAM}/here.json', 'w', encoding='utf-8').write(D({r: l if isinstance(l, str) else l[:12] for r, l in sorted(here.items())}))
size = 0
for n, d in enumerate(found):
    s = D({k: [r for _, _, r in sorted(v, key=lambda x: (x[0], x[1]))] for k, v in d.items()}); size += len(s.encode()); open(f'{OW}/{n:03d}.json', 'w', encoding='utf-8').write(s)
n2 = c.execute('select count(*) from (select word from word_roots group by word having count(distinct root)>1)').fetchone()[0]
print(dict(count_), dict(count)); print(len(W), 'words,', len(L), 'links;', n2, 'words with two roots or more;', sum(map(len, family.values())), 'fruits;', size // 1000, 'KB for finding a word')
print('roots left with no word:', len(set(fam) - set(family)))
