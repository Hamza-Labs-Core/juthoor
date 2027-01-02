"""The handwritten copies of the books, for the page and for the Worker that gives their pictures. usage: python3 build/manuscripts.py FROM DATA OUT WORKER BOOKS LEAVE
FROM: the folder manuscripts/ out of the private store (pipelines/manuscripts/pack.py says what is in it). DATA: page/data. OUT: page/data/ms. WORKER: worker/manuscripts.json. BOOKS, LEAVE: the books that site.json hides and the manuscripts that it leaves out, with commas.
list.json   { g, m: [{ i: id, b: book, w: when it was written, l: library, s: shelf mark, c: credit, t: terms, u: their page, p: its page at the library, n: [[first picture, last], ...], h: 1 if a picture is one half of an opening }, ...] }, the best copy of each book first
NNNN.json   { root: "0:962> 3:57a" }: for each manuscript, by its place in the list, the page on which the root stands, and how that is known: nothing when it was read by eye, ~ when it was worked out, * when that is some pages off at times, < or > when it was worked out and may be the page before or after. Of a root that a book has in two places, the first. Number NNNN holds the roots of g files of the meanings (said/m-), so the page finds it by the list that it has already
WORKER      { id: { n, h } }: the only pictures that the Worker gives (worker/manuscripts.js). Nothing here is text of a book"""
import bisect, glob, json, os, re, sys
FROM, DATA, OUT, WORKER = sys.argv[1:5]; BOOKS, LEAVE = (set(a.split(',')) - {''} for a in (sys.argv[5:] + ['', ''])[:2]); G = 4
J = lambda p: json.load(open(p, encoding='utf-8')); D = lambda v: json.dumps(v, ensure_ascii=False, separators=(',', ':'))
ix = J(DATA + '/s/index.json'); known = {b['id'] for b in ix['books']}; here = {r[0] for r in ix['r']}; old = ix.get('old', {}); firsts = J(DATA + '/said/manifest.json')['m']
kept = [m for m in J(FROM + '/manuscripts.json') if m['book'] not in BOOKS and m['id'] not in LEAVE]
for m in kept:
    if m['book'] not in known: sys.exit(f"{m['id']}: the site has no book {m['book']}")
    if not re.fullmatch(r'[a-z0-9]+(-[a-z0-9]+)*', m['id']) or not all(re.match(r'https?://[^\s"<>]+$', m[k] or 'https://x') for k in ('page', 'terms_page')): sys.exit(f"{m['id']}: its name or an address is not as it should be")
at = lambda p: int(re.match(r'\d+', p)[0]) * 2 + (p[-1] in 'bl')                                # pages in the order of reading
rows, gone = {}, set()
for n, m in enumerate(kept):
    seen = set()
    for l in open(f"{FROM}/{m['id']}.tsv", encoding='utf-8'):
        k, p, how, other = l.rstrip('\n').split('\t'); k = k if k in here else old.get(k, k)
        if k not in here: gone.add(k); continue
        if not re.fullmatch(r'\d{1,4}' + ('[ab]' if m['halves'] else '[rl]?'), p) or not any(a <= at(p) // 2 <= z for a, z in m['pages']): sys.exit(f"{m['id']}: {p} is none of its pages")
        if k not in seen: seen.add(k); rows.setdefault(k, []).append(f"{n}:{p}" + ('' if how == 'e' else '*' if how == 'r' else '~' if not other else '<' if at(other) < at(p) else '>'))
os.makedirs(OUT, exist_ok=True); [os.remove(f) for f in glob.glob(OUT + '/*')]; files = {}
for k in sorted(rows): files.setdefault((bisect.bisect_right(firsts, k) - 1) // G, {})[k] = ' '.join(rows[k])
size = [open(f'{OUT}/{n:04}.json', 'w', encoding='utf-8').write(D(v)) for n, v in files.items()]
open(OUT + '/list.json', 'w', encoding='utf-8').write(D({'g': G, 'm': [{'i': m['id'], 'b': m['book'], 'w': m['when'], 'l': m['library'], 's': m['shelf'], 'c': m['credit'], 't': m['terms'], 'u': m['terms_page'], 'p': m['page'], 'n': m['pages'], **({'h': 1} if m['halves'] else {})} for m in kept]}))
open(WORKER, 'w', encoding='utf-8').write(D({m['id']: {'n': m['pages'], **({'h': 1} if m['halves'] else {})} for m in kept}))
print(f'{len(kept)} manuscripts, {len(rows)} roots with a page in one, {len(files)} files, {sum(size) // max(1, len(size))} letters in each, {len(gone)} roots that the site does not have')
