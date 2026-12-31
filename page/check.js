// Is this a word? A graded answer for one Arabic word, with the nearest words when it looks mistaken.
// It checks words, never sentences: a real word in the wrong place passes.
// Runs in the page, in the Worker and in Node. It uses the site's own morph.js and a few small files it is given a way to load.
import { dediac } from './morph.js';
import { say, show } from './sound.js';
import { slip } from './lib/slips.js';

const MARKS = /[\u064b-\u0650\u0652]/, clean = w => w.normalize('NFC').replace(/[^\u0621-\u0652\u0670\u0671\u067e\u0686\u0698\u06a4\u06a8\u06af]/g, '').replace(/\u0640/g, '');
export const loose = s => dediac(s).replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي');

// Letters written for one another, and what the mistake costs (0 = no mistake). Sound first, then shape and keyboard.
const COST = {};
const pair = (c, s) => { for (const g of s.split(' ')) for (const a of g) for (const b of g) if (a !== b) COST[a + b] = Math.min(COST[a + b] ?? 9, c); };
pair(0.3, 'اأإآ ىي ةه ؤو ئي ضظ ؤئءأ'); pair(0.45, 'ذز ذظ ثس سص تط دض زظ ذد ثت حه قك غخ قغ عا عأ كگ جچ بپ فڤ'); pair(0.7, 'صث ظز بت تث جح حخ دذ رز سش صض طظ عغ فق نت بن بي يت ين نم ها ءع لا كل رو ةت وا يا جش شص دت طض ذر دن');

const likely = x => ({ word: x.word, likely: +Math.max(0, 1 - x.score / 1.6).toFixed(2) });
// what speech adds around a word: the present b-, the future 7a/ha/rayi7, the negative -sh, "to me/him" joined
const SPEECH_PRE = [['ب', ['EG', 'LEV']], ['ح', ['EG', 'LEV']], ['ه', ['EG']], ['ك', ['MA']]];
export const PLACES = { PS: ['فلسطين', 'Palestine'], SY: ['سوريا', 'Syria'], LEV: ['بلاد الشام', 'the Levant'], EG: ['مصر', 'Egypt'], AE: ['الإمارات', 'the Emirates'], GULF: ['الخليج', 'the Gulf'], SA: ['السعودية', 'Saudi Arabia'], IQ: ['العراق', 'Iraq'], YE: ['اليمن', 'Yemen'], OM: ['عُمان', 'Oman'], BH: ['البحرين', 'Bahrain'], TN: ['تونس', 'Tunisia'], MA: ['المغرب', 'Morocco'], LY: ['ليبيا', 'Libya'], DZ: ['الجزائر', 'Algeria'], SD: ['السودان', 'Sudan'], TD: ['تشاد', 'Chad'], BEDAWI: ['البادية', 'Bedouin'] };
const SK = { أ: 'ا', إ: 'ا', آ: 'ا', ٱ: 'ا', ى: 'ي', ة: 'ه', ؤ: 'و', ئ: 'ي', ء: '', گ: 'ك', ڨ: 'ق', ڤ: 'ف', چ: 'ج', ژ: 'ج', پ: 'ب' };
export const spokenKey = s => [...dediac(s)].map(c => c in SK ? SK[c] : c).join('').replace(/[^ا-ي]/g, '').replace(/(.)\1\1+/g, '$1');   // as key() in ammiya.mjs
const shelf = (a, w) => { let lo = 0, hi = a.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (a[mid] <= w) lo = mid; else hi = mid - 1; } return lo; };
const TO = /(ل(?:ي|ك|ه|ها|و|نا|كم|كو|هم|هن))$/;

