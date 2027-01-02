// Before the packs of a new version are sent: would all files of the site together pass what was agreed to, two GB, about four cents a month? While a version is published its packs and those of the last two are there at once, so that is when they take the most room. usage: node build/store/room.mjs OUT        OUT as build/store/pack.py wrote it
// The pictures of the manuscripts (juthoor-data, manuscripts/) were agreed to apart from that, all of them, at about 60 cents a month (docs/MANUSCRIPTS.md). They are counted apart, and no version brings any
// It only looks. When there is no room it stops, and nothing is sent or published. A version that brings nothing new is never stopped
import fs from 'node:fs'; import path from 'node:path'; import { ask } from './ask.mjs';
const MOST = 2e9, dir = path.join(process.argv[2], 'packs'), mb = n => `${Math.round(n / 1e6)} MB`; let now = 0, more = 0, pages = 0;
for (const b of ['juthoor', 'juthoor-us', 'juthoor-backups', 'juthoor-data']) {
  const has = new Set(); for (let cursor = ''; ;) { const l = await ask(`/r2/buckets/${b}/objects?per_page=1000${cursor && `&cursor=${encodeURIComponent(cursor)}`}`); if (l.status === 404) break; if (!l.ok) throw Error(`the store does not answer (HTTP ${l.status}: ${l.why})`); for (const o of l.result) { if (b === 'juthoor-data' && o.key.startsWith('manuscripts/')) pages += +o.size; else now += +o.size; has.add(o.key); } if (!l.info?.is_truncated) break; cursor = l.info.cursor; }
  if (/^juthoor(-us)?$/.test(b)) for (const f of fs.readdirSync(dir)) if (!has.has('packs/' + f)) more += fs.statSync(path.join(dir, f)).size;
}
console.log(`all files together: ${mb(now)}, and ${mb(more)} more with this version${pages ? `. Apart from them, the pictures of the manuscripts: ${mb(pages)}` : ''}`); if (more && now + more > MOST) throw Error(`that is ${mb(now + more)}, more than the two GB that was agreed to. Nothing was sent`);
