// Which reading a search means, and where a word comes from when the books give it no line of its own.
const M = '\u064b-\u0652\u0670', bare = s => s.replace(/[\u064b-\u065f\u0670]/g, ''), plain = s => bare(s).replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي');
export const spell = s => [...s.matchAll(/([\u0621-\u064a])([\u064b-\u0652\u0670]*)/g)].map(m => [plain(m[1]), /\u0651/.test(m[2]), m[2].match(/[\u064e-\u0650\u0652]/)?.[0] || '', m[2] !== '']);
// Every mark that was written is in the other word too. A doubled letter counts, also at the end; the last vowel changes with the sentence and does not
export function fits(q, w) {
  const a = spell(q), b = spell(w); if (a.length !== b.length) return false; const full = a.filter(x => x[3]).length >= a.length * .5;
  return a.every(([c, d, v, any], i) => { const [e, f, u] = b[i], last = i === a.length - 1; return c === e && (!d || f || !i) && (d || !f || !i || a[i - 1][0] === 'ل' || !(last ? full : any)) && (last || !v || !u || v === u); });
}
// The first reading should be the word that was written. With marks: the readings that carry them all, and a word of the list before a word with something joined to it.
// Without: عدلي is the word عَدْلِيّ, which the list has, before "my عدل".
export function aim(q, list) {
  const l = order(q, list), a = l[0], root = l.at(-1); if (!root?.late || a === root) return l;                // the letters are a root of the books too: before a rare form of another word, after a common one
  return a.root && a.lp < -8.5 && a.pos !== 'noun_prop' && plain(a.lex || '') !== plain(q) ? [root, ...l.slice(0, -1)] : l;
}
function order(q, list) {
  q = q.normalize('NFC').replace(/[^\u0621-\u0652\u0670\u0671]/g, '');  if (list.length < 2 || list[0].asRoot) return list; const marked = new RegExp(`[${M}]`).test(q), n = plain(q).length, own = a => a.lex && plain(a.lex).length === n;
  const rank = a => marked ? (fits(q, a.diac) ? 0 : 2) + (own(a) && fits(q, a.lex) ? 0 : 1) : 0;
  if (marked) { const r = new Map(list.map(a => [a, rank(a)])), best = Math.min(...r.values()); return best > 1 ? list : [...list].sort((a, b) => r.get(a) - r.get(b)); }
  if (/ي$/.test(q) && !own(list[0]) && list[0].pos !== 'verb' && /[\u0650]ي$/.test(list[0].diac)) { const i = list.findIndex(a => own(a) && /ي\u0651/.test(a.lex) && plain(a.lex) === plain(q)); if (i > 0 && list[i].lp > list[0].lp - 4) return [list[i], ...list.filter((_, k) => k !== i)]; }
  // A word of the list as it stands comes before a longer reading of the same letters: لكن is the particle and not "they (f.) were for", درهم is the coin and not "turn them"
  const tool = a => /^(conj|part|prep|pron|interj|verb_pseudo|adv)/.test(a.pos), same = a => plain(a.lex || '') === plain(q), i = same(list[0]) ? (/^(بلى|إذن)$/.test(q) ? list.findIndex(a => same(a) && tool(a)) : -1) : list.findIndex(a => same(a) && (tool(a) || (!a.root && a.pos === 'noun' && list[0].pos === 'verb' && n > 3)));
  if (i > 0) return [list[i], ...list.filter((_, k) => k !== i)];
  // and before a rare form of another word, or a word with the أ of a question: ذرية is ذُرِّيَّة and not "atomic (f.)", اكل is أَكَلَ and not "is all"
  if (!same(list[0]) && list[0].root) { const f = list[0], ask = /^[اأ]/.test(q) && f.diac.startsWith('أَ') && plain(f.lex || '').length === n - 1 && plain(f.lex) === plain(q).slice(1), j = list.findIndex(a => a.root && same(a) && a.pos !== 'noun_prop' && (ask ? a.lp > -11 : f.lp < -10 && a.lp >= f.lp - 2)); if (j > 0) return [list[j], ...list.filter((_, k) => k !== j)]; }
  return list;
}
// The word that this one is made from, by the plain rules of the language and only when the root has that word: { how, from }
export function madeFrom(word, fam) {
  const w = word.normalize('NFC').replace(/[\u064b-\u0650]$/, ''), row = fam.find(f => f.word === word) || {}, F = row.form || '', S = bare(w), is = (x, y) => bare(x) === bare(y) && fits(x, y), other = f => f.word !== word, verb = k => fam.find(f => f.kind === 'v' && f.form === k), stem = s => plain(s).replace(/[ةه]$/, '').replace(/(اء|ا|ي)$/, ''), open = s => s.replace(/\u064e?\u0651?ة$/, m => m.includes('\u0651') ? '\u0651' : '').replace(/[\u064e-\u0650\u0652]$/, '');
  if (row.kind === 'v') { const b = F && F !== 'I' ? verb('I') : null; return b ? { how: 'فعل مزيد من', from: b.word } : null; }
  if (/\u0650ي\u0651$/.test(w)) { const b = open(w.slice(0, -3)), near = fam.filter(f => other(f) && f.kind !== 'v' && !/\u0650ي\u0651/.test(f.word)); const sure = near.find(f => is(open(f.word), b)), hit = sure || (plain(b).length > 2 ? near.find(f => stem(f.word) === stem(b) && (/[ةاىء]$/.test(bare(f.word)) || /و$/.test(plain(b)))) || near.find(f => plain(f.word).replace(/[ةه]$/, '') + 'و' === plain(b)) || near.find(f => plain(f.word) + 'ان' === plain(b) || plain(f.word) + 'اني' === plain(b)) : null); return hit ? { how: sure ? 'منسوب إلى' : 'لعله منسوب إلى', from: hit.word } : null; }
  if (/\u0650ي\u064e?\u0651\u064e?ة$/.test(w)) { const b = open(w), hit = fam.find(f => other(f) && is(f.word, b)); return hit ? { how: 'مأخوذ من', from: hit.word } : madeFrom2(b, fam, word); }
  if (/\u064eات$/.test(w)) { const b = w.replace(/\u064eات$/, ''), hit = fam.find(f => other(f) && f.kind !== 'v' && is(open(f.word), b)); if (hit) return { how: 'جمع', from: hit.word }; }
  if (/ة$/.test(w)) { const b = open(w), hit = fam.find(f => other(f) && f.kind !== 'v' && is(f.word, b)); if (hit) return { how: hit.kind === 'a' || /^م\u064f|^.\u064eا.\u0650/.test(b) ? 'مؤنث' : 'لعله من', from: hit.word }; }
  const v = F && verb(F); if (!v) return null;
  if (F === 'I') { if (/^.\u064eا.\u0650./.test(w) && S.length < 6) return { how: 'اسم فاعل من', from: v.word }; if (/^م\u064e.\u0652.\u064fو.$/.test(w)) return { how: 'اسم مفعول من', from: v.word }; return null; }
  if (/^م\u064f/.test(w)) { if (F === 'III' && /\u064e?ة$/.test(w)) return { how: 'مصدر', from: v.word }; const e = open(w).match(/([\u064e\u0650])\u0651?[^\u064b-\u0652]\u0651?$/) || open(w).match(/\u0651?([\u064e\u0650])[^\u064b-\u0652]\u0651?$/); return { how: e?.[1] === '\u0650' ? 'اسم فاعل من' : e?.[1] === '\u064e' && !/ا.$/.test(S) ? 'اسم مفعول من' : 'مشتق من', from: v.word }; }
  if (row.kind === 'n' && !/\u0650ي\u0651/.test(w) && ({ II: /^ت\u064e.\u0652.\u0650/, III: /^.\u0650.\u064eا./, IV: /^إ\u0650/, V: /^ت\u064e/, VI: /^ت\u064e/ }[F] || /^[اٱ]\u0650/).test(w)) return { how: 'مصدر', from: v.word };
  return null;
}
const madeFrom2 = (b, fam, word) => { const x = madeFrom(b, [...fam.filter(f => f.word !== word), { word: b, kind: 'a', form: '' }]); return x && { how: x.how, from: x.from }; };
