"""The full dictionary text -> what the site serves, by the settings in site.json.
usage: site_text.py TEXT_DIR page/data/s [other-site.json]
Leaves out every entry of the books in "hidden_books", so their words are not on the site in any file, and
writes the credits, editions (from books.json) and rights contact into index.json, where the page and the API read them.
The modern editors' notes (n-NNN.json) are written only when "notes" says "show": true, without the books it hides and those hidden above.
"""
import glob, json, os, sys
src, dst = sys.argv[1:3]
top = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
J = lambda p: json.load(open(p, encoding='utf-8'))
site, ix = J(sys.argv[3] if len(sys.argv) > 3 else top + '/site.json'), J(src + '/index.json')
ids = [b['id'] for b in ix['books']]; hide = set(site['hidden_books'])
if hide - set(ids): sys.exit(f"site.json hides books that do not exist: {', '.join(sorted(hide - set(ids)))}. The ids are {', '.join(ids)}")
notes = site.get('notes') or {}; show = notes.get('show') is True; mute = hide | set(notes.get('hidden_books', []))
if mute - set(ids): sys.exit(f"site.json hides the notes of books that do not exist: {', '.join(sorted(mute - set(ids)))}. The ids are {', '.join(ids)}")
if show and not glob.glob(src + '/n-*.json'): sys.exit('site.json shows the notes, but this text has none (n-NNN.json). See docs/DATA.md')
if os.path.realpath(src) == os.path.realpath(dst): sys.exit('TEXT_DIR and the site folder must differ: the full text is kept as it is')
gone = {i for i, b in enumerate(ids) if b in hide}; keep = ~sum(1 << i for i in gone)
os.makedirs(dst, exist_ok=True)
for f in glob.glob(dst + '/*.json'): os.remove(f)
for f in ('old.json', 'names.json'):                             # the roots that are gone, and the words with no root: build/roots.py
    if os.path.exists(f'{src}/{f}'): open(f'{dst}/{f}', 'w', encoding='utf-8').write(open(f'{src}/{f}', encoding='utf-8').read())
n, count = 0, [0] * len(ids)
for f in sorted(glob.glob(src + '/e-*.json')):
    ls = [l.rstrip(',\n') for l in open(f, encoding='utf-8') if l.startswith('["')]
    if gone: ls = [l for l in ls if json.loads(l)[1] not in gone]
    n += len(ls); open(f'{dst}/{os.path.basename(f)}', 'w', encoding='utf-8').write('[\n' + ',\n'.join(ls) + '\n]')
for f in sorted(glob.glob(src + '/n-*.json')) if show else []:
    ls = [(l, e) for l in open(f, encoding='utf-8') if l.startswith('["') and ids[(e := json.loads(l.rstrip(',\n')))[1]] not in mute]
    for _, e in ls: count[e[1]] += len(e[3])
    open(f'{dst}/{os.path.basename(f)}', 'w', encoding='utf-8').write('[\n' + ',\n'.join(l.rstrip(',\n') for l, _ in ls) + '\n]')
now = {b['id']: b for b in J(top + '/build/books.json')}
for b, k in zip(ix['books'], count):
    b.pop('notes', None)
    if show: b['notes'] = k
    if now[b['id']].get('ed'): b['ed'] = now[b['id']]['ed']
    if b['id'] in hide: b['n'] = 0                       # the place stays, since entries name books by number; n = 0 means not shown
about = J(f"{top}/{site['text']['about']}"); other = about.pop('with_notes', None)      # what the credits say when the notes are shown
if show and other:
    about['credit'] = other['credit']
    for l, t in other['about'].items(): about['page'][l]['about'] = t
V = site.get('voice', {}); L = V.get('lands', {})
about |= {'notes': show, 'contact': site['contact'] or None, 'voice': bool(V.get('on'))}
if V.get('on') and L.get('on'): about['lands'] = list(dict.fromkeys([*L['voices'], *(L['spare']['for'] if L.get('spare', {}).get('on') else [])]))      # the countries whose own words the site reads
Q = site.get('recitation') or {}
if Q.get('on'):                                          # who recites the verses, and from where (docs/RECITATION.md)
    who = J(top + '/texts/reciters.json')[Q['reciter']]; about['recitation'] = {'name': who['name'], 'at': who['at'], **({'api': True} if Q.get('source') == 'quran.com' else {})}
if site.get('visits'): about['visits'] = 1      # Cloudflare counts the visits by itself (docs/VISITS.md): the first page says that the privacy policy changed
json.dump({'about': about, 'books': ix['books'], 'r': [[r, f, m & keep] for r, f, m in ix['r'] if m & keep]}, open(dst + '/index.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(n, 'entries', f'without {", ".join(sorted(hide))}' if hide else 'from all books', f'and {sum(count)} notes' if show else 'and no notes')
