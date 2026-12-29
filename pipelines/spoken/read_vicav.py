"""VICAV dictionaries (Baghdad, Cairo, Damascus, Tunis), TEI files of acdh-oeaw/vicav-content. usage: read_vicav.py DICT_DIR OUT_DIR"""
import sys, os, json, re
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
import xml.etree.ElementTree as E
N, L = '{http://www.tei-c.org/ns/1.0}', '{http://www.w3.org/XML/1998/namespace}lang'
FILES = [('vicav-baghdad','dc_acm_baghdad_eng_001.xml','IQ-baghdad','گ'), ('vicav-cairo','dc_arz_eng_publ.xml','EG-cairo','ج'), ('vicav-damascus','dc_apc_eng_publ.xml','SY-damascus','گ'), ('vicav-tunis','dc_tunico.xml','TN-tunis','ڨ')]
TOWN = {'geo:tunis':'TN-tunis','geo:beja':'TN-beja','geo:nefza':'TN-nefza'}
POS = {'noun':'noun','unitNoun':'noun','collectiveNoun':'noun','verbalNoun':'noun','commonNoun':'noun','pluralNoun':'noun','instanceNoun':'noun','dualNoun':'noun','collecitveNoun':'noun','nomenVicis':'noun','verb':'verb','modalVerb':'verb','pseudoVerb':'verb','auxiliary':'verb','adjective':'adj','elative':'adj','participle':'adj','activeParticiple':'adj','passiveParticiple':'adj','activeParticple':'adj','passiveParticple':'adj','passiveParticicple':'adj','paticiple':'adj','properNoun':'prop','properName':'prop','glottonym':'prop','numeral':'num','ordinalNumber':'num','ordinal':'num','fraction':'num','adverb':'adv','adv':'adv','interrogativeAdverb':'adv','preposition':'prep','complexPreposition':'prep','conjunction':'conj','interjection':'interj','nounPhrase':'phrase','verbPhrase':'phrase','phrase':'phrase','adverbialPhrase':'phrase'}
txt = lambda x: clean(''.join(x.itertext())) if x is not None else ''
def orths(form, lang): return [txt(o) for o in form.findall(N+'orth') if o.get(L) == lang and txt(o)]
def grams(el): return [(g.get('type'), txt(g)) for gg in el.findall(N+'gramGrp') for g in gg.iter(N+'gram')]
BAD = re.compile(r'^[-?\s.]*$|\?\?')
check, pairs = {}, {}
for src, fn, place, g in FILES:
    out, skipped = [], {'not released': 0, 'no meaning': 0, 'no form': 0}
    for e in E.parse(os.path.join(sys.argv[1], fn)).getroot().iter(N+'entry'):
        last = [s.get('value') for fs in e.findall(N+'fs') for f in fs.findall(N+'f') if f.get('name') == 'status' for s in f.findall(N+'symbol')]
        if 'released' not in last or last[-1] in ('deleted', '*', '**') or 'deleted' in last: skipped['not released'] += 1; continue
        lem = e.find(N+'form[@type="lemma"]')
        rom, ar = orths(lem, 'ar-Latn'), orths(lem, 'ar')
        if not rom or '[' in rom[0] or '...' in rom[0]: skipped['no form'] += 1; continue
        gr = grams(e); pos0 = next((v for k, v in gr if k == 'pos'), ''); pos = POS.get(pos0, 'phrase' if ' ' in rom[0] and lem.get('subtype') == 'compound' else 'other')
        roots = [v for k, v in gr if k == 'root'] or [v for k, v in gr if k == 'synRoot']; root = roots[0] if roots else ''
        dia = next((v for k, v in gr if k == 'diaRoot'), '')
        loan = [(o.get(L), txt(o)) for et in e.findall(N+'etym') for o in et.iter(N+'orth') if txt(o)]
        loan = [(l, t) for l, t in loan if not BAD.search(t) and l and not l.startswith('ar')]
        ms = []
        for s in e.findall(N+'sense'):
            m, dom = {}, [txt(u) for u in s.iter(N+'usg') if u.get('type') in ('domain',)]
            use = [txt(u) for u in s.iter(N+'usg') if u.get('type') in ('socioCultural', 'pragmatics', 'hint', 'temporal')]
            for c in s.findall(N+'cit'):
                if c.get('type') == 'translationEquivalent':
                    for o in c.iter(N+'orth'):
                        l, t = o.get(L), txt(o)
                        if l in ('en','fr','de') and not BAD.search(t): m.setdefault(l, []).append(t)
                elif c.get('type') == 'example':
                    q = c.find(N+'quote'); tr = c.find(N+'cit/'+N+'quote')
                    if q is not None and txt(q) and tr is not None and txt(tr) and tr.get(L) in (None, 'en'): m.setdefault('ex', []).append([txt(q), txt(tr)])   # in the source's Latin transcription; not turned into Arabic script
            m = {k: ('; '.join(dict.fromkeys(v)) if k != 'ex' else v[:2]) for k, v in m.items()}
            if not (m.get('en') or m.get('fr') or m.get('de')): continue
            for l in ('fr', 'de'):
                for a in m.get(l, '').split('; ') if m.get('en') else []: pairs.setdefault(l+':'+a.lower().strip(' .!?'), set()).update(x.lower().strip(' .!?') for x in m['en'].split('; '))
            if m.get('en'): m.pop('fr', None)
            if m.get('en') or m.get('fr'): m.pop('de', None)
            if dom: m['f'] = dom[0]
            if use: m['u'] = use[0]
            ms.append(m)
        if not ms: skipped['no meaning'] += 1; continue
        towns = [TOWN[n.get('ref')] for f in [lem] for n in f.iter(N+'name') if n.get('ref') in TOWN] or [place]
        v, heard = rom2ar(rom[0], root, pos, g)
        r = {'b': src, 'id': e.get('{http://www.w3.org/XML/1998/namespace}id') or '', 'w': dediac(v), 'v': v, 'd': 1, 'sp': [heard] if heard else [], 'ipa': [rom2ipa(x) for x in rom[:3]], 'la': rom[0], 'pos': pos, 'at': sorted(set(towns)), 'm': ms}
        if ar:
            a = ar[0].split('/')[0].strip(' .'); check.setdefault(src, []).append((skey(v), skey(a), rom[0], v, a, root)); r['sp'] = []
            r['w'], r['v'] = dediac(a), (a if DIA.search(a) else ''); r.pop('d')
            r['sp'] += [x for x in ar[1:] if skey(x) != skey(a)]
        rr = rom_root(root, ar=r['w'] if ar else '')
        if rr and not loan: r['root'] = rr
        elif dia and not loan and not root: pass
        fl = []
        for f in e.findall(N+'form'):
            if f.get('type') in ('inflected', 'variant', 'derivative'):
                gg = dict(grams(f)); lab = 'pl' if gg.get('number') == 'plural' and 'person' not in gg else 'du' if gg.get('number') == 'dual' else 'f' if gg.get('gender') == 'feminine' else 'pres' if 'person' in gg or gg.get('tense') == 'present' or 'aspect' in gg else 'var' if f.get('type') == 'variant' else ''
                for o in orths(f, 'ar-Latn')[:2]:
                    A = orths(f, 'ar'); s = A[0].split('/')[0].strip() if A else rom2ar(o, root, 'verb' if lab == 'pres' else pos, g)[0]
                    if s and '-' not in s: fl.append([s, lab, rom2ipa(o)])
        if fl: r['fm'] = fl[:6]
        if loan:
            r['ln'] = [loan[0][0], loan[0][1].replace('?', '').strip()] + (['?'] if '?' in loan[0][1] else [])
        r['c'] = coarse(r['w'], [m.get('en','')+' '+m.get('fr','') for m in ms])
        out.append(r)
    with open(os.path.join(sys.argv[2], src+'.jsonl'), 'w') as fo:
        for r in out: fo.write(json.dumps(r, ensure_ascii=False)+'\n')
    print(src, len(out), skipped)
for src, l in check.items():
    ok = sum(a == b for a, b, *_ in l); print('spelling worked out from sound, against the source\'s own Arabic:', src, ok, 'of', len(l))
    json.dump([x for x in l if x[0] != x[1]], open(os.path.join(sys.argv[2], src+'.spell.json'), 'w'), ensure_ascii=False)
json.dump({k: sorted(v) for k, v in pairs.items() if k[3:]}, open(os.path.join(sys.argv[2], 'pairs.json'), 'w'), ensure_ascii=False)   # French and German meanings beside English ones: used only to see that two sources mean the same
