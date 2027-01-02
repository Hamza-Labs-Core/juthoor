"""The English of each source, one line an entry: {s, id, w: word, r: root, k: v|n|a|'' , en: [whole meanings in the source's order], pl: [...], ac: [...], of: [[what, word]], p: page}
usage: python3 -I extract.py SRC_DIR SITE_MORPH_DIR OUT.jsonl
"""
import sys, os, re, json, glob, collections, html
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import xml.etree.ElementTree as ET
from norm import *
src, morph, dst = sys.argv[1:4]; out = open(dst, 'w', encoding='utf-8'); N = collections.Counter()
def put(**e):
    e['en'] = [x for x in dict.fromkeys(e.get('en') or []) if x]; e = {k: v for k, v in e.items() if v not in ('', [], None)}
    if not e.get('en') and not e.get('of'): N[e['s'] + ' without English'] += 1; return
    N[e['s']] += 1; out.write(json.dumps(e, ensure_ascii=False) + '\n')
sp = lambda t: re.sub(r'\s+', ' ', t or '').strip()

# 1 Camel Morph: what the site shows today
KIND = {'verb': 'v', 'noun': 'n', 'adj': 'a', 'adj_comp': 'a', 'noun_quant': 'n', 'noun_num': 'n', 'adj_num': 'a', 'noun_prop': 'p'}
seen = set()
for f in sorted(glob.glob(morph + '/s-*.json')):
    for lex, root, gloss, pos, lp in json.load(open(f, encoding='utf-8'))['l']:
        if (lex, root, gloss, pos) in seen: continue
        seen.add((lex, root, gloss, pos)); g = [sp(x) for x in gloss.split(';')]
        put(s='camel', w=lex, r=rkey(root) if re.fullmatch('[\u0621-\u064a]{2,6}', root) else '', k=KIND.get(pos, ''), en=[x for x in g if re.search('[a-zA-Z]', x) and x not in ('TBA', 'NO_ANALYSIS')], lp=lp)

# 2 English Wiktionary
POS = {'verb': 'v', 'noun': 'n', 'adjective': 'a'}
for f in sorted(glob.glob(src + '/qamus/words/arb-*.json')):
    d = json.load(open(f, encoding='utf-8')); s = (d.get('imported') or {}).get('source')
    if s not in ('wiktionary-arb', 'vicav-msa', 'wikidata-lexemes'): continue
    if 'arb' not in d['dialects']: continue
    for i, r in enumerate(d['readings']):
        en = [sp(x['def']['eng']).replace('\n', ' ') for x in r['senses'] if x['def'].get('eng')]
        pl = [x for x in re.split('[،,] *', ((r.get('noun') or {}).get('plural') or '')) if x]
        put(s={'wiktionary-arb': 'wikt', 'vicav-msa': 'vicav', 'wikidata-lexemes': 'wikidata'}[s], id=d['slug'], n=i, w=r['form'], r=rkey(r['root']) if r.get('root') else '', k=POS.get(r['pos'], ''), en=en, pl=pl, url=(d.get('imported') or {}).get('url', ''))

# 3 Salmoné, 1889: a reference to another entry of the root is followed, once
GRAM = {"'Ala", "'An", "'Ila", "Ila", "Bi", "Fī", "La", "Li", "Min", "Ma'a", "'Inda", "Bain", "'Alā", "Ilā"}
def flat(n, skip=('xr',)):
    t = n.text or ''
    for c in n:
        if c.tag in skip: pass
        elif c.tag == 'gramGrp': t += '⟨' + sp(''.join(c.itertext())) + '⟩'
        elif c.tag == 'foreign' and c.get('lang') == 'ar': t += ' ' + ''.join(c.itertext()) + ' '
        else: t += flat(c, skip)
        t += c.tail or ''
    return t
def tidy(t):
    g = [x for x in re.findall('⟨([^⟩]*)⟩', t)]; t = re.sub(r'\[\s*(⟨[^⟩]*⟩[\s,&]*)*\]\s*,?', '', t); t = re.sub('⟨[^⟩]*⟩', '', t); t = sp(t)
    t = re.sub(r'\( ', '(', t); t = re.sub(r' \)', ')', t); t = re.sub(r' ([,.;:])', r'\1', t); t = re.sub(r'\(\s*[a-z]?\s*\)|\[\s*[,&]*\s*\]', '', t); t = sp(re.sub(r'([,;.&]\s*)+$', '', re.sub(r'^[\s,.;:&]+', '', t))); t = sp(re.sub(r'\s+([,.;:])', r'\1', t))
    if t.count('(') != t.count(')'): t = t.replace('(', '').replace(')', '')
    return (t if re.search('[A-Za-z]{2}', t) else ''), g
