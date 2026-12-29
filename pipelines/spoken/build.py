"""Turn the readers' records into the files the site and the word check load.
usage: build.py LINKED.jsonl ROOTS.txt OUT_DIR [--open-only] [--without=source,source]"""
import sys, os, json, re, shutil
from collections import Counter, defaultdict, OrderedDict
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
from lib import *
PAIRS = json.load(open(os.path.join(os.path.dirname(sys.argv[1]) or '.', 'raw', 'pairs.json')))
CLASSIC = {k: set(v) for k, v in json.load(open(os.path.join(os.path.dirname(sys.argv[1]) or '.', 'raw', 'classic.json'))).items()}
args = [a for a in sys.argv[1:] if not a.startswith('--')]; opts = [a for a in sys.argv[1:] if a.startswith('--')]
SRC, PL = json.load(open(H+'/sources.json')), json.load(open(H+'/places.json'))
drop = {s for o in opts if o.startswith('--without=') for s in o[10:].split(',')} | ({s for s in SRC if SRC[s]['tier'] != 'open'} if '--open-only' in opts else set())
roots, OUT = set(open(args[1], encoding='utf-8').read().split()), args[2]
STOP = set('a an the to of in on at for with from by as is are be been being it its or and sb sth so someone something somebody oneself one s o th etc e g'.split())
def words(s):
    o = set()
    for w in re.sub("[^a-z ]", ' ', (s or '').lower().replace("'s", '')).split():
        if w in STOP or len(w) < 2: continue
        if len(w) > 4: w = re.sub(r'(?:ies|ied)$', 'y', w); w = re.sub(r'(?:ing|ed|es|s|er|ly)$', '', w); w = re.sub(r'(.)\1$', r'\1', w); w = re.sub('e$', '', w)
        elif len(w) == 4: w = re.sub('s$', '', w)
        o.add(w)
    return frozenset(o)
def atoms(t):
    """One gloss field into its separate meanings. Commas split only when every piece is short."""
    out = []
    for p in re.split(r';(?![^(]*\))', t):
        p = p.strip(' .')
        c = [x.strip() for x in re.split(r',(?![^(]*\))', p)]
        out += c if len(c) > 1 and all(0 < len(x.split()) <= 3 for x in c) and not re.search(r'\b(and|or)\b', p) else [p]
    return [a for a in out if a]
akey = lambda a: re.sub(r'^(?:to be |to |be |a |an |the )', '', re.sub(r'\s+', ' ', re.sub(r'(?<=\w)\((?:s|es)\)', '', a.lower()).strip(' .!?')))
POSC = {'noun':'n','prop':'n','num':'n','adj':'n','verb':'v','phrase':'p'}
recs, left = [], Counter()
for l in open(args[0], encoding='utf-8'):
    r = json.loads(l)
    if r['b'] in drop: left['source switched off'] += 1; continue
    if not skey(r['w']): left['no Arabic letters'] += 1; continue
    if r['b'] == 'darija-lexemes' and r['pos'] == 'phrase' and not r['m']: left['phrase without a meaning'] += 1; continue
    if r.get('x') == 'demonym': left['made by rule in the source'] += 1; continue
    r['m'] = [m for m in r['m'] if any(m.get(k) and m[k] != 'see phrase' for k in ('en','ar','fr','de'))]
    recs.append(r)
# words that any source calls borrowed
loans = {skey(r['w']) for r in recs if r.get('ln')}
SK = str.maketrans({'ج':'g','چ':'g','گ':'g','ڭ':'g','ق':'k','ك':'k','خ':'k','ح':'h','ه':'h','ث':'t','ت':'t','ط':'t','د':'d','ض':'d','ذ':'d','س':'s','ص':'s','ز':'s','ظ':'s','ش':'s','ف':'f','ڤ':'f','ب':'b','پ':'b','م':'m','ن':'n','ل':'l','ر':'r','غ':'g'})
def looks_borrowed(r):
    a = re.sub('[^a-z]', '', dediac(r['w']).translate(SK)); a = re.sub(r'(.)\1', r'\1', a)
    if len(a) < 2: return False
    for m in r['m']:
        for t in atoms(m.get('en', '')):
            t = re.sub(r'\(.*?\)|^(?:to|a|an|the) ', '', t.lower()).strip()
            if ' ' in t or not t: continue
            e = t.replace('ph','f').replace('sh','s').replace('ch','s').replace('th','t').replace('x','ks').replace('c','k').replace('q','k').replace('z','s').replace('v','f').replace('p','b').replace('j','g')
            e = re.sub(r'(.)\1', r'\1', re.sub('[aeiouyw]', '', e))
            if e == a: return True
    return False
