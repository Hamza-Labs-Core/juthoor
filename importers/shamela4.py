"""Shamela 4 books -> neutral book files, read-only.

usage: shamela4.py DUMP_DIR SHAMELA_DIR OUT_DIR id=book_number [id=book_number ...]
       e.g. shamela4.py dump "D:/shamela4" blocks lisan=1687 sihah=23235
DUMP_DIR holds NUMBER.page.jsonl and NUMBER.title.jsonl, as ShamelaDump.java writes them. NUMBER.db is
taken from DUMP_DIR when it is there, else from SHAMELA_DIR/database/book/<number % 1000>/.

What it does to the text, and nothing else:
- editors' footnotes (the index's "foot" field) go to OUT/<book>.notes.json, never into the text. Where a number
  in the text has its note on the same page, two private characters (ar.py, PIN) after the number mark the place.
  Vowel marks are kept
- heading tags become heading blocks. Shamela sometimes puts the tag on the wrong word (inside a word of
  the entry before). Then the line that really is that heading is looked up on the same page or the next
- a page label inside the text, ⦗٣٤٩⦘, becomes a page turn, ⟦volume:page⟧
- one-character honorifics that many phones cannot draw (U+FD40-FD4F, U+FDFF) are written out in full
"""
import html, json, os, re, sqlite3, sys
from collections import Counter
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'build'))
from ar import dediac, letters, pin

HON = {'\ufd40': 'رحمه الله', '\ufd41': 'رضي الله عنه', '\ufd42': 'رضي الله عنها', '\ufd43': 'رضي الله عنهم', '\ufd44': 'رضي الله عنهما',
       '\ufd45': 'رضي الله عنهن', '\ufd46': 'صلى الله عليه وآله', '\ufd47': 'عليه السلام', '\ufd48': 'عليهم السلام', '\ufd49': 'عليهما السلام',
       '\ufd4a': 'عليه الصلاة والسلام', '\ufd4b': 'قدس سره', '\ufd4c': 'صلى الله عليه وآله وسلم', '\ufd4d': 'عليها السلام',
       '\ufd4e': 'تبارك وتعالى', '\ufd4f': 'رحمهم الله', '\ufdff': 'عز وجل'}
SPAN = re.compile(r'<span data-type="title" id=toc-(\d+)>|</span>')
LEAD = re.compile(r'[\sو•*\[(:.«»"]*')
D = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')
MARK = '\u0610-\u061a\u064b-\u065f\u0670'


def plain(s):
    s = html.unescape(re.sub(r'</?[a-zA-Z][^>]*>', '', s))
    return re.sub('[\ufd40-\ufd4f\ufdff]', lambda m: HON[m[0]], s)


def fold(s):
    """Letters of a heading, with the final weak letter folded: (أذي) = (أَذَى)."""
    return re.sub('[ىواء]$', 'ي', letters(s).replace('ى', 'ي'))


def lines_of(body):
    """Lines of a page: [text, [(title id, start, end)]] with only the outermost tags kept."""
    out = []
    pos, depth, buf, spans, cur = 0, 0, '', [], None
    for m in SPAN.finditer(body):
        buf += plain(body[pos:m.start()]); pos = m.end()
        if m[1]:
            if depth == 0: cur = (int(m[1]), len(buf))
            depth += 1
        elif depth:
            depth -= 1
            if depth == 0: spans.append((cur[0], cur[1], len(buf)))
    buf += plain(body[pos:]).replace('\n', '\r'); buf = buf.replace('\n', '\r')
    at = 0
    for ln in buf.split('\r'):
        end = at + len(ln)
        out.append([ln, [(i, max(a, at) - at, min(z, end) - at) for i, a, z in spans if at <= a <= end and a < z]])
        at = end + 1
    return out


SHEET = re.compile(r'\s*\(\s*\d+\s*-?\s*(?:صحاح|صجاح|النهاية)[^()]*\)[\s.]*$')      # the printer's number for a sheet, at the foot of some pages
INLINE = re.compile(r'(?:(?<=[.؟!»\]])|(?<=[.؟!»\]] ))\((\d+)\)|(?<= )\((\d+)\)(?=\. قوله)')


def notes_of(foot, here):
    """The notes under one page: [[number, text]], and the text before the first number. `here`: numbers the page's text prints."""
    out, first = [], ''
    for ln in re.split(r'[\r\n]+', SHEET.sub('', plain(foot))):
        want = int(out[-1][0]) + 1 if out and out[-1][0].isdigit() else 1
        m = re.match(r'\s*\((\d{1,3})\)\.?|\s*[(\[](\*+)[)\]]', ln) or (n := re.match(r'[\s.]*\(?(\d{1,3})\)', ln)) and int(n[1]) == want and n
        if m: out.append([m[1] or m[2], ln[m.end():]])
        elif out: out[-1][1] += '\n' + ln
        else: first += '\n' + ln; continue
        while out[-1][0].isdigit():                            # two notes run together on one line
            want = int(out[-1][0]) + 1
            q = next((q for q in INLINE.finditer(out[-1][1]) if int(q[1] or q[2]) == want and want in here), None)
            if not q or re.search(rf'[\r\n]\s*\({q[1] or q[2]}\)', foot): break
            t = out[-1][1]; out[-1][1] = t[:q.start()]; out.append([q[1] or q[2], re.sub(r'^\.', '', t[q.end():])])
    tidy = lambda s: '\n'.join(x for x in (re.sub(r'\s+', ' ', x).strip() for x in s.split('\n')) if x)
    return [[n, t] for n, t in ([n, tidy(t)] for n, t in out) if t or n.isdigit()], tidy(first)


