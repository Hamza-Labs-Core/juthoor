// A copy of each of the site's databases as it stands, every night (docs/BACKUP.md). It asks Cloudflare which databases there are and what is in them, so a new table or a new database is copied without a word here.
// Each copy is taken back out of the store, made into a database on this machine, and compared with the live one, every table. One that holds the same as the last copy is not kept twice. The log is public: it prints how many, never what. usage: node backup/databases.mjs
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { execFileSync } from 'node:child_process'; import { pipeline } from 'node:stream/promises'; import { DatabaseSync } from 'node:sqlite'; import { ask } from '../build/store/ask.mjs'; import { open } from '../build/store/d1.mjs'; import { keepers } from './keep.mjs';
const OTHER = ['juthoor-reports', 'juthoor-restore-test'];      // the readers' reports have a copy of their own, which goes after 35 days (run.js). The other is where that one is tried
const B = '/r2/buckets/juthoor-backups/objects', must = (a, what) => { if (!a.ok) throw Error(`${what}: HTTP ${a.status} ${a.why}`); return a; }, put = async (k, b) => must(await ask(`${B}/${k}`, { method: 'PUT', body: b, type: 'application/octet-stream' }), 'keeping a file'), sha = async f => { const h = createHash('sha256'); await pipeline(fs.createReadStream(f), h); return h.digest('hex'); };
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'copy-')), at = f => path.join(tmp, f), time = new Date().toISOString(), run = (c, ...a) => { try { execFileSync(c, a, { stdio: ['ignore', 'ignore', 'pipe'] }); } catch (e) { throw Error(`${c} stopped: ${String(e.stderr || e.message).trim().split('\n').at(-1).replace(/[^ -~]+/g, '…').slice(0, 120)}`); } };
const got = await ask(`${B}/databases.json`, { raw: true }); if (!got.ok && got.status !== 404) must(got, 'reading the list of copies'); const list = got.raw ? await got.raw.json() : {}, save = () => put('databases.json', JSON.stringify(list));
// makes a database of a copy, and looks whether it is whole
const LOAD = `import sqlite3,sys
c=sqlite3.connect(sys.argv[2],isolation_level=None); c.executescript("pragma journal_mode=off; pragma synchronous=0; begin"); s=""
for l in open(sys.argv[1],encoding="utf-8",newline="\\n"):
    s+=l
    if l.endswith(";\\n") and sqlite3.complete_statement(s): c.execute(s); s=""
if s.strip(): c.execute(s)
c.execute("commit")
assert c.execute("pragma integrity_check").fetchall()==[("ok",)], "a broken copy"
assert not c.execute("pragma foreign_key_check").fetchone(), "a link to a row that is not there"`;
async function same(d, key, want) {
  const r = must(await ask(`${B}/${key}`, { raw: true }), 'taking the copy back'); for (const f of ['back.sql.xz', 'back.sql', 'back.db']) fs.rmSync(at(f), { force: true }); await pipeline(r.raw.body, fs.createWriteStream(at('back.sql.xz'))); try { run('xz', '-d', at('back.sql.xz')); } catch { return 0; } if (await sha(at('back.sql')) !== want) return 0;
  run('python3', '-c', LOAD, at('back.sql'), at('back.db')); const db = new DatabaseSync(at('back.db'), { readOnly: true }), has = db.prepare("select name from sqlite_master where name not like 'sqlite_%'").all().map(t => t.name); db.close(); return (await d.all()).every(n => has.includes(n)) ? d.equal(at('back.db'), false) : 0;
}
const all = must(await ask('/d1/database?name=juthoor-&per_page=100'), 'asking which databases there are').result.map(d => d.name).filter(n => n.startsWith('juthoor-') && !OTHER.includes(n)).sort(); let bad = 0; if (!all.length) throw Error('there is no database to copy');
for (const name of all) try {
  const d = await open(name), before = !!list[name]?.at, was = list[name] ??= { copies: [] }; let sum, rows = 0, isNew = false, size = 0;
  for (let go = 1; go < 3 && !rows; go++) {      // twice, for when it was written to in the meantime
    fs.rmSync(at('d.sql'), { force: true }); await d.dump(at('d.sql')); sum = await sha(at('d.sql')); let c = was.copies.find(c => c.sha256 === sum); isNew = !c;
    if (isNew) { run('xz', '-T0', '-6', '-k', '-f', at('d.sql')); const b = fs.readFileSync(at('d.sql.xz')); c = { key: `databases/${name}/${time.slice(0, 16).replace(':', '')}-${sum.slice(0, 12)}.sql.xz`, at: time, sha256: sum, size: b.length }; await put(c.key, b); }
    rows = await same(d, c.key, sum); size = c.size; if (rows && isNew) { c.rows = rows; was.copies.push(c); } else if (isNew) must(await ask(`${B}/${c.key}`, { method: 'DELETE' }), 'taking a bad copy away'); else if (!rows) was.copies = was.copies.filter(x => x !== c);      // one that is broken in the store is made again
  }
  if (!rows) throw Error('put back, it is not the same: ' + d.differs); was.at = time; was.rows = rows; was.now = sum;
  const stay = keepers(was.copies); for (const c of was.copies) if (!stay.includes(c) && c.sha256 !== sum) { const a = await ask(`${B}/${c.key}`, { method: 'DELETE' }); if (!a.ok && a.status !== 404) stay.push(c); } was.copies = was.copies.filter(c => stay.includes(c) || c.sha256 === sum); await save();
  if (before) for (const o of must(await ask(`/r2/buckets/juthoor-backups/objects?per_page=1000&prefix=${encodeURIComponent(`databases/${name}/`)}`), 'listing the copies').result) if (!was.copies.some(c => c.key === o.key)) await ask(`${B}/${o.key}`, { method: 'DELETE' });      // what a run that was cut off left behind. Never when the list itself was lost
  console.log(`${name}: ${isNew ? 'a new copy' : 'the same as its last copy'}, put back and compared: ${rows} rows in ${(await d.names()).length} tables. ${was.copies.length} copies are kept, this one ${(size / 1e6).toFixed(0)} MB`);
} catch (e) { bad++; console.log(`${name}: NOT COPIED, ${e.message}`); console.log(`::error title=Backup::${name} was not copied`); }
fs.rmSync(tmp, { recursive: true, force: true }); process.exit(bad ? 1 : 0);
