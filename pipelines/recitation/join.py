"""Puts the repeats that repeats.py found into the times of a reciter. usage: join.py TIMES.json.gz QURAN_TEXT_DIR OUT_OF_repeats.py ... NEW_TIMES.json.gz
A verse stays as it was when its repeat is only the verse's own words that come twice (أمهاتهم إن أمهاتهم): the words that the times have in both places read alike, and he takes no more time than they need."""
import difflib, gzip, json, re, sys
src, text, *outs, new = sys.argv[1:]; T = json.load(gzip.open(src)); R = {}
for f in outs: R |= json.load(open(f))
bare = lambda w: re.sub('[^\u0621-\u063a\u0641-\u064a]', '', re.sub('[\u0671\u0622\u0623\u0625]', '\u0627', w)); suras = {}
def words(s, a):
    if s not in suras: suras[s] = json.load(open(f'{text}/{s:03d}.json', encoding='utf-8')) 
    w = suras[s][a - 1].split(' '); return w[4:] if a == 1 and s not in (1, 9) else w
three = lambda l: [(l[i], l[i + 1], l[i + 2]) for i in range(0, len(l), 3)]; back = lambda l: [i for i in range(1, len(l)) if l[i][0] <= l[i - 1][0] and l[i][2]]; n = dict(verses=0, repeats=0, marked=0, dim=0, refrain=0, failed=0, unsure=0, blind=0); listed = {'dim': [], 'refrain': [], 'failed': [], 'unsure': [], 'blind': []}
for k, r in R.items():
    s, a = map(int, k.split(':')); old = three(T[s - 1][a - 1])
    if 'error' in r: n['failed'] += 1; listed['failed'].append(k); continue
    if 't' in r:
        now = three(r['t']); W = words(s, a); same = False
        if not r['marked']:
            for at, fit, a0, a1, till, yes, more in r['near']:
                if yes != 'yes' or more >= .6: continue
                one = [w for w, x, _ in old if a0 * 100 - 60 <= x <= a1 * 100 - 20]; two = [w for w, x, _ in old if at * 100 - 60 <= x <= till * 100 - 20 and w not in one]
                here = [x for _, x, _ in old if a0 * 100 - 60 <= x <= till * 100 + 60]
                if max((v - u for u, v in zip(here, here[1:])), default=0) > 500: continue  # one word that fills five seconds: he does say more than the verse has
                if two and difflib.SequenceMatcher(None, ''.join(bare(W[w]) for w in one), ''.join(bare(W[w]) for w in two), False).ratio() > .5: same = True
        if same: n['refrain'] += 1; listed['refrain'].append(k); continue
        T[s - 1][a - 1] = r['t']
    # a phrase that he surely or very likely says again and that found no times of its own: no word is lit while he says it. A length of 0 says so
    now = three(T[s - 1][a - 1]); done = [now[i][1] for i in back(now)]; blind = 0
    if not r['marked']:
        for at, fit, a0, a1, till, yes, more in r['near']:
            if not (yes == 'yes' and more >= .35 or yes == 'maybe' and .85 <= more < 1.6) or any(at * 100 - 100 < d < till * 100 for d in done): continue
            u, v = round(at * 100), round(till * 100) - 30; blind += 1; out = []
            for w, x, l in now:
                if u <= x < v: out.append((w, x, 0))
                elif x < u < x + l: out += [(w, x, u - x), (w, u, 0)]
                else: out.append((w, x, l))
            now = out
    if blind: T[s - 1][a - 1] = [y for x in now for y in x]; n['blind'] += 1; listed['blind'].append(k)
    if r.get('why') == 'out of order' or r.get('maybe'): n['unsure'] += 1; listed['unsure'].append(k)
    if r['dim']: n['dim'] += 1; listed['dim'].append(k)
for S in T:
    for v in S: b = len(back(three(v))); n['verses'] += b > 0; n['repeats'] += b
with open(new, 'wb') as f: f.write(gzip.compress(json.dumps(T, separators=(',', ':')).encode(), 9, mtime=0))
print(n); [print(k, len(v), ' '.join(v[:80])) for k, v in listed.items()]
