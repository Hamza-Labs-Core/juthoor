// The text of the books, from the site's own store (R2, docs/STORE.md). It is private: only this Worker reads it. /data/s/e-012.json and its like are asked for as files are, and answered from here.
// build/store/pack.mjs wrote the pieces one after another, each gzipped, and worker/store.json says where each stands. A piece never changes under its short hash, so what is kept near the reader is never old.
import list from './store.json' with { type: 'json' };
const at = new Map(); for (const [kind, [w, runs]] of Object.entries(list.kinds)) at.set(kind, { w, runs: runs.map(([pack, from, sizes, tags]) => { let n = 0; const start = new Uint32Array(sizes.length + 1); sizes.forEach((s, i) => { start[i] = n; n += s; }); start[sizes.length] = n; return { pack, from, start, tags }; }) });
// path: data/s/e-012.json
export function placeOf(path) {
  const m = /^data\/((?:s|said)\/[a-z]+-)(\d+)\.json$/.exec(path), k = m && at.get(m[1]); if (!k) return null; const n = +m[2]; if (String(n).padStart(k.w, '0') !== m[2]) return null;
  for (const r of k.runs) if (n >= r.from && n - r.from < r.start.length - 1) { const i = n - r.from; return r.start[i + 1] === r.start[i] ? null : { key: `packs/${r.pack}.bin`, offset: r.start[i], length: r.start[i + 1] - r.start[i], tag: r.tags.slice(i * 8, i * 8 + 8) }; }
  return null;
}
const near = (x, how) => new Request(`https://store.juthoor/${how}/${x.key}/${x.offset}`), YEAR = 'public, max-age=31536000';
async function read(env, x) {
  for (let i = 0; ; i++) try { const o = await env.STORE.get(x.key, { range: { offset: x.offset, length: x.length } }); if (!o) throw Error('not in the store: ' + x.key); return await o.arrayBuffer(); } catch (e) { if (i) throw e; }      // a read that fails is tried once more
}
// for the Worker itself: the text of a piece
export async function text(env, x) {
  const c = globalThis.caches?.default, had = await c?.match(near(x, 'text')).catch(() => null); if (had) return had.text();
  const t = await new Response(new Response(await read(env, x)).body.pipeThrough(new DecompressionStream('gzip'))).text(); await c?.put(near(x, 'text'), new Response(t, { headers: { 'cache-control': YEAR } })).catch(() => {}); return t;
}
// for the page: the piece as it lies in the store, still packed. null when it is none of ours
export async function serve(request, env, ctx, path) {
  const x = placeOf(path); if (!x) return null; const etag = `"${x.tag}"`, head = { 'content-type': 'application/json', etag, 'cache-control': 'public, max-age=0, must-revalidate', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex' };
  if ((request.headers.get('if-none-match') || '').split(',').some(t => t.trim().replace(/^W\//, '') === etag)) return new Response(null, { status: 304, headers: head });
  const c = globalThis.caches?.default; let had = await c?.match(near(x, 'packed')).catch(() => null), b = had ? await had.arrayBuffer() : null;
  if (!b) { b = await read(env, x); ctx?.waitUntil(c?.put(near(x, 'packed'), new Response(b, { headers: { 'cache-control': YEAR, 'content-type': 'application/octet-stream' } })).catch(() => {})); }
  return new Response(request.method === 'HEAD' ? null : b, { encodeBody: 'manual', headers: { ...head, 'content-encoding': 'gzip', 'server-timing': `store;desc=${had ? 'near' : 'read'}` } });
}
// One large file of it, whole: the table of the word check. What is kept near the reader is asked first
export async function whole(env, key) {
  const c = globalThis.caches?.default, id = new Request(`https://store.juthoor/whole/${key}`), had = await c?.match(id).catch(() => null); if (had) return had.arrayBuffer();
  for (let i = 0; ; i++) try { const o = await env.STORE.get(key); if (!o) throw Error('not in the store: ' + key); const b = await o.arrayBuffer(); await c?.put(id, new Response(b, { headers: { 'cache-control': 'public, max-age=31536000' } })).catch(() => {}); return b; } catch (e) { if (i) throw e; }
}
