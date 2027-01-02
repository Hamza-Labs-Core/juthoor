// Did the voice read the word with its harakat? It slips now and then: مِرْبَع came back as مُرْبَع, though it was given with every mark, and right when it was asked again. So each sound is measured before it is kept.
// Only what can be told with some certainty: the first haraka (a, i and u differ in the two lowest tones of the mouth), and whether something was said after the word. The other harakat are not checked, and a doubtful sound passes.
const FIRST = { '\u064e': 'a', '\u0650': 'i', '\u064f': 'u' }, N = 10, STEP = .01, WIN = .03;
export const VERSION = '2';

// the haraka of the first letter, where it stands alone or before a long vowel of its kind. '' where it says little: a diphthong, a hamzat wasl
export const firstOf = t => { const m = /^[\u0621-\u064a]\u0651?([\u064e-\u0650])\u0651?(?=(.\u0652?)?)/.exec(t.normalize('NFC')); return !m || (m[1] === '\u064e' && /^[وي]\u0652?$/.test(m[2] || '') && !/^[وي][\u064e-\u0651]/.test(t.slice(m[0].length))) ? '' : FIRST[m[1]]; };
const vowels = t => { let n = 0; for (const c of t.normalize('NFC')) n += /[\u064b-\u0650]/.test(c) ? 1 : /[اىآ]/.test(c) ? .6 : 0; return Math.max(1, n); };

