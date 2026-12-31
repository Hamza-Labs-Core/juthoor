"""The database of words, brought up to date: only what changed is written, and a word, a root and an entry keep their number. usage: delta.py (no data needed)"""
import os, sqlite3, subprocess, sys, tempfile
here = os.path.dirname(os.path.abspath(__file__)); tmp = tempfile.mkdtemp(); at = lambda f: os.path.join(tmp, f); bad = 0
def ok(n, c, *x):
    global bad; bad += not c; print('ok  ' if c else 'FAIL', n, *([] if c else x))
SHAPE = """create table source(id integer primary key, key text); create table root(id integer primary key, root text not null unique);
create table entry(id integer primary key, root integer not null references root, book integer not null references source, nth integer not null, heading text, piece text not null);
create table word(id integer primary key, word text not null, said text, nth integer, letters text, layer text);
create table word_root(word integer not null references word, root integer not null references root, source integer references source, entry integer references entry, how text);
create table made_from(word integer, parent integer, what text); create table used(word integer primary key, status text);"""
def base(f, roots, entries, words, links, made, used):
    if os.path.exists(at(f)): os.remove(at(f))
    c = sqlite3.connect(at(f)); c.executescript(SHAPE); c.executemany('insert into source values(?,?)', [(0, 'a'), (1, 'b')]); R = {r: i for i, r in enumerate(roots)}; W = {w[0]: i for i, w in enumerate(words)}; E = {e[0]: i for i, e in enumerate(entries)}
    c.executemany('insert into root values(?,?)', [(i, r) for r, i in R.items()]); c.executemany('insert into entry values(?,?,?,?,?,?)', [(i, R[r], b, n, h, p) for i, (_, r, b, n, h, p) in enumerate(entries)]); c.executemany('insert into word values(?,?,?,?,?,?)', [(i, w, s, n, s, 'book') for i, (w, s, n) in enumerate(words)])
    c.executemany('insert into word_root values(?,?,?,?,?)', [(W[w], R[r], b, E.get(e), h) for w, r, b, e, h in links]); c.executemany('insert into made_from values(?,?,?)', [(W[a], W[b], t) for a, b, t in made]); c.executemany('insert into used values(?,?)', [(W[w], s) for w, s in used]); c.commit(); c.close()
def delta(): r = subprocess.run([sys.executable, here + '/../build/store/delta.py', *map(at, ('old.db', 'new.db', 'out.db', 'c.sql'))], capture_output=True, text=True); return (int(r.stdout.split('\n')[-2]) if not r.returncode else None), r.stderr
look = lambda s: sqlite3.connect(at('out.db')).execute(s).fetchall()
old = (['كتب', 'علم', 'قول'], [('k', 'كتب', 0, 0, 'كتب', 'e-1'), ('q', 'قول', 1, 0, 'قول', 'e-2')], [('كِتَاب', 'كتاب', 0), ('كُتَّاب', 'كتاب', 1), ('عِلْم', 'علم', 0), ("قَ'وْل", "ق'ول", 0)], [('كِتَاب', 'كتب', 0, 'k', 'explains'), ('كِتَاب', 'كتب', 0, 'k', 'explains'), ('عِلْم', 'علم', 1, None, 'has'), ("قَ'وْل", 'قول', 1, 'q', 'explains')], [('كُتَّاب', 'كِتَاب', 'x')], [('كِتَاب', 'yes'), ('عِلْم', 'no')])
base('old.db', *old); base('new.db', *old); n, e = delta(); ok('nothing changed, nothing written', n == 0 and not os.path.getsize(at('c.sql')), n, e)
# a word, a root and an entry are put in before the others, one word gets other harakat, one link of two goes, an entry goes, a root goes with its word
new = (['أمر', 'كتب', 'قول'], [('a', 'أمر', 0, 0, 'أمر', 'e-1'), ('k', 'كتب', 0, 0, 'كتب ;', 'e-1')], [('أَمْر', 'أمر', 0), ('كِتَاب', 'كتاب', 0), ('كَتَّاب', 'كتاب', 1), ("قَ'وْل", "ق'ول", 0)], [('أَمْر', 'أمر', 0, 'a', 'explains'), ('كِتَاب', 'كتب', 0, 'k', 'explains'), ("قَ'وْل", 'قول', 1, None, None)], [('كَتَّاب', 'كِتَاب', 'x')], [('كِتَاب', 'no')])
base('new.db', *new); n, e = delta(); ok('the changes give the new database', n is not None, e[-300:]); ok('and no row more than that', n == 15, n)
ok('words keep their numbers', look("select id,word from word order by id") == [(0, 'كِتَاب'), (1, 'كَتَّاب'), (3, "قَ'وْل"), (4, 'أَمْر')], look('select id,word from word order by id')); ok('roots too', look('select id,root from root order by id') == [(0, 'كتب'), (2, 'قول'), (3, 'أمر')], look('select * from root')); ok('and entries', look('select id,heading from entry order by id') == [(0, 'كتب ;'), (2, 'أمر')], look('select * from entry'))
ok('the links lead to the same words', sorted(look('select w.word,r.root,coalesce(e.heading,"") from word_root l join word w on w.id=l.word join root r on r.id=l.root left join entry e on e.id=l.entry')) == sorted([('كِتَاب', 'كتب', 'كتب ;'), ("قَ'وْل", 'قول', ''), ('أَمْر', 'أمر', 'أمر')])); ok('nothing points at what is gone', not look('pragma foreign_key_check'))
print(f'{bad} failed' if bad else 'the database follows the site'); sys.exit(bool(bad))
