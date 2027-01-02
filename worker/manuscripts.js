// A page of a handwritten copy of a book: /manuscripts/princeton-46l/0962.jpg, or 0057a.jpg and 0057b.jpg where a picture is half of an opening. The pictures lie in the private bucket juthoor-data, under manuscripts/ (docs/STORE.md).
// That bucket holds other data too, which is nobody's business. So no part of what was asked for becomes a key: the address has to be exactly of this form, its manuscript and its number have to be in the list that the build wrote (build/manuscripts.py), and the key is put together anew from those
import list from './manuscripts.json' with { type: 'json' };
const MONTH = 'public, max-age=2592000', HEAD = { 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex', 'cross-origin-resource-policy': 'same-site' };
export function keyOf(path, known = list) {
  const [, id, n, half] = /^\/manuscripts\/([a-z0-9]+(?:-[a-z0-9]+)*)\/(\d{4})([ab]?)\.jpg$/.exec(path) || [], m = id && Object.hasOwn(known, id) ? known[id] : null;
  return m && !!half === !!m.h && m.n.some(([a, z]) => +n >= a && +n <= z) ? `manuscripts/${id}/${n}${half}.jpg` : null;
}
const no = (status, kept = 'no-store', extra) => new Response(status === 404 ? 'Not found\n' : status === 405 ? 'Use GET.\n' : 'Try again.\n', { status, headers: { ...HEAD, 'content-type': 'text/plain; charset=utf-8', 'cache-control': kept, ...extra } });
export async function picture(request, env, path, { wait = null, known = list } = {}) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return no(405, 'no-store', { allow: 'GET, HEAD' });
  const key = keyOf(path, known), only = request.method === 'HEAD'; if (!key || !env.DATA) return no(404);
  const cache = globalThis.caches?.default, near = new Request('https://store.juthoor/' + key), same = tag => (request.headers.get('if-none-match') || '').split(',').some(t => t.trim().replace(/^W\//, '') === tag), head = o => ({ ...HEAD, 'content-type': 'image/jpeg', 'cache-control': MONTH, etag: o });
  const had = await cache?.match(near).catch(() => null); if (had) { const tag = had.headers.get('etag'); return same(tag) ? new Response(null, { status: 304, headers: head(tag) }) : new Response(only ? null : had.body, { headers: head(tag) }); }
  let o; try { o = only ? await env.DATA.head(key) : await env.DATA.get(key); } catch (e) { console.error('a manuscript', e); return no(503); }
  // A picture may still come, so a no is kept for five minutes only
  if (!o) return no(404, 'public, max-age=300'); if (same(o.httpEtag)) { o.body?.cancel?.(); return new Response(null, { status: 304, headers: head(o.httpEtag) }); }
  const r = new Response(only ? null : o.body, { headers: { ...head(o.httpEtag), 'content-length': String(o.size) } }); if (only || !cache) return r;
  const put = cache.put(near, r.clone()).catch(() => {}); wait ? wait(put) : await put; return r;
}
