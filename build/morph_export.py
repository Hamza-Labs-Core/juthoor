"""Camel Morph MSA v1.0 (CC BY 4.0, NYU Abu Dhabi) -> small JSON files for the browser analyzer.

usage: morph_export.py camel_morph_msa_v1.0.db OUT_DIR
Proper names harvested from Wikipedia and the analyzer's guess entries are left out.
core.json   prefixes, suffixes and the three compatibility tables
s-XX.json   stems by the first letter of their key; lexemes are listed once per file
"""
import json, os, sys
from collections import defaultdict
db, out = sys.argv[1:3]
os.makedirs(out, exist_ok=True)
sec, cats, P, S, T = None, {}, [], [], {'AB': defaultdict(list), 'BC': defaultdict(list), 'AC': defaultdict(list)}
stems = defaultdict(lambda: {'l': [], 's': [], 'li': {}})
cid = lambda c: cats.setdefault(c, len(cats))
used = set()
rows = open(db, encoding='utf-8').read().split('\n')
for l in rows:
    if l.startswith('###'):
        sec = l.strip('#'); continue
    if not l: continue
    if sec in ('PREFIXES', 'SUFFIXES'):
        k, c, f = l.split('\t'); d = dict(x.split(':', 1) for x in f.split(' ') if ':' in x)
        if 'ـ' in k: continue
        if sec == 'PREFIXES': d['bw'] = '+'.join(x for x in d['bw'].split('+') if not x.endswith('/STEM'))
        (P if sec == 'PREFIXES' else S).append([k, cid(c), d['diac'], d['bw']])
    elif sec == 'STEMS':
        k, c, f = l.split('\t'); d = dict(x.split(':', 1) for x in f.split(' ') if ':' in x)
        if d.get('source') != 'lex' or not k: continue
        b = stems[k[0]]
        root = d['root'].replace('.', '')
        lx = (d['lex'].split('-')[0].split('_')[0], root, d['gloss'].replace('_', ' '), d['pos'], round(float(d.get('pos_lex_logprob', -99)), 1))
        if lx not in b['li']: b['li'][lx] = len(b['l']); b['l'].append(list(lx))
        ft = (d['asp'] + d['vox'] + d['mod']) if d['pos'] == 'verb' else ((d['gen'] if d['gen'] not in ('-', 'na') else d.get('form_gen', '-'))[0] + (d['num'] if d['num'] not in ('-', 'na') else d.get('form_num', '-'))[0] + ('' if d['vox'] == 'na' else d['vox']))
        b['s'].append([k, cid(c), d['diac'], b['li'][lx], d['pattern_abstract'], ft])
    elif sec.startswith('TABLE'):
        a, b = l.split(); T[sec[-2:]][cid(a)].append(cid(b))
# أَرَى "to show" is missing from the lexicon: its stems copy those of أَعْطَى, letter for letter
for ch in list(stems):
    b = stems[ch]
    for r in [r for r in b['s'] if b['l'][r[3]][0] == 'أَعْطَى']:
        k = r[0].replace('عط', 'ر'); n = stems[k[0]]; lx = ('أَرَى', 'رأي', 'show', 'verb', -9.0)
        if lx not in n['li']: n['li'][lx] = len(n['l']); n['l'].append(list(lx))
        n['s'].append([k, r[1], r[2].replace('عْط', 'ر'), n['li'][lx], r[4], r[5]])
uniq = lambda x: [json.loads(y) for y in dict.fromkeys(json.dumps(r, ensure_ascii=False) for r in x)]
json.dump({'src': 'Camel Morph MSA v1.0, NYU Abu Dhabi, CC BY 4.0', 'P': uniq(P), 'S': uniq(S), 'T': T}, open(f'{out}/core.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
tot = 0
for k, b in stems.items():
    fn = f'{out}/s-{ord(k):x}.json'
    pats = list(dict.fromkeys(r[4] for r in b['s'])); pi = {p: i for i, p in enumerate(pats)}
    rows = uniq([r[:4] + [pi[r[4]], r[5]] for r in b['s']]); tot += len(rows)
    json.dump({'l': b['l'], 'p': pats, 's': rows}, open(fn, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('prefixes', len(uniq(P)), 'suffixes', len(uniq(S)), 'stems', tot, 'files', len(stems))