// 10,000 samples a second are enough for the tones wanted here
function thin(x, rate) { const k = rate / 1e4, n = Math.floor(x.length / k), y = new Float32Array(n), w = Math.ceil(k * 3), h = []; for (let i = -w; i <= w; i++) { const a = Math.PI * i / k * .94; h.push((i ? Math.sin(a) / a : 1) * (.54 + .46 * Math.cos(Math.PI * i / (w + 1)))); } const sum = h.reduce((a, b) => a + b); for (let j = 0; j < n; j++) { const c = Math.round(j * k); let s = 0; for (let i = -w; i <= w; i++) s += (x[c + i] || 0) * h[i + w]; y[j] = s / sum; } return y; }
// the two lowest tones of one short piece: the peaks of its smoothed spectrum (linear prediction)
function tones(w) {
  const n = w.length, r = new Float64Array(N + 1), z = new Float64Array(n); for (let i = 0; i < n; i++) z[i] = (w[i] - .95 * (w[i - 1] || w[0])) * (.54 - .46 * Math.cos(2 * Math.PI * i / (n - 1)));
  for (let k = 0; k <= N; k++) for (let i = k; i < n; i++) r[k] += z[i] * z[i - k]; r[0] *= 1.0001; if (!r[0]) return []; const a = new Float64Array(N + 1); a[0] = 1; let e = r[0];
  for (let i = 1; i <= N; i++) { let k = r[i]; for (let j = 1; j < i; j++) k += a[j] * r[i - j]; k /= -e; const b = a.slice(); for (let j = 1; j < i; j++) b[j] = a[j] + k * a[i - j]; b[i] = k; a.set(b); e *= 1 - k * k; }
  const p = [], out = []; for (let f = 200; f <= 3000; f += 20) { let re = 0, im = 0; for (let i = 0; i <= N; i++) { const t = -2 * Math.PI * f * i / 1e4; re += a[i] * Math.cos(t); im += a[i] * Math.sin(t); } p.push(1 / (re * re + im * im)); }
  for (let i = 1; i < p.length - 1; i++) if (p[i] > p[i - 1] && p[i] >= p[i + 1]) out.push(200 + i * 20); return out;
}
// the whole word, every 20 ms: [milliseconds, loudness under its loudest, lower tone, higher tone], to look at a sound that a reader found wrong
export function trace(b) {
  const { y, L, top } = open(b), win = WIN * 1e4; return L.filter((l, i) => i % 2 === 0 && l[1] > top - 30).map(([i, e]) => [Math.round(i / 10), Math.round(e - top), ...(e > top - 14 ? tones(y.subarray(i, i + win)).slice(0, 2) : [])]);
}
// { first: 'a' | 'i' | 'u' | '', f: [lower, higher tone], seconds } of a plain wave
function open(b) {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength), rate = d.getUint32(24, true), n = (b.byteLength - 44) >> 1, x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = d.getInt16(44 + i * 2, true) / 32768;
  const y = thin(x, rate), hop = STEP * 1e4, win = WIN * 1e4, L = []; for (let i = 0; i + win <= y.length; i += hop) { let e = 0; for (let j = i; j < i + win; j++) e += y[j] * y[j]; L.push([i, 10 * Math.log10(e / win + 1e-10)]); }
  return { y, L, top: Math.max(...L.map(l => l[1])) };
}
export function measure(b) {
  const { y, L, top } = open(b), win = WIN * 1e4, on = L.findIndex(l => l[1] > top - 25), off = L.findLastIndex(l => l[1] > top - 25), seconds = (off - on) * STEP + WIN; let run = [], gap = 0;
  for (const [i, e] of L.slice(Math.max(0, on))) {
    let ok = false; if (e > top - 10) { const w = y.subarray(i, i + win); let r0 = 0, best = 0; for (let j = 0; j < win; j++) r0 += w[j] * w[j]; for (let lag = 28; lag < 143; lag++) { let s = 0; for (let j = lag; j < win; j++) s += w[j] * w[j - lag]; if (s > best) best = s; }
      if (best / r0 > .34) { const [f1, f2] = tones(w); ok = f1 >= 260 && f1 < 950 && f2 > 640 && f2 < 2500 && { e, f1, f2, at: i / 1e4 - on * STEP }; } }
    if (ok) { run.push(ok); gap = 0; if (run.length > 9) break; } else if (run.length && !gap) gap = 1; else { if (run.length > 2) break; run = []; gap = 0; if (i / 1e4 - on * STEP > .24) break; }
  }
  if (run.length < 3) return { first: '', seconds }; const loud = Math.max(...run.map(r => r.e)), mid = k => { const l = run.filter(r => r.e > loud - 5).map(r => r[k]).sort((a, b) => a - b); return l[l.length >> 1]; }, f1 = mid('f1'), f2 = mid('f2');
  return { first: f1 < 460 && f2 > 1500 ? 'i' : f1 < 440 && f2 < 1200 ? 'u' : f1 > 500 && f2 < 1660 ? 'a' : '', f: [f1, f2], at: run[0].at, seconds };
}
// '' when nothing speaks against the sound; else what was wrong: 'a for i', or 'long'
export function wrong(b, text) {
  const want = firstOf(text), m = measure(b), sure = want && m.first && m.first !== want && m.at <= .16           // a later one is the second vowel, and the first was too weak to measure
    && !(want === 'a' && m.first === 'i' && m.f[0] >= 400) && !(want === 'a' && m.first === 'i' && /^ي/.test(text)) && !(want === 'i' && m.first === 'a' && /^.\u0651?\u0650[عح]/.test(text.normalize('NFC')));     // after ك and before ع a vowel leans to its neighbour, and ي sounds like its own i before any vowel: يَسْتَغْفِرُون was measured so in all its takes
  return sure ? `${m.first} for ${want}` : m.seconds > .6 + .3 * vowels(text) ? 'long' : '';
}
// Was the sound cut? Silma sometimes ends a file before the word is over: كُتِب stopped in the middle of its last vowel, and the م of الضَّيْثَم was swallowed in nine voices of ten, while the tenth held it for a tenth of a second (30 December 2026, by the ear of Juthoor's owner).
// '' | 'cut at the start' | 'cut at the end': loud from the first moment, or still loud at the last one; or a last م or ن that is gone within 60 thousandths of a second after the vowel. Other endings are short by nature, so only the first two are asked of them.
export function cut(b, text) {
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength), h = Math.round(d.getUint32(24, true) * STEP), n = Math.floor(((b.byteLength - 44) >> 1) / h), L = []; if (n < 12) return ''; for (let i = 0; i < n; i++) { let e = 0; for (let j = i * h; j < (i + 1) * h; j++) { const v = d.getInt16(44 + j * 2, true) / 32768; e += v * v; } L.push(10 * Math.log10(e / h + 1e-10)); }
  const top = Math.max(...L); if (top < -50) return ''; if (L[0] > top - 20) return 'cut at the start'; if ((L[n - 1] + L[n - 2]) / 2 > top - 22) return 'cut at the end';
  // with a rest asked for after the word the file ends in quiet, however the word ended: there the last sound itself is still loud when it stops
  let z = n - 1; while (z > 2 && L[z] < top - 45) z--; if ((L[z - 1] + L[z - 2]) / 2 > top - 11) return 'cut at the end';
  if (!/[من][\u064b-\u0652]*[.]?$/.test(text.normalize('NFC'))) return ''; const last = L.findLastIndex(v => v > top - 8), gone = L.findIndex((v, i) => i > last && v < top - 25); return gone > 0 && gone - last <= 6 ? 'cut at the end' : '';
}
// Was there a hole in the middle? بَامْيَة came back in Silma's Saudi voice as a weak first syllable, a sixth of a second of nothing, and then the rest (2 January 2027). A letter that shuts the mouth or the throat, or is only breath, makes a quiet of its own, and a doubled one a long one. So this is asked only of a word that has no such letter after its first: between its sounds the voice never stops.
// '' | 'a hole in it': 140 thousandths of a second of quiet, with the word on both sides
export function torn(b, text) {
  const t = text.normalize('NFC').replace(/[\u064b-\u0652\u0670.،]/g, ''); if (!/^[\u0621-\u064aگ][منلروياىةغزذظ]+$/.test(t)) return '';
  const d = new DataView(b.buffer, b.byteOffset, b.byteLength), h = Math.round(d.getUint32(24, true) * STEP), n = Math.floor(((b.byteLength - 44) >> 1) / h), L = []; for (let i = 0; i < n; i++) { let e = 0; for (let j = i * h; j < (i + 1) * h; j++) { const v = d.getInt16(44 + j * 2, true) / 32768; e += v * v; } L.push(10 * Math.log10(e / h + 1e-10)); }
  const top = Math.max(...L); if (top < -50) return ''; const on = L.findIndex(v => v > top - 20), off = L.findLastIndex(v => v > top - 20); let run = 0; for (let i = on; i <= off; i++) { run = L[i] < top - 28 ? run + 1 : 0; if (run >= 14) return 'a hole in it'; } return '';
}
