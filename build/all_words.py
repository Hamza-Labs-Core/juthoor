"""Takes from the grown list of words (juthoor-all-words.db, which is not in the repository) what the site shows, and writes it to texts/all-words. usage: all_words.py juthoor-all-words.db OUT_DIR
words.tsv       words that the site's first 14 books do not have in its own list, from these books and other old ones:  word, layer, roots, how sure the root is, sources
labels.tsv      what a source says of a word:  word, its number among words spelled the same, its first root, what it says, source, volume, page, who says it, by way of whom, the other form, the language it came from, 1 if it is said of one meaning only
wiktionary.tsv, misspelled.tsv  the words and names that come from Wiktionary, and what a list of common misspellings says, as in labels.tsv. They are under CC BY-SA 4.0, as their sources are
spoken.tsv      spoken words and the word of the books that each is, where a dictionary of spoken Arabic says so
sources.json    the sources by their short names
rule.tsv.xz     words that no dictionary here has:  word, layer, root, how far it was found, the word it is made from, how it is made
                layers: r made by the rules of Arabic from another word, u used in old books, f a borrowed word in them, m a name (from them, or from the modern list)
                how far: 0 used in books, 1 in a few books, 2 in modern text, 3 in a little modern text, 4 its letters are found, but they may be another word, 5 not found
No passage of a book is copied: only the word, the book and the place in it."""
import json, lzma, os, sqlite3, sys, collections
d = sqlite3.connect(sys.argv[1]); out = sys.argv[2]; os.makedirs(out, exist_ok=True); q = lambda s, *a: d.execute(s, a).fetchall()
key = {i: {'camel-morph': 'camel'}.get(k, k) for i, k in q('select id,key from source')}; root = dict(q('select id,root from root')); SA = {'wiktionary', 'imla'}
LAYER = {'book, brought back': 'b', 'more old books': 'o', 'name of a place': 'p', 'modern': 'w', 'modern name': 'n', 'wrong form': 'x', 'spoken in the books': 's'}
SAY = {'wrong': 'wrong', 'wrong use': 'use', 'wrong spelling': 'spelling', 'better form': 'better', 'weak': 'weak', 'rare': 'rare', "common people's": 'people', 'no longer used': 'left', 'not certain': 'doubt', 'borrowed': 'borrowed', 'borrowed, suspected': 'borrowed?', 'coined after the old Arabs': 'later', 'coined later, suspected': 'later?', 'sound Arabic, not borrowed': 'own', 'no root in Arabic, a book says': 'rootless', 'no known derivation, a book says': 'unknown'}
# read by hand: a book mentions the word in the entry of another root, and a heading that is no word
OWN = {'ذَات': 'ذوي', 'اِعْتِيَاص': 'عوص', 'مُعَال': 'عول', 'إِدَامَة': 'دوم'}; NOT = {'ما', 'ويروى'}
SURE = {'a book states it': 's', 'the entry of a book it stands in': 'e', 'the modern list only, no book': 'm', 'Wiktionary only, no book': 'w', 'worked out from its word': 'd', None: ''}
roots, where = collections.defaultdict(list), collections.defaultdict(list)
old = {i for (i,) in q("select id from source where kind like 'old book%' or id<14")}; votes = collections.defaultdict(lambda: collections.defaultdict(set))
for w, r, s in q('select word,root,source from word_root order by rowid'): votes[w][root[r]].add(s)
for w, l in votes.items():                                               # the root that most books give comes first, and one from a modern list alone only when no book gives any
    n = {r: len(s & old) for r, s in l.items()}; roots[w] = sorted((r for r in l if n[r] or not any(n.values())), key=lambda r: -n[r])
for w, s, v, p in q('select word,source,volume,page from word_source order by source,volume,page'):
    if not any(x.split(':')[0] == key[s] for x in where[w]): where[w].append(':'.join([key[s], *(str(x) for x in (v or '', p) if p)]))
f = {n: open(f'{out}/{n}.tsv', 'w', encoding='utf-8') for n in ('words', 'labels', 'wiktionary', 'misspelled', 'spoken')}; n = collections.Counter(); all_ = {i: (w, nth, l) for i, w, nth, l in q('select id,word,nth,layer from word')}
for i, w, layer, sure, pos in q('select id,word,layer,root_from,pos from word order by id'):
    if layer not in LAYER or w in NOT or layer == 'modern name' and [s.split(':')[0] for s in where[i]] == ['camel']: continue
    if w in OWN: roots[i] = [OWN[w]]
    c = LAYER[layer]; src = where[i]
    if not src and c not in 'xs': n['no source, left out'] += 1; continue
    mine = src and all(s.split(':')[0] in SA for s in src) or not src and all(key[s] in SA for (s,) in q('select source from label where word=?', i)); kind = 'v' if pos in ('verb', 'v') else 'n' if pos else ''
    print(w, c + kind, ' '.join(roots[i]), SURE.get(sure, ''), ' '.join(src), sep='\t', file=f['wiktionary' if mine else 'words']); n[layer] += 1
