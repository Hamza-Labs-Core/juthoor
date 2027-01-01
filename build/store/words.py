"""One database of the words, their roots and where the books have them. It holds places and no text of a book: the words of an entry are in the store (R2), in the piece that entry.piece names, as the entry number entry.nth of that root and book.
usage: words.py PAGE_DATA word-roots.db juthoor-all-words.db OUT.db
source      the books and lists. The site's own dictionaries are those that have entries        root  each root once        word  each word once, on_site: the site's own list has it
entry       an entry of the site's dictionaries: root, book, its place among those of that root and book, heading, volume, page, piece
word_root   a word and a root, once for each book that puts it there: volume, page, entry, and the place of its words in the entry (paragraph, start, stop, counted in letters). how: states, places, explains, has, list (docs/DATA.md)
The rest is as in the big list (docs/DATA.md, "Where a word stands")."""
import glob, json, os, re, sqlite3, sys, collections
PAGE, SITE, ALL, OUT = sys.argv[1:5]
if os.path.exists(OUT): os.remove(OUT)
c = sqlite3.connect(OUT); c.executescript('pragma journal_mode=off; pragma synchronous=0;'); c.execute('attach ? as a', (ALL,)); c.execute('attach ? as s', (SITE,)); q = lambda s, *v: c.execute(s, v).fetchall()
c.executescript("""create table source(id integer primary key, key text, title text, author text, died integer, kind text, licence text, may_be_shown text, link text);
create table root(id integer primary key, root text not null unique);
create table entry(id integer primary key, root integer not null references root, book integer not null references source, nth integer not null, heading text, volume integer, page integer, inferred integer, piece text not null);
create table word(id integer primary key, word text not null, said text, nth integer, letters text, layer text, pos text, standing text, root_from text, shows text, on_site integer not null default 0);
create table word_root(word integer not null references word, root integer not null references root, source integer references source, volume integer, page integer, entry integer references entry, paragraph integer, start integer, stop integer, how text, who text);
insert into source select * from a.source; insert into root select * from a.root; insert into word select id,word,said,nth,letters,layer,pos,standing,root_from,shows,0 from a.word;""")
root = dict(q('select root,id from root')); new = max(root.values()) + 1
index = json.load(open(PAGE + '/s/index.json', encoding='utf-8')); n = collections.Counter()
def rid(r):
    global new
    if r not in root: root[r] = new; c.execute('insert into root values(?,?)', (new, r)); new += 1; n['roots that the big list lacks'] += 1
    return root[r]
# a book keeps the number that it has in the big list, whatever its place on the site. One that the list lacks gets the next number, so that no row of the others changes
num = {k: i for i, k in q('select id,key from source')}; like = q("select licence,may_be_shown,link from source where key='taj'")
for b in index['books']:
    if b['id'] not in num: num[b['id']] = max(num.values()) + 1; c.execute('insert into source values(?,?,?,?,?,?,?,?,?)', (num[b['id']], b['id'], b['title'], b['author'], b['died'], 'old book', *like[0])); n['books that the big list lacks'] += 1
OURS = [num[b['id']] for b in index['books']]; ours = set(OURS)
# the entries, in the order of the pieces
eid, rows, text = {}, [], []
for f in sorted(glob.glob(PAGE + '/s/e-*.json'), key=lambda f: int(re.search(r'-(\d+)', f)[1])):
    seen = collections.Counter(); piece = 's/' + os.path.basename(f)[:-5]
    for r, b, head, v, p, inf, paras in json.load(open(f, encoding='utf-8')): b = OURS[b]; k = (r, b, seen[r, b]); seen[r, b] += 1; assert k not in eid; eid[k] = len(rows); rows.append((len(rows), rid(r), b, k[2], head, v, p, inf, piece)); text.append(paras)
