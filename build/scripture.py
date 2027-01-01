"""Is this line a verse of the Quran? Some books print a verse, or the words «وقوله: ...» before their comment on one, in the same way as a line of poetry, and no verse may stand on the page as a poem. Everything follows from the text of the Quran itself (relations/quran/text, one file a sura), never from a list.
find(line): (sura, verse, the number of its first word, how many words) where all the words of the line are words of the Quran in their order, or None. prose(line, poet): is it no line of poetry at all?"""
import json, glob, re, collections
MARKS = re.compile('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]'); bare = lambda t: MARKS.sub('', t); words = lambda t: re.findall('[\u0621-\u064a\u0671]+', bare(t))
# a word without what the two spellings write differently: «ٱلصَّلَوٰةِ» and «الصلاة», «إبراهيم» and «إبراهم»
bones = lambda w: re.sub('[اأإآٱىيوؤئء]', '', bare(w)).replace('ة', 'ه') or '-'
SAYS = r'(?:(?:[وف]?(?:أما |اما )?(?:[ك]?قوله|قول الله|قال الله)|[وف]?قرئ|[وف]?قرأ(?:\s+بعضهم)?)(?:\s+(?:تعالى|تعالي|عز وجل|جل وعز|سبحانه|تبارك وتعالى))*\s*(?:«[٠-٩\d]+»)?\s*:?\s*)'
LEAD, BEFORE, GOD, PLACE = re.compile(r'^[\s\[(«"﴿]*' + SAYS), re.compile(r'(?:^|[\s\[(«"])[وف]?(?:أما |اما )?[ك]?قوله(?=[\s:«])'), re.compile(r'(?:قال|قول|يقول) اللا?ه (?:تعالى|عز وجل|جل وعز|تبارك وتعالى)'), re.compile(r'\[[^\]]*[٠-٩\d][^\]]*\]?')
COMMENT, TALK = re.compile(r'^[\s\[(«"]*[وف]?(?:أما |اما )?[ك]?(?:قوله|قول الله|قال الله)(?=[\s:«])'), re.compile(r'(?:^|\s)(?:إلخ|الخ|آخره|البيت|الآية|أي|اي|يريد|يعني|يقول|يقال)(?![\u0621-\u064a])')
class Quran:
    def __init__(self, folder=None, suras=None):
        self.s, self.at = [], collections.defaultdict(list)
        for verses in suras or [json.load(open(f, encoding='utf8')) for f in sorted(glob.glob(folder + '/*.json'))]:
            l = [(bones(x[0]), a + 1, n + 1) for a, t in enumerate(verses) for n, w in enumerate(t.split(' ')) if (x := words(w))]; self.s.append(l)
            for i in range(len(l) - 2): self.at[l[i][0], l[i + 1][0], l[i + 2][0]].append((len(self.s) - 1, i))
        if len(self.s) != 114: raise SystemExit(f'the text of the Quran is not whole in {folder}: {len(self.s)} suras')
    of = classmethod(lambda c, suras: c(suras=suras))
    def longest(self, l):      # the longest run of words that the Quran has: (how many, sura, where)
        best = (0, 0, 0)
        for i in range(len(l) - 2):
            for k, j in self.at.get(tuple(l[i:i + 3]), ()):
                s, n = self.s[k], 3
                while i + n < len(l) and j + n < len(s) and l[i + n] == s[j + n][0]: n += 1
                if n > best[0]: best = (n, k, j)
        return best
    def own(self, t): return [bones(w) for w in words(LEAD.sub('', bare(PLACE.sub(' ', t))))]
    def find(self, t):
        l = self.own(t); n, k, j = self.longest(l)
        if len(l) < 3 or n < len(l): return None
        return (k + 1, self.s[k][j][1], self.s[k][j][2], n)
    def prose(self, t, poet=False):
        b = bare(t); l = self.own(t); n = self.longest(l)[0]; halves = b.split('...'); two = len(halves) > 1 and len(words(halves[1])) > 1
        if len(l) > 2 and n == len(l) or GOD.search(b) and n > 2 or re.search(r'قوله (?:تعالى|عز وجل|جل وعز|تبارك وتعالى)', b): return True         # a verse, whoever is said to have made a poem of it
        talk = COMMENT.match(b) and TALK.search(b)
        if poet and not talk: return False                                                        # a poet may take words of a verse into a line of his own
        # «وقوله: ...» begins a comment, on a verse or on a line of poetry. What has two halves and nothing of a comment in it is a line all the same
        if COMMENT.match(b): return bool(talk) or not (two and len(l) < 15 and min(len(words(x)) for x in halves[:2]) > 2 and n < 4)
        return n >= 4 and n >= .75 * len(l) and (not two or '﴿' in t) or n >= 5 and (len(l) > 20 or '﴿' in t or bool(BEFORE.search(b)))
