// Is each of these words right, and if not, which right words are nearest? Words only: no meanings, no text of the books.
// Everything is in one table that is read once (build/table.mjs makes it), so thousands of words cost a few milliseconds and open no file.
// A cell is 32 bits: 24 of the spelling's hash, 4 of how common it is, 4 of what is known of it. A spelling that is not in the table is taken for one fewer than once in a million times.
export const RIGHT = 1, SPOKEN = 2, NAME = 3, LOOSE = 4, SLIP = 5;      // the last two are in books, but a much commoner word is one slip away
const MARKS = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g;
export const bare = s => s.normalize('NFC').replace(MARKS, '').replace(/ٱ/g, 'ا').replace(/ی/g, 'ي').replace(/ک/g, 'ك');
let A = 0, F = 0;                              // the two parts of the last hash: where to look, and what to find there
export function hash(w) { let a = 0x811c9dc5, b = 0x9e3779b9; for (let i = 0; i < w.length; i++) { const c = w.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x85ebca6b); b ^= b >>> 13; } a ^= a >>> 15; a = Math.imul(a, 0x2c1b3c6d); a ^= a >>> 12; b = Math.imul(b ^ a, 0xc2b2ae35); b ^= b >>> 16; A = a >>> 0; F = (b >>> 8) || 1; }
export const parts = w => { hash(w); return [A, F]; };

const LETTERS = 'ابتثجحخدذرزسشصضطظعغفقكلمنهويءأإئؤةىآ', COST = new Map();
const pair = (c, s) => { for (const g of s.split(' ')) for (const a of g) for (const b of g) if (a !== b && !(COST.get(a + b) <= c)) COST.set(a + b, c); };
pair(0.3, 'اأإآ ىي ةه ؤو ئي ؤئءأ'); pair(0.4, 'ضظ'); pair(0.45, 'ذز ذظ ثس سص تط دض زظ ذد ثت حه قك غخ قغ عا عأ'); pair(0.7, 'صث ظز بت تث جح حخ دذ رز سش صض طظ عغ فق نت بن بي يت ين نم ها ءع لا كل رو ةت وا يا جش شص دت طض ذر دن');
const ALIKE = [...LETTERS].map(a => [a, [...LETTERS].filter(b => COST.has(a + b)).map(b => [b, COST.get(a + b)])]), LIKE = Object.fromEntries(ALIKE);
const PRE = ['وال', 'فال', 'بال', 'كال', 'لل', 'ال', 'و', 'ف', 'ب', 'ل', 'ك', 'س'], SUF = ['هما', 'كما', 'ها', 'هم', 'هن', 'كم', 'كن', 'نا', 'ني', 'ه', 'ك', 'ي'];