def tie(pages, order):
    """Ties numbers in the text to notes, page by page. Numbers restart on each page, so nothing is looked for elsewhere.
    A number printed twice over one note, or the reverse, is left alone: there is no telling which is meant."""
    styles = [re.compile(r'«(\d+)»'), re.compile(r'\((\d+)\)')]
    num = lambda s: int(s) if s.isdigit() else s
    per = {p: re.findall(r'(?:^|[\r\n])\s*\((\d+)\)', f) for p, (_, f) in pages.items() if f}
    style = max(styles, key=lambda r: sum(len({num(x) for x in r.findall(pages[p][0])} & {num(x) for x in v}) for p, v in per.items()))
    style = re.compile(style.pattern + r'|[(\[](\*+)[)\]]')
    notes, c, prev = [], Counter(), None
    for pid in order:
        body, foot = pages.get(pid, ('', ''))
        ms = [(num(m[1] or m[2]), m.end()) for m in style.finditer(body)]
        ns, first = notes_of(foot, {n for n, _ in ms}) if foot.strip() else ([], '')
        if first and re.match(r'\*?\s*=', first) and prev:        # "=": the note goes on from the page before
            prev[1] = re.sub(r'\s*=\s*$', '', prev[1]) + ' ' + re.sub(r'^\*?\s*=\s*', '', first); c['joined'] += 1
        elif first: c['notes'] += 1; c['notes_alone'] += 1
        if not any(isinstance(num(n), str) for n, _ in ns): ms = [m for m in ms if isinstance(m[0], int)]
        a, b = Counter(n for n, _ in ms), Counter(num(n) for n, _ in ns)
        c['numbers'] += len(ms); c['notes'] += len(ns)
        at, seen = {}, Counter()
        for n, t in ns:
            n = num(n)
            if a[n] == b[n]: at[n, seen[n]] = len(notes) + len(at)
            else: c['notes_twice' if a[n] else 'notes_alone'] += 1
            seen[n] += 1
        put, seen = [], Counter()
        for n, end in ms:
            if (n, seen[n]) in at: put.append((end, at[n, seen[n]]))
            else: c['numbers_twice' if b[n] else 'numbers_alone'] += 1
            seen[n] += 1
        kept = [[n, t, pid] for n, t in ns if a[num(n)] == b[num(n)]]
        for end, i in reversed(put): body = body[:end] + pin(i) + body[end:]
        if ns: prev = kept[-1] if kept and kept[-1][:2] == ns[-1] else ['', '']
        elif not first: prev = None
        notes += kept; c['tied'] += len(kept); pages[pid] = (body, foot)
    return notes, dict(c)


