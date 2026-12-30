// Asks Quran.com's API for the times of every verse, and says how many fit the words of the Quran text on the site. It keeps and prints no times and no addresses, only counts and the names of verses that differ.
// usage: QURAN_CLIENT_ID=... QURAN_CLIENT_SECRET=... node build/recitation_check.mjs QURAN_TEXT_DIR [reciter ...]      QURAN_TEXT_DIR: .data/relations/quran/text. About a minute for each reciter: 182 calls, three a second, as they allow 300 a minute
import fs from 'node:fs'; import path from 'node:path'; import { ask, addressOf } from '../worker/recite.js';
const top = path.join(import.meta.dirname, '..'), J = f => JSON.parse(fs.readFileSync(f, 'utf8')), all = J(top + '/texts/reciters.json'), [dir, ...names] = process.argv.slice(2), env = process.env, PACE = +(env.PACE ?? 330), wait = ms => new Promise(r => setTimeout(r, ms)); if (!env.QURAN_CLIENT_ID || !env.QURAN_CLIENT_SECRET) { console.error('QURAN_CLIENT_ID and QURAN_CLIENT_SECRET do not reach this repository. In the GitHub organization, open each secret and add this repository to its access list.'); process.exit(1); }
const WORDS = Array.from({ length: 114 }, (_, i) => J(`${dir}/${String(i + 1).padStart(3, '0')}.json`).map((t, a) => t.split(' ').length - (a === 0 && i !== 0 && i !== 8 ? 4 : 0))); let bad = 0;
for (const n of names.length ? names : [J(top + '/site.json').recitation.reciter]) {
  const who = all[n], odd = { 'no recording': [], 'no times': [], 'other word breaks': [], 'a word without a time': [] }; let fit = 0, got = new Set();
  for (let s = 1; s <= 114; s++) for (let page = 1; page; ) {
    let r; for (let k = 0; ; k++) { r = await ask(env, `/recitations/${who.id}/by_chapter/${s}?fields=segments&per_page=50&page=${page}`); if (r.ok) break; if (k > 2 || (r.status !== 429 && r.status < 500)) { console.error(`refused: ${r.status} at sura ${s}`); process.exit(1); } await r.body?.cancel(); await wait(r.status === 429 ? Math.max(120, +r.headers.get('retry-after') || 0) * 1000 * 2 ** k : 3000); }
    const { audio_files: l, pagination: p } = await r.json();
    for (const f of l) { const [x, a] = f.verse_key.split(':').map(Number), w = WORDS[x - 1]?.[a - 1], t = (f.segments || []).map(q => q.map(Number)), had = new Set(t.flatMap(([i, j]) => Array.from({ length: Math.max(0, j - i) }, (_, k) => i + k))), why = !addressOf(f.url) ? 'no recording' : !t.length ? 'no times' : Math.max(...had) + 1 !== w ? 'other word breaks' : had.size !== w ? 'a word without a time' : ''; got.add(f.verse_key); why ? odd[why].push(f.verse_key) : fit++; }
    page = p?.next_page; await wait(PACE);
  }
  console.log(`${n} (${who.id}): ${got.size} of 6236 verses came, ${fit} fit word for word`); for (const [k, l] of Object.entries(odd)) if (l.length) console.log(`  ${k}: ${l.length}  ${l.slice(0, 40).join(' ')}${l.length > 40 ? ' ...' : ''}`); if (got.size !== 6236 || odd['no recording'].length) bad++;
}
process.exit(bad ? 1 : 0);