tree = ET.parse(src + '/alpheios-project_sal/db/lexica/ara/sal/usalmone.xml'); page = 1
for div in tree.iter('div2'):
    E = []; root = rkey(div.get('n') or '')
    for e in div.iter():
        if e.tag == 'pb': page = int(re.sub(r'\D', '', e.get('n') or '') or page)
        if e.tag != 'entryFree': continue
        fm = e.find('form'); key = e.get('key') or ''; codes = [sp(x.text).rstrip(',') for x in (fm.iter('itype') if fm is not None else []) if x.get('type') != 'vowel']; pl, ac, mood = [], [], []
        own = None
        if fm is not None:
            it = fm.find('itype'); own = sp(it.text) if it is not None and it.get('type') == 'conj' else None
            for sub in fm.findall('form'):
                num, md = sub.find('number'), sub.find('mood')
                l = [''.join(o.itertext()) for o in sub.iter('orth')]
                if num is not None and 'pl' in (num.text or ''): pl += l
                elif md is not None and 'ac' in (md.text or '').lower(): ac += l
                elif sub.get('type') == 'n' and own is None: x = sub.find('itype'); own = sp(x.text) if x is not None else None
            if any(x.get('type') == 'vowel' for x in fm.findall('itype')) and not own: own = 'I'
            m = fm.find('mood'); mood = [sp(m.text)] if m is not None else []
        E.append(dict(id=e.get('id'), key=key, own=own, pl=pl, ac=ac, page=page, el=e, v=bool(own and re.match('[IVX]+$', own))))
    for i, x in enumerate(E):
        x['sen'] = {}; x['ref'] = []
        for s in x['el'].findall('sense'):
            n = s.get('n') or '?'; t, g = tidy(flat(s)); refs = [(sp(l.text if l is not None else ''), [sp(r.text) for r in xr.findall('ref')]) for xr in s.iter('xr') for l in [xr.find('lbl')]]
            x['sen'][n] = [t, g, refs]
    def look(code, let, at):
        c = [y for y in E if y['own'] == code]; return c[0] if len(c) == 1 else (min(c, key=lambda y: abs(E.index(y) - at)) if c else None)
    for i, x in enumerate(E):
        en = []; via = []
        for n, (t, g, refs) in x['sen'].items():
            if t and not re.fullmatch(r'(?i)(and|or|also|&|see)', t): en.append(t)
            for lbl, rs in refs:
                if 'supra' in lbl and i and not any(re.match(r'([IVX]+|\d+t?)', r) for r in rs):
                    y = E[i - 1]; got = [v[0] for v in y['sen'].values() if v[0]]; en += got[:3]; via.append(y['key']) if got else None; continue
                if lbl.startswith('see') and not re.search('under|root', lbl):
                    for r in rs:
                        m = re.match(r'([IVX]+|\d+t?[A-Za-z]*)\s*(?:\((\w)\))?', r or '')
                        if not m: continue
                        y = look(m[1], m[2], i)
                        if not y or y is x: continue
                        got = [y['sen'][m[2]][0]] if m[2] and m[2] in y['sen'] else [v[0] for v in y['sen'].values()] if not m[2] else []
                        if any(got) and y['v'] and not x['v']: x.setdefault('from', []).append(y['key'])
                        elif any(got): en += [q for q in got if q]; via.append(y['key'])
        of = [['noun from', k] for k in dict.fromkeys(x.get('from', []))]; keep = []
        for t in en:
            m = re.fullmatch(r'(fem\. ?of|N\. ?P\.|N\. ?Ag\.|N\. ?Ac\.|n\. ac\.|pl\. of|dim\. of|du\. of) *([\u0600-\u06ff]+)[ \dtIVX]*', t)
            if m: of.append([{'f': 'feminine', 'P': 'passive participle', 'A': 'active participle' if 'g' in m[1] else 'masdar', 'n': 'masdar', 'p': 'plural', 'd': 'diminutive' if 'dim' in m[1] else 'dual'}[m[1].replace('N. ', '').replace('N.', '')[0]], m[2]]); continue
            t = re.sub(r'^[UAI] ?(?:\(n\. ac\.[^)]*\))? ?, (?=[A-Z])', '', re.sub(r'^\(n\. ac\.[^)]*\)[, ]*', '', t))
            t = re.sub(r'([\u0600-\u06ff]) (?:\d+t?|[IVX]+)\b', r'\1', t)
            if not re.match(r'(pl\.|n\. ac\.) [\u0600-\u06ff]', t): keep.append(t)
        en = keep
        put(s='salmone', of=of, id=x['id'], w=x['key'], r=root, k='v' if x['v'] else 'n' if x['own'] and x['own'][0].isdigit() else '', en=en, pl=x['pl'], ac=x['ac'], p=x['page'], via=list(dict.fromkeys(via)))

