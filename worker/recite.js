// A verse's recording and the times of its words, asked of Quran.com's API with the site's own key. Only when "recitation" in site.json is on with the source "quran.com" (docs/RECITATION.md).
// The answer holds an address and numbers. The sound itself goes from Quran Foundation's servers straight to the reader and never passes here. An answer is kept a day here and a day in the browser; their terms allow a week.
import { count } from '../page/lib/breaks.js';
import reciters from '../texts/reciters.json' with { type: 'json' };
const COUNT = [7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128, 111, 110, 98, 135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73, 54, 45, 83, 182, 88, 75, 85, 54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49, 62, 55, 78, 96, 29, 22, 24, 13, 14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28, 28, 20, 56, 40, 31, 50, 40, 46, 42, 29, 19, 36, 25, 22, 17, 19, 26, 30, 20, 15, 21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5, 6];
export const API = { auth: 'https://oauth2.quran.foundation/oauth2/token', at: 'https://apis.quran.foundation/content/api/v4', files: 'https://verses.quran.foundation/' }, DAY = 86400;
// only their own servers: an answer that names another place is not passed on
const THEIRS = /^https:\/\/(?:[a-z0-9-]+\.)*(?:quranicaudio\.com|quran\.com|quran\.foundation|qurancdn\.com)\/[\w\-./%]+$/i, UA = { 'user-agent': 'Juthoor/1.0' };
export const addressOf = u => { const s = String(u || ''), x = s.startsWith('//') ? 'https:' + s : /^https?:/.test(s) ? s.replace(/^http:/, 'https:') : API.files + s.replace(/^\/+/, ''); return s && THEIRS.test(x) ? x : ''; };
const no = (why, status, extra) => Response.json({ why }, { status, headers: { 'cache-control': 'no-store', ...extra } });
// The pass lasts an hour. It is kept in memory, one for all who ask at once, and never leaves the Worker
const passes = {}; let rest = 0;
// kind: 'audio', or 'text' for the count of the words, which has a scope of its own
const SCOPES = { audio: ['content.audio.read', 'content'], text: ['content', 'content.audio.read'] };
async function token(env, kind) {
  const pass = passes[kind]; if (pass && pass.till > Date.now()) return pass.p;
  const ask = scope => fetch(API.auth, { method: 'POST', headers: { ...UA, 'content-type': 'application/x-www-form-urlencoded', authorization: 'Basic ' + btoa(`${env.QURAN_CLIENT_ID}:${env.QURAN_CLIENT_SECRET}`) }, body: new URLSearchParams({ grant_type: 'client_credentials', scope }), signal: AbortSignal.timeout(6000) });
  const mine = passes[kind] = { till: Date.now() + 60e3 }; mine.p = (async () => { const [a, b] = SCOPES[kind]; let r = await ask(a); if (r.status === 400) r = await ask(b); if (!r.ok) throw Object.assign(Error('token ' + r.status), { status: r.status }); const j = await r.json(); mine.till = Date.now() + Math.max(60, (j.expires_in || 3600) - 120) * 1000; return j.access_token; })();      // an older key has the one scope "content"
  mine.p.catch(() => { if (passes[kind] === mine) delete passes[kind]; }); return mine.p;
}
export async function ask(env, path, kind = 'audio', again = true) {
  const r = await fetch(API.at + path, { headers: { ...UA, accept: 'application/json', 'x-auth-token': await token(env, kind), 'x-client-id': env.QURAN_CLIENT_ID }, signal: AbortSignal.timeout(6000) });
  if (r.status === 401 && again) { delete passes[kind]; return ask(env, path, kind, false); } return r;
}
export const lettersOf = (j, key) => { const v = j?.verse, l = v?.verse_key === key && (v.words || []).filter(w => w.char_type_name === 'word').map(w => count(String(w.text_uthmani || w.text || ''))); return l && l.length && l.every(Boolean) ? l : null; };
export async function recite(request, env, caller, { site, wait }) {
  const R = site.recitation, who = R?.on && R.source === 'quran.com' && Object.hasOwn(reciters, R.reciter) && reciters[R.reciter], url = new URL(request.url); if (!who || !env.QURAN_CLIENT_ID || !env.QURAN_CLIENT_SECRET) return no('off', 404); if (request.method !== 'GET') return no('method_not_allowed', 405, { allow: 'GET' });
  // Their terms: no passing the data on to others as data. So only the site's own page may ask
  const from = request.headers.get('sec-fetch-site') ?? (URL.parse(request.headers.get('referer') || '')?.origin === url.origin ? 'same-origin' : ''); if (from !== 'same-origin') return no('page_only', 404);
  if (!(await env.LISTENER.limit({ key: caller })).success) return no('wait', 429, { 'retry-after': '60' });
  const [, s, a] = url.searchParams.get('v')?.match(/^([1-9]\d{0,2}):([1-9]\d{0,2})$/) || []; if (!(+a <= COUNT[s - 1])) return no('unknown', 404);
  // words=1: how many letters each of its words has in their count, and none of the words themselves. Asked for only when their times don't fit the words on the page
  const breaks = url.searchParams.get('words') === '1', cache = globalThis.caches?.default, near = new Request(`${url.origin}/api/recite/kept/${R.version || 1}/${breaks ? 'words' : who.id}/${s}:${a}`), hit = await cache?.match(near), out = body => new Response(body, { headers: { 'content-type': 'application/json', 'cache-control': `private, max-age=${DAY}`, 'x-content-type-options': 'nosniff' } }); if (hit) return out(await hit.text());
  if (Date.now() < rest) return no('down', 503); let r;
  try { r = await ask(env, breaks ? `/verses/by_key/${s}:${a}?words=true&word_fields=text_uthmani` : `/recitations/${who.id}/by_ayah/${s}:${a}?fields=segments`, breaks ? 'text' : 'audio'); } catch (e) { if (breaks) return no('none', 404); console.error('recitation', e.message); if (e.status) rest = Date.now() + (e.status === 429 ? 120e3 : 600e3); return no('down', 503); }
  // Every refused call counts against the site too, so it stops asking for as long as it is told, or two minutes
  const keep = async body => { if (cache) { const put = cache.put(near, new Response(body, { headers: { 'content-type': 'application/json', 'cache-control': `public, max-age=${DAY}` } })); wait ? wait(put) : await put; } return out(body); };
  if (r.status === 429) { rest = Date.now() + Math.max(120, +r.headers.get('retry-after') || 0) * 1000; return no('down', 503); } if (breaks && !r.ok) return no('none', 404); if (r.status === 401 || r.status === 403) { console.error('recitation refused', r.status); rest = Date.now() + 600e3; return no('down', 503); } if (!r.ok) return no('down', 503);
  if (breaks) { const l = lettersOf(await r.json().catch(() => null), `${s}:${a}`); return l ? keep(JSON.stringify({ letters: l })) : no('none', 404); }
  const f = (await r.json().catch(() => null))?.audio_files?.[0], sound = f?.verse_key === `${s}:${a}` && addressOf(f.url); if (!sound) return no('none', 404);
  const times = (Array.isArray(f.segments) ? f.segments : []).map(x => x.map(Number)).filter(x => x.length === 4 && x.every(Number.isFinite)), body = JSON.stringify({ url: sound, times });
  return keep(body);
}
