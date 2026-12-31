// A database of the site's Cloudflare account (D1), beside a SQLite file: is every table the same, and running SQL files on it. For load.mjs and refresh.mjs. It prints no word, no id and no key
import fs from 'node:fs'; import { createHash } from 'node:crypto'; import { DatabaseSync } from 'node:sqlite'; import { ask } from './ask.mjs';
const wait = ms => new Promise(r => setTimeout(r, ms)), must = (a, what) => { if (!a.ok) throw Error(`${what} failed (HTTP ${a.status}: ${a.why})`); return a.result; };
export const things = file => { const db = new DatabaseSync(file, { readOnly: true }), l = db.prepare("select type,name,sql from sqlite_master where sql is not null and name not like 'sqlite_%'").all(); return { db, tables: l.filter(t => t.type === 'table'), indexes: l.filter(t => t.type === 'index') }; };
// what a table holds, in whole numbers that change when a row does, or when a row has another place
const sums = (db, t) => { const c = db.prepare(`pragma table_info(${t})`).all().map(c => c.name); return `select count(*) n, total((rowid*(1+abs(coalesce(${c[0]},0))%1009))%100003) places, ${c.map((c, i) => `total(case when typeof(${c})='text' then length(${c})*7+unicode(${c})+unicode(substr(${c},-1)) else ${c} end) c${i}`).join(', ')} from ${t}`; };
export async function open(name, make) {
  let l = must(await ask(`/d1/database?name=${name}&per_page=100`), 'looking for the database').find(d => d.name === name); if (!l && !make) return null; l ??= must(await ask('/d1/database', { method: 'POST', body: { name, primary_location_hint: 'eeur' } }), 'making the database');
  const at = `/d1/database/${l.uuid}`, sql = async s => must(await ask(at + '/query', { method: 'POST', body: { sql: s } }), 'asking the database')[0].results;
  return {
    names: async () => (await sql("select name from sqlite_master where type='table' and name not like 'sqlite_%' and name not like '\\_cf%' escape '\\'")).map(r => r.name),
    // how many rows there are, when every table is the same as in the file, and 0 when one is not
    async equal(file) { const { db, tables } = things(file); let n = 0; const had = await this.names(); if (!tables.every(t => had.includes(t.name))) return 0; for (const t of tables) { const q = sums(db, t.name), mine = db.prepare(q).get(), r = (await sql(q))[0]; for (const [k, v] of Object.entries(mine)) if (Math.abs(r[k] - v) > Math.max(.5, Math.abs(v) * 1e-15)) return 0; n += mine.n; } return n; },
    // each file goes in whole or not at all
    async run(files) { for (const f of files) {
      const b = fs.readFileSync(f), etag = createHash('md5').update(b).digest('hex'), start = must(await ask(at + '/import', { method: 'POST', body: { action: 'init', etag } }), 'starting a part');
      if (start.upload_url) { const r = await fetch(start.upload_url, { method: 'PUT', body: b }); if (!r.ok) throw Error('a part was not taken: HTTP ' + r.status); }
      let s = start.upload_url ? must(await ask(at + '/import', { method: 'POST', body: { action: 'ingest', etag, filename: start.filename } }), 'reading a part') : start; while (s.status !== 'complete') { if (s.status === 'error' || s.error) throw Error('a part failed: ' + String(s.error).slice(0, 80)); await wait(1500); const a = await ask(at + '/import', { method: 'POST', body: { action: 'poll', current_bookmark: s.at_bookmark } }); if (!a.ok) { if (/not currently importing/i.test(a.why)) break; must(a, 'waiting for a part'); } s = a.result; }
    } },
  };
}
