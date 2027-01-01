"""Neutral book files -> dictionary entries by root.

usage: split.py BLOCKS_DIR OUT_DIR
Writes OUT/<book>.jsonl: {"r": join key, "h": head as printed, "v","p": page where it starts,
"x": [paragraphs, original wording], "chk":1 when the root was inferred, not printed, and
"n": [[paragraph, place in it, number, text]] for the modern editor's notes, when the importer kept them}.
"""
import json, os, re, sys
from collections import Counter, defaultdict
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from ar import DIA, NAMES, PIN, dediac, key, letters, lis_keep, pin, pins, sortkey

HERE = os.path.dirname(os.path.abspath(__file__))
BOOKS = [b for b in json.load(open(HERE + '/books.json', encoding='utf-8')) if b['rule'] != 'word']      # a book that goes by words has no roots to cut at: by_word.py
L = 'ء-ي'
PG = re.compile(r'⟦(\d+):(\d+)⟧')
SEC = re.compile(r'^[\[(]*\s*(باب|فصل|كتاب|حرف|أبواب|الجزء|تم |مقدمة|بسم|خاتمة|ثنائي|الثنائي|الثلاثي|الرباعي|الخماسي|ومما|وما)')
SPACED = re.compile(rf'^[\[(،\s]*(?:\d+\s*-\s*[\[(]?)?\s*([{L}](?:\s*[{L}]){{1,5}})[\s\]):.،]*$')


def load(d, b):
    """Matching runs on the text without vowel marks (t); output keeps the text as imported (raw)."""
    out = []
    for l in open(f'{d}/{b}.jsonl', encoding='utf-8'):
        x = json.loads(l); x['raw'] = x['t']; x['t'] = dediac(x['t']); out.append(x)
    return out


def tail(b, pos):
    """The imported text from the place that is `pos` letters into the unvowelled text."""
    if b['raw'] == b['t']: return b['t'][pos:]
    n = 0
    for i, c in enumerate(b['raw']):
        if not DIA.match(c):
            if n == pos: return b['raw'][i:]
            n += 1
    return ''


def over(b, rest):
    """Notes whose number stands on the head itself, or between it and the text."""
    return {'pin': ''.join(map(pin, i))} if (i := [i for i in pins(b['raw']) if i not in pins(rest or '')]) else {}


def names(t):
    """Root spelled as letter names: العين والهاء والقاف -> عهق."""
    w = re.findall(rf'[{L}]+', t)
    out = ''
    for x in w:
        x = x[1:] if x.startswith('وال') else x
        if x not in NAMES: return ''
        out += NAMES[x]
    return out if 2 <= len(out) <= 5 else ''