# ---- one card for one word with one group of meanings: records join when they are spelled alike and share a meaning
groups = defaultdict(list)
for r in recs: groups[(skey(r['w']), POSC.get(r['pos'], 'o'))].append(r)
for k in [k for k in groups if k[1] == 'o']:                      # a word whose kind the source leaves open joins its only namesake
    o = [q for q in ('n', 'v') if (k[0], q) in groups]
    if len(o) == 1: groups[(k[0], o[0])] += groups.pop(k)
cards = []
for (k, pc), rs in groups.items():
    A = [{akey(a) for m in r['m'] for a in atoms(m.get('en', ''))} | {akey(e) for m in r['m'] if not m.get('en') for l in ('fr', 'de') for a in atoms(m.get(l, '')) for e in PAIRS.get(l+':'+a.lower().strip(' .!?'), [])} for r in rs]; W = [[words(a) for a in x] for x in A]
    AR = [{skey(x) for m in r['m'] for x in re.split('[؛،]', m.get('ar', '')) if skey(x)} for r in rs]
    par = list(range(len(rs)))
    def find(i):
        while par[i] != i: par[i] = par[par[i]]; i = par[i]
        return i
    for i in range(len(rs)):
        for j in range(i):
            if find(i) == find(j): continue
            if pc == 'p' or A[i] & A[j] or (AR[i] & AR[j]) or any(x and y and len(x & y)/len(x | y) >= .5 for x in W[i] for y in W[j]): par[find(i)] = find(j)
    cl = OrderedDict()
    for i, r in enumerate(rs): cl.setdefault(find(i), []).append(r)
    bare = [c for c, v in cl.items() if not any(r['m'] for r in v)]              # no meaning given: joins when there is just one card to join
    full = [c for c in cl if c not in bare]
    if bare and len(full) == 1:
        for c in bare: cl[full[0]] += cl.pop(c)
    elif len(bare) > 1:
        for c in bare[1:]: cl[bare[0]] += cl.pop(c)
    cards += [(k, pc, v) for v in cl.values()]
