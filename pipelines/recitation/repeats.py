"""Where a reciter stops, goes back and says words again: finds it in the sound, and gives each word its time in both places. Run by the workflow "Recitation times"; its result is kept in texts/recitation/.
usage: repeats.py TIMES.json.gz ANOTHER_RECITER.json.gz ADDRESS_OF_THE_FOLDER OUT.json PART PARTS [SURA:VERSE ...]       needs ffmpeg, numpy and numba
How: a phrase said twice by one man in one verse sounds nearly the same twice. So at each pause the sound that follows is laid over the sound that came before, and where its start fits the end of what came before, he went back. The words' times that are known on either side are carried over to the other. No speech model and no text is needed.
Each recording is read once from its own server, measured, and let go: nothing of it is kept, and only times come out.
OUT: { "sura:verse": { t: word, start, length, ... in hundredths of a second where they change, n: repeats timed, marked: repeats that the times had, maybe: places that may be one, dim: words whose light goes out early because a repeat there could not be timed, ... } }"""
import gzip, json, subprocess, sys, time, urllib.request
import numpy as np, numba as nb
HOP, RATE = 320, 16000; SEC = RATE / HOP                          # 50 frames a second

def sound(url):
    for n in range(5):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'user-agent': 'Juthoor/1.0'}), timeout=60) as r: mp3 = r.read()
            break
        except Exception as e:
            if n == 4: raise
            time.sleep(2 ** n * 2)
    return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', '-', '-ac', '1', '-ar', str(RATE), '-f', 's16le', '-'], input=mp3, stdout=subprocess.PIPE, check=True).stdout, np.int16).astype(np.float32) / 32768