c.executemany('insert into entry values(?,?,?,?,?,?,?,?,?)', rows)
# the site's own words: the same word of the big list where there is one
have = collections.defaultdict(list)
for i, w, s, nth in q('select id,word,said,nth from word where layer not in (\'by rule\',\'modern name\',\'spoken\',\'spoken phrase\') order by id'): have[s].append((i, w, nth))
take, used, nid = {}, set(), max(i for i, in q('select max(id) from word')) + 1; letters = lambda w: re.sub('^ا(?:ئت|ءت|يت|وت|تت)(?=..)', 'ات', re.sub('ى$', 'ا', re.sub('[\u064b-\u065f\u0670]', '', w)).translate(str.maketrans('أإآٱى', 'ااااي')))
for i, w, s, nth in q('select id,word,said,nth from s.words order by id'):
    l = [x for x in have[s] if x[0] not in used]; m = next((x for x in l if x[1] == w and x[2] == nth), None) or next((x for x in l if x[1] == w), None) or next((x for x in l if x[2] == nth), None) or (l[0] if l else None)
    if m: take[i] = m[0]; used.add(m[0]); n['words found in the big list'] += 1; c.execute('update word set on_site=1' + (', word=?' if m[1] != w else '') + ', nth=? where id=?', (*([w] if m[1] != w else []), nth, m[0]))
    else: take[i] = nid; c.execute('insert into word values(?,?,?,?,?,?,?,?,?,?,1)', (nid, w, s, nth, letters(w), 'book', None, None, None, 'tree')); nid += 1; n['words that the big list lacks'] += 1
# the links. The site's table decides for its own words: it was read against the books after the big list was made
sroot = dict(q('select id,root from s.roots')); lost = 0; out = []
for w, r, b, v, p, e, j, f, t, how, who, er in q('select word,root,book,volume,page,entry,paragraph,start,stop,how,who,entry_root from s.word_roots'):
    b = None if b is None else OURS[b]; k = None if e is None else eid.get((er, b, e)); lost += e is not None and k is None; out.append((take[w], rid(sroot[r]), b, v, p, k, j, f, t, how, who))
c.executemany('insert into word_root values(?,?,?,?,?,?,?,?,?,?,?)', out); n['links of the site'] = len(out)
back = {i: r for r, i in root.items()}; out = []; dropped = 0; name = dict(q('select id,word from word')); mine = set(take.values())
for w, r, b, v, p, e, j, f, t, how, who in q('select word,root,source,volume,page,entry,paragraph,start,stop,how,who from a.word_root'):
    if w in mine and (b is None or b in ours): continue
    k = eid.get((back[r], b, e)) if b in ours and e is not None else None                        # the entries were counted before some moved to their own root, so a place counts only when volume and page agree
    if k is not None and (j is None or j >= len(text[k]) or t is not None and t > len(re.findall('[\u0621-\u063a\u0641-\u064a]', text[k][j])) or letters(name[w])[:3] not in letters(text[k][j]) and letters(name[w])[1:] not in letters(text[k][j])): k = None; n['places that moved since the big list was made'] += 1
    if k is not None and (rows[k][5], rows[k][6]) != (v, p) and not (rows[k][6] <= p <= rows[k][6] + 40 and rows[k][5] == v): k = None; dropped += 1
    out.append((w, r, b, v, p, k, *((j, f, t) if k is not None or b not in ours else (None, None, None)), how, who))
c.executemany('insert into word_root values(?,?,?,?,?,?,?,?,?,?,?)', out); n['links of the big list'] = len(out); n['places without an entry number'] = dropped; n['places of the site that no entry has'] = lost
for t in ('word_source', 'label', 'word_place', 'spoken_same', 'disagreement', 'made_from', 'used', 'phrase'):
    sql, = q('select sql from a.sqlite_master where name=?', t)[0]; c.execute(sql); c.execute(f'insert into {t} select * from a.{t}')
c.executescript("""create index entry_root on entry(root,book,nth); create index word_said on word(said); create index word_letters on word(letters); create index wr_word on word_root(word); create index wr_root on word_root(root); create index ws_word on word_source(word); create index l_word on label(word); create index ss_word on spoken_same(word); create index ss_fusha on spoken_same(fusha); create index wp_word on word_place(word); create index mf_word on made_from(word); create index mf_parent on made_from(parent); create index ph on phrase(phrase);""")
c.commit(); print(dict(n)); print({t: q(f'select count(*) from {t}')[0][0] for t in ('source', 'root', 'entry', 'word', 'word_root', 'word_source', 'label', 'used', 'made_from', 'phrase')}, round(os.path.getsize(OUT) / 1e6), 'MB')
