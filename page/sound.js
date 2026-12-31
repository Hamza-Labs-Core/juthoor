// How an Arabic word sounds: from its vowelled spelling to phonemes, to something a person can read,
// to its sound in the main spoken accents, and how close two sounds are. No data files, no imports.
// A sound is a list of phonemes. Long vowels are single phonemes (aː); a doubled consonant is written twice.
const C = { ء: 'ʔ', أ: 'ʔ', إ: 'ʔ', ؤ: 'ʔ', ئ: 'ʔ', ب: 'b', ت: 't', ث: 'θ', ج: 'dʒ', ح: 'ħ', خ: 'x', د: 'd', ذ: 'ð', ر: 'r', ز: 'z', س: 's', ش: 'ʃ', ص: 'sˤ', ض: 'dˤ', ط: 'tˤ', ظ: 'ðˤ', ع: 'ʕ', غ: 'ɣ', ف: 'f', ق: 'q', ك: 'k', ل: 'l', م: 'm', ن: 'n', ه: 'h', و: 'w', ي: 'j', ة: 't', پ: 'p', چ: 'tʃ', ڤ: 'v', گ: 'ɡ', ڨ: 'ɡ', ژ: 'ʒ' };
const V = { '\u064e': 'a', '\u064f': 'u', '\u0650': 'i' }, T = { '\u064b': 'a', '\u064c': 'u', '\u064d': 'i' }, LONG = { a: 'aː', u: 'uː', i: 'iː' };
const SUN = new Set([...'تثدذرزسشصضطظلن']), MARK = /[\u064b-\u0652\u0670]/;
// Small words and names whose long a is said and not written. Each is a whole word, with what can be joined to it, and the last letter that is matched is the one the a comes after: هَذَا, ذَلِكَ, لَكِن. A word that only begins like one of them is left alone (هَذَّبَ, لُكْنَة, إِلْهَام), and so is one whose own harakat say otherwise
const JOIN = '[وف]?[بكل]?', AFTER = '(?:ي|ه|ها|هم|هن|هما|ك|كم|كن|كما|نا|ني)?';
const HIDDEN = [`^${JOIN}(?:أي)?ه(?=(?:ذ[اهي]|ذان|ذين|ذاك|ؤلاء|كذا|هنا|هناك|أنتم|أنذا|أنا)$)`, `^${JOIN}ذ(?=لك(?:م|ما|ن)?$)`, `^[وف]?ل(?=كن(?:ما|${AFTER.slice(3)}$)`, `^${JOIN}أول(?=ئك(?:م)?$)`, `^${JOIN}(?:ال)?إل(?=ه(?:ي|ا|ة|ية|يات|ان|ين|${AFTER.slice(3)}$)`, `^${JOIN}(?:ال)?رحم(?=ن$)`].map(r => RegExp(r));
const NAMES = { داود: 'دَاوُود', طه: 'طَاهَا', يس: 'يَاسِين' };
const strip = s => s.replace(/[\u064b-\u0652\u0670\u0640]/g, '');
export const VOWEL = p => 'aeiouəɪʊæɛɔ'.includes(p[0]), isLong = p => p.endsWith('ː');

