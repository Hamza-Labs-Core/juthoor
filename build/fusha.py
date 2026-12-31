"""Takes the fusha words of borrowed, spoken and faulted words out of juthoor-fusha-word.db (not in the repository), and writes them to texts/all-words/fusha.tsv.xz. usage: fusha.py juthoor-fusha-word.db
word, s spoken or w written, what is said, the fusha word, 1 if it opens a page, the sources
what is said: top the fusha word; also the word is fusha too, and this is what the spoken one means; same only the sound differs; means a spoken dictionary explains it, with no single word
              none borrowed, and no fusha word was found; mute no source names its fusha word. The sources of these two use the word itself
What a book calls right in place of a word stands in labels.tsv, as the book writes it, and is not taken from here. fusha-sources.json: the sources by their short names, ar the name that the page shows
Taken from share-alike sources (Wiktionary, Maknuune), so the file is under CC BY-SA 4.0. No passage of a book is copied."""
import json, lzma, os, sqlite3, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from letters import letters
d = sqlite3.connect(f'file:{sys.argv[1]}?mode=ro', uri=True); out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'texts', 'all-words'); q = lambda s: d.execute(s).fetchall(); by, use, link = {}, {}, {}
for w, n, s in q('select word,n,source from link_source order by word,n,rowid'): by.setdefault((w, n), []).append(s)
for w, s in q('select word,source from uses_itself'): use.setdefault(w, []).append(s)
for w, n, f, t, show in q('select word,n,fusha,text,show from link order by word,n'): link.setdefault(w, []).append((n, f, t, show))
SHOW = {'top': 'top', 'also': 'also', 'same word': 'same', 'explained': 'means'}; rows = []
for i, w, layer, status in q('select id,word,layer,status from word order by id'):
    if ' ' in w: continue
    g = 's' if layer.startswith('spoken') else 'w'; had = 0
    for n, f, t, show in link.get(i, []):
        if show not in SHOW or show == 'same word' and letters(t) == letters(w): continue      # the same letters open the same page
        rows.append((w, g, SHOW[show], t, '1' if f and ' ' not in t else '', ' '.join(by.get((i, n), [])))); had = 1
    if not had and status in ('borrowed, no fusha word found', 'no source names its fusha word'): rows.append((w, g, 'none' if status[0] == 'b' else 'mute', '', '', ' '.join(use.get(i, []))))
# read by hand and left out: the letters are first of all another word (سُورِيّ is of Syria, and only then the English sorry), or a source's bare letters were given the wrong harakat (كريدي is دَيْن, not دِين), or its gloss is a noun and the word joins two sentences (عشان is لأنّ, not سَبَب)
NOT = {'سوري': None, 'كريدي': {'دِين'}, 'جابر': None, 'عشان': {'سَبَب'}}; at = lambda r: NOT.get(letters(r[0]), ()); rows = [r for r in rows if at(r) is not None and r[3] not in at(r)]
AR = {'enwikt-trans': 'جداول الترجمة في ويكاموس الإنجليزي', 'wiktionary': 'ويكاموس', 'awn2': 'شبكة الكلمات العربية', 'wikipedia-ar': 'عناوين ويكيبيديا العربية', 'ysmu': 'قائمة «يسمو» لكلمات الحاسوب', 'maknuune': 'معجم «مكنونة» الفلسطيني', 'gahwa': 'معجم «قهوة» الخليجي', 'iraqi-words': 'قائمة كلمات عراقية', 'iraqitext': 'قائمة من العراقية إلى الفصحى', 'darijadz': 'قائمة الدارجة الجزائرية', 'lahja-gulf': 'قائمة «لهجة» الخليجية', 'darija-lexemes': 'ألفاظ مغربية في ويكي بيانات', 'wikidata': 'ألفاظ عامية في ويكي بيانات', 'juthoor': 'قاعدة صرفية طبقها هذا الموقع', 'tashih': 'تصحيح التصحيف'}
rows = list(dict.fromkeys('\t'.join(r) for r in rows)); data = lzma.compress(('\n'.join(rows) + '\n').encode(), preset=9 | lzma.PRESET_EXTREME); open(f'{out}/fusha.tsv.xz', 'wb').write(data)
seen = {s for r in rows for s in r.split('\t')[5].split()}; assert seen <= AR.keys(), seen - AR.keys()
json.dump({k: {'title': t, 'ar': AR[k], 'kind': 'fusha', **({'licence': l} if l else {}), **({'link': u} if u else {})} for k, t, l, u in q('select key,title,licence,link from source order by key') if k in seen}, open(f'{out}/fusha-sources.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
import collections; print(len(rows), len(data) // 1000, 'KB', collections.Counter((r.split('\t')[1], r.split('\t')[2]) for r in rows))