const CUT = /ائ$/;                             // علمائ is only right with an ending after it (علمائهم)
export class Checker {
  // morph: the site's Morph. text(name) -> the text of a file in data/check
  constructor(morph, text) { this.m = morph; this.text = text; this.f = new Map(); this.memo = new Map(); }
  async init() {
    if (this.ix) return;
    const [ix, sp, qu] = await Promise.all([this.text('w/index.json'), this.text('p/index.json'), this.text('quran.txt')]);
    this.px = JSON.parse(sp);
    this.quran = new Set(qu.trim().split('\n')); this.ix = JSON.parse(ix);
  }
  async file(i, d = 'w') {
    const id = d + i; let p = this.f.get(id);
    if (!p) { p = this.text(`${d}/${String(i).padStart(3, '0')}.txt`).then(t => { const m = new Map(); for (const l of t.split('\n')) { const x = l.split('\t'); m.set(x[0], x); } return m; }); this.f.set(id, p); p.catch(() => this.f.delete(id)); }
    return p;
  }
  // {n: times, books, diac} when the 14 books use this exact spelling
  async inBooks(w) {
    const r = (await this.file(shelf(this.ix.from, w))).get(w); return r ? { n: +r[1], books: +r[2], diac: r[3] } : null;
  }

  // {places, word, hide} when speakers somewhere use it. Hamza forms, ة/ه and ى/ي count as the same letter
  async spoken(w) { const k = spokenKey(w); if (k.length < 2) return null; const r = (await this.file(shelf(this.px.from, k), 'p')).get(k); return r ? { places: r[1].split(','), word: r[2], ...(r[3] && { hide: true }) } : null; }

  // بيكتب، حيكتب، مبيكتبش، قلتلك: a known word with what speech puts around it
  async spokenPeeled(w) {
    const tries = [], neg = /^م?ا?.{3,}ش$/.test(w) ? [w.replace(/ش$/, ''), w.replace(/^ما?/, '').replace(/ش$/, '')] : [];
    for (const [x, sh] of [[w, 0], ...neg.map(x => [x, 1])]) {
      const m = x.match(TO), stems = m && x.length - m[1].length >= 3 ? [x, x.slice(0, -m[1].length)] : [x];
      if (sh) tries.push([x, ['EG', 'LEV', 'MA', 'LY'], 'v']);
      for (const y of stems) { if (y !== x) tries.push([y, ['EG', 'LEV', 'GULF', 'SA'], 'v']);
        for (const [p, at] of SPEECH_PRE) if (y.startsWith(p) && y.length > 3) { const r = y.slice(1); if (/^[يتن]/.test(r)) tries.push([r, at, 'i']); else if (/^[اأ]/.test(r)) tries.push(['أ' + r.slice(1), at, 'i']); else if (/[بهح]/.test(p)) tries.push(['أ' + r, at, 'i']); } }
    }
    for (const [x, places, t] of tries) {           // only onto a verb the lexicon knows well, in the present after b- and the like
      const l = (await this.m.raw(x)).filter(a => a.exact && a.pos === 'verb' && a.lp > -13.5 && (t !== 'i' || a.ft[0] === 'i') && !/CONJ|PART|PREP|CONNEC/.test(a.pre)).sort((a, b) => b.lp - a.lp);
      if (l[0]) return { word: x, places, how: 'pieces', base: l[0].diac }; const s = x.length > 3 && !/(.)\1\1/.test(x) && await this.spoken(x); if (s) return { word: x, places: s.places, how: 'pieces' };
    }
    return null;
  }

  // adjectives in -ي made freely from nouns (المهارية < مهارة), which no word list holds in full
  async nisba(w) {
    const m = w.match(/^((?:[وف]?(?:ال|بال|كال|لل|ب|ل|ك)?))(.{3,}?)(ي|ية|يا|يون|يين|يات|يتين|يتان)$/); if (!m) return null;
    for (const [pre, st] of [[m[1], m[2]], ['', m[1] + m[2]]]) for (const n of [st, st + 'ة', st + 'ا']) { const l = (await this.m.raw(n)).filter(a => a.exact && a.pos === 'noun' && a.lp > -13.5 && !a.pre && !/POSS/.test(a.suf)); if (l.length) return { from: l.sort((a, b) => b.lp - a.lp)[0], pre }; }
    return null;
  }