// say(word, {full}) -> {p: phonemes, sure}. The pausal form (last case or mood vowel silent) unless full.
// sure is false when a short vowel had to be left out because the spelling does not give it.
export function say(word, { full = false } = {}) {
  let w = word.normalize('NFC').replace(/[^\u0621-\u0652\u0670\u0671\u067e\u0686\u0698\u06a4\u06a8\u06af]/g, '').replace(/\u0640/g, '').replace(/ٱ/g, 'ا');
  const bare = strip(w);
  if (/^([وفبتلك]?)(ا?لله)([هم]*)$/.test(bare)) { const pre = bare.match(/^([وفبتلك]?)/)[1]; const a = { و: ['w', 'a'], ف: ['f', 'a'], ت: ['t', 'a'], ب: ['b', 'i'], ل: ['l', 'i'], ك: ['k', 'a'] }[bare.startsWith('لله') ? 'ل' : pre]; return { p: [...(a || ['ʔ', 'a']), 'l', 'l', 'aː', 'h', ...(bare.endsWith('م') ? ['u', 'm', 'm', 'a'] : [])], sure: true }; }
  if (w === bare) w = w.replace(/^([وف]?)لكن(?=ما$|ه?ا?م?$)/, '$1لَ\u0670كِن').replace(/^الرحمن$/, 'الرَّحْمَ\u0670ن');
  if (!/\u0670/.test(w)) { if (NAMES[bare]) w = NAMES[bare]; else for (const r of HIDDEN) { const m = bare.match(r); if (!m) continue; let n = m[0].length, i = 0; for (; i < w.length && n; i++) if (!MARK.test(w[i])) n--; const [own] = w.slice(i).match(/^[\u064b-\u0652]*/), next = w.slice(i + own.length).match(/^.([\u064b-\u0652]*)/)?.[1] || ''; if (!/^\u064e?$/.test(own) || /[\u0651\u0652]/.test(next) || /[\u064e\u064f]/.test(next) && /ل$/.test(m[0]) && /^كن/.test(bare.slice(m[0].length))) continue; w = w.slice(0, i) + '\u0670' + w.slice(i + own.length); break; } }
  const L = []; for (const ch of w) { if (MARK.test(ch)) { if (L.length) L.at(-1).m += ch; } else L.push({ c: ch, m: '' }); }
  const out = []; let sure = true, i = 0;
  if (/^هُ?وَ?$/.test(w)) return { p: ['h', 'u', 'w', 'a'], sure: true };
  if (/^هِ?يَ?$/.test(w)) return { p: ['h', 'i', 'j', 'a'], sure: true };
  // the article, also after و ف ب ك and as لل
  let art = -1; for (const k of [0, 1, 2]) if (L[k]?.c === 'ا' && !/[\u064f\u0650]/.test(L[k].m) && L[k + 1]?.c === 'ل' && L.length > k + 3 && L.slice(0, k).every(x => 'وفبك'.includes(x.c)) && (!/[\u064e\u064f\u0650\u0651]/.test(L[k + 1].m) || (/\u0651/.test(L[k + 1].m) && 'ذتل'.includes(L[k + 2].c)))) { art = k; break; }
  { const k = 'وف'.includes(L[0]?.c) && L[1]?.c === 'ل' ? 1 : 0;                                   // للرجال: li + the article
    if (L[k]?.c === 'ل' && L[k + 1]?.c === 'ل' && L[k + 2] && SUN.has(L[k + 2].c) && L[k + 2].m.includes('\u0651')) L.splice(k + 1, 1); }
  for (; i < L.length; i++) {
    const { c, m } = L[i], next = L[i + 1], prev = L[i - 1], last = i === L.length - 1, shadda = m.includes('\u0651');
    const v = [...m].map(x => V[x]).find(Boolean), t = [...m].map(x => T[x]).find(Boolean), dag = m.includes('\u0670');
    const pv = out.length && VOWEL(out.at(-1)) ? out.at(-1) : '';
    const vowel = () => {
      if (dag) { if (pv0(out) === 'a') out.pop(); out.push('aː'); return; }
      if (v) { if (!(last && !full && out.length > 2)) out.push(v); else if (L[i].keep) out.push(v); }
      else if (t) { if (full || (t === 'a' && last && c !== 'ة')) out.push(t, 'n'); }
      else if (!m.includes('\u0652') && !last && !nextLong(L, i)) { if (needs(L, i)) sure = false; }
    };
    if (art === i) { if (i === 0) out.push('ʔ', 'a'); else if (!pv) out.push(L[i - 1].c === 'ب' ? 'i' : 'a');
      const n = L[i + 2]; if (L[i + 1].m.includes('\u0651')) { out.push('l', 'l'); const v = [...L[i + 1].m].map(x => V[x]).find(Boolean); if (v) out.push(v); i++; continue; } if (SUN.has(n.c)) { if (!n.m.includes('\u0651')) n.m += '\u0651'; } else out.push('l'); i++; continue; }
    if (c === 'آ') { out.push('ʔ', 'aː'); continue; }
    if (c === 'ا') {
      if (i === 0) { out.push('ʔ', v || 'i'); if (!v) sure = false; continue; }                  // hamzat al-wasl, read alone
      if (t || (last && prev && /\u064b/.test(prev.m))) continue;
      if (last && prev?.c === 'و' && (pv === 'uː' || pv === 'u' || prev.m === '' || prev.m === '\u0652')) continue;   // the silent alif of وا
      if (pv === 'a') out[out.length - 1] = 'aː'; else if (!isLong(pv || ' ')) { if (pv) continue; out.push('aː'); } continue;
    }
    if (c === 'ى') { if (shadda) { out.push('j', 'j'); vowel(); } else if (v && last) { out.push('j'); vowel(); } else if (pv === 'i') out[out.length - 1] = 'iː'; else if (pv === 'a') out[out.length - 1] = 'aː'; else if (!pv) out.push('aː'); continue; }
    if (c === 'ة') { if (!pv) out.push('a'); if (full && (v || t)) { out.push('t'); out.push(v || t); if (t) out.push('n'); } else if (!last) { out.push('t'); vowel(); } continue; }
    if ((c === 'و' || c === 'ي') && !shadda && !v && !t && !dag && i > 0) {
      const s = c === 'و' ? 'u' : 'i', own = prev.m.includes('\u0652') && (last || ('اىةوي'.includes(next.c) && !next.m.includes('\u0651')));      // after a written sukun it is a letter of its own: رَأْي, نَحْو
      const beforeAlif = next && (next.c === 'ا' || next.c === 'ة') && !(last || (i === L.length - 2 && c === 'و' && next.c === 'ا'));
      if (pv === s) { if (!beforeAlif) { out[out.length - 1] = LONG[s]; continue; } }
      else if (!pv && !beforeAlif && !m.includes('\u0652') && !own) { out.push(LONG[s]); if (m === '' && !/[\u064e-\u0651]/.test(prev.m)) sure = false; continue; }
      if (pv || beforeAlif || own) { out.push(s === 'u' ? 'w' : 'j'); if (beforeAlif && next.c === 'ا') continue; continue; }
    }
    if (c === 'ه' && last && !m && i > 1 && pv === '' && false) continue;
    const ph = C[c]; if (!ph) continue;
    out.push(ph); if (shadda) out.push(ph);
    vowel();
  }
  return { p: out, sure };
}
const pv0 = o => o.at(-1);
const nextLong = (L, i) => { const n = L[i + 1]; return n && ('اىة'.includes(n.c) || ('وي'.includes(n.c) && !/[\u064e\u064f\u0650\u0651]/.test(n.m) && !L[i + 2]?.c.match(/[اة]/))); };
const needs = (L, i) => !(L[i].c === 'ل' && i <= 2) && !/[\u064e-\u0652]/.test(L[i].m);
// ---- for people
const READ = { ʔ: 'ʾ', θ: 'th', dʒ: 'j', ħ: 'ḥ', x: 'kh', ð: 'dh', ʃ: 'sh', 'sˤ': 'ṣ', 'dˤ': 'ḍ', 'tˤ': 'ṭ', 'ðˤ': 'ẓ', 'zˤ': 'ẓ', ʕ: 'ʿ', ɣ: 'gh', j: 'y', ɡ: 'g', tʃ: 'ch', ʒ: 'zh', aː: 'ā', iː: 'ī', uː: 'ū', eː: 'ē', oː: 'ō', ə: 'e' };
export function syllables(p) {                     // every syllable starts with one consonant
  const s = []; let cur = [];
  for (let i = 0; i < p.length; i++) { if (!VOWEL(p[i]) && p[i + 1] && VOWEL(p[i + 1]) && cur.some(VOWEL)) { s.push(cur); cur = []; } cur.push(p[i]); }
  if (cur.length) s.push(cur); return s;
}
export function stress(syl) {                      // the usual rule: a very heavy last syllable, else a heavy one before it, else the third from the end
  const heavy = s => s.some(isLong) || !VOWEL(s.at(-1)), sup = s => (s.some(isLong) && !VOWEL(s.at(-1))) || (!VOWEL(s.at(-1)) && s.length > 3 && !VOWEL(s.at(-2)));
  const n = syl.length; if (n < 2) return 0; if (sup(syl[n - 1])) return n - 1; if (n === 2 || heavy(syl[n - 2])) return n - 2; return n - 3;
}
export function show(p) {
  const s = syllables(p), at = stress(s), latin = s.map(x => x.map(y => READ[y] || y).join(''));
  if (latin[0]?.startsWith('ʾ')) latin[0] = latin[0].slice(1);
  return { ipa: s.map((x, i) => (s.length > 1 && i === at ? 'ˈ' : i ? '.' : '') + x.join('')).join(''), latin: latin.join(''), parts: latin.map((x, i) => i === at && s.length > 1 ? x.toUpperCase() : x).join('-') };
}

