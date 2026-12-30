"""What the sources say of a word: that it is wrong, weak, borrowed, the better of two (texts/all-words/labels.tsv, misspelled.tsv), and the word of the books that a spoken word is (spoken.tsv). usage: standing.py PAGE_DATA_DIR
Writes st/NNN.json, cut as w/NNN.json is: { letters: [[word, its first root, [[what, source, volume, page, who says it, by way of whom, the other form, language, 1 if of one meaning only], ...]], ...], "~": { letters of a spoken word: [words of the books] } }, and st/sources.json. A source is the number of a book of the site, or the short name of another in sources.json"""
import collections, json, os, re, shutil, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); OUT = sys.argv[1]; ALL = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'texts', 'all-words')
letters = lambda w: re.sub('^ا(?:ئت|ءت|يت|وت|تت)(?=..)', 'ات', re.sub('ى$', 'ا', re.sub('[\u064b-\u065f\u0670]', '', w)).translate(str.maketrans('أإآٱى', 'ااااي')))
def shard(c):
    h = 0
    for x in c: h = (h * 31 + ord(x)) & 0xffffffff
    return h % 256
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
shutil.copy(f'{ALL}/sources.json', f'{OUT}/st/sources.json'); print('what is said of words:', dict(n), size // 1000, 'KB')
