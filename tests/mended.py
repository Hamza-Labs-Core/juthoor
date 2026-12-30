"""What Shamela's copy damaged is mended, and nothing else is touched. usage: python3 tests/mended.py [page/data]     with the folder, every file made for the site is looked at too"""
import glob, json, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../build'); import mend as M
bad = 0
def ok(n, c, x=''):
    global bad; bad += not c; print('ok  ' if c else 'FAIL', n, x)
fix = lambda s: M.mend(s, M.edits(s)); B = M.BLESS
for was, now in ((B + 'فَأَدْخَلْتُ', B + ' فَأَدْخَلْتُ'), (B + 'قال', B + ' قال'), ('رَحِمَه اللهاُ تعالَى', 'رَحِمَه اللهُ تعالَى'), ('حُجْنَ' + B + 'نٌ', 'حُجْنَةٌ'), ('حَيّان ' + B + 'ي شَرْح', 'حَيّان فِي شَرْح')): ok(now[-20:], fix(was) == now, fix(was)[-24:])
for s in (B + ' قال', B + '، قال', 'صَلُّوا عَلَيْهِ وسَلِّموا', 'عَلَيْهِ وسلموا', 'اللَّهَا: جمع لَهَاةٍ', 'اللُّهَا بالضم', 'رضي الله عنه', 'يا اللهُ', 'والله أعلم'): ok('left alone: ' + s[-16:], fix(s) == s)
s = 'قال عبد اللهاِ بن عمر'; E = M.edits(s); k = len(M.letters('قال عبد اللهاِ')); n = M.mend(s, E); L = M.letters(n); ok('places move with the letters', n[L[M.shift_letters(s, E, k, False)]:] == 'بن عمر')
s = B + 'فأدخلت'; E = M.edits(s); a, b = M.shift(E, len(B)), M.shift(E, len(s), True); ok('and marks', M.mend(s, E)[a:b] == 'فأدخلت'); ok('and a mark that ends before the space', M.mend(s, E)[M.shift(E, 0):M.shift(E, len(B), True)] == B)
# words stuck together are parted only when they are on the list (texts/joined.tsv), whatever their vowels
for was, now in (('يَا قَوْمبَيْضَتَكُمْ لَا', 'يَا قَوْم بَيْضَتَكُمْ لَا'), ('قومبيضتكم', 'قوم بيضتكم')): ok(now, fix(was) == now, fix(was))
for s in ('الْمُسْتَشْفَيَاتُ', 'فَأَسْقَيْنَاكُمُوهُ', 'عَبْدَلِيٌّ'): ok('left whole: ' + s, fix(s) == s)
rows = [l.rstrip('\n').split('\t') for l in open(os.path.dirname(os.path.abspath(__file__)) + '/../texts/joined.tsv', encoding='utf-8') if not l.startswith('#')]; ok('the list is in order', len({r[0] for r in rows}) == len(rows) and all(len(r) == 2 and 1 < int(r[1]) < len(r[0]) - 1 for r in rows), len(rows))
import poets as P
for was, now in (('قيط الايادي', 'لقيط الايادي'), ('القيط بن زراره', 'لقيط بن زراره'), ('بيد بن ابو ربيعه', 'لبيد بن ابي ربيعه'), ('ا بن هرمه', 'ابن هرمه'), ('بن أحمر', 'ابن أحمر'), ('العين المنقري', 'اللعين المنقري'), ('ه ابو العباس ثعلب', ''), ('لبيد', 'لبيد'), ('العين بن فلان', 'العين بن فلان')): ok(f'the poet {was}', P.whole(was) == now, P.whole(was))
if len(sys.argv) > 1:
    names, stars = set(), 0
    for f in glob.glob(sys.argv[1] + '/said/x-*.json'):
        for l in json.load(open(f, encoding='utf-8')).values():
            for x in l:
                if x.get('k') == 'p': stars += any('*' in h for h in x['t']); names |= {b[0] for b in x.get('by') or []} | ({x['bn'][0]} if x.get('bn') else set())
    ok('no line of poetry holds what the book says after it', not stars, stars); cut = sorted(n for n in names if P.whole(n) != n); ok('no poet lost a letter of the name', len(names) > 1000 and not cut, f'{len(names)} names {cut[:5]}')
    n, hurt = 0, []; joined = re.compile('^وسلم(?:قال|في|كان|على|من|عن|أنه)\t', re.M)
    for f in glob.glob(sys.argv[1] + '/**/*', recursive=True):
        if not f.endswith(('.json', '.txt')): continue
        t = open(f, encoding='utf-8').read(); n += 1; hurt += [f] * (bool(re.search('الله\u0627[\u064b-\u0650]|' + B + '[\u0621-\u063a\u0641-\u0652]', t)) or '/check/' in f and bool(joined.search(t)))
    ok('no such damage left in the site', n > 1000 and not hurt, f'{n} files, {hurt[:3]}')
print(f'{bad} failed' if bad else 'mended as it should be'); sys.exit(bool(bad))