ORDER = {s: i for i, s in enumerate(SRC)}
silent = []                                                       # words whose source gives no meaning: only for the word check
def uniq(l): return list(OrderedDict.fromkeys(l))
out = []
for k, pc, rs in cards:
    rs.sort(key=lambda r: ORDER[r['b']])
    c = OrderedDict(w=Counter(r['w'] for r in rs if not r.get('d')).most_common(1)[0][0] if any(not r.get('d') for r in rs) else rs[0]['w'])
    v = uniq(r['v'] for r in rs if r.get('v') and DIA.search(r['v'])); v and c.update(v=v[:4])
    if all(r.get('d') for r in rs): c['d'] = 1
    sp = [s for s in uniq([r['w'] for r in rs]+[dediac(x) for r in rs for x in r.get('sp', [])]) if s != c['w']]
    if sp: c['sp'] = sp[:8]
    c['pos'] = Counter(r['pos'] for r in rs if r['pos'] != 'other').most_common(1)[0][0] if any(r['pos'] != 'other' for r in rs) else 'other'
    c['at'] = uniq(p for r in rs for p in r['at'])
    M = OrderedDict()
    for r in rs:
        for m in r['m']:
            lang = next((l for l in ('en', 'fr', 'de') if m.get(l) and m[l] != 'see phrase'), None)
            if lang:
                for i, a in enumerate(atoms(m[lang])):
                    x = M.setdefault((lang, akey(a)), {'t': a, 'l': lang, 'at': [], 'by': []})
                    x['at'] = uniq(x['at']+r['at']); x['by'] = uniq(x['by']+[r['b']])
                    q = coarse('', [a]) if lang != 'de' else 0
                    if q: x['c'] = q
                    if i == 0:
                        for kk in ('u', 'f', 'of'):
                            if m.get(kk): x.setdefault(kk, m[kk])
            if m.get('ar') and m['ar'].strip():
                for a in re.split('؛', m['ar']):
                    a = a.strip()
                    if a:
                        x = M.setdefault(('ar', skey(a)), {'t': a, 'l': 'ar', 'at': [], 'by': []})
                        x['at'] = uniq(x['at']+r['at']); x['by'] = uniq(x['by']+[r['b']])
                        if m.get('au'): x.setdefault('au', 1)
                        else: x['au'] = 0
    for x in M.values():
        if not x.get('au'): x.pop('au', None)
        if x['l'] == 'en': x.pop('l')
    c['m'] = sorted(M.values(), key=lambda x: (x.get('l') == 'ar', -len(x['by'])))
    ex = [[e[0], e[1] if len(e) > 1 else '', r['b']] for r in rs for m in r['m'] for e in m.get('ex', [])] + [[e[0], '', r['b']] for r in rs for e in r.get('ex', [])]
    if ex: c['ex'] = list(OrderedDict(((e[0]), e) for e in ex).values())[:6]
    sy = uniq(s for r in rs for m in r['m'] for s in m.get('sy', []));  sy and c.update(sy=sy[:6])
    say = OrderedDict()
    for r in rs:
        for x in [y.strip('[] ') for z in r.get('ipa', [])[:3] for y in z.replace('͡', '').split('/') if y.strip('[] ')]: say.setdefault(re.sub(r"[.ˈˌ' ]", '', x) if ' ' not in r['w'] else re.sub(r"[.ˈˌ]", '', x), []).extend(r['at'])
    if say: c['say'] = [[x, uniq(a)] for x, a in say.items()][:8]
    la = uniq(r['la'] for r in rs if r.get('la') and r['b'] == 'doda'); la and c.update(la=la[0])
    fm = OrderedDict()
    for r in rs:
        for f in r.get('fm', []):
            if f[1] not in ('imp',): fm.setdefault((f[0], f[1]), []).extend(r['at'])
    allf = [f for r in rs for f in r.get('fm', [])]
    lab = [[f, l, uniq(a)] for (f, l), a in fm.items() if l in ('pl', 'f', 'pres', 'du')]
    if lab: c['fm'] = sorted(lab, key=lambda x: ('pl', 'f', 'pres', 'du').index(x[1]))[:8]
    ln = next((r['ln'] for r in rs if r.get('ln')), None)
    if ln: c['ln'] = ln
    pls = uniq(r['pl'] for r in rs if r.get('pl')); pls and c.update(pl=pls[:3])
    n = uniq(r['n'] for r in rs if r.get('n')); n and c.update(n=n[:2])
    un = uniq(r['un'] for r in rs if r.get('un')); un and c.update(un=un[0])
    gl = [x.get('c', 0) for x in c['m'] if x.get('l') != 'ar']
    cc = max([min(gl) if gl else 0] + [coarse(r['w'], [m.get('en', '') for m in r['m']] if skey(r['w']) == 'خول' else [], r.get('n', '')) for r in rs] + [2 if gl.count(2)*2 >= len(gl) and 2 in gl else 0])
    if cc: c['c'] = cc
    elif any(gl): c['cs'] = 1
    if any(r.get('fs') for r in rs): c['fs'] = 2
    elif any(r.get('fk') for r in rs): c['fs'] = 1
    c['src'] = [[r['b'], r['id']] for r in rs][:12]
    # the root
    said = Counter(r['rk'] for r in rs if r.get('in')); lex = Counter(r['mr'] for r in rs if r.get('mr')); txt = Counter(r['rk'] for r in rs if r.get('rk'))
    root, lvl = '', ''
    near = {k, re.sub('ه$', '', k)}; inbooks = lambda q: pc != 'p' and bool(near & CLASSIC.get(q, set()))
    short = {r['rk'] for r in rs if r.get('rk') and r['b'].startswith('vicav') and len(r['root']) < 3}       # ʔx for أخ: no tie on two letters alone
    for q in short: said.pop(q, None)
    if not ln and c['pos'] != 'prop':
        if said:
            root, lvl = said.most_common(1)[0][0], 's'
            if lex and root not in lex: root, lvl = (lex.most_common(1)[0][0] if set(r['b'] for r in rs if r.get('in')) <= {'gahwa'} else root), 'l'
            elif len(said) > 1 and said.most_common(2)[1][1] == said[root]: lvl = 'l'
            elif k in loans or any(looks_borrowed(r) for r in rs): lvl = 'l'
        elif lex and pc != 'p':
            root, lvl = lex.most_common(1)[0][0], 'l'
    if root and lvl == 'l' and pc != 'p' and (k in loans or any(looks_borrowed(r) for r in rs)) and (not said or not inbooks(root)): root = ''      # looks borrowed, and the old books do not have the word
    if root and inbooks(root): c['cw'] = 1
    if root: c['r'] = root; c['rl'] = lvl
    elif txt and not ln: c['rt'] = txt.most_common(1)[0][0]
    (out if c['m'] else silent).append((k, c, allf, rs))
