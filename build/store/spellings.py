"""The database of spellings, from its columns. usage: spellings.py DIR_OF_COLUMNS OUT.db      One file a column, one line a spelling, an empty line for nothing. They pack far smaller than the database
It holds the same rows as the owner's written-words.db: one table that is its own index."""
import itertools, lzma, os, sqlite3, sys
D, OUT = sys.argv[1:3]
SQL = """create table grp(id integer primary key, name text not null);
create table spelling(spelling text primary key, id integer not null, count integer not null, books integer not null, footnotes integer, in_books text, first_year integer, grp integer not null references grp, note text, twin text, twin_count integer, twin_how text, modern integer, dialect integer, classical integer, wikipedia integer, readings text) without rowid;"""
if os.path.exists(OUT): os.remove(OUT)
c = sqlite3.connect(OUT); c.executescript('pragma journal_mode=off; pragma synchronous=0;' + SQL); info = c.execute('pragma table_info(spelling)').fetchall()
with open(D + '/groups.tsv', encoding='utf-8') as f: c.executemany('insert into grp values(?,?)', (l.rstrip('\n').split('\t') for l in f))
def column(name, kind):
    n = int if kind == 'INTEGER' else str
    with lzma.open(f'{D}/{name}.xz', 'rt', encoding='utf-8', newline='\n') as f:
        for l in f: l = l[:-1]; yield n(l) if l else None
c.executemany('insert into spelling values(' + ','.join('?' * len(info)) + ')', zip(*(column(r[1], r[2].upper()) for r in info), strict=True)); c.commit(); print(c.execute('select count(*) from spelling').fetchone()[0], 'spellings')
