"""For each formal word: how each country says it, and the different word a country uses, from the sources' own forms, never by rule.
usage: formal.py LINKED.jsonl VOICES.json LEXEMES.json OUT_DIR   (LEXEMES: the site's lexicon, every l row of page/data/morph/s-*.json, commonest first) [--open-only] [--without=a,b]"""
import sys, os, json, re, shutil, hashlib
from collections import Counter, defaultdict, OrderedDict
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
from lib import *
from gloss import words, atoms, akey, AMBIG
args = [a for a in sys.argv[1:] if not a.startswith('--')]; opts = [a for a in sys.argv[1:] if a.startswith('--')]
SRC, PL = json.load(open(H+'/sources.json')), json.load(open(H+'/places.json'))
drop = {s for o in opts if o.startswith('--without=') for s in o[10:].split(',')} | ({s for s in SRC if SRC[s]['tier'] != 'open'} if '--open-only' in opts else set())
PC = lambda p: 'v' if p.startswith('verb') else 'a' if p.startswith('adj') and p != 'adj_num' else 'n' if p.startswith('noun') or p in ('adj_num','num','prop') else 'o'
near = {('n','a'),('a','n'),('o','n'),('n','o'),('o','a'),('a','o'),('o','v'),('v','o')}
kin = lambda a, b: a == b or (a, b) in near
FOLD = str.maketrans({'ث':'ت','ذ':'د','ظ':'ض'})
def fold(w):
    """The bones of a word, so that راس = رأس, تلاتة = ثلاثة, سما = سماء, مشي = مشى."""
    k = skey(w).translate(FOLD)
    k = re.sub(r'(?<=..)[يا]$', 'ى', k)
    return k
def folds(w, verb=0):
    s = {fold(w)}; d = dediac(w)
    if re.search('[ثذ]', d): s |= {fold(d.translate(str.maketrans({'ث':'س','ذ':'ز'})))}
    if 'ظ' in d: s |= {fold(d.replace('ظ','ز'))}
    if re.search('ائ', d): s |= {fold(d.replace('ائ','اي'))}
    if d.endswith('اء'): s |= {fold(d[:-2]+'ى'), fold(d[:-2]+'ه')} if len(d) > 4 else {fold(d[:-1])}
    if re.match('^ا..', d) and len(d) > 4: pass
    if re.search('[گڭݣڨڤچ]', d): s |= {fold(d.translate(str.maketrans({'گ':'ق','ڭ':'ق','ݣ':'ق','ڨ':'ق','ڤ':'ق','چ':'ك'})))}
    if re.match('^[^اأإآويى][^اويى]', d) and len(d) > 3 and verb: s |= {fold('ا'+d)}          # شتغل = اشتغل
    if verb and re.match('^[اأإ]ت..', d): s |= {fold(d[1:])}                             # اتغطى = تغطى
    return s
# the same old word in a shape the letters alone do not show
ALIAS = {}
for l in """أخذ خد خدا خذا خذ وخذ خدى خذى وخد خاد خاذ|أكل كل كلا كلى كال أكل|جاء جا إجا جه أجا ج إجى جى إجه ييا يا|أعطى عطى عطا عطي اعطى|ماء مي ماي مية موية ميه ما ألما ألمي مويه|فم تم ثم فم|امرأة مرة مرا مره مراة|أذن ودن وذن ودان إدن أدن آذان|نصف نص|هذا هاد هادا هاذا هادي هذا ها هدا|هذه هاي هادي هذي هاذي|هو هوا هوه هوي هوى|نحن إحنا حنا نحنا احنا نحني|أنتم إنتو انتو نتوما أنتو|هم هما هم همّا هوما|يد إيد ايد ييد يد|زوج جوز زوج|شمس سمش سمس شمش|شجرة سجرة شجرة شيرة|رجل راجل رجال ريال رجّال|رجل إجر رجل ريل|اثنان اتنين ثنين تنين اثنين إتنين إثنين|ست ستة|دجاج جاج دياي|دجاجة جاجة دياية|هنا هني هنا هون هنيه|أسنان سنان|إصبع صبع أصبع|أخت خت أخت|أم يم أم|سوف سوف|مئة مية ميا|ذقن دقن|خامس خامس|ذئب ديب|رئة رية|شيء شي إشي شيء|أمس مبارح إمبارح|هؤلاء هدول هاذول هذول""".split('|'):
    a, *b = l.split(' '); ALIAS.setdefault(skey(a), set()).update(skey(x) for x in b)
