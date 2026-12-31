// Puts files into the site's private store (R2), and says so only once each is there whole. usage: node build/store/send.mjs FILE=KEY ...  or  node build/store/send.mjs --packs DIR
// What readers wait for (packs/ and words/) goes to both copies, in Europe and in North America, and the rest to the first alone.
// Names and sizes are not secret, but the logs are public, so it prints only how many. What is there already is not sent again: writing is the part of R2 that costs.
import fs from 'node:fs'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { ask } from './ask.mjs';
const PLACES = [['juthoor', 'eeur'], ['juthoor-us', 'enam']]; const args = process.argv.slice(2), md5 = b => createHash('md5').update(b).digest('hex'), at = (BUCKET, k) => `/r2/buckets/${BUCKET}/objects/${k.split('/').map(encodeURIComponent).join('/')}`, wait = ms => new Promise(r => setTimeout(r, ms));
const jobs = args[0] === '--packs' ? fs.readdirSync(path.join(args[1], 'packs')).map(f => [path.join(args[1], 'packs', f), 'packs/' + f]) : args.map(a => { const i = a.lastIndexOf('='); return [a.slice(0, i), a.slice(i + 1)]; });
for (const [BUCKET, NEAR] of PLACES) {
  const has = await ask(`/r2/buckets/${BUCKET}`);
  if (!has.ok) { if (has.status !== 404) throw Error(`the store does not answer (HTTP ${has.status}: ${has.why})`); const made = await ask('/r2/buckets', { method: 'POST', body: { name: BUCKET, locationHint: NEAR } }); if (!made.ok) throw Error(`the store could not be made (HTTP ${made.status}: ${made.why})`); console.log('The store was made. It is private: it has no public address.'); }
  { const d = await ask(`/r2/buckets/${BUCKET}/domains/managed`); if (d.ok && d.result?.enabled) throw Error('the store has a public address. It must have none'); const c = await ask(`/r2/buckets/${BUCKET}/domains/custom`); if (c.ok && c.result?.domains?.length) throw Error('the store has a public domain. It must have none'); }
  const there = new Map(); for (let cursor = ''; ;) { const l = await ask(`/r2/buckets/${BUCKET}/objects?per_page=1000${cursor && `&cursor=${encodeURIComponent(cursor)}`}`); if (!l.ok) throw Error(`the list failed (HTTP ${l.status}: ${l.why})`); for (const o of l.result) there.set(o.key, o); if (!l.info?.is_truncated) break; cursor = l.info.cursor; }
  let sent = 0, kept = 0; for (const [file, key] of jobs.filter(([, k]) => BUCKET === 'juthoor' || /^(packs|words)\//.test(k))) {
    const b = fs.readFileSync(file), sum = md5(b), same = o => o && +o.size === b.length && o.etag?.replaceAll('"', '') === sum; if (same(there.get(key))) { kept++; continue; }
    for (let i = 1; ; i++) { const a = await ask(at(BUCKET, key), { method: 'PUT', body: b, type: 'application/octet-stream' }); if (a.ok && same(a.result)) break; if (i === 4) throw Error(`a file was not taken (HTTP ${a.status}: ${a.why || 'it is not the same there'})`); await wait(i * 3000); } sent++;
  }
  if (sent + kept) console.log(`${NEAR}: ${sent} sent, ${kept} there already`);
}
