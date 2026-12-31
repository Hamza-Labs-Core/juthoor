// After a version is online: remembers which packs it reads, and deletes the packs that none of the last two sets names. So the store stays small, and going back to the text before still finds its text. usage: node build/store/keep.mjs [--only-this]
// --only-this: every older pack goes at once. For a book that has to be gone.
import fs from 'node:fs'; import { ask } from './ask.mjs';
const KEEP = process.argv.includes('--only-this') ? 1 : 2, { kinds } = JSON.parse(fs.readFileSync(new URL('../../worker/store.json', import.meta.url), 'utf8')), now = [...new Set(Object.values(kinds).flatMap(([, runs]) => runs.map(r => r[0])))].sort(); if (!now.length) throw Error('this version reads no packs');
for (const place of ['juthoor', 'juthoor-us']) {
  const B = `/r2/buckets/${place}/objects`;
  const had = await ask(`${B}/packs.json`, { raw: true }); if (!had.ok && had.status !== 404) throw Error(`the store does not answer (HTTP ${had.status})`); let sets = had.raw ? await had.raw.json() : []; const before = JSON.stringify(sets);
  sets = [now, ...sets.filter(s => s.join() !== now.join())].slice(0, KEEP); if (JSON.stringify(sets) !== before) { const a = await ask(`${B}/packs.json`, { method: 'PUT', body: JSON.stringify(sets), type: 'application/json' }); if (!a.ok) throw Error(`the list was not taken (HTTP ${a.status})`); }
  const good = new Set(sets.flat()), l = await ask(`${B}?per_page=1000&prefix=packs/`); if (!l.ok || l.info?.is_truncated) throw Error('the packs could not be listed'); if (!now.every(p => l.result.some(o => o.key === `packs/${p}.bin`))) throw Error('a pack of this version is missing. Nothing was deleted');
  let gone = 0; for (const o of l.result) if (!good.has(o.key.slice(6, -4))) { const a = await ask(`${B}/${o.key.split('/').map(encodeURIComponent).join('/')}`, { method: 'DELETE' }); if (a.ok) gone++; } console.log(`${now.length} packs in this version, ${sets.length} sets kept, ${gone} old packs deleted`);
}
