"""What Shamela's copy damaged is mended, and nothing else is touched. usage: python3 tests/mended.py [page/data]     with the folder, every file made for the site is looked at too"""
import glob, os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../build'); import mend as M
bad = 0
def ok(n, c, x=''):
    global bad; bad += not c; print('ok  ' if c else 'FAIL', n, x)
fix = lambda s: M.mend(s, M.edits(s)); B = M.BLESS
for was, now in ((B + 'فَأَدْخَلْتُ', B + ' فَأَدْخَلْتُ'), (B + 'قال', B + ' قال'), ('رَحِمَه اللهاُ تعالَى', 'رَحِمَه اللهُ تعالَى'), ('حُجْنَ' + B + 'نٌ', 'حُجْنَةٌ'), ('حَيّان ' + B + 'ي شَرْح', 'حَيّان فِي شَرْح')): ok(now[-20:], fix(was) == now, fix(was)[-24:])
for s in (B + ' قال', B + '، قال', 'صَلُّوا عَلَيْهِ وسَلِّموا', 'عَلَيْهِ وسلموا', 'اللَّهَا: جمع لَهَاةٍ', 'اللُّهَا بالضم', 'رضي الله عنه', 'يا اللهُ', 'والله أعلم'): ok('left alone: ' + s[-16:], fix(s) == s)
s = 'قال عبد اللهاِ بن عمر'; E = M.edits(s); k = len(M.letters('قال عبد اللهاِ')); n = M.mend(s, E); L = M.letters(n); ok('places move with the letters', n[L[M.shift_letters(s, E, k, False)]:] == 'بن عمر')
s = B + 'فأدخلت'; E = M.edits(s); a, b = M.shift(E, len(B)), M.shift(E, len(s), True); ok('and marks', M.mend(s, E)[a:b] == 'فأدخلت'); ok('and a mark that ends before the space', M.mend(s, E)[M.shift(E, 0):M.shift(E, len(B), True)] == B)
if len(sys.argv) > 1:
    n, hurt = 0, []; joined = re.compile('^وسلم(?:قال|في|كان|على|من|عن|أنه)\t', re.M)
    for f in glob.glob(sys.argv[1] + '/**/*', recursive=True):
        if not f.endswith(('.json', '.txt')): continue
        t = open(f, encoding='utf-8').read(); n += 1; hurt += [f] * (bool(re.search('الله\u0627[\u064b-\u0650]|' + B + '[\u0621-\u063a\u0641-\u0652]', t)) or '/check/' in f and bool(joined.search(t)))
    ok('no such damage left in the site', n > 1000 and not hurt, f'{n} files, {hurt[:3]}')
print(f'{bad} failed' if bad else 'mended as it should be'); sys.exit(bool(bad))