export class Words {
  constructor(buffer) { this.t = new Uint32Array(buffer); }
  cell(w) { hash(w); const t = this.t, n = t.length, f = F; for (let i = A % n; t[i]; i = i + 1 === n ? 0 : i + 1) if (t[i] >>> 8 === f) return t[i] & 255; return 0; }
  kind(w) { return this.cell(w) & 15; }
  // how common a right word is, 0 to 1
  k(w) { const c = this.cell(w), k = c & 15; return k && k < LOOSE ? (1 + (c >> 4)) / 16 : 0; }
  // a word that joins known pieces: a right word with و، ف، ب، ل، ك، س or ال before it, or a pronoun after it
  joined(w) {
    const good = x => x.length > 2 && this.k(x) >= 0.3; if (/[ةى][\u0621-\u064a]/.test(w)) return false;
    for (const s of ['', ...SUF]) { if (s && !w.endsWith(s)) continue; const x = s ? w.slice(0, -s.length) : w; if (x.length < 3) continue;
      const stems = s ? [x, ...(x.endsWith('ت') ? [x.slice(0, -1) + 'ة'] : []), ...(x.endsWith('ا') ? [x.slice(0, -1) + 'ى'] : []), ...(/[ئؤ]$/.test(x) ? [x.slice(0, -1) + 'ء'] : [])] : [x];
      for (const y of stems) { if (s && good(y)) return true; for (const p of PRE) if (y.startsWith(p) && !(s && /ل$/.test(p) && p !== 'ل') && good(y.slice(p.length))) return true; } }
    return false;
  }
  // [{word, cost, k}] the nearest right words, the likeliest slip and the commonest word first. wide: also a lost or a wrong letter
  near(w, max = 3, wide = true) {
    if (w.length > 18 || /(.)\1\1/.test(w)) return [];          // drawn out or run together: no word is one slip away
    const c = new Map(), n = w.length, ok = (ch, i, n) => (ch !== 'ة' && ch !== 'ى') || i === n - 1, put = (x, cost) => { const k = this.k(x); if (k && x !== w && x.length > 1 && !(c.get(x)?.cost <= cost)) c.set(x, { word: x, cost, k, score: cost + 0.75 * (1 - k) }); }, sub = (s, i, ch) => s.slice(0, i) + ch + s.slice(i + 1);
    const last = w[n - 1]; if (last === 'ا') put(sub(w, n - 1, 'ى'), 0.35); if (last === 'ى') put(sub(w, n - 1, 'ا'), 0.35);
    const seats = [];
    for (let i = 0; i < n; i++) {
      for (const [ch, k] of LIKE[w[i]] || []) if (ok(ch, i, n)) { put(sub(w, i, ch), k); if (k === 0.3) seats.push([i, ch]); }
      if (i < n - 1 && w[i] !== w[i + 1]) put(w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2), 0.6);
      put(w.slice(0, i) + w.slice(i + 1), w[i] === w[i - 1] ? 0.35 : 'اوي'.includes(w[i]) ? 0.6 : 0.85);
    }
    for (let a = 0; a < seats.length; a++) for (let b = a + 1; b < seats.length; b++) if (seats[a][0] !== seats[b][0]) put(sub(sub(w, seats[a][0], seats[a][1]), seats[b][0], seats[b][1]), 0.5);
    const rank = () => [...c.values()].sort((a, b) => a.score - b.score || (a.word < b.word ? -1 : 1));
    let o = rank(); if (!wide || o[0]?.score < 0.8) return o.slice(0, max);
    for (const [i, s] of seats) { const y = sub(w, i, s); for (let j = 0; j < n; j++) if (j !== i) for (const [ch, k] of LIKE[w[j]] || []) if (k <= 0.45 && ok(ch, j, n)) put(sub(y, j, ch), k + 0.25); }
    for (let i = 0; i <= n; i++) for (const ch of LETTERS) { if (ok(ch, i, n + 1)) put(w.slice(0, i) + ch + w.slice(i), 'اوي'.includes(ch) ? 0.6 : ch === w[i] || ch === w[i - 1] ? 0.4 : 0.9); if (i < n && ok(ch, i, n)) put(sub(w, i, ch), 1); }
    return rank().slice(0, max);
  }
  // right, or not and why: 'mistake' only with a real sign of one, else 'not known'. near: may it look for the nearest words? (the slow part)
  check(w, near = true) {
    if (FIXED[w]) return { answer: 'mistake', nearest: [FIXED[w]] };
    const k = this.kind(w); if (k && k < LOOSE) return RIGHT_ANSWER;
    if (k !== LOOSE && this.joined(w)) return RIGHT_ANSWER;
    if (!near) return null;
    const o = this.near(w, 3, k !== LOOSE), sign = (k === LOOSE && o.length) || /[ةى][\u0621-\u064a]/.test(w) || (o[0]?.cost <= 0.45 && o[0].k >= (k ? 0.65 : 0.5))   /* k: the books print it now and then */;
    return { answer: sign ? 'mistake' : 'not known', nearest: o.filter(x => x.score <= o[0].score + 0.4).map(x => x.word) };
  }
}
const RIGHT_ANSWER = { answer: 'right' };
// spellings that are always a slip
const FIXED = { "شئ":"شيء", "شيئ":"شيء", "هاذا":"هذا", "هاذه":"هذه", "هازا":"هذا", "هادا":"هذا", "ذالك":"ذلك", "زلك":"ذلك", "كذالك":"كذلك", "لاكن":"لكن", "لاكنه":"لكنه", "لاكنها":"لكنها", "ولاكن":"ولكن", "هاؤلاء":"هؤلاء", "هؤلائ":"هؤلاء", "اللذي":"الذي", "الاذي":"الذي", "اللتي":"التي", "الذيين":"الذين", "إلاه":"إله", "الرحمان":"الرحمن", "إنشاء الله":"إن شاء الله", "انشالله":"إن شاء الله", "إنشالله":"إن شاء الله", "انشاءالله":"إن شاء الله", "مسؤل":"مسؤول", "رؤف":"رؤوف", "أيظا":"أيضا", "أيظاً":"أيضاً", "ايظا":"أيضا", "ضهر":"ظهر", "نضر":"نظر" };