vow = lambda s: re.sub('[^\u064e\u064f\u0650\u0651]', '', s)
def compat(a, b):
    """Two vowelled spellings of the same letters do not contradict each other."""
    if re.sub('[ٱ]', 'ا', dediac(a))[1:-1] != re.sub('[ٱ]', 'ا', dediac(b))[1:-1] and skey(a) == skey(b) and len(dediac(a)) == len(dediac(b)): return False     # سال and سأل
    if not DIA.search(a) or not DIA.search(b): return True
    def split(s):
        o = []
        for ch in s.replace('ٱ', 'ا'):
            if DIA.match(ch): o and o[-1][1].add(ch)
            else: o.append((ch, set()))
        return o
    A, B = split(a), split(b)
    if len(A) != len(B): return True
    for (x, m), (y, n) in list(zip(A, B))[:-1]:
        for v in '\u064e\u064f\u0650':
            if v in m and n & set('\u064e\u064f\u0650') and v not in n and x not in 'اوي': return False
        if ('\u0651' in m) != ('\u0651' in n) and m and n: return False
    return True
V1 = {'a':'a','æ':'a','ɑ':'a','ʌ':'a','ɐ':'a','ä':'a','i':'i','ɪ':'i','e':'i','ɛ':'i','ə':'i','ɘ':'i','ɯ':'i','ɨ':'i','u':'u','ʊ':'u','o':'u','ɔ':'u','ø':'u','y':'u','œ':'u'}
def shape(v, ipa=''):
    """How a word is built: its vowels in order (a i u, A I U long) and whether a consonant inside it is doubled."""
    if DIA.search(v or ''):
        o, dbl, L = [], 0, re.findall('([^\u064b-\u065f\u0670])([\u064b-\u065f\u0670]*)', v.replace('ـ', ''))
        for n, (c, m) in enumerate(L):
            sv = 'a' if '\u064e' in m else 'u' if '\u064f' in m else 'i' if '\u0650' in m else ''
            if '\u0651' in m and n < len(L)-1 and L[n+1][0] not in 'ةه' : dbl = 1
            if c in 'اىآ' and n and not sv:
                if o and o[-1] == 'a': o[-1] = 'A'
                else: o.append('A')
            elif c in 'وي' and not sv and n and '\u0651' not in m and o and o[-1] == ('u' if c == 'و' else 'i'): o[-1] = o[-1].upper()
            elif c in 'وي' and not m and n: o.append('U' if c == 'و' else 'I')
            elif c == 'آ': o.append('A')
            if sv: o.append(sv)
        return ''.join(o), dbl
    if not ipa: return None
    t = re.sub(r"[.ˈˌ'\[\]/ˤ͡()]", '', ipa); t = t.replace('dʒ', 'J').replace('tʃ', 'C'); o = []
    for m in re.finditer('([aæɑʌɐäiɪeɛəɘɯɨuʊoɔøyœ])(ː?)', t): o.append(V1[m[1]].upper() if m[2] else V1[m[1]])
    return ''.join(o), int(bool(re.search(r'([^aæɑʌɐäiɪeɛəɘɯɨuʊoɔøyœː])(?:ː|\1)(?=.)(?!a$|e$)', t)))
from difflib import SequenceMatcher
def fits(x, r):
    """0..1: how far the spoken form is built like the formal one; 0 when it must be another word (كسر and كسّر, محاصَر and محاصِر)."""
    a, b = x['S'], r['S']
    if not a or not b: return .5
    if (x['c'] == 'v' or x['l'].startswith('مُ')) and a[1] != b[1]: return 0
    if x['l'].startswith('مُ') and a[0][-1:] in 'aiAIU' and b[0][-1:] in 'aiAIU' and a[0][-1:].lower() != b[0][-1:].lower() and a[0][-1:] and b[0][-1:] and not x['l'].endswith('ة'): return .1
    return .2+.8*SequenceMatcher(None, a[0], b[0]).ratio()