# 4 Lane, 1863 to 1893: the entry cut at his own marks of a new meaning; his Arabic stays, his lists of authorities go
def lane(e):
    parts = [['']]
    def walk(n, ital=False):
        def add(t):
            parts[-1][0] += t
        add(n.text or '')
        for c in n:
            if c.tag == 'form' : pass
            elif c.tag == 'sense': parts.append(['']);
            elif c.tag == 'pb': pass
            elif c.tag == 'foreign' and c.get('lang') == 'greek': add(''.join(c.itertext()))
            elif c.tag == 'hi': add('\x01'); walk(c); add('\x02')
            else: walk(c)
            add(c.tail or '')
    walk(e); return [sp(p[0]) for p in parts]
TOK = re.compile(r"[A-Z][\w'’.\-]*|&c|and|or|voce|in|art|the|q|v|accord|to|from|some|copies|of|[\u0600-\u06ff]+|\d+")
def unsig(t):
    f = lambda m: '' if len(m[1]) < 160 and all(TOK.fullmatch(x) for x in re.split(r'[\s,;.:&]+', m[1]) if x) else m[0]
    for _ in range(2): t = re.sub(r'\(([^()]*)\)', f, t)
    return sp(re.sub(r'\s+([,.;:])', r'\1', t))
AR = '[\u0600-\u06ff]+'
LIST = AR + r'(?: ?(?:,|and|or|, and|\(.{0,30}?\),?(?: and)?) ?' + AR + ')*'
page = 0; had = set()
def heads(d): return sp(''.join(d.find('head').itertext())) if d.find('head') is not None else ''
for f in sorted(glob.glob(src + '/alpheios_lan/db/lexica/ara/lan/u*.xml')):
    try: T = ET.parse(f)
    except ET.ParseError as x: print('cannot read', os.path.basename(f), x); continue
    root = ''
    for e in T.iter():
        if e.tag == 'pb': page = int(re.sub(r'\D', '', e.get('n') or '') or page)
        if e.tag == 'div2': root = rkey(heads(e))
        if e.tag != 'entryFree' or e.get('id') in had: continue
        had.add(e.get('id')); it = e.find('form/itype'); it = sp(it.text if it is not None else ''); en = []; of = []; ital = []
        raw = [x for q in lane(e) for x in re.split(r'(?:[―＝—]\s*)?-[A-Za-z]\d+-\s*', re.sub(r'\s*-- --\s*', ' -b0- ', q))]
        for q in raw:
            i = re.findall('\x01(.*?)\x02', q); t = unsig(q.replace('\x01', '').replace('\x02', '')); t = re.sub(r'^[\s,;:.)]+|[\s―＝—-]+$', '', t)
            if re.search('[A-Za-z]{2}', ''.join(i)) and t: en.append(t); ital.append([sp(x) for x in i if re.search('[A-Za-z]', x)])
        r0 = unsig((raw + [''])[0].replace('\x01', '').replace('\x02', '')); all_ = unsig(' '.join(raw).replace('\x01', '').replace('\x02', ''))
        m = re.match(rf'[\s,;:.]*(?:(?:and|or) (?:↓ )?{AR}[\s,;:.]*)*:?\s*see ({AR})', r0)
        if m and not en: of.append(['see', m[1]])
        ac = re.findall(AR, (re.search(rf'inf\. ns?\. (?:of [\w. ]+ )?({LIST})', r0) or [0, ''])[1]); pl = re.findall(AR, (re.search(rf'(?<!of )(?<!is )\bpls?\. (?:of [\w. ]+ )?({LIST})', all_) or [0, ''])[1])
        N['lane, senses'] += len(en)
        put(s='lane', id=e.get('id'), w=e.get('key') or '', r=root, k='v' if re.match(r'(R\. ?)?(Q\.? ?(Q\. ?)?)?\d', it) else 'n' if not it else '', en=en, of=of, pl=pl[:6], ac=ac[:6], p=page, it=ital)
out.close()
for k, v in N.most_common(): print(v, k)
