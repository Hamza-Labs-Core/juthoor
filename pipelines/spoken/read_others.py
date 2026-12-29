"""Gahwa, Darija Lexemes, DODa, and what qamus-data carries of Derja.Ninja, Wiktionary and Wikidata.
usage: read_others.py REPOS_DIR OUT_DIR   (REPOS_DIR holds the clones listed in LICENCES.md)"""
import sys, os, json, re, csv, glob
from collections import Counter, OrderedDict
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
R, O = sys.argv[1], sys.argv[2]
def save(name, rows):
    with open(f'{O}/{name}.jsonl', 'w') as f:
        for r in rows: f.write(json.dumps(r, ensure_ascii=False)+'\n')
    print(name, len(rows), dict(Counter(r['pos'] for r in rows)), 'coarse', dict(Counter(r['c'] for r in rows)))
ARB = re.compile('[ء-يٱ-ۿݐ-ݿ]')
# ---- Gahwa (Emirates) ----
GP = {'NOUN':'noun','NOUN_PROP':'prop','VERB':'verb','ADJ':'adj','ADJ_COMP':'adj','NOUN_NUM':'num','ADJ_NUM':'num','INTERJ':'interj','ADV':'adv','ADV_INTERROG':'adv','ADV_REL':'adv','PREP':'prep','CONJ':'conj','CONJ_SUB':'conj','VERB_NOM':'verb','VERB_PSEUDO':'verb','NOUN_QUANT':'noun'}
LAB = lambda t: {'P':'','I':'pres','C':'imp'}.get(t[0], '') if re.match('[PIC][123]', t) else {'MP':'pl','FP':'pl','FS':'f','MD':'du','FD':'du'}.get(t, '')
g = OrderedDict()
for x in csv.DictReader(open(f'{R}/CAMeL-Lab__Gahwa/data/Gahwa.tsv', encoding='utf-8'), delimiter='\t', quoting=csv.QUOTE_NONE):
    if x['Source'] == 'Source' or not ARB.search(x['Entry']): continue
    g.setdefault((x['Lemma'], x['POS']), []).append(x)
rows = []
for (lem, pos), xs in g.items():
    base = next((x for x in xs if x['Type'] == 'LEMMA'), xs[0]); en, ar = OrderedDict(), OrderedDict()
    for x in xs:
        for e in re.split(r';', x['English_Gloss']):
            e = clean(e).rstrip('.')
            e2 = re.sub(r'^(?:to |a |an |the )', '', e)
            if e and e2 not in en: en[e2] = e
        a = clean(x['MSA_Lemma'])
        if a and a != 'N/A': ar[a] = ar.get(a) or x['MSA Lemma Verified'].strip().upper() == 'TRUE'
    if not en and not ar: continue
    v = clean(lem); r = {'b':'gahwa','id':base['Index'],'w':dediac(v),'v':v,'pos':'phrase' if base['Type'] == 'PHRASE' else GP.get(pos,'other'),'at':['AE'],'m':[{'en':'; '.join(en.values())}] if en else [{}]}
    if ar:
        r['m'][0]['ar'] = '؛ '.join(list(ar)[:3])
        if not all(ar.values()): r['m'][0]['au'] = 1
    root = base['Root'].split('|')[0].strip().replace('.', '')
    if base['Root'] != 'NTWS' and re.fullmatch('[ء-ي]{2,6}', root) and 'ة' not in root: r['root'] = root
    try: r['fq'] = int(base['CAMeLBERT_Freq'])
    except ValueError: pass
    fm = OrderedDict()
    for x in xs:
        e = clean(x['Entry'])
        if skey(e) != skey(v): fm.setdefault(e, LAB(x['CAMeL_POS'].partition(':')[2]))
    if fm: r['fm'] = [[k, l] for k, l in list(fm.items())]
    r['c'] = coarse(r['w'], list(en.values())); rows.append(r)