# ---- the formal words
SUPP = [['اِمْرَأَة','مرأ','woman','noun',-9],['الآنَ','أون','now','adv',-8],['لِأَنَّ','NTWS','because','conj_sub',-8],['اِثْنَانِ','ثني','two','noun_num',-9],['غَدًا','غدو','tomorrow','adv',-8.5],['جِدًّا','جدد','very','adv',-8],['كَثِيرًا','كثر','a lot;much','adv',-8],['قَلِيلًا','قلل','a little;a bit','adv',-8.5],['جَيِّدًا','جود','well','adv',-9],['دَائِمًا','دوم','always','adv',-8],['أَبَدًا','أبد','never','adv',-9],['لَيْسَ','NTWS','not','verb_pseudo',-7],['الْيَوْمَ','يوم','today','adv',-7],['أَمْسِ','أمس','yesterday','adv',-8],['جَدَّة','جدد','grandmother','noun',-10],['خِيَار','خير','cucumber','noun',-11],['هَؤُلَاءِ','NTWS','these;those','pron_dem',-7.5],['فَتَاة','فتو','girl;young woman','noun',-9],['نُقُود','نقد','money','noun',-9.5],['مَلَابِس','لبس','clothes;clothing','noun',-9.5],['سَمِين','سمن','fat','adj',-11],['بَيْت','بيت','house','noun',-7.5]]      # everyday words the lexicon files under another form
LX = []
for lex, root, gl, pos, lp in json.load(open(args[2]))+SUPP:
    if pos in ('noun_prop', 'abbrev') or not skey(lex): continue
    lex = re.sub('ٱ([\u064e-\u0650])', r'ا\1', lex)
    gl = re.sub(r'\+[^;]*', '', gl or '')
    LX.append({'l': lex, 'r': '' if root == 'NTWS' else root, 'p': pos, 'c': PC(pos), 'g': gl, 'lp': lp, 'A': [akey(a) for a in atoms(gl)], 'k': skey(lex), 'same': [], 'other': []})
for x in LX: x['W'] = [words(a) for a in x['A']]; x['S'] = shape(x['l'])
bykey, byfold, byatom = defaultdict(list), defaultdict(list), defaultdict(list)
for i, x in enumerate(LX):
    bykey[x['k']].append(i)
    for f in folds(x['l']): byfold[f].append(i)
    for a in set(x['A']): byatom[a].append(i)
ALI = defaultdict(list)
for a, b in ALIAS.items():
    for x in b: ALI[x] += bykey.get(a, [])
# ---- the spoken words
RS = []
for f in args[:1]:
    for l in open(f, encoding='utf-8'):
        r = json.loads(l)
        if r['b'] in drop or r['pos'] == 'phrase' or r.get('x') == 'demonym' or not skey(r['w']) or ' ' in r['w'].strip(): continue
        r['k'] = skey(r['w']); r['pc'] = PC(r['pos']); r['A'] = [akey(a) for m in r['m'] for a in atoms(m.get('en', ''))]; r['W'] = [words(a) for a in r['A']]
        if r['b'] == 'gahwa': r['A'] = [re.sub(r'^(?:he|she|it|they) ', '', a) for a in r['A']]
        r['S'] = shape(r.get('v'), (r.get('ipa') or [''])[0]); RS.append(r)
def meet(r, x):
    """How well the meanings agree: 3 two meanings alike, 2 one alike, 1 a word in common, 0 nothing."""
    s = set(r['A']) & set(x['A'])
    if len(s) > 1: return 3
    if s: return 2
    if any(a and b and len(a & b)/len(a | b) >= .5 for a in r['W'] for b in x['W']): return 1.5
    if frozenset().union(*r['W']) & frozenset().union(*x['W']): return 1
    return 0
ev = Counter()
def put(x, kind, r, how, sure):
    x[kind].append((r, how, sure)); ev[kind, how, sure] += 1
