"""Packs the handwritten copies of the books for the site: which there are, and on which picture each root stands. usage: python3 -I pipelines/manuscripts/pack.py SOURCES OUT.tar.xz LIST ...
SOURCES: { copy: [...], by_hand: [...] }, each manuscript with id, book, shelfmark, date, library, credit, terms, terms_page, page (its address at the library), and its pictures: pages [[first, last], ...] with each [["a", ...], ["b", ...]] where a picture is half of an opening, or images, or count.
LIST: a root list, [{ root, page or image, how: "by eye" | "worked out" | "roughly" | "no picture", or_page or or_image }, ...]. Its manuscript is known by the book, the library and the number in the file's name (sihah-eap957-1-11.json), or said before it: princeton-46l=root-pages.json. Files named -found or -targets are working notes, and are passed over.
OUT holds, under manuscripts/:
manuscripts.json  the manuscripts that have a list, the best of each book first: [{ id, book, when, library, shelf, credit, terms, terms_page, page, pages: [[first, last], ...], halves }], in Arabic where a reader sees it. halves: a picture is one page of an opening, NNNNa.jpg the right-hand one, which is read first, and NNNNb.jpg the left-hand one
ID.tsv            root, page, how (e by eye, w worked out, r worked out and some pages off at times), and the page where it may stand instead. A page is a number, with a or b for a half, or r or l for the side of an opening that is one picture
Roots and numbers only: no heading and no text of a book goes in. A date, a library or terms that it can't say in Arabic stop it."""
import io, json, os, re, sys, tarfile
ORDINAL = 'الأول الثاني الثالث الرابع الخامس السادس السابع الثامن التاسع العاشر'.split(); TENS = ['الحادي', *ORDINAL[1:9]]
century = lambda n: ORDINAL[n - 1] if n < 11 else TENS[n - 11] + ' عشر' if n < 20 else 'العشرين' if n == 20 else sys.exit(f'the {n}th century?')
HIJRI = {'muharram': 'المحرم', 'safar': 'صفر', "rabi' i": 'ربيع الأول', "rabi' ii": 'ربيع الآخر', 'jumada i': 'جمادى الأولى', 'jumada ii': 'جمادى الآخرة', 'rajab': 'رجب', "sha'ban": 'شعبان', 'ramadan': 'رمضان', 'shawwal': 'شوال', "dhu al-qa'da": 'ذي القعدة', 'dhu al-hijja': 'ذي الحجة'}
MONTH = dict(zip('jan feb mar apr may jun jul aug sep oct nov dec'.split(), 'يناير فبراير مارس أبريل مايو يونيو يوليو أغسطس سبتمبر أكتوبر نوفمبر ديسمبر'.split())); PART = {'early': 'أوائل ', 'mid': 'أواسط ', 'late': 'أواخر '}
NB = '\u00a0'                                                         # no line ends between a year and its هـ or م
LIBRARY = {'British Library, Endangered Archives Programme': 'المكتبة البريطانية، برنامج الأرشيفات المهددة', 'Walters Art Museum, Baltimore': 'متحف والترز للفنون في بالتيمور', 'Universitätsbibliothek Heidelberg': 'مكتبة جامعة هايدلبرغ', 'Biblioteca Universitaria di Bologna': 'مكتبة جامعة بولونيا', 'Leiden University Libraries': 'مكتبات جامعة ليدن', 'Bibliothèque nationale de France': 'المكتبة الوطنية الفرنسية', 'University of Pennsylvania Libraries': 'مكتبات جامعة بنسلفانيا', 'University of Michigan, on HathiTrust and archive.org': 'جامعة ميشيغان', 'Staatsbibliothek zu Berlin': 'مكتبة برلين الحكومية', 'Princeton University Library': 'مكتبة جامعة برنستون'}
def terms(s):
    t, u = s['terms'], s.get('terms_page') or ''; cc = re.search(r'creativecommons\.org/licenses/([a-z-]+)/([\d.]+)', u)
    if cc: return f'CC {cc[1].upper()} {cc[2]}: ' + 'لغير التجارة، ومع ذكر المصدر' + ('، والصورة كاملة بلا تغيير' if 'nd' in cc[1] else '')
    if re.search(r'rightsstatements\.org/vocab/NoC-NC', u): return 'لا حقوق نشر عليها، ولغير التجارة ومع ذكر المصدر'
    if re.search(r'publicdomain/mark', u) or re.match(r'public domain', t, re.I): return 'ملك عام'
    if 'only the credit' in t: return 'لا تطلب المكتبة إلا ذكرها'
    sys.exit(f"{s['id']}: these terms have no words in Arabic here: {t}")
