// The site's own voice. A word is asked for: if its sound is kept, it is played; if not, the company makes it once and it is kept for everyone after.
// The sounds and the count of what was spent are in one database (a Durable Object). See docs/VOICE.md.
import { wordText, partText, atRest, nameOf, digest, landText, LANDS } from '../page/voice-text.js';
import { MAKERS, sound as check } from './voice-makers.js';
import { louder, TARGET } from '../page/lib/loud.js'; import { wrong, cut, trace, VERSION } from './heard.js';
const MIN = 60e3, no = (why, status, extra) => Response.json({ why }, { status, headers: { 'cache-control': 'no-store', ...extra } }), month = (renews = 1) => { const d = new Date(), y = d.getUTCFullYear(), m = d.getUTCMonth(), first = Math.min(renews, new Date(Date.UTC(y, m + 1, 0)).getUTCDate()); return new Date(Date.UTC(y, m - (d.getUTCDate() < first ? 1 : 0), 1)).toISOString().slice(0, 7); }, length = t => [...t].length;

const LEVEL = `1 ${TARGET}`;                       // how the sounds are made louder. Another number, and each is worked out again from the sound as it came
const TAKES = 3;                                   // how often one word is asked for when what came back has another haraka

export class Voices {
  constructor(state, env) {
    this.env = env; this.sql = state.storage.sql; this.making = new Map(); this.lines = new Map(); this.fails = 0; this.rest = 0;
    this.sql.exec('CREATE TABLE IF NOT EXISTS sounds (name TEXT PRIMARY KEY, text TEXT, voice TEXT, type TEXT, audio BLOB, at INTEGER)');
    this.sql.exec('CREATE TABLE IF NOT EXISTS raised (name TEXT PRIMARY KEY, level TEXT, audio BLOB, was REAL, now REAL)');       // the same sounds at one loudness. The first table keeps each as the company made it
    this.sql.exec('CREATE TABLE IF NOT EXISTS heard (name TEXT PRIMARY KEY, version TEXT, wrong TEXT, takes INTEGER)');       // what was measured of each sound: '' when nothing speaks against it (heard.js), and how often it was asked for
    this.sql.exec('CREATE TABLE IF NOT EXISTS spent (month TEXT, what TEXT, asked INTEGER, failed INTEGER, seconds INTEGER, characters INTEGER, PRIMARY KEY (month, what))');
    this.sql.exec('CREATE TABLE IF NOT EXISTS trouble (name TEXT PRIMARY KEY, times INTEGER, until INTEGER)');
  }
  one(q, ...a) { return [...this.sql.exec(q, ...a)][0]; }
  async fetch(request) {
    const url = new URL(request.url), name = url.searchParams.get('name');
    if (url.pathname === '/get') return this.right(name) || no(this.given_up(name) ? 'left' : 'new', 404);
    if (url.pathname === '/level') { if (!this.sound(name)) return no('new', 404); const r = this.one('SELECT was, now FROM raised WHERE name = ?', name); return Response.json({ loudness: r ? { as_made: +r.was.toFixed(1), as_played: +r.now.toFixed(1) } : null, heard: this.heard(name).wrong || 'nothing wrong found', trace: trace(new Uint8Array(this.one('SELECT audio FROM sounds WHERE name = ?', name).audio)) }, { headers: { 'cache-control': 'no-store' } }); }
    if (url.pathname === '/put') { const x = check(new Uint8Array(await request.arrayBuffer())); if (!x) return no('bad', 400); if (this.full(+url.searchParams.get('megabytes'))) return no('full', 503); this.keep(name, url.searchParams.get('text'), url.searchParams.get('voice'), x.type, x.audio); this.sql.exec("INSERT OR REPLACE INTO heard VALUES (?, ?, '', 0)", name, VERSION); return Response.json({ ok: true }); }       // one that a person brought in was heard by them
    if (url.pathname === '/clear') { const n = this.one('SELECT count(*) n FROM sounds').n; this.sql.exec('DELETE FROM sounds'); this.sql.exec('DELETE FROM raised'); this.sql.exec('DELETE FROM heard'); this.sql.exec('DELETE FROM trouble'); return Response.json({ dropped: n }); }
    if (url.pathname === '/drop') { this.sql.exec('DELETE FROM trouble WHERE name = ?', name); this.sql.exec('DELETE FROM raised WHERE name = ?', name); this.sql.exec('DELETE FROM heard WHERE name = ?', name); return Response.json({ dropped: this.sql.exec('DELETE FROM sounds WHERE name = ?', name).rowsWritten > 0 }); }
    if (url.pathname === '/state') return Response.json({ sounds: [...this.sql.exec('SELECT voice, count(*) sounds, sum(length(audio)) bytes FROM sounds GROUP BY voice')], spent: [...this.sql.exec('SELECT * FROM spent ORDER BY month DESC, what LIMIT 24')], trouble: [...this.sql.exec('SELECT * FROM trouble ORDER BY until DESC LIMIT 50')], megabytes: Math.round(this.sql.databaseSize / 1e5) / 10 });
    const job = await request.json(), kept = this.right(job.name); if (kept) return kept; if (this.given_up(job.name)) return no('left', 404);
    // two readers who ask for the same new word at once wait for the same one. No await stands between this line and set, so there is no gap to slip through
    let p = this.making.get(job.name); if (!p) { p = this.make(job).finally(() => this.making.delete(job.name)); this.making.set(job.name, p); }
    const why = await p; return why ? no(why, 503) : this.right(job.name) || no('left', 404);
  }
  // A kept sound that says another haraka is not played: it is asked for again, and after a few takes the word is left to the reader's own device
  heard(name) {
    const h = this.one('SELECT wrong, takes, version FROM heard WHERE name = ?', name); if (h?.version === VERSION) return h; const r = this.one('SELECT type, text, voice, audio FROM sounds WHERE name = ?', name); if (!r) return { wrong: '', takes: 0 };
    let w = ''; if (r.type === 'audio/wav' && r.voice.split('/').length < 5) try { const b = new Uint8Array(r.audio); w = wrong(b, r.text) || (r.voice.startsWith('silma/') ? cut(b, r.text) : ''); } catch (e) { console.error('voice: heard', e.name); }
    const takes = h?.takes || 1; this.sql.exec('INSERT OR REPLACE INTO heard VALUES (?, ?, ?, ?)', name, VERSION, w, takes); return { wrong: w, takes };
  }
  right(name) { return this.heard(name).wrong ? null : this.sound(name); }
  given_up(name) { const h = this.heard(name); return !!h.wrong && h.takes >= TAKES; }
  sound(name) {
    const say = (audio, type) => new Response(audio, { headers: { 'content-type': type } }), up = this.one('SELECT audio FROM raised WHERE name = ? AND level = ?', name, LEVEL); if (up) return say(up.audio, 'audio/wav');
    const r = this.one('SELECT type, audio FROM sounds WHERE name = ?', name); if (!r) return; let x = null; try { x = louder(r.audio, r.type); } catch (e) { console.error('voice: louder', e.name); } if (!x) return say(r.audio, r.type);
    this.sql.exec('INSERT OR REPLACE INTO raised VALUES (?, ?, ?, ?, ?)', name, LEVEL, x.audio, x.was, x.now); return say(x.audio, 'audio/wav');
  }
  keep(name, text, voice, type, audio) { this.sql.exec('INSERT OR REPLACE INTO sounds VALUES (?, ?, ?, ?, ?, ?)', name, text, voice, type, audio, Date.now()); this.sql.exec('DELETE FROM raised WHERE name = ?', name); this.sql.exec('DELETE FROM trouble WHERE name = ?', name); this.sql.exec('UPDATE heard SET version = NULL WHERE name = ?', name); }
  full(megabytes) { return this.sql.databaseSize > megabytes * 1e6; }
  // answers '' when the sound is made and kept, or why not. what: 'word' for a word of the lists, 'form' for another form of a known word, 'land' for a country's own word, 'ahead' for the words made ahead
  // A take that says another haraka is asked for again at once, up to TAKES in all. Each take is counted like any other sound
  async make(job) {
    for (;;) { const had = this.heard(job.name).wrong ? this.heard(job.name).takes : 0, why = await this.take(job, had); if (why) return why; this.sql.exec('INSERT OR REPLACE INTO heard VALUES (?, NULL, NULL, ?)', job.name, had + 1); const h = this.heard(job.name); if (!h.wrong || h.takes >= TAKES) return ''; console.log('voice: again,', h.wrong); }
  }
  // Some companies let one account ask for one or two sounds at a time (at_once in site.json). The others wait in line
  line(v) { return this.lines.get(v.maker) ?? this.lines.set(v.maker, { busy: 0, next: [] }).get(v.maker); }
  async turn(v, f) { if (!v.at_once) return f(); const l = this.line(v); if (l.busy >= v.at_once) await new Promise(go => l.next.push(go)); else l.busy++; const now = Date.now(), at = Math.max(now, l.at || 0); l.at = at + (MAKERS[v.maker].gap || 0); if (at > now) await new Promise(go => setTimeout(go, at - now)); try { return await f(); } finally { const go = l.next.shift(); if (go) go(); else l.busy--; } }
  // "كَرِيم#1" in say: the same word again, another take of it
  async take({ name, text: asked, what: kind, v }, before) {
    const [, text, more] = /^(.*?)(?:#(\d))?$/.exec(asked), had = before + +(more || 0);
    const now = Date.now(), m = month(v.renews), maker = MAKERS[v.maker], give = /\.$/.test(text) ? text : text + ((l => l[had % l.length])(maker?.ends || ['', '.', ''])), n = length(give.replace(/<[^>]*>/g, '')), key = maker && this.env[maker.secret];
    if (!key) return 'off'; if (now < this.rest) return 'down'; const no_ = 'land ' + v.land, waits = n => this.one('SELECT until FROM trouble WHERE name = ?', n)?.until > now; if (waits(name) || (v.land && waits(no_))) return 'down'; if (this.full(v.megabytes)) return 'full';
    if (v.at_once && this.line(v).next.length >= 12) return 'down';
    // each company has its own credit, so each is counted apart: Hamsa's as 'word', the others' as 'silma/word'
    const own = v.maker === 'hamsa' ? '' : v.maker + '/', what = own + kind, used = w => this.one('SELECT sum(asked) n FROM spent WHERE month = ? AND what IN (SELECT value FROM json_each(?))', m, JSON.stringify(w.map(x => own + x))).n || 0, all = this.one(`SELECT sum(asked) n, sum(characters) c FROM spent WHERE what ${own ? 'LIKE ?' : 'NOT LIKE ?'}`, own ? own + '%' : '%/%');
    if (all.n >= v.total_sounds || (v.total_characters && (all.c || 0) + n > v.total_characters)) return 'cap';        // the credit was given once, so this sum never starts again
    if (v.month_characters && (this.one('SELECT sum(characters) c FROM spent WHERE month = ? AND what LIKE ?', m, own + '%').c || 0) + n > v.month_characters) return 'cap';        // a paid plan: never more than it holds. Its month begins on the day it renews (renews in site.json)
    if (kind === 'land' && this.one('SELECT sum(asked) n FROM spent WHERE what = ?', what).n >= v.lands.total_sounds) return 'cap';
    if (kind === 'ahead' ? used(['ahead']) >= v.ahead_sounds : used(['word', 'form', 'land']) >= v.month_sounds || (kind === 'form' && used(['form']) >= v.month_sounds / 2)) return 'cap';
    // counted before the company is asked, so many at once can't go over the cap. What fails stays counted, because the company may have charged for it
    this.sql.exec('INSERT INTO spent VALUES (?, ?, 1, 0, 0, ?) ON CONFLICT DO UPDATE SET asked = asked + 1, characters = characters + excluded.characters', m, what, n);
    let bad = 'down', status = 0;
    try {
      const r = await this.turn(v, async () => { const until = AbortSignal.timeout(20e3), call = (path, init) => fetch(/^https?:/.test(path) ? path : (this.env.VOICE_AT || maker.at) + path, { ...init, signal: until, redirect: 'manual' }), r = await maker.make(v, give, key, call, had); if (!r.ok) await r.body?.cancel(); return { status: r.status, ok: r.ok, type: r.ok && r.headers.get('content-type'), billed: r.headers?.get('x-billed-characters'), bytes: r.ok && new Uint8Array(await r.arrayBuffer()) }; }); status = r.status; if (r.billed && Number.isInteger(+r.billed)) this.sql.exec('UPDATE spent SET characters = characters + ? WHERE month = ? AND what = ?', +r.billed - n, m, what);        // Silma says what it charged for: that is the sum. ends: what is written after the word at each take. At Hamsa the second time a full stop: a voice reads a word that ends a sentence more carefully
      if (r.ok) { const x = check(r.bytes, r.type || ''); if (x) { this.sql.exec('UPDATE spent SET seconds = seconds + ? WHERE month = ? AND what = ?', Math.ceil(x.seconds), m, what); this.keep(name, text, voiceId(v), x.type, x.audio); this.fails = 0; return ''; } bad = 'bad'; }
    } catch (e) { console.error('voice:', e.name); }
    this.sql.exec('UPDATE spent SET failed = failed + 1 WHERE month = ? AND what = ?', m, what);
    // the same word is not tried again at once: ten minutes, then an hour, then a day
    const times = (this.one('SELECT times FROM trouble WHERE name = ?', name)?.times || 0) + 1; this.sql.exec('INSERT OR REPLACE INTO trouble VALUES (?, ?, ?)', name, times, now + [10 * MIN, 60 * MIN][times - 1] || now + 1440 * MIN);
    // and the company is left alone for a while when the key, the credit or the name of the voice is the trouble, or after three failures in a row
    // a country's voice that is refused or not found says nothing of the others: that country alone rests, for a day
    if (v.land && [403, 404].includes(status)) this.sql.exec('INSERT OR REPLACE INTO trouble VALUES (?, 1, ?)', no_, now + 1440 * MIN);
    else if ([401, 402, 403, 404].includes(status)) this.rest = now + 15 * MIN; else if (status === 429) this.rest = now + MIN; else if (bad === 'down' && ++this.fails >= 3) { this.rest = now + 3 * MIN; this.fails = 0; }
    console.error('voice:', status || 'no answer', bad); return bad;
  }
}

const nearby = (origin, name) => `${origin}/api/voice/kept/${encodeURIComponent(LEVEL)}/${VERSION}/${name}`;
const voiceId = v => [v.maker, v.model, v.voice, v.version, ...(v.land ? [v.land] : [])].join('/'), store = env => env.VOICES.get(env.VOICES.idFromName('all')), ask = (env, path, q, init) => store(env).fetch(`https://voices${path}?${new URLSearchParams(q)}`, init);
// Is it a word of the lists? 256 small files of fingerprints, so a question reads about 3 KB
async function listed(env, text, shelf = 'k') {
  const h = await digest(text), r = await env.ASSETS.fetch(`https://assets.local/data/voice/${shelf}-${h.slice(0, 2)}.bin`); if (!r.ok) return false;
  const b = new Uint8Array(await r.arrayBuffer()), w = h.slice(2, 14).match(/../g).map(x => parseInt(x, 16)); for (let i = 0; i < b.length; i += 6) if (w.every((x, k) => b[i + k] === x)) return true; return false;
}
// الضَّيْثَم is ضَيْثَم with the article
const bareOf = t => /^ال/.test(t) ? wordText(t.replace(/^ال\u0652?/, '').replace(/^(.[\u064b-\u0650]?)\u0651/, '$1')) : '';
// Safari asks for a sound in pieces, and plays nothing if it gets the whole
export function piece(body, type, range) {
  const size = body.byteLength, h = { 'content-type': type, 'accept-ranges': 'bytes', 'cache-control': 'public, max-age=86400', 'x-content-type-options': 'nosniff' }, m = /^bytes=(\d*)-(\d*)$/.exec(range || ''); if (!m || (!m[1] && !m[2])) return new Response(body, { headers: h });
  const from = m[1] ? +m[1] : Math.max(0, size - m[2]), to = m[1] && m[2] ? Math.min(+m[2], size - 1) : size - 1; if (from > to) return new Response(null, { status: 416, headers: { ...h, 'content-range': `bytes */${size}` } });
  return new Response(body.slice(from, to + 1), { status: 206, headers: { ...h, 'content-range': `bytes ${from}-${to}/${size}` } });
}
// the settings of site.json, and what a wrongly said word should be given as, or that it should be left to the device
const ready = s => { const v = s.voice; return v?.on ? { month_sounds: 0, ahead_sounds: 0, total_sounds: 0, megabytes: 900, say: {}, leave: [], ...v } : null; };
const given = (v, text) => { const same = w => (v.land ? landText(v.land, w) : wordText(w)) === text; return v.leave.some(same) ? '' : Object.entries(v.say).find(([w]) => same(w))?.[1] || text; };
// A country's voice is a name, or { maker, model, voice } where another company has it. Of a company that does not read the formal words only lands.total_sounds is the limit
const countryOf = (v, L, x) => { const o = typeof x === 'string' ? { maker: L.maker || v.maker, model: L.model || v.model, voice: x } : { model: x.maker, ...x }; return o.maker === v.maker ? o : { ...o, at_once: x.at_once || 0, total_sounds: 1e9, month_sounds: 1e9, total_characters: 0 }; };
// The voice that read before this one: what is kept of it is played where the new one has no sound and can't make it
const former = async (env, v, text) => { const b = v.before && { ...v, say: {}, leave: [], ...v.before }, say = b && given(b, text), r = say && await ask(env, '/get', { name: await nameOf(b, say) }); return r?.ok ? r : null; };
// The settings for a country's own words: its voice, and its own corrections. null when that country has no voice here
const landed = (v, c) => { const L = v.lands; return L?.on && Object.hasOwn(LANDS, c) && Object.hasOwn(L.voices || {}, c) ? { ...v, ...countryOf(v, L, L.voices[c]), version: L.version || 1, land: c, say: L.say?.[c] || {}, leave: L.leave?.[c] || [], lands: { total_sounds: L.total_sounds || 0 } } : null; };

// GET /api/voice?w=word or ?s=syllable, or ?c=egy&w=word for a word of Egypt in its own voice. forms(word) -> the vowelled spellings that the word analysis knows for these letters
export async function voice(request, env, caller, { site, forms, wait }) {
  let v = ready(site); const url = new URL(request.url); if (!v) return no('off', 404); if (request.method !== 'GET') return no('method_not_allowed', 405, { allow: 'GET, POST' });
  if (!(await env.LISTENER.limit({ key: caller })).success) return no('wait', 429, { 'retry-after': '60' });
  const q = url.searchParams, land = q.get('c'), syllable = land === null && q.has('s'); if (land !== null) { v = landed(v, land); if (!v) return no('left', 404); }
  const text = land !== null ? landText(land, q.get('w')) : syllable ? partText(q.get('s')) : wordText(q.get('w')); if (!text) return no('unknown', 404); const say = q.has('level') && q.has('plain') ? text : given(v, text); if (!say) return no('left', 404);         // plain: the sound of the word as it was written before site.json gave it another spelling
  const name = await nameOf(v, say); if (q.has('level')) return ask(env, '/level', { name });       // how loud it was made and how loud it plays, for a word that is kept
  const near = new Request(nearby(url.origin, name)), range = request.headers.get('range'), play = async r => piece(await r.arrayBuffer(), r.headers.get('content-type'), range);
  const cache = globalThis.caches?.default, hit = await cache?.match(near); if (hit) return play(hit);
  let r = await ask(env, '/get', { name });
  if (!r.ok) {
    const old = async r => { const o = land === null && await former(env, v, text); return o ? piece(await o.arrayBuffer(), o.headers.get('content-type'), range) : r; };
    if ((await r.clone().json()).why === 'left') return old(r);
    // from here on it may cost money: only from the site's own page, only a word Juthoor knows, and only so many new ones a minute for one reader
    if (request.headers.get('sec-fetch-site') !== 'same-origin') return no('new', 404);
    const bare = syllable || land !== null ? '' : bareOf(text), what = land !== null ? await listed(env, `${land}\n${text}`, 'c') ? 'land' : '' : await listed(env, text) || (bare && await listed(env, bare)) ? 'word' : !syllable && (await forms(q.get('w'))).some(w => wordText(w) === text) ? 'form' : ''; if (!what) return no('unknown', 404);
    if (!(await env.SPEAKER.limit({ key: caller })).success) return no('wait', 429, { 'retry-after': '60' });
    // the making goes on even if the reader leaves, so what was paid for is kept
    const p = store(env).fetch('https://voices/make', { method: 'POST', body: JSON.stringify({ name, text: say, what, v }) }); wait?.(p.then(() => {}, () => {})); r = await p; if (!r.ok) return old(r);
  }
  const body = await r.arrayBuffer(), type = r.headers.get('content-type'); if (cache) { const put = cache.put(near, new Response(body.slice(0), { headers: { 'content-type': type, 'cache-control': 'public, max-age=2592000' } })); wait ? wait(put) : await put; }
  return piece(body, type, range);
}

// With the key. POST /api/voice { make: [["w", word], ["s", syllable], ["egy", word of Egypt]] } makes up to ten ahead. PUT /api/voice?w=word brings in a sound made elsewhere. DELETE /api/voice?w=word drops one, DELETE /api/voice?all=yes every one. GET /api/voice?state tells what is kept and spent.
export async function keeper(request, env, { site }) {
  const v = ready(site), q = new URL(request.url).searchParams; if (request.method === 'GET') return ask(env, '/state', {}); if (request.method === 'DELETE' && q.get('all') === 'yes') return ask(env, '/clear', {});      // also when the voice is off
  if (!v) return no('off', 404);
  const find = async (k, t) => { const u = k === 'w' || k === 's' ? v : landed(v, k), text = u && (u.land ? landText(k, t) : k === 's' ? partText(t) : wordText(t)), say = text && given(u, text); return say ? { name: await nameOf(u, say), text: say, v: u } : null; };
  if (request.method === 'POST') { let o; try { o = await request.json(); } catch {} if (!Array.isArray(o?.make) || o.make.length > 10) return no('make: at most ten', 400);
    return Response.json({ made: await Promise.all(o.make.map(async ([k, t]) => { const x = await find(k, t); if (!x) return 'unknown'; const r = await store(env).fetch('https://voices/make', { method: 'POST', body: JSON.stringify({ ...x, what: x.v.land ? 'land' : 'ahead' }) }); if (r.ok) { await r.body?.cancel(); return 'ok'; } return (await r.json()).why; })) }); }
  const x = await find(q.get('c') ?? (q.has('s') ? 's' : 'w'), q.get('s') ?? q.get('w')); if (!x) return no('unknown', 404);
  if (request.method === 'DELETE') { await globalThis.caches?.default.delete(new Request(nearby(new URL(request.url).origin, x.name))); return ask(env, '/drop', { name: x.name }); }
  if (request.method === 'PUT') { const b = await request.arrayBuffer(); return b.byteLength > 5e5 ? no('bad', 413) : ask(env, '/put', { name: x.name, text: x.text, voice: voiceId(x.v), megabytes: v.megabytes }, { method: 'POST', body: b }); }
  return no('method_not_allowed', 405);
}
