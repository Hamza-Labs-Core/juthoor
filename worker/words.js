// Is each of these words right, and if not, which right words are nearest? Words only: no meanings, no text of the books.
// Everything is in two tables that are read once (build/table.mjs makes the one of printed spellings, build/held.mjs the one of the dictionaries), so thousands of words cost a few milliseconds and open no file.
// A cell is 32 bits: 24 of the spelling's hash, 4 of how common it is, 4 of what is known of it. A spelling that is not in the table is taken for one fewer than once in a million times.
export const RIGHT = 1, SPOKEN = 2, NAME = 3, LOOSE = 4, SLIP = 5, SAID = 6, DOUBT = 7;      // from LOOSE on: seen, but a much commoner word is one slip away. SAID: only a spoken list writes it so (مريظ). DOUBT: a list or the lexicon has it, and it is still likelier a slip
const MARKS = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u0640]/g;
export const bare = s => s.normalize('NFC').replace(MARKS, '').replace(/ٱ/g, 'ا').replace(/ی/g, 'ي').replace(/ک/g, 'ك');
import { AB, RUNS } from './letters.js'; import { slip } from '../page/lib/slips.js';
let A = 0, F = 0;                              // the two parts of the last hash: where to look, and what to find there
export function hash(w) { let a = 0x811c9dc5, b = 0x9e3779b9; for (let i = 0; i < w.length; i++) { const c = w.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x85ebca6b); b ^= b >>> 13; } a ^= a >>> 15; a = Math.imul(a, 0x2c1b3c6d); a ^= a >>> 12; b = Math.imul(b ^ a, 0xc2b2ae35); b ^= b >>> 16; A = a >>> 0; F = (b >>> 8) || 1; }
export const parts = w => { hash(w); return [A, F]; };

const LETTERS = 'ابتثجحخدذرزسشصضطظعغفقكلمنهويءأإئؤةىآ', COST = new Map();
const pair = (c, s) => { for (const g of s.split(' ')) for (const a of g) for (const b of g) if (a !== b && !(COST.get(a + b) <= c)) COST.set(a + b, c); };
pair(0.3, 'اأإآ ىي ةه ؤو ئي ؤئءأ'); pair(0.4, 'ضظ'); pair(0.45, 'ذز ذظ ثس سص تط دض زظ ذد ثت حه قك غخ قغ عا عأ'); pair(0.7, 'صث ظز بت تث جح حخ دذ رز سش صض طظ عغ فق نت بن بي يت ين نم ها ءع لا كل رو ةت وا يا جش شص دت طض ذر دن');
const HEAR = new Map([...COST]); const heard = (c, s) => { for (const g of s.split(' ')) for (const a of g) for (const b of g) if (a !== b) HEAR.set(a + b, c); };
// What a slip costs, and how much a common word is worth. Tuned on half of the misheard words of 2,010 lessons and on names, and tested on the other half (docs/ACCURACY.md)
export const P = { often: 2.3, swap: 0.55, twice: 0.45, long: 0.5, edge: 0.65, extra: 1.05, short: 0.47, once: 0.5, lost: 0.75, other: 1.1, two: 0, ear: 0.75, enough: 1.4, throat: 0.7, near: 0.5, show: 0.8, seat: 0.2, sum: 1.2, far: 1.5 };
export let LIKE; { heard(P.throat, 'حع خه'); heard(P.near, 'رل بف'); LIKE = Object.fromEntries([...LETTERS].map(a => [a, [...LETTERS].filter(b => HEAR.has(a + b)).map(b => [b.charCodeAt(0), HEAR.get(a + b), COST.get(a + b) || 9])])); }
const SUB = 1, DEL = 2, INS = 3, SWAP = 4, BUF = new Uint16Array(32), HA = new Int32Array(24), HB = new Int32Array(24), TA = 0x629, MAQ = 0x649, CODES = [...LETTERS].map(c => c.charCodeAt(0)), VOWELS = [0x627, 0x648, 0x64a];
const RUN = Uint8Array.from(atob(RUNS), c => c.charCodeAt(0)), NL = AB.length, IX = new Uint8Array(0x700); [...AB].forEach((c, i) => { IX[c.charCodeAt(0)] = i; });
const run = (a, b, c) => { const t = (IX[a] * NL + IX[b]) * NL + IX[c]; return RUN[t >> 3] >> (t & 7) & 1; };
const PRE = ['وال', 'فال', 'بال', 'كال', 'لل', 'ال', 'و', 'ف', 'ب', 'ل', 'ك', 'س'], SUF = ['هما', 'كما', 'ها', 'هم', 'هن', 'كم', 'كن', 'نا', 'ني', 'ه', 'ك', 'ي'];