def heads_simple(rule, bl):
    """Books whose heads are headings. Yields (block index, head, rest-of-text or None)."""
    for i, b in enumerate(bl):
        t = b['t']
        if rule == 'lisan_run': continue
        if b['k'] == 'e':                                   # Lisan: "### $ root: text"
            m = re.match(rf'\s*([{L}\s]{{2,24}}?)\s*:\s*(.*)$', t, re.S)
            if m: yield i, m[1], tail(b, m.start(2))
            continue
        if rule == 'muhkam' and b['k'] == 'p':              # later volumes: "[ر م ز] الرمز: ..."
            m = re.match(rf'^\W{{0,6}}\[?([{L}]{{1,2}}(?:\s+[{L}]{{1,2}}){{1,4}})\]\s*(.*)$', t, re.S)
            if m and 2 <= len(letters(m[1])) <= 6: yield i, m[1], tail(b, m.start(2))
            continue
        if rule == 'muhkam' and b['k'] == 'h':              # volume 9 tags the whole paragraph: "(مقلوبه) : [ر ف د] رفده ..."
            m = re.match(rf'^\W*(?:مقلوبه\W*)?\[([{L}]{{1,2}}(?:\s+[{L}]{{1,2}}){{1,4}})\]\s*(.*[{L}].*)$', t, re.S)
            if m and 2 <= len(letters(m[1])) <= 6: yield i, m[1], tail(b, m.start(2)); continue
        if rule == 'mufradat' and b['k'] == 'p' and i > START_MUF[0] and b['raw'] == t and re.fullmatch(rf'\s*[{L}]{{3,5}}\s*', t) \
                and i + 1 < len(bl) and fits(key(t), [bl[i + 1]['t']], 60): yield i, t.strip(), None; continue
        if b['k'] != 'h' or SEC.match(t): continue
        if rule == 'bracket':
            m = re.match(rf'^\s*\[([{L}]{{2,6}})\]\s*$', t)
            if m: yield i, m[1], None
        elif rule == 'paren':
            m = re.match(rf'^\s*\(?([{L}]{{2,9}})\)?\s*:?\s*$', t)
            if m and ('(' in t or rule == 'paren'): yield i, m[1], None
        elif rule in ('bare', 'spaced'):
            m = SPACED.match(t)
            if m: yield i, m[1], None
        elif rule == 'mufradat':
            m = re.match(rf'^\s*([{L}]{{2,7}})\s*$', t)
            if m and i > START_MUF[0]: yield i, m[1], None
        elif rule == 'muhkam':
            m = re.search(r'\(([^()]+)\)', t) or re.search(rf'((?:[{L}]\s?){{2,6}})$', re.sub(r'^\s*مقلوب[هة]\s*', '', t))
            h = ''
            if m and len(letters(m[1])) <= 6 and re.fullmatch(rf'(?:[{L}]\s?)+', m[1].strip()) and max(map(len, m[1].split())) <= 3: h = m[1]
            elif names(t): h = ' '.join(names(t))
            h = ' '.join(w for w in h.split() if len(w) <= 2)
            if len(letters(h)) > 1: yield i, h, None


START_MUF = [0]
REGULAR = {'bracket': r'^\s*\[', 'paren': r'^\s*\(', 'spaced': r'^\s*\(?[ء-ي] [ء-ي]', 'muhkam': r'.', 'lisan': r'.', 'bare': r'.', 'mufradat': r'.'}


def fits(r, xs, n):
    """The text that follows a head uses the root's letters."""
    s = [c for c in r if c not in 'ءوي']
    if len(r) == 3 and r[1] == r[2] and len(s) == 3: s = s[:2]
    for w in re.findall(rf'[{L}]+', re.sub(r'\x02[^\x02]*\x02', '', dediac(' '.join(xs)))[:n]):
        i = 0
        for c in letters(w):
            if i < len(s) and c == s[i]: i += 1
        if i == len(s): return True
    return False


def false_head(rule, bl, i, h, rest, inv):
    """The digitisation cuts sentences with headings that are not heads."""
    if rest is not None: return False
    odd = not re.match(REGULAR.get(rule, r'(?!)'), bl[i]['t'])
    nxt = [bl[j]['t'] for j in range(i + 1, min(i + 4, len(bl))) if bl[j]['k'] == 'p']
    ok = fits(key(h, inv), nxt, 160)
    if near_break(bl, i) and not bl[i].get('x'): return odd or not ok      # x: Shamela has it on a line of its own
    return odd and not ok


def lisan_inline(bl, hs, inv, known):
    """Lisan heads that lost their heading mark: "عسل: قال الله ..." inside a paragraph start.
    Taken only when Taj has the root and it falls in order between the heads around it."""
    out, ks = list(hs), [(i, sortkey(key(h, inv), True)) for i, h, _ in hs]
    import bisect
    pos = [i for i, _ in ks]
    for i, b in enumerate(bl):
        if b['k'] != 'p': continue
        m = re.match(rf'^\W{{0,4}}([{L}]{{3,6}}):\s+(.*)$', b['t'], re.S)
        if not m: continue
        k = key(m[1], inv)
        if k not in known: continue
        j = bisect.bisect(pos, i)
        if j == 0 or j == len(ks): continue
        z = sortkey(k, True)
        if ks[j - 1][1] < z < ks[j][1] and fits(k, [m[2]], 120): out.append((i, m[1], tail(b, m.start(2))))
    return sorted(out)