def mel(n=30, size=512, lo=100, hi=5500):
    m = np.linspace(2595 * np.log10(1 + lo / 700), 2595 * np.log10(1 + hi / 700), n + 2); f = 700 * (10 ** (m / 2595) - 1); b = f / (RATE / size); F = np.zeros((n, size // 2 + 1)); k = np.arange(size // 2 + 1)
    for i in range(n): F[i] = np.clip(np.minimum((k - b[i]) / (b[i + 1] - b[i]), (b[i + 2] - k) / (b[i + 2] - b[i + 1])), 0, None)
    return F
MEL = mel(); DCT = np.cos(np.pi * np.outer(np.arange(1, 15), np.arange(30) + .5) / 30)
def features(x):
    n = max(1, (len(x) - 512) // HOP + 1); x = np.pad(x, (0, max(0, 512 - len(x)))); w = np.lib.stride_tricks.sliding_window_view(x, 512)[::HOP][:n] * np.hanning(512); P = np.abs(np.fft.rfft(w)) ** 2; e = 10 * np.log10(P.sum(1) + 1e-9)
    c = np.log(P @ MEL.T + 1e-8) @ DCT.T; return c.astype(np.float32), e

def pauses(e):
    """The stretches of speech between his pauses, as [from, to) in frames."""
    s = np.convolve(np.pad(e, 2, 'edge'), np.ones(5) / 5, 'valid'); lo, hi = np.percentile(s, 4), np.percentile(s, 92); on = s > min(hi - 14, lo + .38 * (hi - lo)) if hi - lo > 12 else np.ones(len(s), bool); out, a = [], None
    for i, v in enumerate([*on, False]):
        if v and a is None: a = i
        elif not v and a is not None: out.append([a, i]); a = None
    l = []
    for a, b in out:
        if l and a - l[-1][1] < 11: l[-1][1] = b                   # shorter than a fifth of a second: a stop inside a word, as in قْ
        else: l.append([a, b])
    return [r for r in l if r[1] - r[0] >= 8]

@nb.njit(cache=True)
def lay(X, Y, tail, least, pen):
    """The best way to lay the start of Y over an end of X. (cost of a step, start in X, end in X, end in Y, path)"""
    n, m, d = X.shape[0], Y.shape[0], X.shape[1]; C = np.full((n, m), np.inf, np.float32); L = np.ones((n, m), np.int32); S = np.zeros((n, m), np.int32); B = np.zeros((n, m), np.int8)
    for i in range(n):
        for j in range(m):
            q = 0.
            for k in range(d): q += (X[i, k] - Y[j, k]) ** 2
            q = np.sqrt(q)
            if j == 0: C[i, 0] = q; S[i, 0] = i; continue
            if i == 0: continue
            best, w = C[i - 1, j - 1], 1
            if C[i - 1, j] + pen < best and B[i - 1, j] != 2: best, w = C[i - 1, j] + pen, 2
            if C[i, j - 1] + pen < best and B[i, j - 1] != 3: best, w = C[i, j - 1] + pen, 3
            if best == np.inf: continue
            pi, pj = (i - 1, j - 1) if w == 1 else (i - 1, j) if w == 2 else (i, j - 1); C[i, j] = best + q; L[i, j] = L[pi, pj] + 1; S[i, j] = S[pi, pj]; B[i, j] = w
    top, at = np.inf, (0, 0)
    for i in range(max(0, n - 1 - tail), n):
        for j in range(least, m):
            if i - S[i, j] >= least and C[i, j] / L[i, j] < top: top = C[i, j] / L[i, j]; at = (i, j)
    i, j = at; path = [(i, j)]
    while j > 0 and i > 0:
        w = B[i, j]
        if w == 0: break
        if w != 3: i -= 1
        if w != 2: j -= 1
        path.append((i, j))
    return top, S[at], at[0], at[1], path[::-1]

def verse(x, t):
    """x: the sound, t: [[word, start, end], ...] in seconds as they are known. The new list, and what was found"""
    F, e = features(x); runs = pauses(e); say = np.zeros(len(e), bool)
    for a, b in runs: say[a:b] = True
    F = (F - F[say].mean(0)) / (F[say].std(0) + 1e-6) / np.sqrt(F.shape[1]); v = F[say]; r = np.random.default_rng(1); any_ = float(np.sqrt(((v[r.integers(0, len(v), 4000)] - v[r.integers(0, len(v), 4000)]) ** 2).sum(1)).mean()); found = []
    for g in range(1, len(runs)):
        p = runs[g][0]; before = np.concatenate([np.arange(a, b) for a, b in runs[:g]])[-int(22 * SEC):]; after = np.concatenate([np.arange(a, b) for a, b in runs[g:]])[:int(22 * SEC)]
        if len(before) < 25 or len(after) < 25: continue
        cost, s, i, j, path = lay(F[before], F[after], 14, 22, .12 * any_); found.append({'at': p, 'fit': cost / any_, 'from': int(before[s]), 'to': int(before[i]), 'till': int(after[j]), 'path': [(int(before[a]), int(after[b])) for a, b in path]})
    return F, runs, found

def pace(t, by):
    near = [(b - a) / by[w] for w, a, b in t if .3 < (b - a) / by[w] < 1.6]; return float(np.median(near)) if near else .7

def fits(f, t, by, k):
    """Is it a phrase said again? 2 yes, 1 maybe, 0 no. Two things speak for it: how alike the two are (a long phrase that fits is no chance, a short one must fit better), and the time: a phrase said again takes as much more time than these words need. Where the words fill the time once, the verse itself has like words twice"""
    a, b, p, q = (f[x] / SEC for x in ('from', 'to', 'at', 'till')); L = b - a; one = [w for w in t if w[1] <= a + .3] or t[:1]; two = [w for w in t if w[1] >= q - .3]; x, y = one[-1], two[0] if two else None
    more = ((y[1] if y else t[-1][2]) - x[1] - k * by[x[0]:(y[0] if y else len(by))].sum()) / (p - a); f['more'] = round(float(more), 2)
    top = (.7 if L >= 3 else .66 if L >= 1.8 else .6 if L >= 1.1 else .5) + (0 if not .55 < more < 1.6 else .13 if L >= 1.8 else .1)
    if more < .35 and not (L >= 3 and f['fit'] < .68): return 0
    return 2 if f['fit'] < top else 1 if f['fit'] < top + .06 else 0

def carry(path, at, side):
    """A moment on one side of a repeat, on the other side."""
    P = np.array(path); k = min(np.searchsorted(P[:, side], at * SEC), len(P) - 1); return P[k, 1 - side] / SEC

def usual(l, n):
    """How long each word lasts with another reciter, who says few words twice: the same letters and the same long vowels"""
    d = np.zeros(n)
    for i in range(0, len(l), 3):
        w, a, z = l[i], l[i + 1] / 100, l[i + 2] / 100; nxt = l[i + 4] / 100 - a if i + 4 < len(l) and l[i + 3] == w + 1 else z
        if not d[w]: d[w] = min(max(z, min(nxt, z + .5)), 6)
    d[d == 0] = 1; return d

def mend(t, runs, found, by, hide=None):
    """t: the times as known; by: how long each word usually lasts. The times with every repeat that was found. hide: for the test, leave out what is known on one side of each repeat"""
    n = len(by); k_ = pace(t, by)
    cuts, maybe = [], 0
    for f in found:
        p = f['at'] / SEC; k = fits(f, t, by, k_); f['is'] = ['', 'maybe', 'yes'][k]; maybe += k == 1
        if k == 2: cuts.append((f['from'] / SEC, p, f['till'] / SEC, f['path']))
    if not cuts: return t, 0, maybe, ''
    edge = np.array([[a / SEC, b / SEC] for a, b in runs])
    def on(x):                                                     # a moment of the last saying of each word, for every moment: what he said again counts where he said it last
        for a, p, q, path in cuts:
            if a - .02 <= x < p: x = max(p, carry(path, x, 0)) if x > a else p
        return x
    def real(x):                                                   # seconds of speech up to a moment, without the silences and without what is said again later
        s = 0.
        for a, b in edge:
            b = min(b, x)
            if b <= a: break
            s += b - a
            for c, p, _, _ in cuts: s -= max(0, min(b, p) - max(a, c)) if x >= p else 0
        return s
    begin, end = edge[0][0], edge[-1][1]; obs = []
    for w, a, b in t:
        side = next((k for k, (c, p, q, _) in enumerate(cuts) if c - .2 <= a < p), None); again = next((k for k, (c, p, q, _) in enumerate(cuts) if p - .2 <= a < q), None)
        if hide == 'first' and side is not None and a > cuts[side][0] + .2 or hide == 'again' and again is not None: continue
        u = on(a); obs.append((real(u), u, w))
    obs.sort(); total = real(end); scale = min(k_, total / by.sum() * 1.15); C = np.concatenate([[0], np.cumsum(by)]) * scale
    # the longest row of known beginnings that agree with one another and with how long words last
    N = [(0., begin, 0)] + [o for o in obs if o[2] > 0 and o[0] > .05] + [(total, end, n)]; S = [0.] + [-1e9] * (len(N) - 1); B = [0] * len(N)
    for j in range(1, len(N)):
        for i in range(j):
            d, e = N[j][0] - N[i][0], C[N[j][2]] - C[N[i][2]]
            if N[j][2] <= N[i][2] or d <= .04 or S[i] < -1e8: continue
            r = abs(np.log(d / e)); v = S[i] + 1 - 1.1 * r - (3 if r > 1.05 else 0)
            if v > S[j]: S[j], B[j] = v, i
    if S[-1] < -1e8: return t, 0, maybe, 'no way through'
    row, j = [], len(N) - 1
    while j: row.append(N[j]); j = B[j]
    row = [N[0]] + row[::-1]; at = np.zeros(n + 1); left = 1 - (len(row) - 2) / max(1, len(N) - 2)
    for (x, _, v), (y, _, w) in zip(row, row[1:]):
        for k in range(v, w + 1): at[k] = x + (y - x) * (C[k] - C[v]) / (C[w] - C[v])
    # he stops and goes back only between words: the nearest beginning comes to the pause
    for x in [real(p) for _, p, _, _ in cuts] + [real(b + .01) for (a, b), (c, _) in zip(edge, edge[1:]) if c - b > .35 and not any(a_ <= b < p for a_, p, _, _ in cuts)]:
        k = int(np.argmin(np.abs(at[1:n] - x))) + 1 if n > 1 else 0
        if n > 1 and abs(at[k] - x) < .7 and at[k - 1] < x - .05 and at[k + 1] > x + .05: at[k] = x
    grid = np.arange(begin, end + .01, .01); G = np.array([real(x) if not any(a <= x < p for a, p, _, _ in cuts) and any(a - .005 <= x <= b for a, b in edge) else np.nan for x in grid]); ok = ~np.isnan(G); G, grid = np.maximum.accumulate(G[ok]), grid[ok]
    say = []
    for w in range(n):
        x = float(grid[min(np.searchsorted(G, at[w] + 1e-6 if w else 0, 'left' if not w else 'right'), len(grid) - 1)]); l = [x]
        for a, p, q, path in cuts[::-1]: l += [a if y <= p + .03 else carry(path, y, 1) for y in l if p - .03 <= y < q - .1]
        say += [(y, w) for y in l]
    say.sort(); out = []
    for i, (y, w) in enumerate(say):
        z = say[i + 1][0] if i + 1 < len(say) else end; stop = next((b for (a, b), (c, _) in zip(edge, edge[1:]) if y + .1 < b < z and c - b > .2 and c > z - .25), z); out.append([w, y, max(stop, y + .08)])
    back = [i for i in range(1, len(out)) if out[i][0] != out[i - 1][0] + 1]
    if {w for w, *_ in out} != set(range(n)) or any(out[i][0] > out[i - 1][0] + 1 for i in back) or len(back) != len(cuts) or any(min(abs(out[i][1] - p) for _, p, _, _ in cuts) > .06 for i in back): return t, 0, maybe, 'out of order'
    return out, len(cuts), maybe, f'{left:.2f}' if left > .34 else ''

def dim(t, runs, by):
    """A word that lasts longer than it can, over a pause: he may be saying something again there that could not be timed. Its light goes out at the pause, and no wrong word is lit"""
    k = 0
    for w in t:
        stop = next((b / SEC for (a, b), (c, _) in zip(runs, runs[1:]) if w[1] + .25 < b / SEC < w[2] - .8 and c - b >= 11), 0)
        if stop and w[2] - w[1] > max(2.4, 2 * by[w[0]]): w[2] = stop + .1; k += 1
    return k

if __name__ == '__main__':
    src, other, base, out, part, parts, *only = sys.argv[1:]; T, O = (json.load(gzip.open(x)) for x in (src, other)); todo = [tuple(map(int, k.split(':'))) for k in only] or [(s, a) for s, S in enumerate(T, 1) for a in range(1, len(S) + 1)][int(part)::int(parts)]; res, off = {}, []
    for s, a in todo:
        l = T[s - 1][a - 1]; t = [[l[i], l[i + 1] / 100, (l[i + 1] + l[i + 2]) / 100] for i in range(0, len(l), 3)]; by = usual(O[s - 1][a - 1], max(w[0] for w in t) + 1); marked = sum(1 for u, w in zip(t, t[1:]) if w[0] <= u[0])
        try: x = sound(f'{base}{s:03d}{a:03d}.mp3')
        except Exception as e: res[f'{s}:{a}'] = {'error': str(e)[:80]}; continue
        F, runs, found = verse(x, t); new, n, maybe, why = mend(t, runs, found, by); test = []
        if marked and n:                                           # what the times already have, found again without looking at one side of it
            for h in ('first', 'again'):
                m, k, *_ = mend(t, runs, found, by, h)
                if k == n and [w[0] for w in m] == [w[0] for w in t]: test += [round(abs(u[1] - w[1]), 2) for u, w in zip(m, t)]; 
        new = [list(w) for w in (new if n or not marked else t)]; d = dim(new, runs, by); near = [[round(f['at'] / SEC, 2), round(f['fit'], 3), round(f['from'] / SEC, 2), round(f['to'] / SEC, 2), round(f['till'] / SEC, 2), f['is'], f['more']] for f in found if f['is'] or only]
        if n or d or near or why or marked or only: res[f'{s}:{a}'] = {**({'t': [y for w in new for y in (w[0], round(w[1] * 100), round((w[2] - w[1]) * 100))]} if n or d else {}), 'n': n, 'marked': marked, 'maybe': maybe, 'dim': d, 'why': why, 'near': near, 'pauses': len(runs) - 1, 'sec': round(len(x) / RATE, 1), 'test': test}
    json.dump(res, open(out, 'w'), separators=(',', ':')); print(len(todo), 'verses;', sum(r.get('n', 0) > 0 for r in res.values()), 'with repeats timed;', sum(bool(r.get('dim')) for r in res.values()), 'dimmed;', sum('error' in r for r in res.values()), 'errors')