sourced = defaultdict(set)           # spoken word + meaning -> formal words a source gives for it
for n, r in enumerate(RS):
    r['n'] = n; took = set()
    # 1 the source itself names the formal word
    if r['b'] == 'swadesh':
        for i in bykey.get(skey(r['fo']), []):
            x = LX[i]
            if compat(r['fo'], x['l']) and kin(r['pc'], x['c']): put(x, 'same' if r['same'] else 'other', r, 's', 1); took.add(i); break
        else: ev['core word not in the lexicon', r['fo'], 0] += 1
        continue
    for m in r['m']:
        if not m.get('ar'): continue
        A = {akey(a) for a in atoms(m.get('en', ''))}
        for t in re.split('[؛،,;/]', m['ar']):
            t = t.strip()
            if not t or ' ' in t or not skey(t): continue
            t = re.sub(r'(?<=[\u064e-\u0650])[\u064e-\u0650]+', '', t)
            if t.startswith('ال') and skey(t) not in ('الان','اليوم') and skey(t) not in bykey: t = t[2:]
            c = [i for i in bykey.get(skey(t), []) if i not in took and kin(r['pc'], LX[i]['c']) and compat(t, LX[i]['l'])]
            if not c: ev['formal word not in the lexicon', r['b'], 0] += 1; continue
            c.sort(key=lambda i: (-meet({'A': list(A) or r['A'], 'W': r['W']}, LX[i]), LX[i]['c'] != r['pc'], -LX[i]['lp'])); i = c[0]; x = LX[i]
            mt = meet({'A': list(A) or r['A'], 'W': r['W']}, x)
            if mt == 0 and (re.search('اً?$', t) or x['lp'] < -90 and len(x['k']) < 4): ev['short word, meaning not alike, not taken', r['b'], 0] += 1; continue
            if mt == 0 and len({LX[j]['l'] for j in c}) > 1 and not DIA.search(t): ev['two formal words fit, none taken', r['b'], 0] += 1; continue
            if m.get('au') and mt < 1.5: ev['unchecked equivalent dropped', r['b'], 0] += 1; continue
            sm = i in ALI.get(r['k'], ()) or bool(folds(r['w'], r['pc'] == 'v') & folds(x['l'])) and fits(x, r) > 0
            put(x, 'same' if sm else 'other', r, 's' if not m.get('au') else 'm', 1 if mt or not m.get('au') else 0); took.add(i)
            if not sm and not m.get('au'): sourced[r['k'], r['pc']].add((i, frozenset(A)))
    # 2 the same word, by its letters and its meaning
    c = {i for f in folds(r['w'], r['pc'] == 'v') for i in byfold.get(f, []) if i not in took and kin(r['pc'], LX[i]['c'])}
    al = {i for i in ALI.get(r['k'], []) if i not in took and kin(r['pc'], LX[i]['c']) and meet(r, LX[i]) >= 1.5}
    for i in al: put(LX[i], 'same', r, 'm', 1); took.add(i)
    c -= al
    good = [(meet(r, LX[i]), fits(LX[i], r), i) for i in c]; good = [g for g in good if g[1] > .15 and g[0] >= 1]
    best = max([g for g, _, _ in good], default=0); top = max([f for g, f, _ in good if g >= min(best, 2)], default=0)
    for g, f, i in good:
        x = LX[i]
        if g >= min(best, 2) and f >= top-.05: put(x, 'same', r, 'm', 1 if g >= 1.5 or r.get('mr') and skey(r['mr']) == skey(x['r']) else .7); took.add(i)
    r['took'] = took
# 3 a different word, by meaning
CUE = defaultdict(list)
for l in open(H+'/cues.txt', encoding='utf-8'):
    if l[0] == '#': continue
    c, w, en = l.rstrip('\n').split(' ', 2); en = en.split('|')
    f = [i for i in bykey[skey(w)] if (kin(c, LX[i]['c']) or c == 'o') and compat(w, LX[i]['l'])]
    f.sort(key=lambda i: (-any(e in LX[i]['A'] or e+'/whom' in LX[i]['A'] for e in en), -LX[i]['lp']))
    if not f: print('no such formal word', w); continue
    if not any(e in LX[f[0]]['A'] or words(e) & frozenset().union(*LX[f[0]]['W']) for e in en): print('cue has another meaning:', w, en, '|', LX[f[0]]['l'], LX[f[0]]['g'])
    for e in en: CUE[e, c].append(f[0])