// ---- spoken accents: what usually happens to a sound there. First choice first; the rest are heard too.
const D = { 'aj': 'eː', 'aw': 'oː' };
export const ACCENTS = {
  egypt: { ar: 'مصر (القاهرة)', en: 'Egypt (Cairo)', c: { q: ['ʔ', 'q'], dʒ: ['ɡ'], θ: ['t', 's'], ð: ['d', 'z'], 'ðˤ': ['dˤ', 'zˤ'] }, d: D },
  levant: { ar: 'الشام (المدن)', en: 'Levant (cities)', c: { q: ['ʔ', 'q', 'ɡ', 'k'], dʒ: ['ʒ', 'dʒ'], θ: ['t', 's'], ð: ['d', 'z'], 'ðˤ': ['dˤ', 'zˤ'] }, d: D, ta: 'e' },
  gulf: { ar: 'الخليج', en: 'Gulf', c: { q: ['ɡ', 'q', 'dʒ'], dʒ: ['dʒ', 'j'], k: ['k', 'tʃ'], 'dˤ': ['ðˤ'] }, d: D },
  iraq: { ar: 'العراق', en: 'Iraq', c: { q: ['ɡ', 'q'], k: ['k', 'tʃ'], 'dˤ': ['ðˤ'] }, d: D },
  hijaz: { ar: 'الحجاز', en: 'Hijaz', c: { q: ['ɡ', 'q'], θ: ['t', 's', 'θ'], ð: ['d', 'z', 'ð'], 'ðˤ': ['dˤ', 'zˤ', 'ðˤ'] }, d: D },
  yemen: { ar: 'اليمن (صنعاء)', en: 'Yemen (Sanaa)', c: { q: ['ɡ'], 'dˤ': ['ðˤ'] }, d: {} },
  sudan: { ar: 'السودان', en: 'Sudan', c: { q: ['ɡ', 'q'], θ: ['t', 's'], ð: ['d', 'z'], 'ðˤ': ['dˤ', 'zˤ'] }, d: D },
  libya: { ar: 'ليبيا', en: 'Libya', c: { q: ['ɡ', 'q'], dʒ: ['ʒ'], θ: ['t', 'θ'], ð: ['d', 'ð'], 'ðˤ': ['dˤ', 'ðˤ'] }, d: D },
  morocco: { ar: 'المغرب', en: 'Morocco', c: { q: ['q', 'ɡ'], dʒ: ['ʒ', 'ɡ'], θ: ['t'], ð: ['d'], 'ðˤ': ['dˤ'] }, d: { aj: 'iː', aw: 'uː' }, thin: 1 },
};
export function accent(p, id) {                    // the usual sound of a standard word in that accent
  const a = ACCENTS[id], out = [];
  for (let i = 0; i < p.length; i++) {
    const x = p[i], n = p[i + 1];
    if (x === 'a' && (n === 'j' || n === 'w') && !(p[i + 2] && (VOWEL(p[i + 2]) || p[i + 2] === n)) && a.d['a' + n]) { out.push(a.d['a' + n]); i++; continue; }
    if (x === 'a' && i === p.length - 1 && a.ta && i > 1 && !/[ħʕxɣqhrʔ]|ˤ/.test(p[i - 1])) { out.push(a.ta); continue; }
    if (a.thin && 'aiu'.includes(x)) { const open = !VOWEL(n || 'x') && p[i + 2] && VOWEL(p[i + 2]); if (open && i > 0) continue; out.push(i === p.length - 1 ? x : 'ə'); continue; }
    out.push(a.c[x]?.[0] || x);
  }
  return out;
}

