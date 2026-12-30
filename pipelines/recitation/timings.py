"""When each word of a verse is recited, for one reciter, on the words of the Quran text that the site shows. Run by hand once for each reciter; its result is kept in texts/recitation/.
usage: timings.py CLONE_OF_quran-word-timings FILE_ID QURAN_TEXT_DIR OUT.json.gz        such as Husary_128kbps, .data/relations/quran/text
The source (github.com/muslimappuz/quran-word-timings, CC BY 4.0) counts the words of Tanzil's simple text. The site shows the Uthmani text, where 366 verses have one or two words fewer: يا أيها is two words there and one here. The letters are walked side by side, so each time goes to the word it belongs to.
Out: one list for each sura, one list for each verse: word, start, length, word, start, length ... in hundredths of a second. The first word is 0. A word that he says again stands again. The basmala above a first verse is not in its recording and has no number.
"""
import gzip, json, re, sys
clone, name, text, out = sys.argv[1:]
J = lambda p: json.load(open(p, encoding='utf-8'))
simple = J(clone + '/text/quran-simple-tanzil.json'); T = json.loads(gzip.open(f'{clone}/data/{name}.json.gz').read())
if '~s' in T: sys.exit(f'{name}: some suras are timed on a recording of the whole sura, not verse by verse')
word = lambda w: re.search('[\u0621-\u064a]', w)
# The letters that both spellings write alike. Left out: vowels and every seat of a hamza, a ن that tajwid joins to the next letter (أن لو, ألو), and the second ل of الليل. ص stands for س in two words (يبصط)
def same(a, b):
    a, b = (re.sub('ل+', 'ل', re.sub('[^بتثجحخدذرزسشصضطظعغفقكلمه]', '', x.replace('ة', 'ت'))) for x in (a, b))
    return a == b or a.replace('ص', 'س') == b.replace('ص', 'س')
CALL = {'يَا', 'وَيَا', 'هَا'}                                                              # these lean on the word after them
def onto(short, long, k):
    """For each word of the simple text, the word of the site's text it is part of."""
    if len(short) == len(long):
        if not all(map(same, short, long)): sys.exit(f'{k}: as many words in both texts, but not the same')
        return list(range(len(long)))
    best = {(0, 0): (0, [])}
    for i, w in enumerate(short):
        for n in range(len(long)):
            if (i, n) not in best: continue
            cost, to = best[i, n]
            for m in (1, 2, 3):
                group = long[n:n + m]
                if len(group) < m or not same(''.join(group), w): continue
                c = cost + (group[-1] in CALL)
                if c < best.get((i + 1, n + m), (99,))[0]: best[i + 1, n + m] = c, to + [i] * m
    if (len(short), len(long)) not in best: sys.exit(f'{k}: the two texts could not be laid side by side')
    return best[len(short), len(long)][1]
book, joined, again = [], 0, 0
for s in range(1, 115):
    ours, sura = J(f'{text}/{s:03}.json'), []
    for a, (t, u) in enumerate(zip(ours, simple[s - 1]), 1):
        k = f'{s}:{a}'; w = t.split(' ')[4 if a == 1 and s not in (1, 9) else 0:]; l = [x for x in u.split(' ') if word(x)]; to = onto(w, l, k); joined += len(w) != len(l)
        x = T[k]; v = []
        for f, z, b, e in zip(x[::4], x[1::4], x[2::4], x[3::4]):
            for n in range(f, z):
                n = to[n]; b1, e1 = round(b / 10), round(e / 10)
                if v and v[-1][0] == n: v[-1][2] = e1 - v[-1][1]
                else: v.append([n, b1, e1 - b1])
        if {q[0] for q in v} != set(range(len(w))): sys.exit(f'{k}: a word has no time')
        if any(p[1] > q[1] for p, q in zip(v, v[1:])): sys.exit(f'{k}: the times are not in order')
        again += len(v) > len(w); sura.append([c for q in v for c in q])
    if len(sura) != len(ours) or len(ours) != len(simple[s - 1]): sys.exit(f'{s}: the verses differ')
    book.append(sura)
open(out, 'wb').write(gzip.compress(json.dumps(book, separators=(',', ':')).encode(), 9, mtime=0))
print(f'{name}: {sum(map(len, book))} verses, every word has a time; {joined} had other word breaks and were matched by their letters; in {again} he says something again')
