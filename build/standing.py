"""What the sources say of a word: that it is wrong, weak, borrowed, the better of two (texts/all-words/labels.tsv, misspelled.tsv), and the word of the books that a spoken word is (spoken.tsv). usage: standing.py PAGE_DATA_DIR
Writes st/NNN.json, cut as w/NNN.json is: { letters: [[word, its first root, [[what, source, volume, page, who says it, by way of whom, the other form, language, 1 if of one meaning only], ...]], ...], "~": { letters of a spoken word: [words of the books] } }, and st/sources.json. fu/NNN.json has the fusha word of a borrowed or spoken one, from fusha.tsv.xz: { letters: [[its spellings, s spoken or w written, [[what, fusha word, 1 if it opens a page, sources], ...]], ...] }, a source by its number in the list "?". A source is the number of a book of the site, or the short name of another in sources.json
Runs after shards.py: a word that is called wrong has two columns more, [[book, volume, page], ...] for the books that use this very word themselves, and the numbers of those that only bring it to call it wrong too"""
import collections, glob, json, lzma, multiprocessing, os, re, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from letters import letters, shard
OUT = sys.argv[1]; ALL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'texts', 'all-words')
ids = {b['id']: i for i, b in enumerate(json.load(open(f'{OUT}/s/page.json', encoding='utf-8'))['books'])}; at = [{} for _ in range(256)]; n = collections.Counter(); num = lambda x: int(x) if x.isdigit() else x
for f in ('labels', 'misspelled'):
    for line in open(f'{ALL}/{f}.tsv', encoding='utf-8'):
        w, nth, root, say, src, v, p, *rest = line.rstrip('\n').split('\t'); c = letters(w); l = at[shard(c)].setdefault(c, []); row = next((x for x in l if x[0] == w and x[1] == root), None)
        if not row: l.append(row := [w, root, []])
        x = [say, [ids.get(s, s) for s in src.split()] if say == 'accepted' else ids.get(src, src), num(v), num(p), *rest[:4], num(rest[4])]
        while x and x[-1] == '': x.pop()
        row[2].append(x); n[say] += 1
for line in open(f'{ALL}/spoken.tsv', encoding='utf-8'):
    a, b = line.rstrip('\n').split('\t'); c = letters(a); l = at[shard(c)].setdefault('~', {}).setdefault(c, [])
    if b not in l: l.append(b); n['spoken'] += 1
# A word is wrong when a source calls it so and no other book has it. So the books are read for every word that is called wrong: who else writes it, and does not bring it only to say the same of it. No number of books decides, one is enough
H = '\u064b-\u0652\u0670'; HA = re.compile(f'[{H}]'); bare = lambda s: HA.sub('', s); TOK = re.compile(f'[\u0621-\u064a][\u0621-\u064a{H}]*')
def said(w):                                                             # the word as it is said: with no ending, and no mark that another one tells already
    w = re.sub('[\u064b-\u0650]+$', '', re.sub('[\u0652\u0670]', '', w)); w = re.sub('\u064e(?=ا)|\u064f(?=و(?![\u064b-\u0651]))|\u0650(?=ي(?![\u064b-\u0651]))', '', w); return re.sub('^اِ', 'ا', re.sub('([\u064b-\u0650])\u0651', '\u0651\\1', w))
def whole(t):                                                            # the word in a print, with and without what is joined before it. A ب, ل or ك is known by its harakah
    b = bare(t); o = [t]
    for p in ('و', 'ف', 'ال', 'وال', 'فال', 'بال', 'كال', 'ب', 'ل', 'ك'):
        if b.startswith(p) and len(b) - len(p) > 1 and not (p in 'بلك' and not re.match('.[\u064e\u0650]', t)):
            i = k = 0
            while k < len(p): k += not HA.match(t[i]); i += 1
            while HA.match(t[i]): i += 1
            o.append(re.sub('^(.)\u0651', r'\1', t[i:]) if p.endswith('ال') else t[i:])
    return o
blames = lambda s: s[0] in ('wrong', 'spelling') and not (len(s) > 8 and s[8])
faulted = collections.defaultdict(list)                                  # the letters -> the words that are called wrong, and whether the letters themselves are what is wrong
lettered = {letters(r[0]) for f in glob.glob(f'{OUT}/w/[0-9]*.json') for k, l in json.load(open(f, encoding='utf-8')).items() if k not in ('!', '+') for r in l if int(r[2][:-1], 16)}
for d in at:
    for c, l in d.items():
        if c != '~':
            for w, r, s in l:
                b = [x for x in s if blames(x)]
                if b: faulted[bare(w)].append((w, said(w), c not in lettered and all(len(x) > 6 and x[6] and letters(x[6]) != c for x in b)))