export class Words {
  // held: the table of what the dictionaries have (build/held.mjs), of the same make: 16 for a word that is only blamed, 1 for one that they have
  constructor(buffer, held) { this.t = new Int32Array(buffer); this.held = held ? new Words(held) : null; }
  cell(w) { hash(w); const t = this.t, n = t.length, f = F; for (let i = A % n; t[i]; i = i + 1 === n ? 0 : i + 1) if (t[i] >>> 8 === f) return t[i] & 255; return 0; }
  // the cell of a word whose letters are hashed as in hash(), but for the last steps
  at(a, b) { a ^= a >>> 15; a = Math.imul(a, 0x2c1b3c6d); a ^= a >>> 12; b = Math.imul(b ^ a, 0xc2b2ae35); b ^= b >>> 16; const t = this.t, n = t.length, f = (b >>> 8) || 1; let i = ((a >>> 1) % n) * 2 + (a & 1), c; if (i >= n) i -= n; while ((c = t[i])) { if (c >>> 8 === f) return c & 255; if (++i === n) i = 0; } return 0; }          // (a >>> 1) % n and so on: a % n in whole numbers, which is much faster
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
  // spoken forms that are made, not listed: the future هـ حـ غـ and the present بـ كـ تـ before a verb (هقول، هيعمل، بنقول، كيقول), and the ending ـش after it (ميعملش، يمكنش).
  // What follows is a verb only if the table has it with three of the four persons: يقول تقول نقول أقول
  verb(s, sure) {
    if (s.length < 2) return false; const at = x => { let n = 0, few = 0, said = false; for (const p of 'يتنأ') { const y = p === 'أ' && !this.k('أ' + x) ? 'ا' + x : p + x, k = this.k(y); if (k >= (sure ? 0.25 : 0.35)) n++; if (k >= 0.1) few++; if (k && this.kind(y) === SPOKEN) said = true; } return n >= 3 || (sure && said && few >= 3); };
    return at(s) || (s.length > 3 && /(وا|و|ي)$/.test(s) && at(s.replace(/(وا|و|ي)$/, '')));
  }
  spoken(w) {
    if (w.length < 4 || /[ةى]/.test(w)) return false; if (/^[وف]/.test(w) && w.length > 4 && this.spoken(w.slice(1))) return true; let x = w; const no = x.length > 4 && x.endsWith('ش');
    if (/^ات../.test(w) && this.k(w.slice(1)) >= 0.25) return true;          // the past with ات: اتكلمت، اتعمل
    const made = x => (/^[هحغبكت][يتن]/.test(x) && this.verb(x.slice(2), true)) || (/^[هحب]/.test(x) && this.verb(x.slice(/^.[اأ]/.test(x) ? 2 : 1)));
    if (made(x)) return true; if (!no) return false; x = x.slice(0, -1); const y = x.replace(/^ما?/, '');
    return (/^[يتنأ]/.test(y) && this.verb(y.slice(1), true)) || made(y) || (y !== x && y.length > 2 && this.k(y) >= 0.5) || made(x);
  }
  // [{word, k, sign}] the nearest right words: the likeliest slip and the commonest word first. Slips of the ear come first of all: letters that sound alike, a vowel drawn out or lost, and two of these together.
  // It works on letter codes and makes a string only for a word that the table has, since it tries one or two thousand spellings for one word
  near(w, max = 3) {
    const n = w.length; if (n > 18 || n < 2 || /(.)\1\1/.test(w)) return [];          // drawn out or run together: no word is one or two slips away
    const W = [], found = new Map(), one = [], ear = []; for (let i = 0; i < n; i++) W.push(w.charCodeAt(i));
    HA[0] = 0x811c9dc5; HB[0] = 0x9e3779b9; let clean = n; for (let i = 0; i < n; i++) { const c = W[i]; HA[i + 1] = Math.imul(HA[i] ^ c, 0x01000193); const y = Math.imul(HB[i] ^ c, 0x85ebca6b); HB[i + 1] = y ^ (y >>> 13); if (clean === n && (c === TA || c === MAQ)) clean = i; }
    // the word with the slip op (sub, del, ins, swap) of letter ch at p, and a second one after it. What stands before the first is hashed already
    const put = (cost, op, p, ch, op2, p2, ch2, sign, seat) => {
      let m = p, i = p; const o = BUF;
      if (op === SUB) { o[m++] = ch; i++; } else if (op === DEL) i++; else if (op === INS) o[m++] = ch; else { o[m++] = W[i + 1]; o[m++] = W[i]; i += 2; }
      if (op2) { while (i < p2) o[m++] = W[i++]; if (op2 === SUB) { o[m++] = ch2; i++; } else if (op2 === DEL) i++; else o[m++] = ch2; }
      while (i < n) o[m++] = W[i++]; if (m < 2 || (clean < p && (clean < p - 1 || m > p))) return;
      for (let j = p > 1 ? p - 2 : p - 1, e = p2 ? Math.min(m, p2 + 3) : Math.min(m, p + 3); j < e - 1; j++) if (!run(j < 0 ? 32 : j < p ? W[j] : o[j], j + 1 < p ? W[j + 1] : o[j + 1], j + 2 < m ? (j + 2 < p ? W[j + 2] : o[j + 2]) : 32)) return;
      let a = HA[p], b = HB[p]; for (let j = p; j < m; j++) { const c = o[j]; if ((c === TA || c === MAQ) && j < m - 1) return; a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ c, 0x85ebca6b); b ^= b >>> 13; }
      const c = this.at(a, b), kind = c & 15; if (!kind || kind >= LOOSE) return;
      const k = (1 + (c >> 4)) / 16, score = cost + P.often * (1 - k) - (seat ? P.seat : 0); let x = w.slice(0, p); for (let j = p; j < m; j++) x += String.fromCharCode(o[j]);
      if (x !== w && !/ائ$/.test(x) && !(found.get(x)?.score <= score)) found.set(x, { word: x, k, score, sign: sign || 9 });
    };
    for (let i = 0; i < n; i++) {
      const c = w[i], v = 'اوي'.includes(c);
      for (const [ch, cost, sign] of LIKE[c] || []) { const e = [SUB, i, ch, cost, sign]; one.push(e); if (cost <= P.ear) ear.push(e); }
      if (i < n - 1 && c !== w[i + 1]) one.push([SWAP, i, 0, P.swap]);
      const e = [DEL, i, 0, c === w[i - 1] ? P.twice : v ? (i && i < n - 1 ? P.long : P.edge) : P.extra]; one.push(e); if (e[3] <= P.ear) ear.push(e);
    }
    for (let i = 0; i <= n; i++) for (const ch of VOWELS) { const e = [INS, i, ch, i === n && ch === 0x627 && w[n - 1] === 'و' ? 0.3 : i && i < n ? P.short : P.edge];   /* قالو: the ا of "they" left out */ one.push(e); if (e[3] <= P.ear) ear.push(e); }
    for (const e of one) put(e[3], e[0], e[1], e[2], 0, 0, 0, e[4], e[3] === 0.3);
    if (w[n - 1] === 'ئ') put(0.3, SUB, n - 1, 0x64a, INS, n, 0x621, 0.3, true);          // الشئ, مجئ
    if (w[n - 1] === 'ا' && n > 3) put(0.3, SUB, n - 1, MAQ, 0, 0, 0, 0, true);          // مجرا, صلا
    const best = () => { let b = 9; for (const x of found.values()) if (x.score < b) b = x.score; return b; };
    if (best() > P.enough) {
      ear.sort((x, y) => x[1] - y[1]);
      for (let a = 0; a < ear.length; a++) { const e = ear[a]; for (let b = a + 1; b < ear.length; b++) { const f = ear[b], cost = e[3] + f[3]; if (e[1] !== f[1] && cost <= P.sum) put(cost + P.two, e[0], e[1], e[2], f[0], f[1], f[2], 9, e[3] === 0.3 && f[3] === 0.3); } }
    }
    if (best() > P.far)
      for (let i = 0; i <= n; i++) for (const ch of CODES) { put(ch === W[i] || ch === W[i - 1] ? P.once : P.lost, INS, i, ch, 0, 0, 0, 9, false); if (i < n) put(P.other, SUB, i, ch, 0, 0, 0, 9, false); }
    return [...found.values()].sort((a, b) => a.score - b.score || (a.word < b.word ? -1 : 1)).slice(0, max);
  }
  // a word of a spoken list, and the formal word that is one letter away as speech changes it, if a common one is: كداب, كذاب
  formal(w) {
    let best = 0, word; if (w.length > 3) for (let i = 0; i < w.length; i++) for (const ch of SAID_AS[w[i]] || '') { if (ch === 'ئ' && (!i || i === w.length - 1)) continue; if (ch === 'أ' && (i > 1 || (i && !/[يتنمو]/.test(w[0])))) continue; const x = w.slice(0, i) + ch + w.slice(i + 1), k = this.kind(x); if (k === RIGHT) { const f = this.k(x); if (f > best && f >= 0.5) { best = f; word = x; } } }
    return best ? { answer: 'right', spoken: true, nearest: [word] } : SPOKEN_ANSWER;
  }
  // Does a dictionary have it? One that stands anywhere in them, or is made of one of theirs with و ف ال ب ل ك س before it or a pronoun after it
  has(w) {
    const H = this.held; if (!H) return false; const at = x => { const c = H.cell(x); return !!c && !(c & 16); }; if (at(w)) return true;
    const pre = x => { for (const p of PRE) if (x.startsWith(p) && x.length - p.length > 2 && (p !== 'س' || /[يتنأ]/.test(x[1])) && at(x.slice(p.length))) return true; const m = /^[وف](?:[بلك]|[بك]ال|لل)/.exec(x)?.[0]; return !!m && x.length - m.length > 2 && !!at(x.slice(m.length)); };
    if (/[ةى][\u0621-\u064a]/.test(w)) return false; if (pre(w)) return true; if (/^[وفبك]?(ال|لل)/.test(w)) return false;          // no pronoun after ال
    for (const e of SUF) { const x = w.slice(0, -e.length); if (!w.endsWith(e) || x.length < 3) continue; if (at(x) || pre(x)) return true; const y = x.endsWith('ت') ? x.slice(0, -1) + 'ة' : x.endsWith('ا') ? x.slice(0, -1) + 'ى' : /[ئؤ]$/.test(x) ? x.slice(0, -1) + 'ء' : ''; if (y && (at(y) || pre(y))) return true; }
    return false;
  }
  // Right, a mistake, or not known. The rule (the owner's, 31 December 2026): what the dictionaries have is right, and is never judged by how common it is. A mistake is what a note calls one, and nobody has anywhere else.
  // All other words are looked up in the table of printed spellings: right, or not known. likelier: a right word that is far rarer than another one a slip away (كزب, كذب). slip: a word not known that looks like a slip of the first nearest one.
  // near: may it look for the nearest words? (the slow part). null: it would have to
  check(w, near = true) {
    const usual = slip(w), r = this.look(w, near && !usual); if (!usual) return r;          // the everyday slips (page/lib/slips.js) decide nothing: they only name the word that is likelier meant
    return r?.answer === 'right' ? { ...RIGHT_ANSWER, likelier: usual } : r?.answer === 'mistake' ? r : this.has(w) ? { ...RIGHT_ANSWER, likelier: usual } : { answer: 'not known', slip: true, nearest: [usual] };
  }
  look(w, near) {
    const c = this.cell(w), k = c & 15, cut = /ائ$/.test(w), noted = this.held && this.held.cell(w) & 16 && !(c >> 4) && !this.has(w);          // علمائ is only right with an ending after it (علمائهم), so it is never a word alone, and never offered
    if (noted) { if (!near) return null; return { answer: 'mistake', noted: true, nearest: this.near(w, 3).map(x => x.word) }; }
    if (k && k < LOOSE && !cut) return k === SPOKEN ? this.formal(w) : RIGHT_ANSWER;
    const marked = cut || k === LOOSE || k >= SAID; if (!marked && this.joined(w)) return RIGHT_ANSWER;
    const has = this.has(w); if (!marked && !has && this.spoken(w)) return SPOKEN_ANSWER;
    if (!near) return null;
    const o = this.near(w, 3), sign = !!((cut || k === LOOSE || k >= SAID) && o.length) || (o[0]?.sign <= 0.45 && o[0].k >= (k ? 0.65 : 0.5));
    if (has) return sign ? { ...HELD, likelier: o[0].word } : HELD;
    return { answer: 'not known', ...(sign && { slip: true }), ...(k === SAID && { spoken: true }), nearest: o.filter(x => x.score <= o[0].score + P.show).map(x => x.word) };
  }
}
const SAID_AS = { د: 'ذ', ت: 'ث', ط: 'ث', ز: 'ذظ', ض: 'ظ', ظ: 'ض', ي: 'ئ', ا: 'أ', و: 'ؤ', ى: 'ي' };
const RIGHT_ANSWER = { answer: 'right' }, HELD = { answer: 'right', held: true }, SPOKEN_ANSWER = { answer: 'right', spoken: true };