save('gahwa', rows)
# ---- Darija Lexemes (Morocco) ----
D = f'{R}/anassedrati__darija-lexeme-evaluation'; forms = {}
for x in csv.DictReader(open(D+'/darija-lexemes-forms.csv', encoding='utf-8')): forms.setdefault(x['lexeme'], []).append(x['form'])
LG = {'Amazigh':'ber','French':'fr','Arabic':'ar','English':'en','Spanish':'es','Turkish':'tr','Italian':'it','Portuguese':'pt','Latin':'la','Greek':'el','German':'de'}
DP = {'noun':'noun','verb':'verb','adjective':'adj','adverb':'adv','interjection':'interj','numeral':'num','proper noun':'prop','preposition':'prep','conjunction':'conj'}
rows, nomean = [], 0
for x in csv.DictReader(open(D+'/darija-lexemes.csv', encoding='utf-8')):
    lem = [p.strip() for p in x['lemma'].split(' / ')]; ar = [p for p in lem if ARB.search(p)]
    if not ar: continue
    m = {}
    for k, c in (('en','meaning_en'),('fr','meaning_fr'),('ar','meaning_ar')):
        if x[c].strip(): m[k] = clean(x[c].replace(' | ', '; '))
    if not m: nomean += 1
    r = {'b':'darija-lexemes','id':x['lexeme'],'w':dediac(ar[0]),'v':ar[0] if DIA.search(ar[0]) else '','sp':ar[1:],'la':next((p for p in lem if not ARB.search(p)), ''),'pos':DP.get(x['category'], 'phrase' if ' ' in ar[0] else 'other'),'at':['MA'],'m':[m] if m else [],'x':'demonym' if x['group'] == 'demonym' else x['source'] or x['group']}
    if x['origin_language'] and x['origin_language'] != 'Arabic': r['ln'] = [LG.get(x['origin_language'].split(' | ')[0], ''), clean(x['source_word'])] 
    fm = [f.strip() for y in forms.get(x['lexeme'], []) for f in y.split(' / ') if ARB.search(f) and skey(f) != skey(ar[0])]
    if fm: r['fm'] = [[f, ''] for f in dict.fromkeys(fm)]
    r['c'] = coarse(r['w'], [m.get('en',''), m.get('fr','')]); rows.append(r)
save('darija-lexemes', rows); print('  without a meaning', nomean)
# ---- DODa (Morocco), human lists only ----
seen, rows = {}, []
def doda(ar, en, la, pos, src):
    ar, en = clean(ar), clean(en).strip('"')
    if not ARB.search(ar) or not en: return
    k = (skey(ar), en.lower())
    if k in seen:
        seen[k]['_la'] += la; return
    r = {'b':'doda','id':f'{src}:{len(rows)}','w':dediac(ar),'v':ar if DIA.search(ar) else '','pos':'phrase' if ' ' in ar and pos != 'prop' else pos,'at':['MA'],'m':[{'en':en}],'_la':list(la),'c':coarse(ar,[en])}
    seen[k] = r; rows.append(r)
SY = {'nouns':'noun','adjectives':'adj','adverbs':'adv','prepositions':'prep','pronouns':'other','verbs':'verb'}
for d, names in (('syntactic categories', SY), ('semantic categories', None), ('x-tra', {'idioms':'phrase','proverbs':'phrase','utils':'other','weird':'other'})):
    for p in sorted(glob.glob(f'{R}/doda/{d}/*.csv')):
        n = os.path.basename(p)[:-4]
        if (names is not None and n not in names) or n in ('malenames', 'femalenames'): continue
        for x in csv.DictReader(open(p, encoding='utf-8')):
            la = [clean(v) for k, v in x.items() if k and (re.fullmatch(r'n\d', k) or k == 'darija') and v and v.strip()]
            doda(x.get('darija_ar') or '', x.get('eng') or '', la, names[n] if names else 'verb' if (x.get('eng') or '').startswith('to ') else 'noun', n)
