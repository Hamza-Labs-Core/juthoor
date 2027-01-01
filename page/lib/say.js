// How a word sounds, in Arabic letters: a formal word, the same word in another country's accent, and a sound as a source wrote it. No data files, so the Worker uses it too (worker/voice.js).
let sound; export const sounds = async () => sound ??= await import('../sound.js');
// A sound written in Arabic letters with its marks, one string a syllable. گ is the g of Cairo's ج and چ is ch, as is usual where Arabic has no letter for them.
const LET = { b: 'ب', t: 'ت', θ: 'ث', dʒ: 'ج', ʒ: 'ج', ħ: 'ح', x: 'خ', d: 'د', ð: 'ذ', r: 'ر', z: 'ز', s: 'س', ʃ: 'ش', 'sˤ': 'ص', 'dˤ': 'ض', 'tˤ': 'ط', 'ðˤ': 'ظ', 'zˤ': 'ظ', ʕ: 'ع', ɣ: 'غ', f: 'ف', q: 'ق', k: 'ك', l: 'ل', m: 'م', n: 'ن', h: 'ه', w: 'و', j: 'ي', ɡ: 'گ', tʃ: 'چ', p: 'پ', v: 'ڤ' };
const VOW = { a: '\u064e', i: '\u0650', u: '\u064f', e: '\u0650', o: '\u064f', ə: '', aː: '\u064eا', iː: '\u0650ي', uː: '\u064fو', eː: 'ي', oː: 'و' };
export function inArabic(S, p, round) {
  const syl = S.syllables(p), at = S.stress(syl), out = syl.map((s, k) => s.map((c, i) => { if (c in VOW) return s[i - 1] === 'ʔ' && c === 'aː' ? '' : VOW[c]; const v = s[i + 1]; if (c === 'ʔ') return v === 'aː' ? 'آ' : !k && !i ? ('ieə'.includes(v?.[0] || 'a') ? 'إ' : 'أ') : 'ء' + (v in VOW ? '' : '\u0652'); return (LET[c] || c) + (v in VOW ? '' : '\u0652'); }).join(''));
  const n = out.length - 1; out[n] = out[n].replace(/\u0652$/, '') + (round && /^[ae]$/.test(p.at(-1)) ? 'ه' : ''); return { syl: out, at };
}
const round = d => /ة[\u064b-\u0652]*$/.test(d);
// The hamza as the word writes it: رَأْي and not رَءْي, رِئَاسَة and not رِآسَة. The sound itself is asked for by its plain letters
function seated(diac, syl) {
  const own = diac.normalize('NFC').replace(/^[^ء-يٱ]+/, '').match(/^[اٱ]|[ءأإؤئآ]/g) || [], all = syl.join('').match(/[ءأإآ]/g) || []; if (own.length !== all.length) return syl;
  let n = 0; return syl.map((s, k) => s.replace(/[ءأإآ]/g, (h, i) => { const o = own[n++]; return !k && !i || /[اٱآ]/.test(o) ? h : h === 'آ' ? (o === 'أ' ? h : o + '\u064eا') : o; }));
}
const flat = x => x.syl.join('').replace(/([ء-ي])\u0652\1/g, '$1\u0651');
export async function said(diac) { const S = await sounds(), a = S.say(diac), v = S.show(a.p); const x = inArabic(S, a.p, round(diac)); const look = seated(diac, x.syl); return { ...x, flat: flat(x), look, line: flat({ syl: look }), ipa: v.ipa, latin: v.latin, sure: a.sure, p: a.p }; }
export async function accents(p, diac) { const S = await sounds(); return Object.entries(S.ACCENTS).map(([id, a]) => { const q = S.accent(p, id); return [a.ar, flat(inArabic(S, q, round(diac))), S.show(q).latin, id]; }); }

// A sound as a source wrote it (IPA of several schools), in the same Arabic letters. In brackets: a sound that changes from town to town.
const SAME = { ɐ: 'a', ɑ: 'a', æ: 'a', ʌ: 'a', ɛ: 'e', ɪ: 'i', ɨ: 'i', ʊ: 'u', ɔ: 'o', ɒ: 'o', ɘ: 'ə', ɜ: 'ə', ɾ: 'r', ɹ: 'r', ʤ: 'dʒ', ʧ: 'tʃ', g: 'ɡ', χ: 'x', ʁ: 'ɣ', ʝ: 'j', ɫ: 'l', ɲ: 'n', ŋ: 'n' }, KEPT = new Set(['sˤ', 'dˤ', 'tˤ', 'ðˤ', 'zˤ']);
const bareEnd = w => w.replace(/[\u064b-\u0652\u0670]/g, '').at(-1);
export async function heard(ipa, word) {
  const S = await sounds(), p = []; for (const x of S.fromIPA(ipa.normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC').replace(/ˑ/g, ''))) { let b = x.replace(/[ːʲʷˠ̪̯̩̞̠͡]/g, ''), long = x.includes('ː'); if (b.endsWith('ˤ') && !KEPT.has(b)) b = b.slice(0, -1); b = SAME[b] || b; if (!(b in LET) && !(b in VOW) && b !== 'ʔ') return null; if (b in VOW) p.push(long ? (b === 'ə' ? 'ə' : b + 'ː') : b); else { p.push(b); if (long) p.push(b); } }
  if (!p.length) return null; if (p[0] in VOW) p.unshift('ʔ'); const a = inArabic(S, p, /ة[\u064b-\u0652]*$/.test(word)); let t = flat(a); if (/^[^ء-ي]*[ء-ي]\u0652[ء-ي]/.test(t) || /[aiueoə]/.test(t)) t = t.replace(/[aiueoə]/g, ''); const end = bareEnd(word), v = p.at(-1)[0]; if (p.at(-1) === v && ((end === 'ا' || end === 'ى') && 'ae'.includes(v) || end === 'ي' && 'ie'.includes(v) || end === 'و' && 'uo'.includes(v))) t += end;   // a last vowel said short is still written as the word writes it
  return { t, latin: S.show(p).latin };
}
// Two spellings of one sound are one: the marks that a long vowel or a bare letter makes needless are left out of the comparison
export const alike = t => t.normalize('NFC').replace(/[\u064b\u0652\u0640]/g, '').replace(/ة$/, 'ه').replace(/\u064e(?=[اىه])/g, '').replace(/\u0650(?=ي)/g, '').replace(/\u064f(?=و)/g, '').replace(/[أإآٱ]/g, 'ا').replace(/[\u064e\u0650\u064f]+$/, '').replace(/ى$/, 'ا').replace(/^ا[\u064e\u0650\u064f]?/, 'ا').replace(/ُّ|ُّ/g, 'ُّ');
