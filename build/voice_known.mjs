// The words and syllables that may be given the site's voice: every word of the roots' lists, in the order they are worth making.
// usage: node build/voice_known.mjs PAGE FAMILY_DIR OUT_LIST       writes PAGE/data/voice/k-XX.bin (only fingerprints, no word) and OUT_LIST, one a line: w or s, a tab, the text. About 15 seconds
import fs from 'node:fs'; import path from 'node:path'; import { pathToFileURL } from 'node:url'; import { createHash } from 'node:crypto';
import { wordText, partText } from '../page/voice-text.js';
const [page, family, list] = process.argv.slice(2), at = f => pathToFileURL(path.resolve(page, f)), S = await import(at('sound.js')), { inArabic } = await import(at('lib/word.js'));
const words = new Map(), parts = new Map(); let left = 0;
for (const f of fs.readdirSync(family)) for (const l of Object.values(JSON.parse(fs.readFileSync(path.join(family, f), 'utf8')))) for (const [w, , , , common, , books = 0] of l) {
  const t = wordText(w); if (!t) { left++; continue; } let n = 0; for (let b = books; b; b >>>= 1) n += b & 1; words.set(t, Math.max(words.get(t) || 0, (common ? 100 : 0) + n));
}
for (const [w, n] of words) for (const s of inArabic(S, S.say(w).p, /ة$/.test(w)).syl) { const t = partText(s); if (t) parts.set(t, (parts.get(t) || 0) + 1 + n); }
// a syllable that hardly any word has is left without a sound
const order = m => [...m].sort((a, b) => b[1] - a[1]).map(x => x[0]), W = order(words), P = order(new Map([...parts].filter(x => x[1] > 5)));
const shelf = Array.from({ length: 256 }, () => new Set()); for (const t of [...W, ...P]) { const h = createHash('sha256').update(t).digest(); shelf[h[0]].add(h.subarray(1, 7).toString('hex')); }
const dir = path.join(page, 'data/voice'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
shelf.forEach((s, i) => fs.writeFileSync(path.join(dir, `k-${i.toString(16).padStart(2, '0')}.bin`), Buffer.from([...s].sort().join(''), 'hex')));
fs.mkdirSync(path.dirname(list), { recursive: true }); fs.writeFileSync(list, [...P.map(t => 's\t' + t), ...W.map(t => 'w\t' + t)].join('\n') + '\n');
const size = l => l.reduce((a, t) => a + [...t].length, 0); console.log(`${W.length} words (${size(W)} characters), ${P.length} syllables (${size(P)}), ${left} left out, ${fs.readdirSync(dir).reduce((a, f) => a + fs.statSync(path.join(dir, f)).size, 0)} bytes`);