# when a copy was written, as a reader of Arabic says it, and the year to sort by. Only what the first clause says: what follows is about a part of the copy, or about a reader of it
def when(s):
    d = re.sub(r'\([^)]*\)', '', s.get('date') or ''); d = re.sub(r'^\s*catalogue:\s*', '', d); guess = '?' in d; d = re.split(r'[;,]', d)[0].strip(' []?'); none = ('لا يعرف متى كتبت', 9999)
    if not d or re.match(r'not (given|stated)|undated|none', d, re.I): return none
    about = re.match(r'about ', d, re.I); d = re.sub(r'^about ', '', d, flags=re.I); h = re.match(r"(?:(\d{1,2}) )?(?:([A-Z][A-Za-z' -]*?) )?(\d{1,4}) AH(?:\s*/\s*(.+))?$", d); g = (h[4] if h else d) or ''; year = 9999; out = ''
    if g:
        c = re.fullmatch(r'(\d{1,2})(?:st|nd|rd|th)(?:-(\d{1,2})(?:st|nd|rd|th))? (?:c\.|century)', g); r = re.fullmatch(r'(\d{3,4})-(\d{2,4})', g); m = re.fullmatch(r'(?:(early|mid|late) )?(?:([A-Z][a-z]+)(?:-([A-Z][a-z]+))? )?(\d{3,4})(?:-(\d{2}))?', g)
        if c: year = int(c[1]) * 100 - 50; out = f'في القرن {century(int(c[1]))}' + (f' أو {century(int(c[2]))}' if c[2] else '') + ' الميلادي'
        elif r and len(r[2]) == 4: a, z = int(r[1]), int(r[2]); year = (a + z) // 2; out = f'في القرن {century(a // 100 + 1)} الميلادي' if a % 100 == 0 and z == a + 99 else f'بين {a} و{z}{NB}م'
        elif m: year = int(m[4]); mo = [MONTH.get(x[:3].lower()) or sys.exit(f"{s['id']}: which month is {x}?") for x in (m[2], m[3]) if x]; out = PART.get(m[1], '') + ' أو '.join(mo) + (' ' if mo else '') + m[4] + (f' أو {int(m[4]) + 1}' if m[5] else '') + NB + 'م'
        else: sys.exit(f"{s['id']}: this date has no words in Arabic here: {s['date']}")
    if h:
        mo = HIJRI.get(h[2].lower()) or sys.exit(f"{s['id']}: which month is {h[2]}?") if h[2] else ''; year = min(year, int(int(h[3]) * .970224 + 621.6)) if year == 9999 else year
        out = ('نحو ' if about else 'في ' if mo else '') + (h[1] + ' ' if h[1] else '') + (mo + ' ' if mo else '') + f'سنة {h[3]}{NB}هـ' + (f'، {out}' if out else '')
    elif out[0].isdigit(): out = ('نحو ' if about else '') + 'سنة ' + out
    return 'كتبت ' + out + (' تقديرا' if guess else ''), year
def pictures(s):
    halves = [e[0] for e in s.get('each', [])] == ['a', 'b']; n = s.get('pages') or ([[1, s.get('images') or s.get('count')]] if s.get('images') or s.get('count') else None)
    return halves, n or sys.exit(f"{s['id']}: how many pictures has it?")
