"""Where a reciter stops, goes back and says words again: finds it in the sound, and gives each word its time in both places. Run by the workflow "Recitation times"; its result is kept in texts/recitation/.
usage: repeats.py TIMES.json.gz ADDRESS_OF_THE_FOLDER OUT.json PART PARTS [SURA:VERSE ...]       needs ffmpeg, numpy and numba
How: a phrase said twice by one man in one verse sounds nearly the same twice. So at each pause the sound that follows is laid over the sound that came before, and where its start fits the end of what came before, he went back. The words' times that are known on either side are carried over to the other. No speech model and no text is needed.
Each recording is read once from its own server, measured, and let go: nothing of it is kept, and only times come out.
OUT: { "sura:verse": { t: [word, start, end, ...] in hundredths of a second, n: repeats, had: how many of them the times had, dim: words cut short because a repeat there could not be timed, ... } } for each verse that changes, and what was measured"""
import gzip, json, subprocess, sys, time, urllib.request
import numpy as np, numba as nb
HOP, RATE = 320, 16000; SEC = RATE / HOP                          # 50 frames a second
FIT, MAYBE = .62, .74                                             # how alike two phrases are, as a part of how alike any two moments of the verse are: below the first he says them again, between them it cannot be told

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

def carry(path, at, side):
    """A moment on one side of a repeat, on the other side."""
    P = np.array(path); k = np.searchsorted(P[:, side], at * SEC); k = min(k, len(P) - 1); return P[k, 1 - side] / SEC

def mend(t, runs, found, dur):
    """Puts the repeats that were found into the times."""
    t = [list(w) for w in t]; done, dim, odd = 0, 0, []; had = 0
    for f in found:
        p, q, a, b = f['at'] / SEC, f['till'] / SEC, f['from'] / SEC, f['to'] / SEC
        if f['fit'] > MAYBE: continue
        old = [i for i in range(1, len(t)) if t[i][0] <= t[i - 1][0] and abs(t[i][1] - p) < .8]
        if old: had += 1; f['is'] = 'had'; f['off'] = round(abs(carry(f['path'], next((w[1] for w in t[:old[0]][::-1] if w[0] == t[old[0]][0]), a), 0) - t[old[0]][1]), 2); continue
        if f['fit'] > FIT: f['is'] = 'maybe'; continue
        # the words that begin on either side of it, each brought to a moment of the first saying
        one = [(w[0], w[1]) for w in t if a - .35 <= w[1] < b - .12]; two = [(w[0], carry(f['path'], max(w[1], p), 1), w[1]) for w in t if p - .35 <= w[1] < q - .12]
        both = sorted([(u, w) for w, u in one] + [(u, w) for w, u, _ in two]); seq = []
        for u, w in both:
            if seq and seq[-1][1] == w: seq[-1][0] = min(seq[-1][0], u) if u - seq[-1][0] < .4 else seq[-1][0]; continue
            seq.append([u, w])
        if not seq or any(y[1] != x[1] + 1 or y[0] - x[0] < .08 for x, y in zip(seq, seq[1:])): f['is'] = 'odd'; odd.append([round(p, 2), seq]); continue      # two different words at one moment: the verse itself has a phrase twice, or the times are of no use here
        if seq[0][0] - a > .45:                                    # he went back into the middle of what is known as one word: the word before the first that is known
            w = next((w for w in t[::-1] if w[1] <= a + .1), None)
            if w is None or w[0] != seq[0][1] - 1: f['is'] = 'odd'; odd.append([round(p, 2), seq]); continue
            seq.insert(0, [a, w[0]])
        seq[0][0] = max(seq[0][0], a) if seq[0][0] < a else seq[0][0]
        first = [[w, u, (seq[k + 1][0] if k + 1 < len(seq) else b)] for k, (u, w) in enumerate(seq)]; again = [[w, carry(f['path'], u, 0), 0] for u, w in seq]; again[0][1] = p
        for k, w in enumerate(again): w[2] = again[k + 1][1] if k + 1 < len(again) else q
        lo, hi = first[0][1], p; head = [w for w in t if w[1] < lo - .2 or w[1] < lo and w[0] != first[0][0]]; rest = [w for w in t if w[1] >= q - .12]
        if head: head[-1][2] = min(head[-1][2], lo)
        # what he goes on with inside the same breath: the last of them lasts till the next word begins
        new = head + first + again + rest
        if rest and rest[0][0] != again[-1][0] + 1 or head and first[0][0] > head[-1][0] + 1: f['is'] = 'odd'; odd.append([round(p, 2), seq]); continue
        if rest: again[-1][2] = min(rest[0][1], again[-1][2] + .6)
        t = new; done += 1; f['is'] = 'new'; f['words'] = [seq[0][1], seq[-1][1]]
    # a word that lasts longer than it can and holds a pause: he may be saying something again there that could not be timed. Its light goes out at the pause
    for i, w in enumerate(t):
        stop = next((b / SEC for (a, b), (c, _) in zip(runs, runs[1:]) if w[1] + .25 < b / SEC < w[2] - .8 and c - b >= 11), 0)
        if stop and w[2] - w[1] > 2.4: w[2] = stop + .1; dim += 1
    return t, done, had, dim, odd

if __name__ == '__main__':
    src, base, out, part, parts, *only = sys.argv[1:]; T = json.load(gzip.open(src)); todo = [(s, a) for s, S in enumerate(T, 1) for a in range(1, len(S) + 1)]; todo = [tuple(map(int, k.split(':'))) for k in only] or todo[int(part)::int(parts)]; res = {}
    for s, a in todo:
        l = T[s - 1][a - 1]; t = [[l[i], l[i + 1] / 100, (l[i + 1] + l[i + 2]) / 100] for i in range(0, len(l), 3)]
        try: x = sound(f'{base}{s:03d}{a:03d}.mp3')
        except Exception as e: res[f'{s}:{a}'] = {'error': str(e)[:80]}; continue
        F, runs, found = verse(x, t); n, done, had, dim, odd = mend(t, runs, found, len(x) / RATE)
        near = [[round(f['at'] / SEC, 2), round(f['fit'], 3), round(f['from'] / SEC, 2), round(f['to'] / SEC, 2), round(f['till'] / SEC, 2), f.get('is', ''), f.get('words', ''), f.get('off', '')] for f in found if f['fit'] < .85]
        if done or had or dim or odd or near or only: res[f'{s}:{a}'] = {**({'t': [y for w in n for y in (w[0], round(w[1] * 100), round((w[2] - w[1]) * 100))]} if done or dim else {}), 'new': done, 'had': had, 'dim': dim, 'odd': odd, 'near': near, 'pauses': len(runs) - 1, 'sec': round(len(x) / RATE, 1), 'marked': sum(1 for u, w in zip(t, t[1:]) if w[0] <= u[0])}
    json.dump(res, open(out, 'w'), separators=(',', ':')); print(len(todo), 'verses', len(res), 'with something', sum(r.get('new', 0) for r in res.values()), 'new', sum(r.get('had', 0) for r in res.values()), 'had', sum('error' in r for r in res.values()), 'errors')