# ---- write
if os.path.isdir(OUT):
    for d in ('r', 'w', 'i', 'check'): shutil.rmtree(os.path.join(OUT, d), ignore_errors=True)
for d in ('r', 'w', 'i', 'check'): os.makedirs(os.path.join(OUT, d))
byroot, free = defaultdict(list), defaultdict(list)
for i, (k, c, _, _) in enumerate(out): (byroot[c['r']] if c.get('r') else free[k]).append(i)
where = {}
def pack(d, table, limit):
    firsts, buf, size, n = [], OrderedDict(), 0, 0
    def flush():
        nonlocal buf, size, n
        if buf:
            with open(f'{OUT}/{d}/{n:03d}.json', 'w', encoding='utf-8') as f: f.write('{\n'+',\n'.join(json.dumps(a, ensure_ascii=False)+':'+json.dumps(b, ensure_ascii=False, separators=(',', ':')) for a, b in buf.items())+'\n}\n')
            firsts.append(next(iter(buf))); n += 1; buf, size = OrderedDict(), 0
    for kk in sorted(table):
        v = table[kk]; s = len(json.dumps(v, ensure_ascii=False).encode())
        if size and size+s > limit: flush()
        buf[kk] = v; size += s
    flush(); return firsts
rank = lambda i: (out[i][1]['pos'] == 'phrase', -len(out[i][1]['at']), -len(out[i][1]['src']), out[i][0])
R, F = {}, {}
for key in byroot:
    l = sorted(byroot[key], key=rank)
    for n, i in enumerate(l): where[i] = [key, n]
    R[key] = [{a: b for a, b in out[i][1].items() if a != 'r'} for i in l]
for key in free:
    l = sorted(free[key], key=rank)
    for n, i in enumerate(l): where[i] = ['', n]
    F[key] = [out[i][1] for i in l]