for r in RS:
    if r['b'] == 'swadesh' or not r['A']: continue
    A = set(r['A'])
    for n, a in enumerate(r['A'][:4]):
        if n and len(A) > 4: break
        for i in CUE.get((a, r['pc']), []):
            if i not in r['took'] and not folds(r['w'], r['pc'] == 'v') & folds(LX[i]['l']) and not (LX[i]['l'] == 'مَنْ' and r['k'].startswith(('اللي', 'الي', 'لي'))): put(LX[i], 'other', r, 'm', .9 if n == 0 else .7); r['took'].add(i)
    for i, B in sourced.get((r['k'], r['pc']), ()):              # the same spoken word is given this formal word by a source elsewhere
        if i not in r['took'] and A & B and meet(r, LX[i]) >= 1.5 and not folds(r['w'], r['pc'] == 'v') & folds(LX[i]['l']): put(LX[i], 'other', r, 'm', 1); r['took'].add(i)
    cand = Counter(i for a in A for i in byatom.get(a, []) if i not in r['took'] and (LX[i]['c'] == r['pc'] or 'o' in (LX[i]['c'], r['pc'])) and LX[i]['lp'] > -14)
    for i, n in cand.items():
        x = LX[i]; s = A & set(x['A'])
        if folds(r['w'], r['pc'] == 'v') & folds(x['l']): continue
        if n >= 2:
            if n*2 >= len(set(x['A'])) and n*3 >= len(A): put(x, 'other', r, 'm', 1 if n >= 3 or n == len(A) == len(set(x['A'])) else .8)
            continue
        a = next(iter(s))
        if len(A) == len(set(x['A'])) == 1 and a not in AMBIG and len(a) > 2: put(x, 'other', r, 'm', .6); r.setdefault('one', []).append(a)
# ---- which word first: said by a source, everyday in several countries, its first meaning, more than one source
top = lambda p: p if p in ('LEV','LEV-N','LEV-S','GULF','BEDAWI') else p.split('-')[0]
LIFE = {'LEV-N':'SY','LEV-S':'PS','LEV':'PS'}
def order(x):
    d = defaultdict(dict)
    for r, how, sure in x['other']:
        for p in r['at']:
            e = d[top(p)].setdefault(fold(r['w']), {'r': [], 'sure': 0, 'how': 'm'}); e['r'].append((r, p)); e['sure'] = max(e['sure'], sure)
            if how == 's': e['how'] = 's'
    wide = Counter(k for p in d for k in d[p]); out = []
    for p, ws in d.items():
        for k, e in ws.items():
            rs = [r for r, _ in e['r']]; f = max((1 if r['A'] and r['A'][0] in x['A'] else 0) for r in rs); fq = max([r.get('fq', 0) for r in rs] or [0])
            told = any(m.get('ar') and not m.get('au') for r in rs for m in r['m'])           # the source names another formal word for it
            e['score'] = e['sure']+min(wide[k], 6)*.22+.4*f+.3*min(len({r['b'] for r in rs})-1, 2)+(.5 if e['how'] == 's' else -.35 if told else 0)+(.6 if any(r['b'] == 'swadesh' for r in rs) else 0)+(.3 if fq > 3000 else 0)-(.25 if max(len(set(r['A'])) for r in rs) > 6 else 0)-(.3 if e['how'] != 's' and any(r.get('fs') for r in rs) else 0)-(1 if any(r.get('c') == 2 for r in rs) else 0)
        best = sorted(ws.items(), key=lambda z: -z[1]['score']); hi = best[0][1]['score']
        out += [(p, k, e) for k, e in best[:3] if e['score'] > .75 and (e['score'] > hi-1.1 or e['how'] == 's')]
    return out
# ---- the recordings
VO = [] if 'commons' in drop else json.load(open(args[1]))
def REC(n):
    pl, w, f, by, lic = VO[n]; return [pl, f, by, lic, hashlib.md5(f.replace(' ', '_').encode()).hexdigest()[:2]]       # the last part is the folder of the file on Commons
byv = defaultdict(list)
def bare(w): return re.sub(r'\(.*?\)|-(?:plain|diphthongized)$', '', re.sub('(?<=[^ا])\u064b(?=[^\\s])', '\u0651', w.replace('كً', 'ڭ'))).strip()
for n, (pl, w, f, by, lic) in enumerate(VO):
    w = bare(w)
    if ' ' not in w and skey(w): byv[top(pl)].append((n, w))
vkey = {p: defaultdict(list) for p in byv}
for p in byv:
    for n, w in byv[p]:
        for f in folds(w): vkey[p][f].append((n, w))