def best_run(ks, ws):
    """Indexes of the heaviest non-decreasing run of keys."""
    rank = {k: i + 1 for i, k in enumerate(sorted(set(ks)))}; n = len(rank)
    tree, prev = [(0, -1)] * (n + 1), []
    for i, (k, w) in enumerate(zip(ks, ws)):
        j, best = rank[k], (0, -1)
        while j: best = max(best, tree[j]); j -= j & -j
        prev.append(best[1]); j, v = rank[k], (best[0] + w, i)
        while j <= n: tree[j] = max(tree[j], v); j += j & -j
    keep, i = set(), max(tree)[1]
    while i >= 0: keep.add(i); i = prev[i]
    return keep


def lisan_run(bl, inv):
    """Lisan as Shamela has it: a root opens a paragraph ("عسل: قال الله ...") and only chapters are headings.
    Openings like "قال:" look the same, so an opening is a head when it falls in the book's order (last letter,
    first letter, middle) and either its text uses the root or another dictionary has the root."""
    c, sec, tail_at = [], None, None
    for i, b in enumerate(bl):
        if b['k'] == 'h' and i > len(bl) * .9 and b['t'].strip() == 'ا': tail_at = i; break      # the closing chapter on particles
        if b['k'] == 'h' and 'فصل' in b['t']: sec = next((NAMES[x] for x in b['t'].split() if x in NAMES), None)
        m = b['k'] == 'p' and re.match(rf'^\W{{0,4}}([{L}]{{2,7}})\s*:\s*(.*)$', b['t'], re.S)
        if not m: continue
        k = key(m[1], inv)
        if len(k) < 3 or re.match(rf'و?ال[{L}]{{3}}', m[1]): continue
        marked = bool(DIA.search(b['raw'][:len(m[1]) + 1]))
        if marked and 'ا' in m[1][1:-1]: continue                              # "قَالَ:" is speech; the root is printed قول
        soft = k not in inv and marked      # heads are mostly printed bare, or are known roots
        if soft and m[1][0] == 'و': continue
        w = 0 if soft else 2 * fits(k, [m[2] + ' ' + (bl[i + 1]['t'] if len(m[2]) < 80 and i + 1 < len(bl) else '')], 160) + (k in inv)
        c.append((i, m[1], tail(b, m.start(2)), k, w, sec))
    sure = [j for j, x in enumerate(c) if x[4]]
    keep = {sure[j] for j in best_run([sortkey(c[j][3], True) for j in sure], [c[j][4] for j in sure])}
    ends = lambda j: j is not None and (c[j][3][0], c[j][3][-1])
    out, prev = [], None
    for j, x in enumerate(c):                           # a head slightly out of order still sits in its own section
        nxt = next((n for n in range(j + 1, len(c)) if n in keep), None)
        if j in keep and not (out and key(out[-1][1], inv) == x[3]): prev = j
        elif out and key(out[-1][1], inv) == x[3]: continue
        elif x[4] == 3 and ends(j) in (ends(prev), ends(nxt)): pass
        elif x[4] >= 2 and prev is not None and x[3][0] == x[5] and x[3][-1] == c[prev][3][-1]: pass
        elif not x[4] and prev is not None and x[3][0] == x[5] and x[3][-1] == c[prev][3][-1] and not DIA.search(bl[x[0]]['raw'][:len(x[1])]): pass
        elif x[4] == 2 and ends(j) == ends(prev) and ends(j) == ends(nxt): pass
        elif not x[4] and prev is not None and nxt is not None and ends(j) in (ends(prev), ends(nxt)) and ends(j)[1] == ends(prev)[1] \
                and sortkey(c[prev][3], True) < sortkey(x[3], True) < sortkey(c[nxt][3], True) \
                and (not DIA.search(bl[x[0]]['raw'][:len(x[1])]) or ends(prev) == ends(nxt) and fits(x[3], [dediac(x[2])], 60)): pass      # unknown root, but in its place
        else: continue
        out.append(x[:3])
    for i in range(tail_at or len(bl), len(bl)):        # there the heads are headings: إذا، إلى، متى
        m = bl[i]['k'] == 'h' and re.match(rf'^\s*([{L}]{{1,5}})\s*$', bl[i]['t'])
        if m: out.append((i, m[1], None))
    return out


