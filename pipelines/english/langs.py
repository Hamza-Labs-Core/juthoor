"""Pairs of an Arabic word and a word of another language, from the free sources, one line a pair's meaning.
usage: python3 -I langs.py SRC2_DIR QAMUS_DIR OUT_DIR     writes pairs.jsonl: {l: language, w: arabic, k: v|n|a|'', t: [words or one whole definition], s: source, e: english headword or synset, x: proof}
"""
import sys, os, re, json, gzip, glob, collections
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from norm import *
src, qamus, out = sys.argv[1:4]; os.makedirs(out, exist_ok=True); o = open(out + '/pairs.jsonl', 'w', encoding='utf-8'); N = collections.Counter()
def put(**e): N[(e['l'], e['s'])] += 1; o.write(json.dumps(e, ensure_ascii=False) + '\n')
B = src + '/acoli-dicts/stable/dbnary/dbnary-tiad-2019-02-16/'
K = lambda u: 'v' if re.search('(?i)verb|czasownik|verbe', u) and not re.search('(?i)adverb', u) else 'a' if re.search('(?i)adj|przymiotnik', u) else 'n' if re.search('(?i)noun|nom|substantiv|rzeczownik', u) else ''
def table(f):
    """entry -> [set of senses, {word: set of senses}]"""
    d = collections.defaultdict(lambda: [set(), collections.OrderedDict()])
    for l in gzip.open(f, 'rt', encoding='utf-8'):
        p = l.rstrip('\n').split('\t')
        if len(p) < 8: continue
        e = re.sub('^<.*/|>$', '', p[1]); s = re.search('__ws_([^_]*)_', p[2]); s = s.group(1) if s else '1'
        w = re.sub(r'^"|"@[\w-]+$', '', p[7]).replace('\\"', '"').strip()
        if not w: continue
        d[e][0].add(s); d[e][1].setdefault(w, set()).add(s)
    return d
LANG = {'fra': 'fr', 'deu': 'de', 'spa': 'es', 'tur': 'tr', 'ind': 'id', 'msa': 'ms', 'urd': 'ur', 'fas': 'fa', 'rus': 'ru', 'ita': 'it', 'por': 'pt', 'nld': 'nl', 'cmn': 'zh', 'ben': 'bn', 'hin': 'hi', 'swa': 'sw'}
ar = table(B + 'en_ar_dbnary_ontolex.tsv.gz'); head = lambda e: (e.rsplit('__', 2)[0].replace('_', ' '), K(e.rsplit('__', 2)[1]))
hd = open(out + '/heads.jsonl', 'w', encoding='utf-8')
for c in ('fr', 'de', 'es', 'tr', 'id', 'ms', 'ur', 'fa', 'ru', 'it', 'pt', 'nl', 'cmn', 'bn', 'hi', 'sw', 'ja', 'ko', 'pl', 'sv', 'az', 'uz', 'ku', 'sq', 'sh'):
    f = B + f'en_{c}_dbnary_ontolex.tsv.gz'
    if not os.path.exists(f): print('no', c); continue
    t = table(f)
    for e, (ts, tw) in t.items(): h, k = head(e); hd.write(json.dumps([c, h.lower(), k == 'v', list(tw)], ensure_ascii=False) + '\n')
    for e, (ss, words) in ar.items():
        if e not in t: continue
        h, k = head(e); ts, tw = t[e]
        for w in words: put(l=c, w=w, k=k, t=list(tw), s='wt', e=h, x=1 if len(ss | ts) == 1 else 0)
for c in ('fr', 'de', 'pl'):
    for e, (ss, words) in table(B + f'{c}_ar_dbnary_ontolex.tsv.gz').items():
        h, k = head(e)
        for w in words: put(l=c, w=w, k=k, t=[h], s='wd', e='', x=1)
# the wordnets: one meaning, its words in each language
W = collections.defaultdict(lambda: collections.defaultdict(list)); 
for f, c, s in [('arb/wn-data-arb', 'ar', ''), ('fra/wn-data-fra', 'fr', 'wolf'), ('fas/wn-data-fas', 'fa', 'pwn'), ('msa/wn-data-ind', 'id', 'bahasa'), ('msa/wn-data-zsm', 'ms', 'bahasa'), ('mcr/wn-data-spa', 'es', 'mcr'), ('ita/wn-data-ita', 'it', 'mwn'), ('por/wn-data-por', 'pt', 'ownpt'), ('nld/wn-data-nld', 'nl', 'odwn'), ('pol/wn-data-pol', 'pl', 'plwn'), ('cow/wn-data-cmn', 'cmn', 'cow'), ('jpn/wn-data-jpn', 'ja', 'jwn'), ('eng/wn-data-eng', 'en', '')]:
    for l in open(src + '/omw-data/wns/' + f + '.tab', encoding='utf-8'):
        p = l.rstrip('\n').split('\t')
        if len(p) > 2 and p[1].endswith('lemma') and p[2] not in W[p[0]][c]: W[p[0]][c].append(p[2].replace('_', ' ').replace('+', ' '))
ili = {l.split('\t')[0]: l.strip().split('\t')[1] for l in open(src + '/cili/ili-map-pwn30.tab', encoding='utf-8')}
x = open(src + '/odenet/odenet/wordnet/deWordNet.xml', encoding='utf-8').read(); at = {i: ili.get(l) for i, l in re.findall(r'<Synset id="([^"]+)" ili="([^"]*)"', x)}
import html
for l, ss in re.findall(r'<Lemma writtenForm="([^"]*)"[^>]*/?>(.*?)</LexicalEntry>', x, re.S):
    for y in re.findall(r'synset="([^"]+)"', ss):
        if at.get(y): W[at[y].replace('-s', '-a')]['de'].append(html.unescape(l))
for y, d in W.items():
    for w in d.get('ar', []):
        if ' ' in w: continue
        for c in d:
            if c not in ('ar', 'en'): put(l=c, w=w, k={'s': 'a', 'r': ''}.get(y[-1], y[-1]), t=d[c], s='wn', e=', '.join(d.get('en', [])), x=1)
# the French Wiktionary's own articles on Arabic words, whole
for f in glob.glob(qamus + '/words/arb-*.json'):
    d = json.load(open(f, encoding='utf-8'))
    if (d.get('imported') or {}).get('source') != 'wiktionary-fr-arb': continue
    for r in d['readings']:
        t = [re.sub(r'\s+', ' ', x['def']['fra']).strip() for x in r['senses'] if x['def'].get('fra')]
        if t: put(l='fr', w=r['form'], k={'verb': 'v', 'noun': 'n', 'adjective': 'a'}.get(r['pos'], ''), r=rkey(r['root']) if r.get('root') else '', t=t, s='wf', e='', x=2, pl=[x for x in re.split('[،,] *', ((r.get('noun') or {}).get('plural') or '')) if x])
for k, v in sorted(N.items()): print(v, *k)
