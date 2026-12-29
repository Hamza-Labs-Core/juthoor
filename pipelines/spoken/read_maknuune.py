"""Maknuune (Palestine), from the typeset files of CAMeL-Lab/maknuune_lexicon. usage: read_maknuune.py LETTER_SECTIONS OUT_FILE"""
import sys, os, json, re, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from lib import *
AR = re.compile(r'\\foreignlanguage\{arabic\}\{((?:[^{}]|\{[^{}]*\})*)\}')
def plain(s):
    s = re.sub(r'\\vspace\{[^}]*\}', '', s).replace('\\textunderscore ', '_').replace('\\%', '%').replace('~', ' ').replace('»', '"').replace('«', '"')
    for _ in range(4): s = re.sub(r'\\(?:foreignlanguage\{arabic\}|textbf|underline|sffamily|texttt)\s*\{([^{}]*)\}', r'\1', s)
    s = re.sub(r'\\(?:color\{\w+\}|setlength\\topsep\{0pt\}|sffamily|begin\{\w+\}|end\{\w+\})', '', s)
    return clean(re.sub(r'[{}]|\\ |\\', ' ', s))
def ar_parts(s): return plain(' '.join(AR.findall(s)) if AR.search(s) else s)
SPLIT = r'\s*(?:\\ )*\$\\bullet\$\s*(?:\\ )*|\\ \$\\bullet\$\\ \\ '
def glosses(s): return [plain(x).rstrip('.') if len(plain(x)) < 60 else plain(x) for x in re.split(r'\\textbf\{\d+\.\}~?', s)[1:] if plain(x)]
def seg(s):
    """One inflected form or phrase."""
    d = {}
    m = re.search(r'\\footnote\{((?:[^{}]|\{[^{}]*\})*)\}', s)
    if m: d['note'] = plain(m.group(1)); s = s[:m.start()]+s[m.end():]
    m = re.search(r'\(src\.(.*?)\)(?=\\color|\\ |\s*\\color)', s)
    if m: d['src'] = plain(m.group(1)); s = s[:m.start()]+s[m.end():]
    m = re.search(r'\(msa\.(.*?)\)\\color\{black\}', s)
    if m:
        parts = [plain(re.sub(r'\\textbf\{[^{}]*\}', '', x)).strip(' .') for x in re.split(r'~\\foreignlanguage\{arabic\}\{\\textbf\{[^{}]*\}\}', m.group(1))]
        d['ar'] = [p for p in reversed(parts) if re.search('[ء-ي]', p)]; s = s[:m.start()]+s[m.end():]
    m = re.search(r'\\texttt\{/\s*\{?(.*?)/\}\s*\\color\{black\}', s)
    if m: d['ipa'] = plain(m.group(1)).replace(' #', ' ').strip(); s = s[:m.start()]+'\x00'+s[m.end():]
    m = re.search(r'\[([mficp.pl]+)\]', s)
    if m: d['feat'] = m.group(1)
    m = AR.search(s.split('\x00')[0]); d['form'] = plain(m.group(1)) if m else ''
    d['en'] = glosses(s)
    return d
