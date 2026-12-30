"""What the sources say of a word: that it is wrong, weak, borrowed, the better of two (texts/all-words/labels.tsv, misspelled.tsv), and the word of the books that a spoken word is (spoken.tsv). usage: standing.py PAGE_DATA_DIR
Writes st/NNN.json, cut as w/NNN.json is: { letters: [[word, its first root, [[what, source, volume, page, who says it, by way of whom, the other form, language, 1 if of one meaning only], ...]], ...], "~": { letters of a spoken word: [words of the books] } }, and st/sources.json. fu/NNN.json has the fusha word of a borrowed or spoken one, from fusha.tsv.xz: { letters: [[its spellings, s spoken or w written, [[what, fusha word, 1 if it opens a page, sources], ...]], ...] }, a source by its number in the list "?". A source is the number of a book of the site, or the short name of another in sources.json"""
import collections, json, lzma, os, re, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from letters import letters, shard
OUT = sys.argv[1]; ALL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'texts', 'all-words')
ids = {b['id']: i for i, b in enumerate(json.load(open(f'{OUT}/s/page.json', encoding='utf-8'))['books'])}; at = [{} for _ in range(256)]; n = collections.Counter(); num = lambda x: int(x) if x.isdigit() else x
for f in ('labels', 'misspelled'):
    for line in open(f'{ALL}/{f}.tsv', encoding='utf-8'):
        w, nth, root, say, src, v, p, *rest = line.rstrip('\n').split('\t'); c = letters(w); l = at[shard(c)].setdefault(c, []); row = next((x for x in l if x[0] == w and x[1] == root), None)
        if not row: l.append(row := [w, root, []])
        x = [say, [ids.get(s, s) for s in src.split()] if say == 'accepted' else ids.get(src, src), num(v), num(p), *rest[:4], num(rest[4])]
        while x and x[-1] == '': x.pop()
        row[2].append(x); n[say] += 1
for line in open(f'{ALL}/spoken.tsv', encoding='utf-8'):
    a, b = line.rstrip('\n').split('\t'); c = letters(a); l = at[shard(c)].setdefault('~', {}).setdefault(c, [])
    if b not in l: l.append(b); n['spoken'] += 1
shutil.rmtree(f'{OUT}/st', ignore_errors=True); os.makedirs(f'{OUT}/st'); size = 0
for i, d in enumerate(at): s = json.dumps(d, ensure_ascii=False, separators=(',', ':')); size += len(s.encode()); open(f'{OUT}/st/{i:03d}.json', 'w', encoding='utf-8').write(s)
J = lambda f: json.load(open(f'{ALL}/{f}.json', encoding='utf-8')); more = J('fusha-sources'); names = J('sources'); json.dump({**{k: {**more[k], **v, 'ar': more[k]['ar']} if k in more else v for k, v in names.items()}, **{k: v for k, v in more.items() if k not in names}}, open(f'{OUT}/st/sources.json', 'w', encoding='utf-8'), ensure_ascii=False)
keys = list(more); fu, group = [{} for _ in range(256)], {}
for line in lzma.open(f'{ALL}/fusha.tsv.xz', 'rt', encoding='utf-8'): w, g, say, t, opens, src = line.rstrip('\n').split('\t'); group.setdefault((letters(w), g, w), []).append([say, t, int(opens or 0), [keys.index(s) for s in src.split()]])
for (c, g, w), l in group.items():                                       # spellings of which the same is said stand together
    if c: at_ = fu[shard(c)].setdefault(c, []); row = next((r for r in at_ if r[1] == g and r[2] == l), None); row[0].append(w) if row else at_.append([[w], g, l])
shutil.rmtree(f'{OUT}/fu', ignore_errors=True); os.makedirs(f'{OUT}/fu'); big = 0
for i, d in enumerate(fu): s = json.dumps({'?': keys, **d}, ensure_ascii=False, separators=(',', ':')); big += len(s.encode()); open(f'{OUT}/fu/{i:03d}.json', 'w', encoding='utf-8').write(s)
print('fusha words:', len(group), 'words', big // 1000, 'KB'); print('what is said of words:', dict(n), size // 1000, 'KB')
