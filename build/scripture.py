"""Is this line a verse of the Quran? Some books print a verse, or the words «وقوله: ...» before their comment on one, in the same way as a line of poetry, a saying or a hadith, and no verse may stand on the page as any of these. Everything follows from the text of the Quran itself (relations/quran/text, one file a sura), never from a list.
Two texts are held against each other letter by letter, without harakat, without the letters that the two spellings write differently (ا و ي and the hamza) and without the spaces, so «يا أيها» is «يَٰٓأَيُّهَا» and a verse cut in two halves is one.
find(line): (sura, verse, its first word, how many words of the line) where the whole line is from the Quran, or None.
judge(line, poet): 'verse', 'comment' (words about a verse or a line, no line themselves), 'unclear' (nearly all of it is a verse: a poet may have made a line of it, or a copyist a slip, and the rule can't tell) or 'line'."""
import json, glob, re, collections, os, sys, functools
MARKS = re.compile('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]'); bare = lambda t: MARKS.sub('', t); words = lambda t: re.findall('[\u0621-\u064a\u0671]+', bare(t))
once = lambda t: re.sub(r'(.)\1+', r'\1', t); keep = functools.lru_cache(1 << 18)
bones = keep(lambda w: re.sub(r'(.)\1+', r'\1', re.sub('[اأإآٱىيوؤئء]', '', re.sub('[ةت]$', 'ه', bare(w)))))      # «ٱلَّيۡلِ» is «الليل», and «رَحۡمَتَ» is «رحمة»
# the letters once more, with و and ي inside the word: what agrees in these too is the same words for certain
firm = keep(lambda w: re.sub('ى|(?<=.)ي$', '', re.sub('[اأإآٱؤئء]', '', re.sub('[ةت]$', 'ه', bare(re.sub('ى(?=\u0670)|و(?=\u0670[ةه])', 'ا', w.replace('\u06e7', 'ي')))))).replace('برهيم', 'برهم'))      # the Quran writes «إبرهم» too
SAYS = r'(?:(?:[وف]?(?:أما |اما )?(?:[ك]?قوله|قول الله|قال الله)|[وف]?قرئ|[وف]?قرأ(?:\s+بعضهم)?)(?:\s+(?:تعالى|تعالي|عز وجل|جل وعز|سبحانه|تبارك وتعالى))*\s*(?:«[٠-٩\d]+»)?\s*:?\s*)'
LEAD, BEFORE = re.compile(r'^[\s\[(«"﴿]*' + SAYS), re.compile(r'(?:^|[\s\[(«"])[وف]?(?:أما |اما )?[ك]?قوله(?=[\s:«])')
GOD, HIS = re.compile(r'(?:قال|قول|يقول) اللا?ه (?:تعالى|عز وجل|جل وعز|تبارك وتعالى)'), re.compile(r'قوله (?:تعالى|عز وجل|جل وعز|تبارك وتعالى)')
# the place in the Quran that an editor puts after a verse: «[يوسف/ ٩١]»
PLACE = re.compile(r'\[[^\]]*[٠-٩\d][^\]]*\]?'); CITED = re.compile(r'\[\s*[\u0621-\u064a ]+\s*[:/]\s*[٠-٩\d]|[\u0621-\u064a] [٠-٩\d]{1,3}/ ?[٠-٩\d]{1,3}')
COMMENT, TALK = re.compile(r'^[\s\[(«"]*[وف]?(?:أما |اما )?[ك]?(?:قوله|قول الله|قال الله)(?=[\s:«])'), re.compile(r'(?:^|\s)(?:إلخ|الخ|آخره|البيت|الآية|أي|اي|يريد|يعني|يقول|يقال)(?![\u0621-\u064a])')
# what the books say of a reading of a verse, with the sura in brackets or a reader named: «وقول ابن عامر: واتبعتهم ذرياتهم ... ألحقنا بهم ذرياتهم أنه جمع الموضعين»
SURA, READ = re.compile(r'\[\s*[\u0621-\u064a ]+\s*[:/]\s*[٠-٩\d]'), re.compile(r'(?:^|\s)[وفبلك]{0,2}(?:قراءة|قراءته|قراءتهم|القراءة|القراءتين|قرأ|قرأها|قرئ|قرؤوا|قرءوا|الآية|التنزيل)(?![\u0621-\u064a])')
KEY = 5
class Quran:
    def __init__(self, folder=None, suras=None):
        self.s, self.firm, self.at = [], [], collections.defaultdict(list)
        for verses in suras or [json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(folder + '/*.json'))]:
            t, start, end, p, f = [], {}, {0}, 0, {0: (0, 0)}; h = []
            for a, v in enumerate(verses):
                for n, w in enumerate(v.split(' ')):
                    if not words(w): continue
                    x = bones(''.join(words(w))); start.setdefault(p, (a + 1, n + 1)); t.append(x); p += len(x); end.add(p); h.append(firm(w)); f[p] = (f[p][0] if x == '' and p in f else len(h), len(h))      # «أو» has none of the letters that count, so it may belong to the words before it or not
            self.s.append((''.join(t), start, end)); self.firm.append((h, f))
        if len(self.s) != 114: raise SystemExit(f'the text of the Quran is not whole in {folder}: {len(self.s)} suras')
        for k, (t, start, _) in enumerate(self.s):
            for p in start: self.at[t[p:p + KEY]].append((k, p))
    of = classmethod(lambda c, suras: c(suras=suras))
    def own(self, t): return [w for w in (bones(x) for x in words(LEAD.sub('', bare(PLACE.sub(' ', t))))) if w]
    def same(self, t):         # the whole line is there: 2 where its words agree in every letter that the two spellings share, 1 where they only seem to
        own = [w for w in re.findall('[\u0610-\u061a\u0621-\u065f\u0670\u0671\u06d6-\u06ed]+', LEAD.sub('', PLACE.sub(' ', t.replace('\u0640', '')))) if words(w)]; line, me, got = ''.join(map(bones, own)), once(''.join(map(firm, own))), 0      # a book may begin after the و of the verse, or add one
        for k, p in self.at.get(line[:KEY], ()) if len(line) >= KEY else ():
            b, _, end = self.s[k]; h, f = self.firm[k]; q = p + len(line)
            if q in end and b.startswith(line, p):
                got = 1
                for n in range(f[q][0], f[q][1] + 1):
                    x = ''
                    while n and len(once(x)) < len(me): n -= 1; x = h[n] + x
                    if once(x).lstrip('وي') == me.lstrip('وي'): return 2
        return got
    def longest(self, l):      # the longest stretch of whole words that the Quran has: (letters, words, sura, where)
        best, line, at = (0, 0, 0, 0), ''.join(l), [0]
        for w in l: at.append(at[-1] + len(w))
        stop = {p: i for i, p in enumerate(at)}
        for i in range(len(l)):
            p = at[i]
            if len(line) - p <= best[0]: break
            for k, j in self.at.get(line[p:p + KEY], ()):
                t, _, end = self.s[k]; n = KEY; m = min(len(line) - p, len(t) - j)
                if m <= best[0] or line[p:p + best[0]] != t[j:j + best[0]]: continue
                n = max(KEY, best[0])
                while n < m and line[p + n] == t[j + n]: n += 1
                while n and not (p + n in stop and j + n in end): n -= 1
                if n > best[0]: best = (n, stop[p + n] - i, k, j)
        return best
    def nearly(self, l):       # how much of the line is one verse, when one word of it, on each side of the longest stretch, may be another: a slip of the pen, or a poet's
        n, k, s, p = self.longest(l); size = sum(map(len, l)) or 1
        if k < 2: return 0
        line, (t, start, _), c, i, got = ''.join(l), self.s[s], 0, 0, n
        at = line.find(t[p:p + n])
        while c < at: c += len(l[i]); i += 1
        on, to = ''.join(l[i + k + 1:]), next((x for x in range(p + n + 1, min(p + n + 12, len(t))) if x in start), None); m = 0
        while to is not None and m < len(on) and to + m < len(t) and on[m] == t[to + m]: m += 1
        if m >= KEY: got += m
        on, to, m = ''.join(l[:max(i - 1, 0)]), next((x for x in range(p - 1, max(p - 12, 0), -1) if x in start), None), 0
        while to is not None and m < len(on) and to - m > 0 and on[-1 - m] == t[to - m - 1]: m += 1
        if m >= KEY: got += m
        return got / size
    def find(self, t, least=3):
        l = self.own(t); n, k, s, p = self.longest(l)
        if len(l) < least or n < sum(map(len, l)) or n < 6: return None
        return (s + 1, *self.s[s][1][p], k)
    def judge(self, t, named=False, small=3):      # named: a book says whose words they are, a poet's, the Prophet's or the people's in a proverb
        b = bare(t); l = self.own(t); size = sum(map(len, l)) or 1; n, k, *_ = self.longest(l); halves = b.split('...'); two = len(halves) > 1 and len(words(halves[1])) > 1
        if n == size and (len(l) >= small or len(l) == 2 and CITED.search(b)) and n > 5:
            sure = self.same(t)
            if sure == 2 or size > 17: return 'verse'
            if size > 11: return 'unclear'
        near = self.nearly(l) if k > 1 and len(l) > 3 and size > 11 and n >= .3 * size else 0
        if named: return 'unclear' if near >= .85 else 'line'          # a poet may take words of a verse into a line of his own
        if GOD.search(b) and k > 2 or HIS.search(b) or COMMENT.match(b) and TALK.search(b): return 'comment'
        # «وقوله: ...» begins a comment, on a verse or on a line of poetry. What has two halves and nothing of a comment in it is a line all the same
        if COMMENT.match(b) and not (two and len(l) < 15 and min(len(words(x)) for x in halves[:2]) > 2 and k < 4): return 'comment'
        if k > 4 and (len(l) > 20 or '﴿' in t or BEFORE.search(b)) or k > 2 and CITED.search(b) and (SURA.search(b) or 2 * n > size) or k > 3 and 'قال تعالى' in b: return 'comment'
        # no half of a line of poetry has nine words. What is longer is the book's own speech, and with words of a verse in it, or a word of its readings, it speaks of the verse
        long = max(len(words(x)) for x in halves) > 8; read = READ.search(b)
        if SURA.search(b) or '﴿' in t and k > 1 and long or read and k > 1 and long or k > 2 and 'الآية' in b.split(): return 'comment'
        said = re.search('﴿([^﴾]{6,})', t); said = said and self.own(said[1]); said = said and (lambda r: r[1] > 2 and r[0] >= .7 * sum(map(len, said)))(self.longest(said))      # the words that the book itself puts between ﴿ and ﴾
        if k > 2 and (long and n > 9 or said): return 'unclear'
        return 'unclear' if near >= .7 or k > 3 and size > 11 and n >= .75 * size else 'line'
def note(what, kind, text, *place):
    "what the rule moved, for the count, and what it can't tell, for a look: LOOK is a file of this build, one line of json for each"
    if os.environ.get('LOOK'): open(os.environ['LOOK'], 'a', encoding='utf8').write(json.dumps([what, kind, text, *place], ensure_ascii=False) + '\n')
if __name__ == '__main__':         # scripture.py LOOK: the counts, and where the unclear lines stand. The log of a build is public, so no text of a book goes into it
    l = [json.loads(x) for x in open(sys.argv[1], encoding='utf8')] if os.path.exists(sys.argv[1]) else []; n = collections.Counter((x[0], x[1]) for x in l); of = lambda w: ', '.join(f'{c} {k}' for (a, k), c in sorted(n.items()) if a == w) or 'none'
    print('verses of the Quran that books print as something else, moved or left out:', of('verse')); print('words about a verse or a line, left out:', of('comment')); print('unclear, left out and for a look:', of('unclear'))
    for x in l:
        if x[0] == 'unclear': print('  for a look:', x[1], *x[3:])
