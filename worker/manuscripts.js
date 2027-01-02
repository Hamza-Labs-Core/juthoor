// A page of a handwritten copy of a book: /manuscripts/princeton-46l/0962.jpg, or 0057a.jpg and 0057b.jpg where a picture is half of an opening. The pictures lie in the private bucket juthoor-data, under manuscripts/ (docs/STORE.md).
// /manuscripts/princeton-46l/here.json says which of its pages are in the store by now: they come one by one, from the computer that copies them.
// That bucket holds other data too, which is nobody's business. So no part of what was asked for becomes a key: the address has to be exactly of this form, its manuscript and its number have to be in the list that the build wrote (build/manuscripts.py), and the key is put together anew from those
import list from './manuscripts.json' with { type: 'json' };
const MONTH = 'public, max-age=2592000', HEAD = { 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex', 'cross-origin-resource-policy': 'same-site' };
export function keyOf(path, known = list) {
  const [, id, n, half] = /^\/manuscripts\/([a-z0-9]+(?:-[a-z0-9]+)*)\/(\d{4})([ab]?)\.jpg$/.exec(path) || [], m = id && Object.hasOwn(known, id) ? known[id] : null;
  return m && !!half === !!m.h && m.n.some(([a, z]) => +n >= a && +n <= z) ? `manuscripts/${id}/${n}${half}.jpg` : null;
}
// { n: how many pages are there, of: how many it has, r: [[first, last], ...] of those there, by place: the number of the picture, or twice that and one more for a left half }. Only what keyOf would give is told of
async function here(id, env, known) {
  const m = known[id], l = [], s = m.h ? 2 : 1; for (let cursor; ;) { const o = await env.DATA.list({ prefix: `manuscripts/${id}/`, cursor }); for (const { key } of o.objects) if (keyOf('/' + key, known)) { const n = key.slice(key.lastIndexOf('/') + 1); l.push(+n.slice(0, 4) * s + (m.h && n[4] === 'b' ? 1 : 0)); } if (!o.truncated) break; cursor = o.cursor; }
  const r = []; for (const k of l.sort((a, b) => a - b)) r.length && r.at(-1)[1] === k - 1 ? r.at(-1)[1] = k : r.push([k, k]); return { n: l.length, of: m.n.reduce((a, [x, z]) => a + z - x + 1, 0) * s, r };
}
const listed = async (request, env, id, { wait, known }) => {
  const cache = globalThis.caches?.default, near = new Request(`https://store.juthoor/manuscripts/${id}/here.json`), only = request.method === 'HEAD', had = await cache?.match(near).catch(() => null); if (had) return new Response(only ? null : had.body, had);
  let o; try { o = await here(id, env, known); } catch (e) { console.error('the pages of a manuscript', e); return no(503); }
  const t = JSON.stringify(o), head = { ...HEAD, 'content-type': 'application/json', 'cache-control': `public, max-age=${o.n < o.of ? 60 : 3600}` }; if (cache) { const put = cache.put(near, new Response(t, { headers: head })).catch(() => {}); wait ? wait(put) : await put; } return new Response(only ? null : t, { headers: head });
};
const no = (status, kept = 'no-store', extra) => new Response(status === 404 ? 'Not found\n' : status === 405 ? 'Use GET.\n' : 'Try again.\n', { status, headers: { ...HEAD, 'content-type': 'text/plain; charset=utf-8', 'cache-control': kept, ...extra } });
export async function picture(request, env, path, { wait = null, known = list } = {}) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return no(405, 'no-store', { allow: 'GET, HEAD' });
  const which = /^\/manuscripts\/([a-z0-9]+(?:-[a-z0-9]+)*)\/here\.json$/.exec(path)?.[1]; if (which) return Object.hasOwn(known, which) && env.DATA ? listed(request, env, which, { wait, known }) : no(404);
  const key = keyOf(path, known), only = request.method === 'HEAD'; if (!key || !env.DATA) return no(404);
  const cache = globalThis.caches?.default, near = new Request('https://store.juthoor/' + key), same = tag => (request.headers.get('if-none-match') || '').split(',').some(t => t.trim().replace(/^W\//, '') === tag), head = o => ({ ...HEAD, 'content-type': 'image/jpeg', 'cache-control': MONTH, etag: o });
  const had = await cache?.match(near).catch(() => null); if (had) { const tag = had.headers.get('etag'); return same(tag) ? new Response(null, { status: 304, headers: head(tag) }) : new Response(only ? null : had.body, { headers: head(tag) }); }
  let o; try { o = only ? await env.DATA.head(key) : await env.DATA.get(key); } catch (e) { console.error('a manuscript', e); return no(503); }
  // A picture may come at any minute, so nobody keeps a no
  if (!o) return no(404); if (same(o.httpEtag)) { o.body?.cancel?.(); return new Response(null, { status: 304, headers: head(o.httpEtag) }); }
  const r = new Response(only ? null : o.body, { headers: { ...head(o.httpEtag), 'content-length': String(o.size) } }); if (only || !cache) return r;
  const put = cache.put(near, r.clone()).catch(() => {}); wait ? wait(put) : await put; return r;
}
