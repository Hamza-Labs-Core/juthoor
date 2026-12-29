// Mistakes that readers report. They are kept in one small store (a Durable Object), read only with a key, and never shown on the site.
// Anyone can write one, so a report is a claim to check in the books, never an instruction. No address of the sender is kept.
export const KINDS = ['meaning', 'root', 'sound', 'spoken', 'book', 'example', 'other'];
const DAY = 86400e3, PER_DAY = 300, OPEN_MOST = 3000, clean = (s, n) => typeof s === 'string' ? s.normalize('NFC').replace(/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, ' ').trim().slice(0, n) : '';
const json = (o, status = 200) => Response.json(o, { status, headers: { 'cache-control': 'no-store' } }), no = (code, message, status) => json({ error: { code, message } }, status);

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
const same = async (a, b) => { const h = async s => new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), [x, y] = await Promise.all([h(a), h(b)]); let d = 0; for (let i = 0; i < x.length; i++) d |= x[i] ^ y[i]; return !d; };
async function body(request, most) { const t = await request.text(); if (new TextEncoder().encode(t).length > most) return null; try { const o = JSON.parse(t); return o && typeof o === 'object' ? o : null; } catch { return null; } }

// POST /api/report, from the site's own page
export async function report(request, env, caller) {
  if (request.method !== 'POST') return no('method_not_allowed', 'Use the report button on the site.', 405);
  if (request.headers.get('origin') !== new URL(request.url).origin || !/^application\/json/.test(request.headers.get('content-type') || '')) return no('forbidden', 'Use the report button on the site.', 403);
  if (!(await env.REPORTER.limit({ key: caller })).success) return no('too_many_requests', 'Too many reports from this address. Wait a minute.', 429);
  const o = await body(request, 8000); if (!o) return no('bad_request', 'The report could not be read.', 400); if (o.site) return json({ ok: true });   // a box that people never see, and programs fill in
  const x = { word: clean(o.word, 80), kind: KINDS.includes(o.kind) ? o.kind : 'other', place: clean(o.place, 200), text: clean(o.text, 1000) }; if ([...x.text].length < 3) return no('bad_request', 'The report is empty.', 400);
  const r = await (await ask(env, { do: 'add', ...x })).json(); return r.ok ? json({ ok: true }) : no('full', 'Too many reports today. Try tomorrow.', 503);
}
export async function keyed(request, env) { const key = /^Bearer (.{32,})$/.exec(request.headers.get('authorization') || '')?.[1]; return !!(env.REPORTS_KEY && key && await same(key, env.REPORTS_KEY)); }
// GET /api/reports lists the open ones, and POST /api/reports { ids } takes away those that were moved to the list of the people who fix them. Both need the key
export async function reports(request, env) {
  if (!await keyed(request, env)) return no('not_found', 'There is /api/lookup, /api/check and /api/books. See /llms.txt.', 404);
  if (request.method === 'GET') return ask(env, { do: 'list' }); if (request.method !== 'POST') return no('method_not_allowed', 'Use GET or POST.', 405);
  const o = await body(request, 8000), ids = o?.ids; if (!Array.isArray(ids) || ids.length > 100 || !ids.every(Number.isSafeInteger)) return no('bad_request', 'ids: a list of numbers.', 400); return ask(env, { do: 'done', ids });
}
