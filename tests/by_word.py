"""A book that goes by words stands whole under the roots of its words. usage: python3 tests/by_word.py [page/data .data]     with the two folders, every letter of the book is looked for in the made site"""
import glob, json, os, re, sys, tempfile
from collections import Counter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../build'); import by_word as W
bad = 0
def ok(n, c, x=''):
    global bad; bad += not c; print('ok  ' if c else 'FAIL', n, x)
m = lambda w: W.marks(w)
# which words are the same: the harakat inside and the shadda tell, the ending does not
for a, b, n in (('عَيْنُ', 'عَيْنٌ', 2), ('عين', 'عَيْنٌ', 1), ('قَرْن', 'قِرْن', 0), ('قَدَرَ', 'قَدَّرَ', 0), ('قَرْن', 'قُرُون', 0)): ok(f'{a} and {b}: {n}', W.agree(m(a), m(b)) == n)
ok('و and ال before a word are not of it', W.own('والقَبُّ', 'ق') == ['قَبُّ'] and W.own('ووَتَر', 'و')[0] == 'وَتَر' and W.own('القافِلُ', 'ك') == [], W.own('والقَبُّ', 'ق'))
ok('a doubled root is found where no shadda is printed', W.of('قب', 'قبب') and not W.of('قب', 'قبل'))
ok('a word with a pronoun or an ending is of its root', W.from_('فَرَيْتُهُ', 'فري') and W.from_('القادِحَةُ', 'قدح') and not W.from_('السَّوْداءَ', 'قدح'))
W.VERSES.update({16: [W.bones('كلام من عندنا')], 57: [W.bones('قول آخر طويل')]}); ok('the number of a verse is turned round only where its words say so', W.aya('﴿كلام من عندنا﴾ [سورة ص/ ٦١]').endswith('/ ١٦]') and W.aya('﴿قول آخر طويل﴾ [سورة ص/ ٥٧]').endswith('/ ٥٧]') and W.aya('﴿شيء لا يعرف﴾ [سورة ص/ ٦١]').endswith('/ ٦١]'))
# one spelling of two roots: the meaning tells, by what the other books say near the word. The books here are made up
with tempfile.TemporaryDirectory() as d:
    f = d + '/e.json'; json.dump([['ضيع', 0, '', 1, 1, 0, ['ضاع الكتاب: تلف وفقد']], ['ضوع', 0, '', 1, 1, 0, ['ضاع العطر: عبق وانتشر']], ['زيد', 0, '', 1, 1, 0, ['كلام آخر']]], open(f, 'w'))
    class pool: imap_unordered = staticmethod(lambda g, l, n: map(g, l))
    W.OFF = set(); W.ROOTS = Counter({'ضيع': 1, 'ضوع': 1, 'زيد': 1}); W.LEAST, was = .5, W.LEAST; W.EV.clear(); W.EV.update({'ضَاعَ': {('ضيع', 0): 4, ('ضوع', 0): 4}})
    L = [[1, 'وضَاعَ الشيء: تلف', None, None, 1, 1], [1, 'وضَاعَ المسك: عبق', None, None, 1, 1], [1, 'بيت من الشعر', None, None, 1, 1]]; R = ['ضيع'] * 3; W.settle(L, R, ['same', 'same', ''], [''] * 3, [f], pool); W.LEAST = was
    ok('a word of two roots goes where its meaning is', R == ['ضيع', 'ضوع', 'ضوع'], R)
if len(sys.argv) > 2:
    page, data = sys.argv[1:3]; ix = json.load(open(page + '/s/index.json', encoding='utf-8')); books = ix['books']; hide = {b['id'] for b in books if not b['n']}
    ok('the books stand in the order of their age', [b['died'] for b in books] == sorted(b['died'] for b in books))
    ents = {}; [ents.setdefault(e[1], []).append(e) for f in glob.glob(page + '/s/e-*.json') for e in json.load(open(f, encoding='utf-8'))]; roots = {r: k for r, _, k in ix['r']}
    for b in json.load(open(os.path.dirname(os.path.abspath(W.__file__)) + '/books.json', encoding='utf-8')):
        path = f"{data}/by-word/{b['id']}.jsonl"; n = next((i for i, x in enumerate(books) if x['id'] == b['id']), None)
        if b['rule'] != 'word' or not os.path.exists(path): continue
        mine = ents.get(n, [])
        if b['id'] in hide: ok(b['title'] + ' is hidden, and nothing of it is there', not mine); continue
        let = lambda s: Counter(W.TOK.findall(re.sub('⟦[^⟧]*⟧', ' ', s))); a = let(' '.join(x[1] for x in W.read(path))); z = let(' '.join(p for e in mine for p in e[6]))
        ok(b['title'] + ' is there word for word', a == z, f'{sum(a.values())} words in {len(mine)} entries')
        ok('each entry has a page and a root that another book has', all(e[4] > 0 and bin(roots[e[0]]).count('1') > 1 for e in mine)); ok('and says that its root was inferred', all(e[5] == 1 for e in mine))
        seen = lambda t: sum(W.from_(w, t[0]) for w in W.TOK.findall(t[2])); ok('the word of nearly every entry can be of its root', sum(seen(e) > 0 for e in mine) > .98 * len(mine), [(e[0], e[2]) for e in mine if not seen(e)][:12])
print(bad or 'all', 'failed' if bad else 'checks pass'); sys.exit(bool(bad))
