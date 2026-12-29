// Words of the books that the word list does not know. canon: one key for the ways a word is written and for the small words joined to its front.
export const SHARDS = 128;
export const canon = w => { let s = w.replace(/[\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي'); const cut = (re, min) => { const t = s.replace(re, ''); if (t !== s && t.length >= min) s = t; }; if (/^[وف](?:[بك]?ال|لل)/.test(s)) s = s.slice(1); else cut(/^[وف]/, 4); cut(/^(?:[بك]ال|ال)/, 3); if (/^لل/.test(s) && s.length > 4) s = s.slice(2); return s; };
export const shardOf = c => { let h = 0; for (const x of c) h = (h * 31 + x.codePointAt()) >>> 0; return h % SHARDS; };
// Does the word carry the root: its letters in their order, a weak one may change or fall away, a doubled one may be written once, and what is left over is only what Arabic adds
const WEAK = 'اويء', ADD = 'اويءتنسمهلبكفطد';
export function carries(root, c) {
  const R = [...root], L = [...c]; if (R.length < 3 || R.filter(x => !WEAK.includes(x) && L.includes(x)).length < 2) return false; let ok = false;
  const walk = (i, k, used, lost) => { if (ok) return; if (i === R.length) { const rest = L.filter((_, n) => !used.includes(n)); if (rest.every(x => ADD.includes(x)) && rest.length <= 5 && lost <= 1) ok = true; return; }
    const x = R[i] === 'ى' ? 'ي' : R[i], weak = WEAK.includes(x); for (let n = k; n < L.length; n++) if (L[n] === x || (weak && WEAK.includes(L[n]))) walk(i + 1, n + 1, [...used, n], lost); if (weak || (i && R[i] === R[i - 1])) walk(i + 1, k, used, lost + 1); };
  walk(0, 0, [], 0); return ok;
}