ALT = {'q':['q','ʔ','k','ɡ'], 'd':['ð','d'], 'dʒ':['ʒ','dʒ'], 'ð':['z','ð'], 't':['θ','t'], 'θ':['s','θ'], 'ðˤ':['zˤ','ðˤ'], 'dˤ':['dˤ','ðˤ'], 'k':['k','tʃ']}   # what each bracketed sound stands for (the maker's own table)
POS = {'noun':'noun','noun_act':'adj','noun_pass':'adj','noun_prop':'prop','noun_num':'num','noun_quant':'noun','adj':'adj','adj_comp':'adj','adj/noun':'adj','adj_num':'num','verb':'verb','verb_pseudo':'verb','verb_nom':'verb','interj':'interj','adv':'adv','adv_interrog':'adv','adv_rel':'adv','prep':'prep','conj':'conj','conj_sub':'conj'}
FEAT = {'pl.':'pl','f.pl.':'pl','f.':'f','i.':'pres','c.':'imp'}
LANGS = {'English':'en','Turkish':'tr','Hebrew':'he','Persian':'fa','French':'fr','Aramaic':'arc','Italian':'it','Egyptian arabic':'arz','Syrian arabic':'apc'}
out, bad = [], 0
# A phrase that hangs under a word is its own record too, so that it can be found by its own words.
for p in sorted(glob.glob(sys.argv[1]+'/*.tex')):
    root, nt = '', False
    for line in open(p, encoding='utf-8'):
        if line.startswith('\\markboth'):
            m = AR.search(line); root = m.group(1).strip() if m else ''; nt = '(ntws)' in line; continue
        if not line.startswith('{\\setlength'): continue
        body, _, ex = line.partition('\\begin{flushright}')
        exs = [plain(x) for x in re.split(r'\\ \$\\bullet\$\\ \\ ', ex.partition('أمثلة}}}:')[2]) if plain(x)][::-1] if ex else []
        m = re.search(r'\\textsc\{([^{}]*)\}', body); pos = POS.get(m.group(1).replace('\\textunderscore ', '_').strip(), 'other') if m else 'other'
        segs = [x for x in re.split(r'\$\\bullet\$', body) if x.strip()]
        words, phr = [], []
        for x in segs:
            for y in re.split(r'\$\\smblkdiamond\$', x):
                d = seg(y)
                if not d['form']: bad += 1; continue
                (phr if '\\textsc{ph.}' in x else words).append(d)
        if not words: bad += 1; continue
        a = words[0]; R = root.replace('.', '').replace('#', '')
        def rec(d, **k):
            note = d.get('note', ''); ms = [{'en': g} for g in d['en']]; mar = d.get('ar', [])
            if len(mar) == len(ms):
                for m_, g in zip(ms, mar): m_['ar'] = g
            elif mar:
                if ms: ms[0]['ar'] = '؛ '.join(mar)
                else: ms = [{'ar': '؛ '.join(mar)}]
            ip = d.get('ipa', '')
            r = {'b': 'maknuune', 'w': dediac(d['form']), 'v': d['form'], 'ipa': [x.strip() for x in ip.split(', ') if x.strip()], 'at': ['PS'], 'm': ms, **k}
            if d.get('src'): r['pl'] = d['src']
            if not nt and re.fullmatch('[ء-ي]{2,6}', R): r['root'] = R
            m = re.match(r'(.*?)(?:;.*)?\bloanword(?:\s*\((.*?)\))?', note)
            if m or 'loanword' in note:
                lg = [c for n, c in LANGS.items() if n.lower() in note.lower()]; w = re.search(r'loanword[; ]*\(([^)]*)\)', note)
                r['ln'] = [lg[0] if lg else '', w.group(1) if w else '']; r.pop('root', None)
            n2 = '; '.join(x for x in re.split(r';\s*', note) if x and 'loanword' not in x.lower())
            if n2: r['n'] = n2
            r['c'] = coarse(r['w'], [m.get('en', '') for m in ms], note)
            return r
        r = rec(a, pos=pos)
        fl = [[d['form'], FEAT.get(d.get('feat', ''), ''), d.get('ipa', '')] for d in words[1:] if skey(d['form']) != skey(a['form']) or d.get('ipa') != a.get('ipa')]
        if fl: r['fm'] = fl[:8]
        extra = [g for d in words[1:] for g in d['en'] if g not in a['en']]
        extra = [dict(en=g, of=d['form']) for d in words[1:] for g in d['en'] if g not in a['en']]
        r['m'] += extra[:6]
        if exs: r['ex'] = [[x] for x in exs[:3]]
        if not r['m']: bad += 1
        out.append(r)
        for d in phr:
            if d['en'] or d.get('ar'): out.append(rec(d, pos='phrase', un=a['form']))
with open(sys.argv[2], 'w') as f:
    for i, r in enumerate(out): r['id'] = str(i); f.write(json.dumps(r, ensure_ascii=False)+'\n')
from collections import Counter
print('maknuune', len(out), 'unread', bad, Counter(r['pos'] for r in out), 'with root', sum('root' in r for r in out), 'with Arabic meaning', sum(any(m.get('ar') for m in r['m']) for r in out), 'loan', sum('ln' in r for r in out), 'coarse', Counter(r['c'] for r in out))