// ---- how close two sounds are
const F = {};   // cost of hearing one consonant for another, 0..1
const near = (cost, ...groups) => { for (const g of groups) for (const a of g) for (const b of g) if (a !== b) F[a + '|' + b] = Math.min(F[a + '|' + b] ?? 1, cost); };
near(0.2, ['ðˤ', 'dˤ'], ['zˤ', 'ðˤ'], ['dʒ', 'ʒ'], ['dʒ', 'ɡ'], ['ʁ', 'ɣ'], ['χ', 'x'], ['b', 'p'], ['f', 'v']);
near(0.3, ['t', 'tˤ'], ['s', 'sˤ'], ['d', 'dˤ'], ['ð', 'ðˤ'], ['z', 'zˤ'], ['θ', 's'], ['θ', 't'], ['ð', 'z'], ['ð', 'd'], ['q', 'k'], ['q', 'ʔ'], ['q', 'ɡ'], ['tʃ', 'k'], ['tʃ', 'ʃ'], ['ħ', 'h'], ['ʕ', 'ʔ'], ['z', 'ðˤ'], ['dʒ', 'j']);
near(0.5, ['θ', 'd'], ['θ', 'ð'], ['θ', 'z'], ['ħ', 'x'], ['x', 'ɣ'], ['ɣ', 'ʕ'], ['ħ', 'ʕ'], ['h', 'ʔ'], ['m', 'n'], ['n', 'l'], ['l', 'r'], ['θ', 'f'], ['k', 'ɡ'], ['s', 'z'], ['s', 'ʃ'], ['ʃ', 'ʒ'], ['t', 'd'], ['tˤ', 'dˤ'], ['tˤ', 'd'], ['b', 'm'], ['b', 'f'], ['q', 'x'], ['q', 'ɣ'], ['ɡ', 'ɣ'], ['dʒ', 'ʃ'], ['ʒ', 'z'], ['w', 'b'], ['k', 'x'], ['sˤ', 'z']);
const base = v => ({ æ: 'a', ə: 'a', ɪ: 'i', e: 'i', ɛ: 'i', ʊ: 'u', o: 'u', ɔ: 'u' }[v[0]] || v[0]);
function sub(a, b) {
  if (a === b) return 0;
  const va = VOWEL(a), vb = VOWEL(b);
  if (va && vb) { const q = base(a) === base(b) ? 0 : (base(a) !== 'a' && base(b) !== 'a') ? 0.2 : 0.3; return q + (isLong(a) !== isLong(b) ? 0.2 : 0); }
  if (va !== vb) { const [v, c] = va ? [a, b] : [b, a]; return (c === 'w' && base(v) === 'u') || (c === 'j' && base(v) === 'i') ? 0.35 : 1.3; }
  return F[a + '|' + b] ?? 1;
}
const gap = (x, prev, next, free = 0.25) => VOWEL(x) ? (isLong(x) ? 0.55 : free) : (x === prev || x === next) ? 0.25 : x === 'ʔ' ? 0.35 : x === 'h' ? 0.6 : 0.9;
export function distance(a, b, stop = 9, free = 0.25) {   // free: cost of a short vowel that a was written without
  const n = b.length; let row = new Float32Array(n + 1), nx = new Float32Array(n + 1);
  for (let j = 1; j <= n; j++) row[j] = row[j - 1] + gap(b[j - 1], b[j - 2], b[j], free);
  for (let i = 1; i <= a.length; i++) {
    const ga = gap(a[i - 1], a[i - 2], a[i]); let best = nx[0] = row[0] + ga;
    for (let j = 1; j <= n; j++) { const v = Math.min(row[j - 1] + sub(a[i - 1], b[j - 1]), row[j] + ga, nx[j - 1] + gap(b[j - 1], b[j - 2], b[j], free)); nx[j] = v; if (v < best) best = v; }
    if (best > stop) return best; [row, nx] = [nx, row];
  }
  return row[n];
}
// 1 = the same sound, 0 = nothing alike
export const likeness = (a, b) => Math.max(0, 1 - distance(a, b) / Math.max(2, (a.filter(x => !VOWEL(x)).length + b.filter(x => !VOWEL(x)).length) / 2 + 0.4));