def heard(p, forms):
    """Recordings from that country of a word with these spellings, unless their vowel signs say it is another word."""
    o = OrderedDict()
    for q in ([p] if p != 'LEV-S' else ['PS', 'JO', 'LEV-S'])+(['LEV-S'] if p in ('PS', 'JO') else []):
        for w in forms:
            for f in folds(w):
                for n, v in vkey.get(q, {}).get(f, []):
                    if compat(re.sub('[\u064e\u064f\u0650](?=[اويى])', '', v), re.sub('[\u064e\u064f\u0650](?=[اويى])', '', w)): o.setdefault(n, 1)
    return list(o)
clean_ipa = lambda s: re.sub(r"[#.ˈˌ'\[\] ͡]", '', s.split('/')[0].split('~')[0].strip('[] ')) if s else ''
def build(x):
    e = OrderedDict(l=x['l'], p=x['p'], g=x['g'])
    if x['r']: e['r'] = x['r']
    S, used = OrderedDict(), set()
    for r, how, sure in sorted(x['same'], key=lambda z: (-z[2], z[0]['b'] != 'swadesh')):
        ip = [clean_ipa(i) for i in (r.get('ipa') or [])[:2] if clean_ipa(i)] or ['']
        v = r['v'] if r.get('v') and DIA.search(r['v']) else ''
        for i in ip[:1] if r['b'] != 'swadesh' else ip:
            k = i or 'v:'+(v or r['w']); y = S.setdefault(k, OrderedDict(w=r['w'], s=i, v=v, at=[], by=[], q=1, _=set()))
            if v and not y['v']: y['v'] = v
            y['at'] += [p for p in r['at'] if p not in y['at']]; y['by'] += [r['b']] if r['b'] not in y['by'] else []
            if sure >= 1: y['q'] = 0
            y['_'].add(r['w']); y['_'] |= {v} if v else set()
    # a spelling with no sound given adds nothing where the same place already has the word with its sound or its vowel signs
    full = {p for y in S.values() if y['s'] for p in map(top, y['at'])}; vw = {p for y in S.values() if y['v'] and not y['s'] for p in map(top, y['at'])}
    for k in list(S):
        y = S[k]
        if not y['s']: y['at'] = [p for p in y['at'] if top(p) not in full and (y['v'] or top(p) not in vw)]
        if not y['at']: del S[k]
    O = OrderedDict()
    od = order(x); sure = {p for p, k, z in od if z['sure'] >= .9 or z['how'] == 's'} | {top(p) for y in S.values() if not y['q'] for p in y['at']}
    od = [t for t in od if t[2]['sure'] >= .9 or t[2]['how'] == 's' or t[0] not in sure]                 # a likely match only where nothing better is known
    for p, k, z in sorted(od, key=lambda t: -t[2]['score']):
        for r, pl in z['r']:
            i = clean_ipa((r.get('ipa') or [''])[0]); v = r['v'] if r.get('v') and DIA.search(r['v']) else ''
            y = O.setdefault(k, OrderedDict(w=r['w'], how='m', q=1, say=[], g='', by=[], n=0, _=set()))
            y['n'] = max(y['n'], z['score']); y['by'] += [r['b']] if r['b'] not in y['by'] else []; y['_'] |= {r['w']} | ({v} if v else set())
            if z['how'] == 's': y['how'] = 's'
            if z['sure'] >= .9 or z['how'] == 's': y['q'] = 0
            if not y['g']: y['g'] = '; '.join(list(OrderedDict.fromkeys(a for m in r['m'] for a in atoms(m.get('en', '')) if a))[:3]) or next((m['ar'].strip() for m in r['m'] if m.get('ar')), '')[:60]
            if r.get('c'): y['c'] = max(y.get('c', 0), r['c'])
            t = next((t for t in y['say'] if (t[0] == i and i) or (not i and not t[0] and t[1] == v)), None)
            if not t: t = [i, v, []]; y['say'].append(t)
            if v and not t[1]: t[1] = v
            if r.get('fs') and z['how'] != 's': y['f'] = 1                   # also a standard word with this meaning
            if pl not in t[2]: t[2].append(pl)
    for y in O.values():
        has = {top(p) for t in y['say'] if t[0] for p in t[2]}
        for t in y['say']:
            if not t[0]: t[2] = [p for p in t[2] if top(p) not in has]
        y['say'] = [t for t in y['say'] if t[2]]
    # recordings
    A = []
    def add(y, places):
        for p in OrderedDict.fromkeys(map(top, places)):
            for n in [n for n in heard(p, y['_']) if n not in used][:3]: used.add(n); y.setdefault('a', []).append(REC(n))
    for y in S.values(): add(y, y['at'])
    for y in O.values(): add(y, [p for t in y['say'] for p in t[2]])
    if x['uniq']:                                    # a recording of the formal word's own spelling where no list had the word
        for p in vkey:
            if any(top(q) == p for y in S.values() for q in y['at']): continue
            l = [n for n in heard(p, {x['l']}) if n not in used and n not in taken][:2]
            for n in l:
                taken.add(n); y = S.setdefault('a:'+p, OrderedDict(w=dediac(bare(VO[n][1])), s='', v=bare(VO[n][1]) if DIA.search(VO[n][1]) else '', at=[p], by=[], q=1, _=set())); y['by'] = ['commons']; y.setdefault('a', []).append(REC(n))
    fin = lambda y: OrderedDict((k, v) for k, v in y.items() if k not in ('_', 'n') and v not in ('', 0, []))
    if S: e['same'] = [fin(y) for y in sorted(S.values(), key=lambda y: (y['q'], -len({top(p) for p in y['at']}), not y['s']))]
    if O: e['other'] = [fin(y) for y in sorted(O.values(), key=lambda y: (-len({top(p) for t in y['say'] for p in t[2]}) if not y['q'] else 1, -y['n']))]
    return e