  // is this exact spelling a word at all, and how common. Used on every candidate, so it stays cheap.
  async weight(w) {
    const k = this.memo.get(w); if (k !== undefined) return k;
    const l = (await this.m.raw(w)).filter(a => a.exact), b = await this.inBooks(w), s = await this.spoken(w);
    let r = 0; if (l.length) { const lp = Math.max(...l.map(a => a.lp - (a.pos === 'noun_prop' ? 3 : 0) - (/INTERROG/.test(a.pre) ? 9 : 0) - (/MOOD:[EX]/.test(a.suf) ? 4 : 0) - (a.pre.match(/CONJ|PREP|CONNEC|RC_|EMPHATIC|JUS/g) || []).length)); r = Math.max(0.02, (lp + 18) / 14); }
    if (b && b.books > 1) r = Math.max(r, Math.min(1, Math.log10(b.n) / 4.2)); if (s && !s.hide && s.word === w) r = Math.max(r, 0.25);
    if (this.memo.size > 20000) this.memo.clear(); this.memo.set(w, r); return r;
  }

  // every spelling one likely slip away, with what the slip costs
  edits(w, c, wide) {
    const put = (x, cost) => { if (x !== w && x.length > 1 && !CUT.test(x) && !(c.get(x) <= cost)) c.set(x, cost); };
    const letters = 'ابتثجحخدذرزسشصضطظعغفقكلمنهويءأإئؤةىآ', ok = (ch, i, n) => (ch !== 'ة' && ch !== 'ى') || i === n - 1;
    const n = w.length; if (w[n - 1] === 'ا') put(w.slice(0, -1) + 'ى', 0.35); if (w[n - 1] === 'ى') put(w.slice(0, -1) + 'ا', 0.35);
    for (let i = 0; i < n; i++) {
      for (const ch of letters) { const k = COST[w[i] + ch]; if (k !== undefined && ok(ch, i, n)) put(w.slice(0, i) + ch + w.slice(i + 1), k); }
      if (i < n - 1 && w[i] !== w[i + 1]) put(w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2), 0.6);
      put(w.slice(0, i) + w.slice(i + 1), w[i] === w[i - 1] ? 0.35 : 'اوي'.includes(w[i]) ? 0.6 : 0.85);
    }
    // two loose spellings at once (اعطاؤة), then hamza with one more
    const seats = []; for (let i = 0; i < n; i++) for (const ch of 'أإآاىيةهؤئ') if (COST[w[i] + ch] === 0.3 && ok(ch, i, n)) seats.push([i, ch]);
    for (let a = 0; a < seats.length; a++) for (let b = a + 1; b < seats.length; b++) if (seats[a][0] !== seats[b][0]) { const x = [...w]; x[seats[a][0]] = seats[a][1]; x[seats[b][0]] = seats[b][1]; put(x.join(''), 0.5); }
    if (wide) {
      const seat = []; for (let i = 0; i < n; i++) for (const ch of 'أإآاىيةهؤئ') if (COST[w[i] + ch] === 0.3 && ok(ch, i, n)) seat.push(w.slice(0, i) + ch + w.slice(i + 1));
      for (const y of seat) for (let i = 0; i < n; i++) if (y[i] === w[i]) for (const ch of letters) { const k = COST[y[i] + ch]; if (k <= 0.45 && ok(ch, i, n)) put(y.slice(0, i) + ch + y.slice(i + 1), k + 0.25); }   // hamza left out and a letter misheard (الاصتاذ)
      for (let i = 0; i <= n; i++) for (const ch of letters) if (ok(ch, i, n + 1)) put(w.slice(0, i) + ch + w.slice(i), 'اوي'.includes(ch) ? 0.6 : ch === w[i] || ch === w[i - 1] ? 0.4 : 0.9);
      for (let i = 0; i < n; i++) for (const ch of letters) if (ok(ch, i, n)) put(w.slice(0, i) + ch + w.slice(i + 1), 1);
    }
  }

  // The same search against one list of common words, for the Worker's 10 ms: no files to open, a little less complete
  nearCommon(w, max = 5) {
    const k = x => { let r = this.top.get(x); if (r) return r; for (const p of ['وال', 'بال', 'لل', 'ال', 'و', 'ف', 'ب', 'ل']) if (x.startsWith(p) && x.length - p.length > 2 && (r = this.top.get(x.slice(p.length)))) return r * 0.9; return 0; };
    const c = new Map(); let out = []; const rank = () => { out = []; for (const [x, cost] of c) { const f = k(x); if (f) out.push({ word: x, cost, k: f, score: cost + 0.75 * (1 - f) }); } out.sort((a, b) => a.score - b.score || (a.word < b.word ? -1 : 1)); };
    this.edits(w, c, false); rank(); if (!(out[0]?.score < 0.95)) { this.edits(w, c, true); rank(); } return out.slice(0, max);
  }
  async near(w, max = 5, wide = true) {
    const c = new Map(); this.edits(w, c, false);
    const rank = async () => { const out = []; for (const [x, cost] of c) { const k = await this.weight(x); if (k) out.push({ word: x, cost, k, score: cost + 0.75 * (1 - k) }); } return out.sort((a, b) => a.score - b.score || (a.word < b.word ? -1 : 1)); };
    let out = await rank();
    if (wide && !(out[0]?.score < 0.95)) { this.edits(w, c, true);          // nothing close: a missing letter, any other letter
      out = await rank();
    }
    return out.slice(0, max);
  }

  // The answer. grade: books | form | spoken | name | borrowed | printed | spelling | unknown
  // verdict: 'word' it is one, 'spelling' a known word spelled loosely, 'mistake' probably a mistake, 'unknown' no way to tell
  // A word that the lists here lack is asked for in the table of printed spellings (worker/words.js), so that the page, /api/check and the MCP tool say the same: it is right, or a mistake, or not known.
  // judge(word) -> { answer, nearest }. It is one large file, so the page asks the Worker. When it can't be asked, nothing is called a mistake
  async check(input, o) {
    const out = await this.lists(input, o), said = out.grade === 'spoken', { made, seen, heads } = out; delete out.made; delete out.seen; delete out.heads; const word = !said && !made && out.verdict === 'word' && out.grade !== 'letter' && !out.quran, known = heads > 4 && !CUT.test(out.word); if (!this.judge || !(said || made || word || /^(mistake|unknown)$/.test(out.verdict))) return out; const j = await this.judge(out.word).catch(() => null);
    if (word && known) { if (j?.nearest?.[0] && (j.answer === 'mistake' || j.doubt)) out.likelier ||= j.nearest[0]; return out; }      // كزب is a word of five dictionaries, and yet far likelier كذب misspelled: both are said
    if (word && heads && j?.doubt && j.nearest[0]) { out.likelier = j.nearest[0]; return out; }
    if ((word || made) && j?.doubt && j.nearest[0]) { out.verdict = out.grade = 'unknown'; out.near = j.nearest.map(w => ({ word: w, likely: 0.5 })); delete out.readings; delete out.root; return out; }      // المبي
    if (said || word) { if (j?.answer === 'mistake' && j.nearest[0]) { out.verdict = out.grade = 'spelling'; out.write = j.nearest.slice(0, 1); delete out.readings; delete out.root; } else if (said && j?.nearest?.[0] && j.answer === 'right') out.formal = j.nearest[0]; return out; }      // a list of spoken words has مريظ too: the table knows that it is مريض misspelled. out.spoken still names the places, and out.formal the formal spelling of a word such as كداب
    if (made && j?.answer !== 'mistake') return out;      // a word that only other books have is one, unless a far more usual spelling lies next to it (تائفة, طائفة)
    if (j?.answer === 'right') { out.verdict = 'word'; out.grade = j.spoken ? 'spoken' : 'printed'; if (j.spoken) out.spoken ||= { places: [] }; delete out.near; delete out.write; }
    else if (j?.answer === 'mistake') { out.verdict = 'mistake'; const had = new Map((out.near || []).map(x => [x.word, x])); out.near = [...j.nearest.map(w => had.get(w) || { word: w, likely: 0.5 }), ...[...had.values()].filter(x => !j.nearest.includes(x.word))].slice(0, 5); out.write = j.nearest.slice(0, 1); if (!out.write.length) delete out.write; }
    else if (!seen) { out.verdict = 'unknown'; delete out.write; if (j?.nearest.length && !out.near?.length && o?.suggest !== 0) out.near = j.nearest.map(w => ({ word: w, likely: 0.5 })); }
    return out;
  }
  async lists(input, { suggest = 5 } = {}) {
    await this.init();
    const w0 = clean(input), w = dediac(w0).replace(/ٱ/g, 'ا'); if (!w) return { word: input, verdict: 'none' };
    if (w.length === 1) return { word: w, verdict: 'word', grade: 'letter' };
    const A = (await this.m.analyze(w0)).list, real = A.filter(a => a.x !== 'guess'), exact = real.filter(a => a.exact), its_ = this.first ? await this.first(w0).catch(() => null) : null, its = its_?.[0], listed = its?.in?.length && its.listed && dediac(its.diac).replace(/ٱ/g, 'ا') === w ? its : null, b = await this.inBooks(w), sp = await this.spoken(w);
    const out = { word: w, verdict: 'unknown', grade: 'unknown' };
    if (listed && dediac(listed.lex || '').replace(/ٱ/g, 'ا') === w) out.heads = listed.in.length;          // how many dictionaries explain this very word, not one it is made from
    if (b || listed) out.books = { times: b?.n || 0, books: Math.max(b?.books || 0, listed?.in.length || 0) };
    if (sp) out.spoken = { places: sp.places };
    const best = exact[0], common = exact.filter(a => a.pos !== 'noun_prop');
    // the readings in the order of the page, so that أنت is "you" here too; what only the word analysis has comes after them
    const inOrder = l => { const at = new Map(); (its_ || []).forEach((a, i) => { if (a.diac && !a.asRoot && a.x !== 'guess' && a.x !== 'near' && dediac(a.diac).replace(/ٱ/g, 'ا') === w && !at.has(a.diac)) at.set(a.diac, i); }); const mine = [...at].map(([, i]) => its_[i]).filter(a => a.gloss || a === its || a.listed); return mine.length ? [...mine, ...l.filter(a => !at.has(a.diac))] : l; };
    const readingsOf = l => { const seen = new Set(), o = []; for (const a of l) { const d = a.diac, u = sound(d); if (!seen.has(d) && (a.gloss || !o.some(x => x.latin === u.latin))) { seen.add(d); o.push({ word: d, root: a.root || null, type: a.pos, english: a.gloss?.split(';')[0] || '', ...u }); } } const few = o.slice(0, 4); if (o.length > 4) few.more = o.length - 4; return few; };      // more: how many readings are left out, for an answer that has to be short
    const alt = async () => { const o = new Map(); for (const a of real) if (!a.exact) { const x = dediac(a.diac); if (x !== w && !o.has(x)) o.set(x, a); } const l = []; for (const [x, a] of o) l.push({ word: x, k: await this.weight(x), diac: a.diac }); return l.sort((p, q) => q.k - p.k || (p.word < q.word ? -1 : 1)); };

    const usual = slip(w), known = out.heads > 4;   // the few everyday words people keep writing the same wrong way. One that the books explain, as نضر, is a word all the same, and the likelier one is named beside it
    if (usual && known) out.likelier = usual;
    else if (usual) { out.verdict = 'spelling'; out.grade = 'spelling'; out.write = [usual]; out.readings = readingsOf((await this.m.analyze(usual)).list.filter(a => a.exact)); out.root = out.readings[0]?.root ?? null; return out; }

    if (its?.slip) { out.verdict = out.grade = 'spelling'; out.slip = true; out.write = [its.full]; out.readings = readingsOf([its]); out.root = its.root || null; return out; }       // another word can be written so, but hardly ever is

    const odd = /[ةى][\u0621-\u064a]/.test(w) || /^ء/.test(w) || CUT.test(w);   // ة or ى inside a word, a word starting with a bare hamza, or one cut off before its ending
    if (exact.length && !(odd && !(b && b.books > 2))) {
      out.verdict = 'word'; out.root = (its_ ? its : best)?.root || null; out.readings = readingsOf(inOrder(listed ? [listed, ...exact] : exact));
      out.grade = listed || (b && b.books > 1) ? 'books' : !common.length ? 'name' : common.every(a => !a.root) && common.every(a => /^(noun|adj)/.test(a.pos)) ? 'borrowed' : 'form';
    } else if (listed && !odd) { out.verdict = 'word'; out.grade = 'books'; out.root = listed.root || null; out.readings = readingsOf([listed]); }                      // the list made from the books has a word that the analysis lacks
    else if (this.quran.has(w)) { out.verdict = 'word'; out.grade = 'books'; out.quran = true; if (real[0]) out.readings = readingsOf(real); }
    else {
      let al = odd ? [] : await alt(); let ns; const wt = b ? Math.min(1, Math.log10(b.n) / 4.2) : 0;
      if (sp && !odd && !(b && b.books > 2) && !(al[0]?.k >= 0.6)) { out.verdict = 'word'; out.grade = 'spoken'; if (al[0]?.k >= 0.3) out.write = [al[0].word]; al = []; }
      else if (al.length && al[0].k < 0.45 && suggest) {     // a rare respelling: is a commoner word one likely mistake away?
        const n = (this.top ? this.nearCommon(w, suggest) : await this.near(w, suggest, false)).filter(x => x.score < 0.9); if (n[0] && n[0].k > al[0].k + 0.3) { out.near = n.map(likely); out.verdict = 'mistake'; out.write = [n[0].word]; if (!(b && b.books > 2)) return out; delete out.near; delete out.write; out.verdict = 'unknown'; }
        if (al[0].k < 0.1) al = [];
      }
      const ab = al.length && b ? await this.inBooks(al[0].word) : null;
      if (al.length && al[0].k < 0.6 && suggest) {     // ظ for ض is as easy a slip as ه for ة: the commoner word first
        const n = (this.top ? this.nearCommon(w, suggest) : await this.near(w, suggest, false)).filter(x => x.cost <= 0.3 && x.k > al[0].k + 0.05 && !al.some(y => y.word === x.word));
        if (n.length) { out.verdict = 'mistake'; out.near = n.map(likely); out.write = [n[0].word, al[0].word]; return out; }
      }
      if (out.grade === 'spoken');
      else if (al.length && !(b && b.books > 2 && wt > al[0].k - 0.25 && !(ab && ab.n > 4 * b.n))) {
        out.verdict = 'spelling'; out.grade = 'spelling'; out.write = al.filter((x, i) => !i || x.k >= 0.2).slice(0, 3).map(x => x.word); out.readings = readingsOf(real.filter(a => dediac(a.diac) === al[0].word)); out.root = out.readings[0]?.root ?? null;
      } else if (b && b.books > 1) { out.verdict = 'word'; out.grade = 'books'; if (b.diac) out.readings = [{ word: b.diac, root: null, type: '', english: '', ...sound(b.diac) }]; }
      else if (!odd && (ns = await this.nisba(w))) { out.verdict = 'word'; out.grade = 'form'; out.from = ns.from.lex; out.root = ns.from.root || null; }
      else if (!odd) { const p = await this.spokenPeeled(w) || (/^(ال|وال|بال|عال|هال|و|ف)/.test(w) ? await this.joined(w) : null); if (p) { out.verdict = 'word'; out.grade = 'spoken'; out.spoken = { places: p.places, from: p.base || p.word }; } }
    }
    if (out.verdict === 'unknown') {
      if (b) out.note = 'one-book'; const g = A.find(a => a.x === 'guess'); if (g) out.maybe_root = g.root;
      if (suggest) { const near = this.top ? this.nearCommon(w, suggest) : await this.near(w, suggest); out.near = near.map(likely);
        if (odd || (near[0] && near[0].score < 0.98 && near[0].k >= 0.35 && !b)) out.verdict = 'mistake'; }
    }
    // A word that no dictionary here has, but other books or writings do (page/lib/placed.js), and a form of one, is a word. One that is only possible by rule stays unknown, and says so
    if (its && (out.verdict === 'unknown' || out.verdict === 'mistake')) { const l = its.more?.l, far = its.more?.far || 0, x = its.diac && dediac(its.diac).replace(/ٱ/g, 'ا') === w;
      if (its.hint) { out.verdict = 'mistake'; out.seen = 1; if (its.hint.kind === 'two') out.split = its.hint.words; else out.write = its.hint.words; }
      else if (x && far > 3) out.possible = its.more.of?.[0] || true;
      else if (x && (its.of || 'rufm'.includes(l || '-'))) { out.verdict = 'word'; out.grade = l === 'm' ? 'name' : 'form'; out.root = its.root || null; delete out.write; delete out.near; out.readings = readingsOf([its]); if (l === 'r' || l === 'u') out.made = 1; if (its.of) out.from = its.lex; } }
    // the root is the one that the word stands under in the list of words and roots, or each of them when the books give it two
    if (this.first && (out.verdict === 'word' || out.verdict === 'spelling')) { const a = its; if (a?.roots) { out.root = a.root; if (a.roots.length > 1) out.roots = a.roots.map(k => k.replace(/ء/g, 'أ')); const x = dediac(a.diac).replace(/ٱ/g, 'ا'); if (out.write && MARKS.test(w0) && x !== w && !out.write.includes(x)) { out.write = [x]; out.readings = readingsOf([a]); } } }
    if (MARKS.test(w0) && exact.length) {           // the vowels given fit no reading of these letters
      const fit = exact.some(a => fits(w0, a.diac)) || (b && b.diac && fits(w0, b.diac)) ;
      out.vowels = fit ? 'fit' : 'differ'; if (!fit) { const all = (await this.m.analyze(w)).list.filter(a => a.exact); out.write = [...new Set(all.map(a => a.diac))].slice(0, 4); out.readings = readingsOf(all); }
    }
    if (its?.full && out.verdict === 'word') { out.full = its.full; out.root = its.root || null; out.readings = [...readingsOf([its]), ...(out.readings || [])].slice(0, 4); }       // بن is the word ابن, written as it is between two names
    // a rare word one easy mistake away from a common one is worth a second look; it is still a word
    if (suggest && !this.top && out.verdict === 'word' && !out.quran) { const k = await this.weight(w); if (k < 0.3) { const n = (await this.near(w, 2, false)).filter(x => x.cost <= 0.45 && x.k > k + 0.35); if (n.length) out.rare_near = n.map(x => x.word); } }
    return out;
  }
  async joined(w) {                                 // و / ف / ال in front of a spoken word
    const m = w.match(/^([وف]?)(ال|بال|عال|هال)?(.{2,})$/); for (const x of [m[3], (m[2] || '') + m[3]]) if (x !== w) { const s = await this.spoken(x); if (s) return { word: x, places: s.places }; const p = await this.spokenPeeled(x); if (p) return p; } return null;
  }
}
const sound = d => { const s = say(d), v = show(s.p); return { ipa: v.ipa, latin: v.latin, syllables: v.parts, ...(!s.sure && { incomplete: true }) }; };
export { sound };

function fits(typed, diac) {                       // every vowel given agrees; the last letter's may be any case ending
  const sp = s => [...s.replace(/[إأآٱ]/g, 'ا').matchAll(/([\u0621-\u064a])([\u064b-\u0652\u0670]*)/g)].map(m => [m[1], [...m[2]].filter(c => c !== '\u0652' && c !== '\u0670').sort().join('')]);
  const a = sp(typed), b = sp(diac); if (a.length !== b.length) return false;
  return a.every(([l, v], i) => !v || i === a.length - 1 || v === b[i][1] || (l === 'ا') || (l === 'ل' && i < 3 && !b[i][1]) || v === b[i][1].replace('\u0651', '') || (i + 1 < a.length && 'اوىي'.includes(a[i + 1][0]) && !b[i][1]) || (i + 2 === a.length && a[i + 1][0] === 'ا'));
}