def fix_order(ents, inv):
    """Muhkam's headings sometimes print the letters in the wrong order (غ ز ي over زاغ يزيغ).
    Where the text fits another order of the same letters, and only then, file it there and mark it."""
    from itertools import permutations
    n = 0
    for e in ents:
        r = e['r']
        if len(r) != 3 or not e['x'] or fits(r, e['x'], 200): continue
        opts = {''.join(q) for q in permutations(r)} - {r}
        opts = [o for o in opts if key(o) in inv and fits(o, e['x'], 60)]
        opts = sorted({key(o) for o in opts})
        if len(opts) == 1: e['r'] = opts[0]; e['chk'] = 1; n += 1
    return n


def build_simple(book, bl, inv):
    rule = book['rule']
    if rule == 'mufradat':
        START_MUF[0] = next(i for i, b in enumerate(bl) if b['k'] == 'h' and b['t'].strip() == 'أبا') - 1
    hs = lisan_run(bl, inv) if rule == 'lisan_run' else list(heads_simple(rule, bl))
    if rule == 'lisan': hs = lisan_inline(bl, hs, inv, KNOWN)
    n0 = len(hs)
    hs = [x for x in hs if not false_head(rule, bl, *x, inv) and not (rule in ('bare', 'lisan', 'lisan_run') and re.match(rf'ال[{L}]{{3,}}', letters(x[1])))]
    dropped = n0 - len(hs)
    if book['order'] != 'none':
        ks = [sortkey(key(h, inv) or 'ء', book['order'] == 'rhyme') for _, h, _ in hs]
        keep = lis_keep(ks)
        # out of order AND not separately known, or a repeat right beside its twin: a false heading
        good = []
        for j, x in enumerate(hs):
            k = key(x[1], inv)
            if j in keep or (k in inv and (bl[x[0]].get('x') or not near_break(bl, x[0]))): good.append(x)
            else: dropped += 1
        hs = good
    at = {i: (h, rest) for i, h, rest in hs}
    ents, cur = [], None
    for i, b in enumerate(bl):
        if i in at:
            h, rest = at[i]
            w = re.sub(rf'^و?ال(?=[{L}]{{3}})', '', h.strip()) if rule == 'paren' else h
            cur = {'r': key(w, inv), 'h': h.strip(), 'v': b['v'], 'p': b['p'], 'x': [rest] if rest else [], **over(b, rest)}
            if rule == 'muhkam' and b['k'] == 'h' and names(b['t']) and '(' not in b['t']: cur['chk'] = 1
            ents.append(cur); continue
        if cur is None: continue
        t = b['t']
        if b['k'] == 'h':
            if SEC.match(t) or re.match(r'^\s*\[?ص:|^\s*\d+\s*-|^\s*\.*\s*$|^\s*مقلوب|^\|', t):
                if not re.match(r'^\s*\[?ص:|^\s*\d|^\s*\.*\s*$', t): cur = None      # a real section break ends the entry
                continue
            cur['x'].append('\x01' + at_page(b)); continue                                # false heading: glue below
        cur['x'].append(at_page(b))
    if rule == 'muhkam': fix_order(ents, inv)
    return ents, dropped


def near_break(bl, i):
    """A false heading splits a sentence: the paragraph before it does not end one."""
    if not i: return False
    p = bl[i - 1]
    return p['k'] == 'p' and not re.search(r'[.؟!»)\]:"]\s*(⟦\d+:\d+⟧)?\s*$', p['t'].strip())


def glue(xs):
    """Undo false headings: join them back to the text around them."""
    out, pend = [], None
    for t in xs:
        if t.startswith('\x01'):
            t = t[1:]
            if out: out[-1] = out[-1].rstrip() + ' ' + t.lstrip()
            else: out.append(t)
            pend = '' if not t.endswith(' ') and re.search(rf'[{L}]$', t) else ' '
        elif pend is not None:
            out[-1] += pend + t.lstrip(); pend = None
        else: out.append(t)
    return out


WEAK = set('ءوي')


def strong(s): return frozenset(c for c in s if c not in WEAK)


def perms(t):
    """Letter groups listed in a chapter line, or the letters a chapter names."""
    out = []
    for g in re.findall(rf'(?<![{L}])[{L}]{{1,2}}(?:\s+[{L}]{{1,2}}){{1,4}}(?![{L}])', t):
        w = g.split()
        if sum(map(len, w)) <= 5: out.append(letters(g))
    return out