NO = '(?:لا|ولا|فلا|لم|ولم|ليس|وليس|ما|وما)'; BEFORE = re.compile(f'{NO} (?:تقل|تقول|نقول|اقول|يقال|يقل|يقولون|يقولوا|تقولن|يجوز|يجز|يجي|يجيء|يعرف|اعرف|يسمع|يكون|يات)[^.؛]{{0,22}}$|(?:العامه|العوام|عامه|المحدثين|المحدثون|الناس)[^.؛]{{0,30}}$|(?:خطا|غلط|لحن|تصحيف|تحريف|انكر|منع|وهم|من قال|ابي)[^.؛]{{0,14}}$')
AFTER = re.compile(f'^[^؛]{{0,26}}(?:خطا|غلط|لحن|تصحيف|تصحف|تحريف|محرف|مصحف|مولده?|عاميه|العامه|وهم فاحش|ليس بشي|ليس بصحيح|لا يصح|ليس من كلام|منكره?|لا يعرف|لا يجوز|لا يقال|لا خير فيه)(?![ء-ي])|^[^؛.]{{0,12}}{NO} (?:يعرف|يقال|يسمع|يجوز|تقل)')
plain = lambda s: re.sub('[أإآ]', 'ا', bare(s)).replace('ى', 'ي').replace('ة', 'ه')
def read(f):
    o = {}
    for r, b, h, v, p, i, paras, *_ in json.load(open(f, encoding='utf-8')):
        for t in paras:
            for m in TOK.finditer(t):
                for x in whole(m[0]):
                    for w, sound, alone in faulted.get(bare(x), ()):
                        if not (said(x) == sound or alone and not HA.search(x[:-1])) or o.get((w, b), (0,))[0] == 1: continue
                        o[w, b] = (0, v, p) if BEFORE.search(plain(t[max(0, m.start() - 90):m.start()])) or AFTER.search(plain(t[m.end():m.end() + 70])) else (1, v, p)
    return o
uses = {}
with multiprocessing.get_context('fork').Pool(min(4, os.cpu_count() or 1)) as pool:
    for o in pool.imap(read, sorted(glob.glob(f'{OUT}/s/e-*.json')), 4):
        for k, x in o.items():
            if k not in uses or x[0] > uses[k][0]: uses[k] = x
by_word = collections.defaultdict(dict)
for (w, b), x in uses.items(): by_word[w][b] = x
for d in at:
    for c, l in d.items():
        if c == '~': continue
        for row in l:
            own = {s[1] for s in row[2] if blames(s)}
            if not own: continue
            got = {b: x for b, x in sorted(by_word[row[0]].items()) if b not in own}; has = [[b, *x[1:]] for b, x in got.items() if x[0]]; row += [has, [b for b, x in got.items() if not x[0]]]; n['called wrong, and others have them' if has else 'called wrong, and nobody else has them'] += 1
shutil.rmtree(f'{OUT}/st', ignore_errors=True); os.makedirs(f'{OUT}/st'); size = 0
for i, d in enumerate(at): s = json.dumps(d, ensure_ascii=False, separators=(',', ':')); size += len(s.encode()); open(f'{OUT}/st/{i:03d}.json', 'w', encoding='utf-8').write(s)
J = lambda f: json.load(open(f'{ALL}/{f}.json', encoding='utf-8')); more = J('fusha-sources'); names = J('sources'); json.dump({**{k: {**more[k], **v, 'ar': more[k]['ar']} if k in more else v for k, v in names.items()}, **{k: v for k, v in more.items() if k not in names}}, open(f'{OUT}/st/sources.json', 'w', encoding='utf-8'), ensure_ascii=False)
keys = list(more); fu, group = [{} for _ in range(256)], {}
for line in lzma.open(f'{ALL}/fusha.tsv.xz', 'rt', encoding='utf-8'): w, g, say, t, opens, src = line.rstrip('\n').split('\t'); group.setdefault((letters(w), g, w), []).append([say, t, int(opens or 0), [keys.index(s) for s in src.split()]])
for (c, g, w), l in group.items():                                       # spellings of which the same is said stand together
    if c: at_ = fu[shard(c)].setdefault(c, []); row = next((r for r in at_ if r[1] == g and r[2] == l), None); row[0].append(w) if row else at_.append([[w], g, l])
shutil.rmtree(f'{OUT}/fu', ignore_errors=True); os.makedirs(f'{OUT}/fu'); big = 0
for i, d in enumerate(fu): s = json.dumps({'?': keys, **d}, ensure_ascii=False, separators=(',', ':')); big += len(s.encode()); open(f'{OUT}/fu/{i:03d}.json', 'w', encoding='utf-8').write(s)
print('fusha words:', len(group), 'words', big // 1000, 'KB'); print('what is said of words:', dict(n), size // 1000, 'KB')
