// The site's own storage at Cloudflare: R2 for files, D1 for the record of what was sent. The sign-in is Wrangler's own (Cloudflare's command), and this asks Wrangler for it each time: no key of ours exists, and none is written down or printed.
// Wrangler's own `r2 object put` starts anew for each file, can't list what is there, and stops at 300 MB. So the questions go to the same address that Wrangler asks, with its sign-in.
import fs from 'node:fs'; import path from 'node:path'; import http from 'node:http'; import https from 'node:https'; import { spawnSync } from 'node:child_process'; import { fileURLToPath } from 'node:url';
export class Stop extends Error {} export const stop = s => { throw new Stop(s); };
const HERE = path.dirname(fileURLToPath(import.meta.url)), API = process.env.CLOUDFLARE_API || 'https://api.cloudflare.com/client/v4', SLOW = +(process.env.NAP ?? 1000), wait = ms => new Promise(r => setTimeout(r, ms * SLOW / 1000));
// Cloudflare answers 1,200 questions in five minutes for each person, and after that none for five minutes: this stays under it
const GAP = 290 * SLOW / 1000; let next = 0; const turn = async () => { const now = Date.now(), at = Math.max(now, next); next = at + GAP; if (at > now) await new Promise(r => setTimeout(r, at - now)); };

// ---- Wrangler: the one that came with `npm ci`, or else the one this computer has
const OURS = path.join(HERE, '..', 'node_modules', 'wrangler', 'bin', 'wrangler.js');
export function wrangler(args, show) {
  const env = { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true' }, o = { env, encoding: 'utf8', stdio: show ? 'inherit' : ['ignore', 'pipe', 'pipe'] }, mine = process.env.WRANGLER || (fs.existsSync(OURS) ? OURS : '');
  const r = mine ? spawnSync(process.execPath, [mine, ...args], o) : spawnSync('wrangler', args, { ...o, shell: process.platform === 'win32' });
  if (r.error?.code === 'ENOENT' || r.status === 127 || (process.platform === 'win32' && !mine && /not recognized|9009/.test(r.stderr + r.status))) stop('Wrangler, Cloudflare\'s own command, is not installed here. In the folder of Juthoor, run:  npm ci'); return r;
}
const NOT_IN = 'You are not signed in to Cloudflare on this computer. Run:  npx wrangler login';
let pass = null, until = 0;
function headers(again) {
  if (again || !pass || Date.now() > until) { const r = wrangler(['auth', 'token', '--json']); let a; try { a = JSON.parse(r.stdout.slice(r.stdout.indexOf('{'))); } catch { /* none */ } if (r.status || !a) stop(/reach|network|fetch failed/i.test(r.stderr || '') ? 'Cloudflare can\'t be reached. Is this computer online?' : NOT_IN); pass = a.token ? { authorization: 'Bearer ' + a.token } : a.key ? { 'x-auth-key': a.key, 'x-auth-email': a.email } : stop(NOT_IN); until = Date.now() + 20 * 60e3; }
  return pass;
}

// one question. A body is words, or a stretch of a file; an answer is words, or goes into a file. It waits for as long as something moves
function once(method, url, head, body, into) {
  return new Promise(ready => {
    let over = false; const end = o => { if (!over) { over = true; ready(o); } }, u = new URL(url), part = body?.file && body, text = body && !part ? JSON.stringify(body) : null;
    const q = (u.protocol === 'http:' ? http : https).request(u, { method, headers: { ...head, 'user-agent': 'juthoor-cli', ...(text !== null && { 'content-type': 'application/json', 'content-length': Buffer.byteLength(text) }), ...(part && { 'content-type': part.type, 'content-length': part.to - part.from }) } }, r => {
      if (into && r.statusCode === 200) { const w = fs.createWriteStream(into.file, { flags: into.flags }); r.on('error', () => w.destroy()); r.on('aborted', () => end({ status: 0, why: 'the connection broke' })); w.on('error', e => end({ status: 0, why: e.code, mine: true })); w.on('finish', () => end({ status: 200, ok: true })); return r.pipe(w); }
      const b = []; r.on('data', x => b.push(x)).on('error', () => end({ status: 0 })).on('end', () => { let o; try { o = JSON.parse(Buffer.concat(b).toString('utf8')); } catch { o = {}; } end({ status: r.statusCode, ok: r.statusCode < 300 && o.success !== false, result: o.result, info: o.result_info, after: +r.headers['retry-after'] || 0, codes: (o.errors || []).map(e => e.code), why: (o.errors || []).map(e => e.message).join('; ') }); });
    });
    q.setTimeout(120e3, () => q.destroy(new Error('nothing moved for two minutes'))); q.on('error', e => end({ status: 0, why: e.code || e.message, gone: /ENOTFOUND|EAI_AGAIN|ENETUNREACH/.test(e.code) }));
    if (!part) return q.end(text ?? undefined); const s = fs.createReadStream(part.file, { start: part.from, end: part.to - 1 }); s.on('error', e => { end({ status: 0, why: e.code, mine: true }); q.destroy(); }); s.pipe(q);
  });
}
export async function ask(where, { method = 'GET', body, into, tries = 7 } = {}) {
  for (let i = 1, again = false; ; i++) {
    await turn(); const r = await once(method, API + where, headers(again), body, into); again = false; if (r.ok || r.mine) return r;
    if (r.status === 401 && i === 1) { again = true; continue; } if (r.status === 401) stop(NOT_IN); const pause = r.status === 429 ? Math.max(r.after, 60) : 2 ** i;
    if (i < tries && (r.status === 0 || r.status === 429 || r.status >= 500)) { await wait(pause * 1000); continue; }
    if (r.status === 0) stop(r.gone ? 'Cloudflare can\'t be reached. Is this computer online? What was sent is kept: run the same command again' : `The connection to Cloudflare broke (${r.why}). What was sent is kept: run the same command again`); return r;
  }
}
const must = (r, what) => r.ok ? r.result : stop(r.status === 403 ? `This Cloudflare account may not do that (${what}). The owner of the account can give it the right` : `Cloudflare said no (${what}): ${r.why || 'HTTP ' + r.status}`);

// ---- who, and in which account: the one that has the site's storage
export const SITE = 'juthoor', DATA = 'juthoor-data'; let home = '';
export async function who() { const u = await ask('/user'); return u.ok && u.result?.email ? u.result.email : process.env.GITHUB_ACTOR ? `${process.env.GITHUB_ACTOR} on GitHub` : 'a key'; }
export async function enter() {
  if (home) return; const all = process.env.CLOUDFLARE_ACCOUNT_ID ? [{ id: process.env.CLOUDFLARE_ACCOUNT_ID }] : must(await ask('/accounts?per_page=50'), 'asking for the accounts');
  for (const a of all) { const r = await ask(`/accounts/${a.id}/r2/buckets/${SITE}`); if (r.ok) { home = `/accounts/${a.id}`; return; } }
  stop(`You are signed in to Cloudflare as ${await who()}, and this sign-in can't reach Juthoor's storage. Sign in with the account that owns it:  npx wrangler logout, and then  npx wrangler login`);
}
const bucketAt = b => `${home}/r2/buckets/${b}`, keyAt = (b, k) => `${bucketAt(b)}/objects/${k.split('/').map(encodeURIComponent).join('/')}`;
export async function bucket(b, make) {
  const r = await ask(bucketAt(b)); if (!r.ok) { if (r.status !== 404) must(r, 'opening the storage'); if (!make) return false; must(await ask(`${home}/r2/buckets`, { method: 'POST', body: { name: b, locationHint: 'eeur' } }), 'making the private place'); }
  const m = must(await ask(bucketAt(b) + '/domains/managed'), 'asking if it is private'), c = must(await ask(bucketAt(b) + '/domains/custom'), 'asking if it is private'); if (m?.enabled || c?.domains?.some(d => d.enabled !== false)) stop(`${b} has a public address: what is in it can be seen by anyone. Nothing was sent`); return true;
}
export async function list(b, prefix = '') { const m = new Map(); for (let cursor = ''; ;) { const r = await ask(`${bucketAt(b)}/objects?per_page=1000${prefix && `&prefix=${encodeURIComponent(prefix)}`}${cursor && `&cursor=${encodeURIComponent(cursor)}`}`); if (r.status === 404) return m; for (const o of must(r, 'listing what is there')) m.set(o.key, { size: +o.size, md5: (o.etag || '').replaceAll('"', ''), at: o.last_modified }); if (!r.info?.is_truncated || !r.info.cursor) return m; cursor = r.info.cursor; } }
export async function put(b, key, { file, from, to, type, md5 }) { for (let i = 1; ; i++) { const r = await ask(keyAt(b, key), { method: 'PUT', body: { file, from, to, type } }); if (r.mine) stop(`${file} can't be read any more`); const o = must(r, 'sending a file'); if ((o?.etag || '').replaceAll('"', '') === md5 && +o.size === to - from) return; if (i === 3) stop(`${file} did not arrive as it is here. Was it changed while it was sent? Run the same command again`); } }
export async function putText(b, key, s, tmp) { fs.writeFileSync(tmp, s); const { createHash } = await import('node:crypto'), t = Buffer.from(s); await put(b, key, { file: tmp, from: 0, to: t.length, type: 'application/json', md5: createHash('md5').update(t).digest('hex') }); }
export async function take(b, key, file, flags = 'w') { const r = await ask(keyAt(b, key), { into: { file, flags }, tries: flags === 'w' ? 7 : 1 }); if (r.mine) stop(`${file} can't be written (${r.why})`); return r.ok || (r.status === 404 ? false : must(r, 'taking a file')); }

// ---- the record: one row for each time a file was sent. Rows are only ever added. Its name begins with juthoor-, so the nightly copy takes it too
let base = ''; const sql = async (s, params = []) => must(await ask(`${home}/d1/database/${base}/query`, { method: 'POST', body: { sql: s, params } }), 'writing the record')[0].results;
export async function record(make) {
  if (base) return true; const find = async () => must(await ask(`${home}/d1/database?name=${DATA}&per_page=100`), 'opening the record').find(d => d.name === DATA); let d = await find(); if (!d && !make) return false;
  d ??= must(await ask(`${home}/d1/database`, { method: 'POST', body: { name: DATA, primary_location_hint: 'eeur' } }), 'making the record'); base = d.uuid; if (!make) return true;
  await sql('CREATE TABLE IF NOT EXISTS sent (n INTEGER PRIMARY KEY, at TEXT NOT NULL, who TEXT NOT NULL, act TEXT NOT NULL, bucket TEXT NOT NULL, key TEXT NOT NULL, kind TEXT NOT NULL, bytes INTEGER NOT NULL, md5 TEXT NOT NULL, sha256 TEXT NOT NULL, about TEXT NOT NULL)'); await sql('CREATE INDEX IF NOT EXISTS sent_key ON sent (bucket, key)'); return true;
}
// what the record says of the files that stand there now
export const written = async (b, prefix) => new Map((await sql('SELECT key, sha256 FROM sent WHERE bucket = ?1 AND substr(key, 1, length(?2)) = ?2 ORDER BY n', [b, prefix])).map(r => [r.key, r.sha256]));
export const write = rows => sql('INSERT INTO sent (at, who, act, bucket, key, kind, bytes, md5, sha256, about) SELECT j.value ->> 0, j.value ->> 1, j.value ->> 2, j.value ->> 3, j.value ->> 4, j.value ->> 5, j.value ->> 6, j.value ->> 7, j.value ->> 8, j.value ->> 9 FROM json_each(?) j', [JSON.stringify(rows)]);
export const sends = () => sql("SELECT substr(at, 1, 16) at, who, act, bucket, count(*) files, sum(bytes) bytes, group_concat(DISTINCT kind) kinds, min(key) first FROM sent GROUP BY at, who, act, bucket ORDER BY max(n) DESC LIMIT 30");