def build_line(book, bl, inv):
    """Books whose heads open a paragraph: "# سقي: قال الليث ..."; the root must fit its chapter."""
    ents, cur, chap, first2 = [], None, None, None
    big = False
    rej = 0
    for b in bl:
        t = b['t']
        isch = b['k'] == 'h'
        if isch or (len(t) < 60 and re.match(rf'^\W*(?:باب\b|[{L}](?:\s[{L}]){{1,3}}(?:\s|\W|$))', t)):
            nm = [NAMES[x[1:] if x.startswith('وال') else x] for x in re.findall(rf'و?ال[{L}]+', t) if (x[1:] if x.startswith('وال') else x) in NAMES]
            ps = perms(re.sub(r'\(?وا ?يء\)?', ' ', t))
            big = bool(re.search('رباعي|خماسي|زاد على ثلاث', t)) or (big and isch and not nm and not ps)
            if ps: chap = {strong(p) for p in ps} | ({strong(''.join(nm))} if nm else set())
            elif nm: chap = {strong(''.join(nm))}
            first2 = nm[:2] if len(nm) >= 2 else (nm[:1] * 2 if nm else None)
            if isch: cur = None; continue
        m = re.match(rf'^[\[(]*([{L}]{{2,6}})[\])]*\s*:\s*(.*)$', t, re.S)
        if m:
            k = key(m[1], inv); ok = False
            if k in inv:
                if book['rule'] == 'mujmal':
                    ok = bool(first2) and k[0] == first2[0] and (k[1] == first2[1] or first2[0] == first2[1]) or big
                elif big: ok = len(k) >= 4
                elif chap: ok = any(strong(k) == c or (len(c) and strong(k) <= c and len(c) - len(strong(k)) == 0) for c in chap) \
                    or any(len(k) == 3 and k[1] == k[2] and strong(k) == c for c in chap)
            if ok and not (cur and cur['r'] == k):
                cur = {'r': k, 'h': m[1], 'v': b['v'], 'p': b['p'], 'x': [tail(b, m.start(2))], **over(b, tail(b, m.start(2)))}; ents.append(cur); continue
            if not ok: rej += 1
        if cur is not None: cur['x'].append(at_page(b))
    return ents, rej


def sub(r, w):
    """r is a subsequence of w, with weak letters matching any weak letter or alif."""
    i = 0
    for c in w:
        if i < len(r) and (c == r[i] or (r[i] in WEAK and c in 'ءوياى')): i += 1
    return i == len(r)


def build_qamus(book, bl, inv):
    """The Qamus prints headwords, not roots. Root = one that fits the chapter (last letter),
    the section (first letter), the headword and the alphabetical run. Marked chk."""
    by = defaultdict(list)
    for r in sorted(inv): by[r[0], r[-1]].append(r)
    ents, run, cur, last, first, unk = [], [], None, None, None, 0

    def flush():
        nonlocal run, unk
        if not run: return
        best = [{None: (0.0, None, None)}]           # Viterbi over the run
        for e in run:
            w = letters(re.sub(rf'^ال(?=[{L}]{{2}})', '', e['h']))
            cand = [(None, -3.0)]
            for r in by.get((first, last), []):
                body = r
                if r[-1] == r[-2] and not sub(r, w): body = r[:-1]
                fin = body if last != 'ي' else body[:-1]
                if sub(fin, w):
                    extra = len([c for c in re.sub('ه$', '', w) if c not in 'اوىيء']) - len([c for c in re.sub('ه$', '', fin) if c not in WEAK])
                    seen = w in WORDS.get(r, ()) or 'ال' + w in WORDS.get(r, ())
                    if seen: e.setdefault('ev', set()).add(r)
                    cand.append((r, (2.5 if seen else 0) + 2.0 - 1.2 * max(extra, 0) + 0.1 * len(r) + (1 if w == r else 0)))
            row = {}
            for r, s in cand:
                for q, (sc, _, _) in best[-1].items():
                    v = sc + s
                    if r and q:
                        a, z = sortkey(q, True), sortkey(r, True)
                        v += 0.6 if z > a else (-0.3 if z == a else -2.5)
                    kk = r or q
                    if kk not in row or v > row[kk][0]: row[kk] = (v, q, r)
            best.append(row)
        k = max(best[-1], key=lambda x: best[-1][x][0]); picks = []
        for row in reversed(best[1:]):
            _, q, r = row[k]; picks.append(r); k = q
        for e, r in zip(run, reversed(picks)):
            if r:
                e['r'] = r
                if r in e.pop('ev', ()): e.pop('chk')            # Taj or Lisan has this word under this root
                ents.append(e)
            else: unk += 1
        run = []

    for b in bl:
        t = b['t']
        if b['k'] == 'h':
            nm = [NAMES.get(x[1:] if x.startswith('وال') else x) for x in re.findall(rf'و?ال[{L}]+', t)]
            nm = [x for x in nm if x]
            if t.startswith('باب') and nm: flush(); last = 'ي' if nm[0] in 'وي' else nm[0]; cur = None
            elif t.startswith('فصل') and nm: flush(); first = nm[0]; cur = None
            continue
        m = re.match(rf'^•\s*((?:و|ي)\s*:\s*)?(.*)$', t, re.S)
        if m and last and first:
            w = re.match(rf'[^{L}]*([{L}]+)', m[2])
            if w:
                cur = {'r': '', 'h': w[1], 'v': b['v'], 'p': b['p'], 'x': [b['raw'].lstrip('• ')], 'chk': 1}; run.append(cur); continue
        if cur is not None: cur['x'].append(at_page(b))
    flush()
    return ents, unk


