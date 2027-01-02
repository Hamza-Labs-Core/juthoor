"""Does a book jump over pages? usage: python3 build/holes.py TEXT [ADDED]     a few seconds
TEXT: the entries of the books, e-NNN.json: [root, book number, heading, volume, page, 0 or 1, [paragraphs]]. ADDED: those found later, one a line in the same form. An entry says on which printed page it begins. Where the next one begins several pages on, and what stands between is too short to fill them, pages are missing, and they are named here: book, volume and pages, and no text of them (the log is public).
It only tells. What an editor put before a book, its introductions and its indexes are no entries, and the first and the last pages of a volume are not asked for."""
import json, glob, sys, collections
rows = [r for f in sorted(glob.glob(sys.argv[1] + '/e-*.json')) for r in json.load(open(f, encoding='utf8'))]
if len(sys.argv) > 2: rows += map(json.loads, open(sys.argv[2], encoding='utf8'))
names = [b['title'] for b in json.load(open(__file__.rsplit('/', 1)[0] + '/books.json', encoding='utf8'))]; by = collections.defaultdict(lambda: collections.Counter())
for r in rows:
    if str(r[4]).isdigit(): by[r[1], str(r[3])][int(r[4])] += sum(map(len, r[6]))
def holes():
    for b in sorted({b for b, _ in by}):
        vols = {v: sorted(c.items()) for (x, v), c in by.items() if x == b}; full = sum(n for l in vols.values() for _, n in l) / sum(l[-1][0] - l[0][0] + 1 for l in vols.values())          # what a page holds
        for v, l in sorted(vols.items()):
            for (p, n), (q, _) in zip(l, l[1:]):
                if q - p > 1 and (q - p) * full * .6 > n + full / 2: yield b, v, p + 1, q - 1, round(n / full, 1)
found = list(holes()); print(f'pages between entries that nothing fills: {len(found)} places'); [print(f'  {names[b]}: {"" if v in ("0", "None", "") else "ج " + v + "، "}ص {a} to {z}') for b, v, a, z, _ in found]
