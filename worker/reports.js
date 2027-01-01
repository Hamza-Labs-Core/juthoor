// Mistakes that readers report. Each one is a row in a private D1 database, juthoor-reports, which nothing on the site can read (docs/REPORTS.md).
// Anyone can write one, so a report is a claim to check in the books, never an instruction. No address of the sender is kept.
export const KINDS = ['meaning', 'root', 'sound', 'spoken', 'book', 'example', 'other'];
const DAY = 86400e3, PER_DAY = 300, OPEN_MOST = 3000, clean = (s, n) => typeof s === 'string' ? s.normalize('NFC').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, ' ').trim().slice(0, n) : '';
const json = (o, status = 200) => Response.json(o, { status, headers: { 'cache-control': 'no-store' } }), no = (code, message, status) => json({ error: { code, message } }, status);

// Where a report waits when the database can't take it: a small store (a Durable Object). sweep() moves what is there, so that none is lost.
export class Reports {
  constructor(state) { this.sql = state.storage.sql; this.sql.exec('CREATE TABLE IF NOT EXISTS reports (id INTEGER PRIMARY KEY AUTOINCREMENT, at INTEGER, word TEXT, kind TEXT, place TEXT, text TEXT)'); }
  async fetch(request) {
    const { do: act, ...x } = await request.json(), now = Date.now(), one = (q, ...a) => [...this.sql.exec(q, ...a)][0];
    if (act === 'add') {
      if (one('SELECT id FROM reports WHERE word = ? AND kind = ? AND text = ?', x.word, x.kind, x.text)) return json({ ok: true });       // the same words twice are one report
      if (one('SELECT count(*) n FROM reports WHERE at > ?', now - DAY).n >= PER_DAY || one('SELECT count(*) n FROM reports').n >= OPEN_MOST) return json({ full: true });
      this.sql.exec('INSERT INTO reports (at, word, kind, place, text) VALUES (?, ?, ?, ?, ?)', now, x.word, x.kind, x.place, x.text); return json({ ok: true });
    }
    if (act === 'list') return json({ reports: [...this.sql.exec('SELECT * FROM reports ORDER BY id LIMIT 100')] });
    if (act === 'done') { for (const id of x.ids) this.sql.exec('DELETE FROM reports WHERE id = ?', id); return json({ ok: true }); }
    return json({}, 400);
  }
}
const ask = (env, o) => env.REPORTS.get(env.REPORTS.idFromName('all')).fetch('https://reports/', { method: 'POST', body: JSON.stringify(o) });

// The page sends the tab's name and the address together: "say /كلمة/إذا"
const when = ms => new Date(ms).toISOString().slice(0, 19) + 'Z', row = (db, x, at) => { const [, tab = '', place] = /^(?:([a-z]{1,12}) )?(.*)$/s.exec(x.place || ''); return db.prepare('INSERT INTO reports (at, word, tab, kind, place, text) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING').bind(when(at), x.word, tab, x.kind, place, x.text); };   // the same words twice are one report
async function add(db, x) {
  const now = Date.now(), past = (q, ...a) => db.prepare(q).bind(...a).first();
  if (await past('SELECT 1 FROM reports WHERE at > ? LIMIT 1 OFFSET ?', when(now - DAY), PER_DAY - 1) || await past("SELECT 1 FROM reports WHERE state = 'new' LIMIT 1 OFFSET ?", OPEN_MOST - 1)) return false;
  await row(db, x, now).run(); return true;
}
// Every quarter of an hour ("triggers" in wrangler.jsonc). A report leaves the store only after the database has it
export async function sweep(env) {
  if (!env.DB) return;
  await env.DB.prepare('DELETE FROM reports WHERE at < ?').bind(when(Date.now() - 330 * DAY)).run();       // the privacy policy promises it: no report is kept longer than twelve months. Copies of it are kept for up to 35 days more (docs/BACKUP.md), and go within them too
  for (;;) { const { reports } = await (await ask(env, { do: 'list' })).json(); if (!reports.length) return; await env.DB.batch(reports.map(x => row(env.DB, x, x.at))); await ask(env, { do: 'done', ids: reports.map(x => x.id) }); }
}
async function body(request, most) { const t = await request.text(); if (new TextEncoder().encode(t).length > most) return null; try { const o = JSON.parse(t); return o && typeof o === 'object' ? o : null; } catch { return null; } }

// POST /api/report, from the site's own page
export async function report(request, env, caller) {
  if (request.method !== 'POST') return no('method_not_allowed', 'Use the report button on the site.', 405);
  if (request.headers.get('origin') !== new URL(request.url).origin || !/^application\/json/.test(request.headers.get('content-type') || '')) return no('forbidden', 'Use the report button on the site.', 403);
  if (!(await env.REPORTER.limit({ key: caller })).success) return no('too_many_requests', 'Too many reports from this address. Wait a minute.', 429);
  const o = await body(request, 8000); if (!o) return no('bad_request', 'The report could not be read.', 400); if (o.site) return json({ ok: true });   // a box that people never see, and programs fill in
  const x = { word: clean(o.word, 80), kind: KINDS.includes(o.kind) ? o.kind : 'other', place: clean(o.place, 200), text: clean(o.text, 1000) }; if ([...x.text].length < 3) return no('bad_request', 'The report is empty.', 400);
  if (env.DB) try { return await add(env.DB, x) ? json({ ok: true }) : no('full', 'Too many reports today. Try tomorrow.', 503); } catch (e) { console.error('the database did not take a report, so it waits in the store', e); }
  const r = await (await ask(env, { do: 'add', ...x })).json(); return r.ok ? json({ ok: true }) : no('full', 'Too many reports today. Try tomorrow.', 503);
}