def at_page(b):
    """Paragraph text led by the page it starts on, so a page turn between paragraphs is not lost."""
    return f"\x02{b['v']}:{b['p']}\x02{b['raw']}"


def turns(xs, v, p):
    """Keep one ⟦volume:page⟧ mark at each real page turn."""
    cur, out = (v, p), []
    for t in xs:
        parts, buf = re.split(r'[\x02⟦](\d+):(\d+)[\x02⟧]', t), ''
        buf = parts[0]
        for i in range(1, len(parts), 3):
            pg = (int(parts[i]), int(parts[i + 1]))
            if pg != cur and pg != (0, 0): buf = buf.rstrip() + f' ⟦{pg[0]}:{pg[1]}⟧ '; cur = pg
            buf += parts[i + 2]
        out.append(buf)
    return out


NOTE = re.compile(r'\s?«\d+»|\s?\((?:\d{1,2}|\*)\)|</?span[^>]*>')


def swap(pat, to, t, at):
    """re.sub that also moves the places in `at` ([place, note number]) along with the text."""
    if at:
        cuts = [m.span() for m in re.finditer(pat, t)]
        for q in at: q[0] += sum((len(to) - z + a) if z <= q[0] else a - q[0] for a, z in cuts if a < q[0])
    return re.sub(pat, to, t)


def clean(book, e):
    """The paragraphs as shown, and [[paragraph, place, note number]]. The text comes out the same with or without pins."""
    out, notes, wait = [], [], [[0, i] for i in pins(e.pop('pin', ''))]
    for t in turns(glue(e['x']), e['v'], e['p']):
        at = [[m.start() - 2 * n, pins(m[0])[0]] for n, m in enumerate(PIN.finditer(t))]
        t = PIN.sub('', t)
        if not out: t = swap(r'^\s*[).،:]+\s*(?=\S)', '', t, at)          # punctuation left over from the heading
        t = swap(NOTE, '', t, at)                                    # numbers of the modern editor's notes: their places stay in `at`
        if book['id'] == 'taj': t = swap(r'[{}﴿﴾!]', '', t, at)      # colour marks left by the digitisation
        t = swap(r'\*{2,}|(?:\* ){2,}\*?', '', t, at)
        t = swap(r'^\s+|\s+$', '', swap(r'^\s*:\s*', '', swap(r'\s{2,}', ' ', t, at), at), at)
        for q in at:                                                 # a number stands against the word before it
            while q[0] and t[q[0] - 1] == ' ': q[0] -= 1
        if not (t and re.search(rf'[{L}]', t)): at = [[0, i] for _, i in at]
        while out and at and not at[0][0]: notes.append([len(out) - 1, len(out[-1]), at.pop(0)[1]])      # Shamela cut the line just before the number
        if t and re.search(rf'[{L}]', t): notes += [[len(out), *q] for q in wait + at]; out.append(t); wait = []
        else: wait += at
    return out, notes


