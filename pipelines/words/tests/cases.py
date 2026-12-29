"""Words that must come out of the 14 books, and some that must not. usage: cases.py WORDS.db"""
import sqlite3, sys
c = sqlite3.connect(sys.argv[1]); bad = 0
MUST = {'ضثم': 'ضَيْثَم', 'تنج': 'تُنْجِيّ', 'توج': 'تاج تِيجَان تَوَّج تَتَوَّج مُتَوَّج أَتْوَاج تائِج', 'نجي': 'نَجَا نَجْوَة نَجْوى أَنْجَى نَاجَى انْتَجَى اسْتَنْجَى نَجِيّ نَجاة مَنْجاة',
        'قطع': 'قَطَع قِطْع قَطْع قَطِيع قَطِيعَة انْقَطَع أُقْطُوعَة قَطَّاع مِقْطَع قَواطِع أَقْطَع', 'حرقص': 'حُرْقُوص حَراقِيص حَرَقْصى مُحَرْقَص', 'ثرط': 'ثَرَط ثَرْط ثَرَنْطَى ثِرْياطة',
        'ونم': 'وَنِيم وَنَم وَنَمَة', 'قلهزم': 'قَلَهْزَم', 'خندع': 'خُنْدَع خُنْدُع', 'دهدي': 'دَهْدَى تَدَهْدَى', 'قول': 'قَال قَوْل مِقْوَل', 'مدد': 'مَدّ أَمَدّ مُدّ مِداد', 'وعد': 'وَعَد عِدَة أَوْعَد مِيعاد', 'ءمن': 'آمَن أَمانَة'}
MUST_NOT = {'تنج': 'تَوَّج تاج', 'فرر': 'فَوْرَة', 'قطع': 'قَطَعْت يَقْطَع قَطَعَه', 'لصف': 'الأَصَف', 'تيم': 'قال'}
sys.path.insert(0, __file__.rsplit('/', 2)[0])
from arabic import *
def has(root, w):
    a = parse(w); s = skeleton(a); ks = {s, s[:-1] + 'ى', s[:-1] + 'ا'} if s[-1] in 'اى' else {s}
    return any(skeleton(parse(x)) in ks and agree(marks(a), marks(parse(x))) for x, in c.execute('select word from words where root=? and sure=3', (root,)))
n = 0
for T, want in ((MUST, True), (MUST_NOT, False)):
    for r, ws in T.items():
        for w in ws.split():
            n += 1
            if has(r, w) != want: bad += 1; print('WRONG', r, w, 'missing' if want else 'should not be there')
print(n, 'cases,', bad, 'wrong'); sys.exit(bool(bad))
