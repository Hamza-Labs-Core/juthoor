"""The files that the steps of run.sh start from, made from the entries and the text of the Quran.
start.py TEXT_DIR QURAN_DIR   E.json (every entry), s/index.json, roots.txt, quran.json, qwr.json (the root of each word of the Quran), qidx.json (the places of each root)
start.py words                vocab.json, how often each spelling is written, and so which are met once only
start.py pairs                pairs.json, the words that one book explains by another: tests/node.mjs says which are verbs
start.py joined               an1.json, from the four parts of what it said"""
import collections, glob, json, os, pickle, re, sys
J = lambda p: json.load(open(p, encoding='utf-8')); W = lambda p, o: json.dump(o, open(p, 'w', encoding='utf-8'), ensure_ascii=False)
if sys.argv[1] == 'words':
    c = collections.Counter()
    for k in range(4):
        for r in pickle.load(open(f'P{k}.pkl', 'rb')): c.update(re.findall('[ء-ي]+', r[7]))
    W('vocab.json', {w: n for w, n in c.items() if n > 1})
elif sys.argv[1] == 'pairs': W('pairs.json', sorted({x for f in ('syn', 'opp') for r in pickle.load(open(f + '.pkl', 'rb')) for x in (r['w'], r['x'])}))
elif sys.argv[1] == 'joined': W('an1.json', {k: v for i in range(4) for k, v in J(f'an1.{i}').items()})
else:
    T, Q = sys.argv[1:3]; E = [e for f in sorted(glob.glob(T + '/e-*.json')) for e in J(f)]; ix = J(T + '/index.json'); ids = [b['id'] for b in ix['books']]
    for e in E: e[1] = ids.index(e[1]) if isinstance(e[1], str) else e[1]
    os.makedirs('s', exist_ok=True); W('E.json', E); W('s/index.json', ix); open('roots.txt', 'w', encoding='utf-8').write('\n'.join(dict.fromkeys(e[0] for e in E)))
    W('quran.json', [[s, a, t] for s in range(1, 115) for a, t in enumerate(J(f'{Q}/text/{s:03d}.json'), 1)]); wr, ix = {}, {}
    for f in sorted(glob.glob(Q + '/roots/*.json')):
        for r, l in J(f).items():
            for lem, at in l:
                for s, a, ws in at:
                    for w in ws: wr[f'{s}:{a}:{w}'] = r; ix.setdefault(r, {}).setdefault(lem, []).append([s, a, w])
    W('qwr.json', wr); W('qidx.json', ix); print(len(E), 'entries', len(ix), 'roots of the Quran')
