"""What has changed in the database of words, so that only that is written: Cloudflare counts every row. A word, a root and an entry keep the number they had.
usage: delta.py OLD.db NEW.db OUT.db CHANGES.sql      OLD.db is what D1 holds. OUT.db is OLD.db with the changes in it, and it is compared with NEW.db row by row. The last line it prints is how many rows change"""
import collections, os, shutil, sqlite3, sys
OLD, NEW, OUT, SQL = sys.argv[1:5]; o, n = sqlite3.connect(f'file:{OLD}?mode=ro', uri=True), sqlite3.connect(f'file:{NEW}?mode=ro', uri=True)
shape = lambda c: dict(c.execute("select name,sql from sqlite_master where type='table'")); T = shape(n); assert shape(o) == T, 'the tables themselves have changed: fill a new database with load.mjs'
cols = {t: [r[1] for r in n.execute(f'pragma table_info({t})')] for t in T}; key = {t: next((r[1] for r in n.execute(f'pragma table_info({t})') if r[5]), None) for t in T}; assert all(cols[t].index(k) == 0 for t, k in key.items() if k)
rows = lambda c, t: c.execute(f'select * from {t} order by rowid')
def numbers(ours, theirs, *same):
    """new number -> the number it had. same: what makes two rows the same one, the surest first. One that was not there gets a number that nothing had"""
    m, left, free = {}, dict(ours), dict(theirs)
    for f in same:
        l = collections.defaultdict(list)
        for i, r in free.items(): l[f(i, r)].append(i)
        for i, r in list(left.items()):
            if k := l.get(f(i, r)): j = i if i in k else k[0]; k.remove(j); m[i] = j; del left[i], free[j]
    top = max(theirs, default=-1)
    for i in left: top += 1; m[i] = top
    return m
all_of = lambda c, t: {r[0]: r[1:] for r in rows(c, t)}
root = numbers(all_of(n, 'root'), all_of(o, 'root'), lambda i, r: r[0])
word = numbers(all_of(n, 'word'), all_of(o, 'word'), lambda i, r: (i, r[:3]), lambda i, r: (r[:3], r[4]), lambda i, r: (i, r[1]), lambda i, r: (r[1], r[2]))
entry = numbers({i: (root[r[0]], *r[1:]) for i, r in all_of(n, 'entry').items()}, all_of(o, 'entry'), lambda i, r: r[:3])
# which columns are such numbers. word_source.entry and label.entry are not: they count the entries of the big list (docs/DATA.md)
MAPS = {('root', 'id'): root, ('word', 'id'): word, ('entry', 'id'): entry, ('entry', 'root'): root, ('word_root', 'root'): root, ('word_root', 'entry'): entry, **{(t, c): word for t in T for c in ('word', 'fusha', 'parent', 'other_word') if c in cols[t] and t not in ('word',)}}
def want(t):
    at = [(i, MAPS[t, c]) for i, c in enumerate(cols[t]) if (t, c) in MAPS]
    for r in rows(n, t):
        r = list(r)
        for i, m in at: r[i] = m.get(r[i], r[i]) if r[i] is not None else None
        yield tuple(r)
lit = lambda v: 'NULL' if v is None else "'" + v.replace("'", "''") + "'" if isinstance(v, str) else str(v)
gone, more, other = {}, {}, {}
for t in T:
    if key[t]:
        had = {r[0]: r for r in rows(o, t)}; more[t] = []; other[t] = []
        for r in want(t):
            h = had.pop(r[0], None)
            if h is None: more[t].append(r)
            elif h != r: other[t].append((r[0], [(c, b) for c, a, b in zip(cols[t], h, r) if a != b]))
        gone[t] = sorted(had)
    else:
        had = collections.defaultdict(list); more[t] = []
        for i, *r in o.execute(f'select rowid,* from {t} order by rowid desc'): had[tuple(r)].append(i)
        for r in want(t):
            if l := had.get(r): l.pop()
            else: more[t].append(r)
        gone[t] = sorted(i for l in had.values() for i in l)
# in an order in which no row ever points at one that is not there
first = ['source', 'root', 'word', 'entry']; rest = [t for t in T if t not in first]; out = open(SQL, 'w', encoding='utf-8'); count = 0
def away(t):
    global count; l = gone[t]; count += len(l)
    for i in range(0, len(l), 400): out.write(f"DELETE FROM {t} WHERE {key[t] or 'rowid'} IN ({','.join(map(str, l[i:i + 400]))});\n")
def add(t):
    global count; l = more[t]; count += len(l)
    for i in range(0, len(l), 100): out.write(f"INSERT INTO {t} VALUES {','.join('(' + ','.join(map(lit, r)) + ')' for r in l[i:i + 100])};\n")
def change(t):
    global count; count += len(other.get(t, []))
    for i, c in other.get(t, []): out.write(f"UPDATE {t} SET {','.join(f'{a}={lit(b)}' for a, b in c)} WHERE {key[t]}={i};\n")
for t in rest: away(t)
for t in first: add(t)
for t in first + rest: change(t)
for t in rest: add(t)
if gone['entry']: out.write('CREATE INDEX IF NOT EXISTS wr_entry ON word_root(entry);\n')      # without it, each entry that goes makes the database read every link
for t in reversed(first): away(t)
out.close(); shutil.copyfile(OLD, OUT); c = sqlite3.connect(OUT); c.executescript('pragma journal_mode=off; pragma synchronous=0; pragma foreign_keys=on;'); c.executescript('begin;\n' + open(SQL, encoding='utf-8').read() + 'commit;')
for t in T: assert collections.Counter(rows(c, t)) == collections.Counter(want(t)), 'the changes do not give the new table: ' + t
assert not c.execute('pragma foreign_key_check').fetchall(); print({t: [len(gone[t]), len(more[t]), len(other.get(t, []))] for t in T if gone[t] or more[t] or other.get(t)}); print(count)