taken = set()
if __name__ == '__main__':
    for k, v in sorted(ev.items(), key=lambda z: -z[1])[:14]: print(v, k)
    n = Counter(f for x in LX if x['lp'] > -90 for f in folds(x['l']))
    for x in LX: x['uniq'] = x['lp'] > -90 and all(n[f] == 1 for f in folds(x['l']))
    F = defaultdict(list); st = Counter(); used_src = Counter()
    for x in sorted(LX, key=lambda x: -x['lp']):
        e = build(x)
        if not (e.get('same') or e.get('other')): continue
        F[x['k']].append(e)
    for k, l in F.items():                            # one lexeme listed under two kinds with nothing new in the second: keep the first
        seen, keep = set(), []
        for e in l:
            t = {(e['l'], json.dumps([y.get('s'), y.get('v'), y['w']], ensure_ascii=False)) for y in e.get('same', [])}
            if e.get('other') or not t <= seen: keep.append(e)
            seen |= t
        F[k] = keep
    from pack import pack
    OUT = args[3]; shutil.rmtree(OUT+'/f', ignore_errors=True); os.makedirs(OUT+'/f')
    man = json.load(open(OUT+'/manifest.json')) if os.path.exists(OUT+'/manifest.json') else {}
    man['f'] = pack(OUT, 'f', F, 90000); 
    V = defaultdict(list)
    for n, v in enumerate(VO):
        w = bare(v[1])
        if ' ' not in w and skey(w): V[skey(w)].append(REC(n)+[v[1]])
    shutil.rmtree(OUT+'/v', ignore_errors=True); os.makedirs(OUT+'/v'); man['v'] = pack(OUT, 'v', V, 90000)
    man['places'] = PL; man['sources'] = {s: v for s, v in SRC.items() if s not in drop}
    json.dump(man, open(OUT+'/manifest.json', 'w'), ensure_ascii=False, separators=(',', ':'))
    E = [e for l in F.values() for e in l]
    print('formal words', len(E), 'files', len(man['f']), 'MB', round(sum(os.path.getsize(f'{OUT}/f/{f}') for f in os.listdir(OUT+'/f'))/1e6, 1))
    print('same', sum('same' in e for e in E), 'other', sum('other' in e for e in E), 'recorded', sum(any('a' in y for y in e.get('same', [])+e.get('other', [])) for e in E), 'recordings', len({a[1] for e in E for y in e.get('same', [])+e.get('other', []) for a in y.get('a', [])}), 'of', sum(map(len, V.values())))
    c = Counter(); o = Counter()
    for e in E:
        for p in {top(p) for y in e.get('same', []) for p in y['at']}: c[p] += 1
        for p in {top(p) for y in e.get('other', []) for t in y['say'] for p in t[2]}: o[p] += 1
    print('same by place', dict(c.most_common())); print('other by place', dict(o.most_common()))