// ---- the form to search by: consonants only, sounds that are often mixed up written alike
const K = { ʔ: 'A', ʕ: 'A', h: 'H', ħ: 'H', x: 'X', χ: 'X', ɣ: 'X', ʁ: 'X', q: 'K', k: 'K', ɡ: 'G', dʒ: 'G', ʒ: 'G', t: 'T', tˤ: 'T', d: 'D', dˤ: 'D', ð: 'D', ðˤ: 'D', zˤ: 'D', z: 'Z', s: 'S', sˤ: 'S', θ: 'S', ʃ: 'C', tʃ: 'C', b: 'B', p: 'B', f: 'F', v: 'F', m: 'M', n: 'N', l: 'L', r: 'R', w: 'W', j: 'Y' };
export const key = p => { let o = ''; for (const x of p) { const k = K[x]; if (k && o.at(-1) !== k) o += k; } return o; };
export const fromIPA = s => s.normalize('NFC').replace(/t͡ʃ/g, 'tʃ').replace(/d͡ʒ/g, 'dʒ').replace(/[ˈˌ.\s‿()]/g, ' ').split(' ').flatMap(x => x.match(/(?:tʃ|dʒ|\S)(?:ˤ|ː|ʲ|ʷ|ˠ|̪|̯|̩|̞|̠|͡)*/g) || []);