def convert(dump, lib, out, name, num):
    def rows(kind): return [json.loads(l) for l in open(f'{dump}/{num}.{kind}.jsonl', encoding='utf-8')]
    pages = {r['id']: (r.get('body') or '', r.get('foot') or '') for r in rows('page')}
    titles = {r['id']: plain(r.get('body') or '').strip() for r in rows('title')}
    n = int(num) % 1000
    db = next((p for p in (f'{dump}/{num}.db', f'{lib}/database/book/{n:03d}/{num}.db', f'{lib}/database/book/{n}/{num}.db') if os.path.exists(p)), None)
    if not db: raise SystemExit(f'book {num}: no {num}.db')
    c = sqlite3.connect(f'file:{os.path.abspath(db)}?mode=ro', uri=True)
    order = c.execute('select id, part, page from page order by id').fetchall()
    notes, count = tie(pages, [p[0] for p in order])
    json.dump({'count': count, 'notes': notes}, open(f'{out}/{name}.notes.json', 'w', encoding='utf-8'), ensure_ascii=False)
    where = dict(c.execute('select id, page from title'))
    idx = {p[0]: i for i, p in enumerate(order)}
    L = [lines_of(pages.get(p[0], ('',))[0]) for p in order]
    heads = {}                                                 # (page index, line) -> [(start, end)]
    stray, placed = [], set()
    for i, ls in enumerate(L):
        for j, (t, sp) in enumerate(ls):
            for tid, a, z in sp:
                nxt = t[z:z + 1]
                whole = not (re.match(f'[ء-ي{MARK}]', nxt) and re.search(f'[ء-ي{MARK}]$', t[a:z]))
                rest = t[z:].strip(); w = fold(t[a:z])
                if rest and whole and LEAD.fullmatch(t[:a]) and not re.search(r'[\])\[(:]', t[a:z] + rest[:2]) and \
                        any(fold(u) == w and len(u) < 40 and not q for u, q in ls): stray.append((tid, i)); continue     # a line of verse that opens with the root
                if whole and LEAD.fullmatch(t[:a]): heads.setdefault((i, j), []).append((a, z)); placed.add(tid)
                elif whole and re.match(r'\W*(فصل|باب|كتاب|حرف)\b', dediac(t[a:z])): heads.setdefault((i, j), []).append((a, z)); placed.add(tid)
                else: stray.append((tid, i))
    stray += [(tid, idx[where[tid]]) for tid in titles if tid not in placed and where.get(tid) in idx and tid not in {s[0] for s in stray}]
    moved = lost = 0
    for tid, i in sorted(stray):
        want, found = fold(titles[tid]), None
        if not want: continue
        for test in (lambda t: fold(t) == want and len(t) < 60 + 3 * len(titles[tid]),
                     lambda t: (m := re.match(rf'\s*([\[(][^\])]*[\])]|[^:]{{1,40}}:)', t)) and fold(m[1]) == want):
            for g in (i, i + 1, i - 1):
                if found or not 0 <= g < len(L): continue
                found = next(((g, j) for j, (t, _) in enumerate(L[g]) if (g, j) not in heads and test(t)), None)
        if found:
            t = L[found[0]][found[1]][0]; m = re.match(r'\s*([\[(][^\])]*[\])]|[^:]{1,40}:)', t)
            heads[found] = [(0, len(t) if fold(t) == want else m.end())]; moved += 1
        elif len(want) <= 6: lost += 1; print('   ', name, 'heading with no line of its own:', titles[tid], 'page record', order[i][0])
    k = 0
    with open(f'{out}/{name}.jsonl', 'w', encoding='utf-8') as f:
        hold, carry = None, ''
        def put(b):
            nonlocal hold, k
            if hold and hold['t'].strip():
                hold['t'] = re.sub('  +', ' ', hold['t']).strip(); f.write(json.dumps(hold, ensure_ascii=False) + '\n'); k += 1
            hold = b
        one = all(p[1] in (None, '') for p in order); p = 0
        for i, (pid, part, page) in enumerate(order):
            v = 1 if one else int(re.sub(r'\D', '', str(part or '').translate(D)) or 0)
            p = int(page) if page not in (None, '') else p
            for j, (t, _) in enumerate(L[i]):
                hs = sorted(heads.get((i, j), []))
                cut, at = [], 0
                for a, z in hs:
                    m = re.match(r'[ـ\s]*[)\]]+', t[z:]) if re.search(r'[\[(][^\])]*$', t[a:z]) else None     # closing bracket left outside the tag
                    z += m.end() if m else 0
                    cut += [('p', t[at:a]), ('h', t[a:z])]; at = z
                cut.append(('p', t[at:]))
                for kind, s in cut:
                    if kind == 'h':
                        m = re.search(r'\s*[\[(]\s*$', s); carry = m[0].strip() if m and len(m[0]) < len(s) else ''    # "(جور) [" opens the text's own bracket
                        put({'k': 'h', 't': re.sub('⦗.*?⦘', '', s[:m.start()] if carry else s), 'v': v, 'p': p, 'x': 1}); continue
                    s, carry = carry + s, ''
                    m = re.match(r'\s*⦗([٠-٩\d]+)⦘\s*', s)
                    if m:                                             # the label sits between two halves of one sentence
                        p = int(m[1].translate(D)); s = s[m.end():]
                        if s.strip() and hold and hold['k'] == 'p': hold['t'] += f' ⟦{v}:{p}⟧ ' + turn(s, v); p = last(s, p); continue
                    if s.strip() and not re.sub(f'[{MARK}\\s]', '', s) and hold: hold['t'] += s.strip(); continue      # a vowel mark cut off onto its own line
                    if s.strip(): put({'k': 'p', 't': turn(s, v), 'v': v, 'p': p}); p = last(s, p)
        put(None)
    open(f'{out}/{name}.shamela4', 'w').write(num)
    print(name, num, k, 'blocks,', len(placed), 'headings in place,', moved, 'put back on their own line,', lost, 'not found;', 'notes', count)


def turn(s, v): return re.sub(r'\s*⦗([٠-٩\d]+)⦘\s*', lambda m: f' ⟦{v}:{int(m[1].translate(D))}⟧ ', s)
def last(s, p): return int((re.findall(r'⦗([٠-٩\d]+)⦘', s) or [str(p)])[-1].translate(D))


if __name__ == '__main__':
    dump, lib, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True)
    for a in sys.argv[4:]: convert(dump, lib, out, *a.split('='))