for r in rows: r['la'] = ', '.join(dict.fromkeys(r.pop('_la')))[:120]
save('doda', rows)
# ---- from qamus-data ----
AT = {'wiktionary-acw':['SA-hejaz'],'wiktionary-afb':['GULF'],'wiktionary-apc-north':['LEV-N'],'wiktionary-apc-south':['LEV-S'],'wiktionary-ary':['MA'],'wiktionary-fr-ary':['MA'],'wiktionary-aeb':['TN'],'wiktionary-arz':['EG'],'derja-ninja':['TN']}
DIAL = {'acm':'IQ','apc':'LEV','arz':'EG','afb':'GULF','ars':'SA-najd','ayl':'LY','aec':'EG-upper','ary':'MA','acw':'SA-hejaz','aeb':'TN','acx':'OM','ayh':'YE-hadramawt','acq':'YE-taizz-aden','ayn':'YE-sanaa','avl':'BEDAWI','arq':'DZ','abv':'BH-baharna','apd':'SD','shu':'TD'}
QP = {'noun':'noun','verb':'verb','adjective':'adj','particle':'other','phrase':'phrase'}
PN = {'proper noun':'prop','adverb':'adv','preposition':'prep','conjunction':'conj','interjection':'interj','numeral':'num','noun':'noun','verb':'verb','adjective':'adj','pronoun':'other'}
got, skip = {}, Counter()
for p in glob.iglob(f'{R}/2plus1star__qamus-data/words/*.json'):
    j = json.load(open(p, encoding='utf-8')); im = j.get('imported') or {}; s = im.get('source', '')
    if s.startswith('wiktionary-ar-') and not s.endswith('-arb'): out, at = 'wiktionary', [DIAL[d] for d in j['dialects'] if d in DIAL]
    elif s == 'wikidata-lexemes': out, at = 'wikidata', [DIAL[d] for d in j['dialects'] if d in DIAL and d != 'ary']
    elif s in AT: out, at = ('derja-ninja' if s == 'derja-ninja' else 'wiktionary'), AT[s]
    else: skip[s or 'own'] += 1; continue
    if not at: skip[s+' (place left out)'] += 1; continue
    for n, rd in enumerate(j['readings']):
        ms = []
        for x in rd['senses']:
            d = x['def']; m = {k: clean(d[c]).rstrip('.') for k, c in (('en','eng'),('ar','arb'),('fr','fra')) if d.get(c)}
            if not m: continue
            if m.get('en'): m.pop('fr', None)
            exs = [[clean(e['text']), clean((e.get('tr') or {}).get('eng', ''))] for e in x.get('examples', []) if ARB.search(e['text'])][:2]
            if exs: m['ex'] = exs
            syn = [y['form'] for y in x.get('synonyms', [])][:4]
            if syn: m['sy'] = syn
            ms.append(m)
        if not ms: continue
        note = (rd.get('pos_note') or {}).get('eng', '')
        r = {'b':out,'id':im['id']+(f'#{n}' if n else ''),'w':j['rasm'],'v':rd['form'] if DIA.search(rd['form']) else '','pos':PN.get(note) or ('phrase' if rd['pos'] == 'phrase' and ' ' in j['rasm'].strip() else QP.get(rd['pos'],'other') if rd['pos'] != 'phrase' else 'other'),'at':sorted(set(at)),'m':ms,'u':im.get('url','')}
        if rd.get('ipa'): r['ipa'] = [rd['ipa']]
        if rd.get('root'): r['root'] = rd['root'].replace(' ', '')
        fm = [f.strip() for f in re.split('[،,/]', ((rd.get('noun') or {}).get('plural') or '')) if ARB.search(f)]
        if fm: r['fm'] = [[f, 'pl'] for f in fm]
        r['c'] = coarse(r['w'], [m.get('en','')+' '+m.get('fr','') for m in ms]); got.setdefault(out, []).append(r)
for k, v in got.items(): save(k, sorted(v, key=lambda r: r['id']))
print('left in qamus-data:', dict(skip))