KNOWN = set()
WORDS = defaultdict(set)     # words Taj and Lisan use under each root; evidence for the Qamus


def main(src, dst):
    os.makedirs(dst, exist_ok=True)
    blk = {b['id']: load(src, b['id']) for b in BOOKS if os.path.exists(f"{src}/{b['id']}.jsonl")}
    books = [b for b in BOOKS if b['id'] in blk]
    for b in books:                                    # Shamela marks only the chapters of Lisan, not its roots
        if b['id'] == 'lisan' and os.path.exists(f"{src}/{b['id']}.shamela4"): b['rule'], b['order'] = 'lisan_run', 'none'
    # the root inventory: printed heads of the books that print roots
    cnt = Counter()
    for pas in range(2):
        inv = set(cnt)
        cnt = Counter()
        for b in books:
            if b['id'] not in ('lisan', 'taj', 'sihah', 'muhkam', 'maqayis', 'asas'): continue
            seen = {key(h, inv) for _, h, _ in (lisan_run(blk[b['id']], inv) if b['rule'] == 'lisan_run' else heads_simple(b['rule'], blk[b['id']]))}
            cnt.update(k for k in seen if 3 <= len(k) <= 5)
    inv = {k for k in cnt if cnt[k] >= 2} | {k for k in cnt if len(k) >= 3 and 'ا' not in k and 'ى' not in k}
    inv = {k for k in inv if len(k) == 3 or len(k) in (4, 5)}
    rep = []; foot = {b['id']: json.load(open(p, encoding='utf-8'))['notes'] for b in books if os.path.exists(p := f"{src}/{b['id']}.notes.json")}
    if 'taj' in blk: KNOWN.update(key(h, inv) for _, h, _ in heads_simple('bare', blk['taj']))
    for b in sorted(books, key=lambda b: b['id'] == 'qamus'):
        fn = build_qamus if b['rule'] == 'qamus' else build_line if b['rule'] in ('ayn', 'tahdhib', 'mujmal') else build_simple
        ents, odd = fn(b, blk[b['id']], inv)
        n, used = 0, set()
        for e in ents: e.pop('ev', None)
        for e, nx in zip(ents, ents[1:]):                  # "بتأ وبثأ: ...": two heads over one text, so both get it
            if ''.join(letters(x) for x in e['x'][-1:]) == 'و' and len(e['x']) == 1 and nx['v'] == e['v'] and nx['p'] - e['p'] in (0, 1):
                e['x'], e['h'], e['p'] = list(nx['x']), f"{e['h']} و{nx['h']}", nx['p']
                if 'pin' in nx: e['pin'] = nx['pin']
        with open(f"{dst}/{b['id']}.jsonl", 'w', encoding='utf-8') as f:
            for e in ents:
                e['x'], at = clean(b, e)
                if not e['x'] or len(e['r']) < 3: continue
                if at: e['n'] = [[p, i, *foot[b['id']][n][:2]] for p, i, n in at]; used.update(n for *_, n in at)
                f.write(json.dumps(e, ensure_ascii=False) + '\n'); n += 1
        if b['id'] in ('taj', 'lisan'):
            for e in ents: WORDS[e['r']].update(letters(w) for x in e['x'] for w in re.findall(rf'[{L}]+', dediac(x)))
        rep.append({'book': b['id'], 'entries': n, 'roots': len({e['r'] for e in ents if len(e['r']) > 2}), 'set_aside': odd,
                    'chars': sum(len(x) for e in ents for x in e['x']), **({'notes': len(used), 'notes_outside_entries': len(foot[b['id']]) - len(used)} if foot.get(b['id']) else {})})
        print(rep[-1])
    json.dump({'inventory': len(inv), 'books': rep}, open(dst + '/report.json', 'w'), ensure_ascii=False, indent=1)
    open(dst + '/roots.txt', 'w').write('\n'.join(sorted(inv)))
    print('inventory', len(inv))


main(*sys.argv[1:3])
