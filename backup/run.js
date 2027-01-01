// The daily copy of the readers' reports (docs/BACKUP.md). It is the one thing in the site's databases that no file of ours could bring back.
// Everything stays inside the site's own Cloudflare account: the copy is made there, put back into a second database there, and compared. Nothing of a report is ever logged.
const PAGE = 500, DAY = 864e5, COLS = ['id', 'at', 'word', 'tab', 'kind', 'place', 'text', 'state', 'finding', 'changed'];
export const KEEP_DAYS = 35;      // how long a copy is kept (setup.mjs). A report leaves the database after 330 days (worker/reports.js), so with its last copy it is gone within twelve months, as the privacy policy promises
const all = (db, q, ...a) => db.prepare(q).bind(...a).all().then(r => r.results), line = r => JSON.stringify(COLS.map(c => r[c] ?? null));
const sum = async (was, text) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(was + text)))].map(b => b.toString(16).padStart(2, '0')).join('');
async function* pages(db) { for (let last = 0; ;) { const l = await all(db, 'SELECT * FROM reports WHERE id > ? ORDER BY id LIMIT ?', last, PAGE); if (!l.length) return; yield l.map(line); last = l.at(-1).id; } }
const digest = async gen => { let h = '', n = 0; for await (const l of gen) { h = await sum(h, l.join('\n')); n += l.length; } return { h, n }; };
// the lines of a copy, in the same pages
async function* lines(object) {
  let rest = '', l = []; const r = object.body.pipeThrough(new DecompressionStream('gzip')).pipeThrough(new TextDecoderStream()).getReader();
  for (;;) { const { done, value } = await r.read(); if (done) break; const p = (rest + value).split('\n'); rest = p.pop(); for (const x of p) { l.push(x); if (l.length === PAGE) { yield l; l = []; } } } if (rest) throw Error('the copy is cut off'); if (l.length) yield l;
}
// puts a copy into an empty database
export async function restore(object, db) {
  if ((await all(db, 'SELECT count(*) n FROM reports'))[0].n) throw Error('the database is not empty'); const put = db.prepare(`INSERT INTO reports (${COLS}) VALUES (${COLS.map(() => '?')})`);
  for await (const l of lines(object)) for (let i = 0; i < l.length; i += 50) await db.batch(l.slice(i, i + 50).map(x => put.bind(...JSON.parse(x))));
}
export async function run({ DB, SECOND, BACKUPS }, now = Date.now(), at = 'reports/') {
  const status = o => BACKUPS.put(at === 'reports/' ? 'status.json' : at + 'status.json', JSON.stringify({ at: new Date(now).toISOString(), ...o }));
  try {
    const before = (await BACKUPS.list({ prefix: at, limit: 1000 })).objects.map(o => o.key).filter(k => k.endsWith('.gz')).sort().at(-1), key = `${at}${new Date(now).toISOString().slice(0, 16).replace(':', '')}.ndjson.gz`;
    // 1. the copy
    const chunks = [], zip = new CompressionStream('gzip'), w = zip.writable.getWriter(), out = (async () => { for await (const c of zip.readable) chunks.push(c); })(), ids = new Set(); let h = '', n = 0;
    for await (const l of pages(DB)) { h = await sum(h, l.join('\n')); n += l.length; for (const x of l) ids.add(JSON.parse(x)[0]); await w.write(new TextEncoder().encode(l.join('\n') + '\n')); } await w.close(); await out;
    await BACKUPS.put(key, await new Blob(chunks).arrayBuffer(), { customMetadata: { rows: String(n), sum: h } });
    // 2. is it any good? It is put back into the second database, and every row read from there
    await SECOND.prepare('DELETE FROM reports').run(); await restore(await BACKUPS.get(key), SECOND); const back = await digest(pages(SECOND)); await SECOND.prepare('DELETE FROM reports').run(); if (back.n !== n || back.h !== h) throw Error('put back, it is not the same');
    // 3. reports that the copy before this one has, and the database no longer, though they are not old enough to go
    let gone = 0; if (before) for await (const l of lines(await BACKUPS.get(before))) for (const x of l) { const [id, when] = JSON.parse(x); if (!ids.has(id) && Date.parse(when) > now - 329 * DAY) gone++; }
    await status({ ok: true, rows: n, gone, key }); return { ok: true, rows: n, gone, key };
  } catch (e) { console.error('backup:', e.message); await status({ ok: false, why: String(e.message).slice(0, 100) }); return { ok: false, why: e.message }; }
}
export default { scheduled: (event, env, ctx) => ctx.waitUntil(run(env)), fetch: () => new Response('Not found\n', { status: 404 }) };