digits = lambda t: re.findall(r'\d+', t)
def whose(f, every):
    if '=' in f: i, f = f.split('=', 1); return next((s for s in every if s['id'] == i), None) or sys.exit(f'{i}: no such manuscript'), f
    name = os.path.basename(f).removesuffix('.json'); book, rest = name.split('-', 1); lib = re.match(r'[a-z]+', rest)[0]; num = digits(rest)
    fit = [s for s in every if s['book'] == book and lib in re.split(r'[^a-z]+', s['id']) and num in (digits(s['id']), digits(s['shelfmark']), digits(s['shelfmark'])[-len(num):])]
    return fit[0] if len(fit) == 1 else sys.exit(f'{name}: {len(fit)} manuscripts could be this one. Say which: ID={f}'), f
def main(sources, out, *lists):
    src = json.load(open(sources, encoding='utf-8')); every = src['copy'] + src['by_hand']; files = {}; kept = []
    for f in lists:
        if re.search(r'-(found|targets)\.json$', f): continue
        s, f = whose(f, every); halves, n = pictures(s); rows = []; eye = 0
        if s['id'] + '.tsv' in files: sys.exit(f"{s['id']}: two lists")
        def at(p):
            m = re.fullmatch(r'(\d+)([rl]?)', str(p)) or sys.exit(f"{s['id']}: {p} is no page"); k = int(m[1])
            if not any(a <= k <= z for a, z in n): sys.exit(f"{s['id']}: it has no picture {k}")
            if halves and not m[2]: sys.exit(f"{s['id']}: which half of {k}?")
            return f'{k}' + ({'r': 'a', 'l': 'b'}[m[2]] if halves else m[2])
        for e in json.load(open(f, encoding='utf-8')):
            p = e.get('page', e.get('image')); o = e.get('or_page', e.get('or_image'))
            if e['how'] == 'no picture' or p is None: continue
            if e['how'] not in ('by eye', 'worked out', 'roughly'): sys.exit(f"{s['id']}: {e['root']} was found {e['how']}?")
            sure = e['how'] == 'by eye'; eye += sure; rows.append('\t'.join([e['root'], at(p), {'by eye': 'e', 'roughly': 'r'}.get(e['how'], 'w'), at(o) if o is not None and e['how'] == 'worked out' else '']))
        w, year = when(s); files[s['id'] + '.tsv'] = '\n'.join(rows) + '\n'; kept.append(((bool(s.get('film')), year, s['id']), {'id': s['id'], 'book': s['book'], 'when': w, 'library': LIBRARY.get(s['library']) or sys.exit(f"{s['library']}: what is it in Arabic?"), 'shelf': s['shelfmark'], 'credit': s['credit'], 'terms': terms(s), 'terms_page': s.get('terms_page') or '', 'page': s['page'], 'pages': n, 'halves': halves})); print(f"{s['id']}: {len(rows)} entries, {eye} of them read by eye. {w}")
    # the best first: colour before the grey of a film, and then the older
    files = {'manuscripts.json': json.dumps([m for _, m in sorted(kept, key=lambda x: x[0])], ensure_ascii=False, indent=1) + '\n', **files}
    with tarfile.open(out, 'w:xz', format=tarfile.USTAR_FORMAT) as t:
        for name in ['', *sorted(files)]:
            i = tarfile.TarInfo('manuscripts' + ('/' + name if name else '')); i.mtime = 1798761600; b = files[name].encode() if name else b''; i.size = len(b); i.mode = 0o644 if name else 0o755; i.type = tarfile.REGTYPE if name else tarfile.DIRTYPE; t.addfile(i, io.BytesIO(b))
    print(f'{len(kept)} manuscripts, {os.path.getsize(out)} bytes')
if __name__ == '__main__': main(*sys.argv[1:])
