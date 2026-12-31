"""Spoken words for the check and the search by sound, from juthoor-ammiya's cards.

usage: spoken.py AMMIYA_DATA_DIR OUT_DIR [--all]
Only cards whose every source has an open licence (CC BY-SA or CC0) are taken, so the result may also go where the non-commercial lists may not;
--all takes the non-commercial ones as well (the free site only). Obscene words are recognised but never suggested.
Writes OUT_DIR/p/NNN.txt, sorted: key TAB places TAB spelling TAB 1 if not to be suggested    and OUT_DIR/p/index.json
       OUT_DIR/spoken-sounds.txt: spelling TAB places TAB sound      (read by sounds.mjs, not shipped)
"""
import collections, glob, json, os, re, sys
src, out = sys.argv[1:3]; ALL = '--all' in sys.argv; PER = 3000
man = json.load(open(f'{src}/manifest.json', encoding='utf-8')); tier = {k: v['tier'] for k, v in man['sources'].items()}
DIA = re.compile('[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640\u200b-\u200f\u2066-\u2069\ufeff]')
MAP = {**dict.fromkeys('أإآٱ', 'ا'), 'ى': 'ي', 'ة': 'ه', 'ؤ': 'و', 'ئ': 'ي', 'ء': '', **dict.fromkeys('گڭݣڴک', 'ك'), 'ڨ': 'ق', 'ڤ': 'ف', 'چ': 'ج', 'ژ': 'ج', 'پ': 'ب', 'ی': 'ي', 'ە': 'ه', 'ہ': 'ه'}
def key(s):   # the same as key() in ammiya.mjs
    s = ''.join(MAP.get(c, c) for c in DIA.sub('', s)); return re.sub(r'(.)\1\1+', r'\1', re.sub('[^ا-ي ]', '', s)).strip()
def one(p):   # the maker's codes for sounds that change by town: the most usual one
    return re.sub(r'\(([^)]*)\)', lambda m: m[1] if m[1] in ('q', 'd', 'dʒ', 'ð', 't', 'θ', 'ðˤ', 'dˤ', 'k') else '', p)
W = {}; S = {}; n = kept = 0
for f in sorted(glob.glob(f'{src}/r/*.json')) + sorted(glob.glob(f'{src}/w/*.json')):
    for cards in json.load(open(f, encoding='utf-8')).values():
        for c in cards:
            n += 1
            if c.get('pos') == 'phrase' or ' ' in c['w'] or (not ALL and not all(tier.get(s[0]) == 'open' for s in c['src'])): continue
            kept += 1; bad = c.get('c', 0) >= 1
            for w, at in [(x, c['at']) for x in [c['w'], *c.get('sp', [])]] + [(x[0], x[2] if len(x) > 2 and x[2] else c['at']) for x in c.get('fm', [])]:
                k = key(w); w = DIA.sub('', w)
                if len(k) < 2 or ' ' in k: continue
                o = W.setdefault(k, [set(), collections.Counter(), bad]); o[0].update(p.split('-')[0] if not p.startswith('LEV') else 'LEV' for p in at); o[1][w] += 1; o[2] = o[2] and bad
            for ipa, at in c.get('say', []):
                if not bad and ' ' not in ipa: S.setdefault((DIA.sub('', c['w']), one(ipa)), set()).update(p.split('-')[0] if not p.startswith('LEV') else 'LEV' for p in at)
os.makedirs(out + '/p', exist_ok=True); first = []; rows = [f"{k}\t{','.join(sorted(o[0]))}\t{o[1].most_common(1)[0][0]}{chr(9) + '1' if o[2] else ''}" for k, o in sorted(W.items())]
for i in range(0, len(rows), PER): first.append(rows[i].split('\t')[0]); open(f'{out}/p/{i // PER:03d}.txt', 'w', encoding='utf-8').write('\n'.join(rows[i:i + PER]))
json.dump({'from': first, 'words': len(rows), 'open_only': not ALL}, open(f'{out}/p/index.json', 'w', encoding='utf-8'), ensure_ascii=False)
open(f'{out}/spoken-sounds.txt', 'w', encoding='utf-8').write('\n'.join(f"{w}\t{','.join(sorted(a))}\t{i}" for (w, i), a in sorted(S.items())))
print(n, 'cards,', kept, 'taken,', len(rows), 'spellings,', len(S), 'sounds'); print(collections.Counter(p for o in W.values() for p in o[0]).most_common())
