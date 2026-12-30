// Quran.com counts the words of a few verses in another way than the text here: إِلْ يَاسِينَ is one word there and two here. The text on the page never changes. Only the numbers of letters of its words are asked for,
// and the times of its words are laid over ours by them: a word of theirs may light two of ours, and two of theirs may light one of ours.
export const count = t => (t.normalize('NFC').match(/[\u0621-\u063a\u0641-\u064a\u0671]/g) || []).length;
const edges = l => { let n = 0; return l.map(x => [n, n += x]); };
// times: [first word, the word after the last, start, end] in their words. theirs, ours: how many letters each word has. Null when the letters don't add up, and then no word is lit
export function lay(times, theirs, ours) {
  if (!Array.isArray(theirs)) return null;   const a = edges(theirs), b = edges(ours); if (!a.length || !b.length || a.at(-1)[1] !== b.at(-1)[1] || ours.includes(0) || theirs.includes(0)) return null; const out = [];
  for (const [i, j, from, to] of times) { const s = a[i]?.[0], e = a[j - 1]?.[1]; if (s === undefined || e === undefined || e <= s) return null; const l = b.flatMap(([x, y], k) => (x < e && y > s ? [k] : [])); out.push([l[0], l.at(-1) + 1, from, to]); } return out;
}