for w, l, s, v, p, who, via, o, of, lang, one in q('select word,label,source,volume,page,who,through,other_word,other_form,lang,of_one_meaning from label order by id'):
    a, nth, _ = all_[w]; print(a, nth, (roots[w] or [''])[0], SAY[l], key[s], v or '', p or '', who or '', '' if via == 'gathered by rule' or len(via or '') < 4 else via, (all_[o][0] if o in all_ else of) or '', lang or '', one or '', sep='\t', file=f['misspelled' if key[s] in SA else 'labels'])
for w, x in q("select word,against from disagreement where what like 'called wrong%' and against like 'accepted by%'"):       # what one book calls wrong and others accept
    a, nth, _ = all_[w]; ok = [k for k in x.split(' as ')[0].split()[2:] if k in key.values()]
    if ok: print(a, nth, (roots[w] or [''])[0], 'accepted', ' '.join(ok), *[''] * 7, sep='\t', file=f['labels'])
seen = set()
for w, x, how in q("select word,fusha,how from spoken_same where how='same word' and word in (select word from word_place where source is not (select id from source where key='doda')) order by word"):
    a, b = all_[w][0], all_[x][0]
    if ' ' in a or (a, b) in seen: continue
    seen.add((a, b)); print(a, b, sep='\t', file=f['spoken'])
# the words that no dictionary has. One made from more than one word is said of the plainest: a masdar or a participle before what is made from these, and a word of the books before one that is made itself
MADE = {'masdar': 'm', 'active participle': 'a', 'active participle, feminine': 'af', 'passive participle': 'p', 'passive participle, feminine': 'pf', 'plural': 'l', 'feminine': 'f', 'comparative': 'c', 'place or time': 't', 'one time': 'o', 'manner': 'h', 'diminutive': 'd', 'nisba': 'n', 'nisba, feminine or abstract': 'nf', 'nisba of the masdar': 'n', 'nisba of the masdar, feminine or abstract': 'nf'}
FAR = {'made by rule, ' + x: str(i) for i, x in enumerate(('used in books', 'rare in books', 'used in modern text', 'rare in modern text', 'not proven', 'not seen'))}; order = list(dict.fromkeys(MADE.values())); of = {}
for w, p, what, how in q('select word,parent,what,how from made_from order by word,parent'):
    a, _, l = all_[p]; k = (l == 'by rule', order.index(MADE[what]), l not in LAYER and l != 'book'); of[w] = min(of.get(w, (k, a, what, how)), (k, a, what, how), key=lambda x: x[0])
rows = []
for i, w, layer, far, pos in q("select id,word,layer,standing,pos from word where layer in ('by rule','seen in the library','borrowed word, seen in the library','name, seen in the library','modern name') order by id"):
    if layer == 'modern name' and [s.split(':')[0] for s in where[i]] != ['camel']: continue
    r = [w, {'by rule': 'r', 'seen in the library': 'u', 'borrowed word, seen in the library': 'f'}.get(layer, 'm') + ('v' if pos == 'verb' else ''), (roots[i] or [''])[0]]
    if layer == 'by rule': _, a, what, how = of[i]; r += [FAR[far], a, MADE[what] + ('*' if 'heard' in how else '')]
    rows.append('\t'.join(r))
rows = list(dict.fromkeys(rows)); lzma.open(f'{out}/rule.tsv.xz', 'wt', encoding='utf-8', preset=9).write('\n'.join(rows) + '\n'); n['no dictionary has it'] = len(rows)
for x in f.values(): x.close()
used = {'camel', *(s.split(':')[0] for x in ('words', 'wiktionary') for l in open(f'{out}/{x}.tsv', encoding='utf-8') for s in l.rstrip('\n').split('\t')[4].split()), *(l.split('\t')[4] for x in ('labels', 'misspelled') for l in open(f'{out}/{x}.tsv', encoding='utf-8')), *(k for l in open(f'{out}/labels.tsv', encoding='utf-8') if '\taccepted\t' in l for k in l.split('\t')[4].split())}
json.dump({k: {'title': t, **({'author': a} if a else {}), **({'died': y} if y else {}), 'kind': k2, **({'licence': l} if l else {}), **({'link': u} if u else {})} for k, t, a, y, k2, l, u, i in [({'camel-morph': 'camel'}.get(k, k), *l) for k, *l in q('select key,title,author,died,kind,licence,link,id from source where id>13')] if k in used or k2 == 'spoken'}, open(f'{out}/sources.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(dict(n), len(seen), {k: os.path.getsize(f'{out}/{k}.tsv') // 1000 for k in f})