man = {'version': 1, 'sources': {s: v for s, v in SRC.items() if s not in drop}, 'places': PL, 'r': pack('r', R, 90000), 'w': pack('w', F, 90000)}
idx, chk, sound = defaultdict(OrderedDict), {}, []
top = lambda p: p if p in ('LEV', 'LEV-N', 'LEV-S', 'GULF', 'BEDAWI') else p.split('-')[0]
for i, (k, c, allf, rs) in enumerate(out):
    ks = OrderedDict({k: ''})
    for s in c.get('sp', [])+c.get('v', []): ks.setdefault(skey(s), '')
    if c.get('d') or any(r.get('d') for r in rs):                                   # spelling worked out from the sound: final ه and ا are both seen
        for s in list(ks):
            if s.endswith('ه') and len(s) > 3: ks.setdefault(s[:-1]+'ا', '')
            elif s.endswith('ا') and len(s) > 3: ks.setdefault(s[:-1]+'ه', '')
    for f in allf: ks.setdefault(skey(f[0]), f[1] or 'form')
    pl = {top(p) for p in c['at']}
    for s, l in ks.items():
        if not s: continue
        ref = [where[i][0] if where[i][0] else '~'+k, where[i][1]]
        idx[s].setdefault(tuple(ref), l)
        if ' ' not in s:
            e = chk.setdefault(s, [set(), 0, 0]); e[0] |= pl; e[1] = max(e[1], c.get('c', 0)); e[2] = max(e[2], 2 if not l else 1)
    for x, a in c.get('say', []): sound.append((x, k, ','.join(a)))
    for r in rs:
        for f in r.get('fm', []):
            if len(f) > 2 and f[2]: sound.append((f[2], skey(f[0]), ','.join(r['at'])))
for k, c, allf, rs in silent:
    for s in {k} | {skey(f[0]) for f in allf}:
        if s and ' ' not in s:
            e = chk.setdefault(s, [set(), 0, 0]); e[0] |= {top(p) for p in c['at']}; e[2] = max(e[2], 2 if s == k else 1)
man['i'] = pack('i', {s: [[*r, l] if l else list(r) for r, l in v.items()] for s, v in idx.items()}, 60000)
with open(f'{OUT}/check/words.tsv', 'w', encoding='utf-8') as f:
    f.write('key\tplaces\tkind\tcoarse\n')
    for s in sorted(chk): f.write(f"{s}\t{','.join(sorted(chk[s][0]))}\t{'word' if chk[s][2] == 2 else 'form'}\t{chk[s][1] or ''}\n")
with open(f'{OUT}/check/sounds.tsv', 'w', encoding='utf-8') as f:
    f.write('ipa\tkey\tplaces\n'); [f.write('\t'.join(x)+'\n') for x in sorted(set(sound)) if x[0].strip()]
# ---- counts
def up(p):
    while p: yield p; p = PL[p][2]
wc, pc_, sc = Counter(), Counter(), Counter()
for k, c, _, _ in out:
    for p in {q for a in c['at'] for q in up(a)}: (pc_ if c['pos'] == 'phrase' else wc)[p] += 1
    for s in {x[0] for x in c['src']}: sc[s] += 1
C = Counter({'words without a meaning (word check only)': len(silent)})
for k, c, _, rs in out:
    C['cards'] += 1; C['phrases'] += c['pos'] == 'phrase'
    C['tied, source says so'] += c.get('rl') == 's'; C['tied, likely'] += c.get('rl') == 'l'; C['has a root the dictionaries lack'] += 'rt' in c
    C['borrowed, origin given'] += 'ln' in c; C['coarse 1'] += c.get('c') == 1; C['coarse 2'] += c.get('c') == 2; C['meaning in Arabic'] += any(m.get('l') == 'ar' for m in c['m']); 0
    C['the word itself is in the old books'] += 'cw' in c; C['some meaning needs care'] += 'cs' in c; C['with sound'] += 'say' in c; C['with example'] += 'ex' in c; C['in two or more countries'] += len({top(p) for p in c['at']}) > 1; C['same word and meaning in standard Arabic'] += c.get('fs') == 2
man['counts'] = {'all': dict(C), 'words by place': dict(wc.most_common()), 'phrases by place': dict(pc_.most_common()), 'by source': dict(sc.most_common()), 'word check keys': len(chk), 'search keys': len(idx)}
json.dump(man, open(f'{OUT}/manifest.json', 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
json.dump(man['counts'], open(f'{OUT}/counts.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
print(json.dumps(man['counts'], ensure_ascii=False, indent=0)); print('left out', dict(left), 'loan keys', len(loans))
