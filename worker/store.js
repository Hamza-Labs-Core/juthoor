// The text of the books, from the site's own store (R2, docs/STORE.md). It is private: only this Worker reads it. /data/s/e-012.json and its like are asked for as files are, and answered from here.
// build/store/pack.py wrote the pieces one after another, each gzipped, and worker/store.json says where each stands. A piece never changes under its short hash, so what is kept near the reader is never old.
import list from './store.json' with { type: 'json' };
const at = new Map(); for (const [kind, [w, runs]] of Object.entries(list.kinds)) at.set(kind, { w, runs: runs.map(([pack, from, sizes, tags]) => { let n = 0; const start = new Uint32Array(sizes.length + 1); sizes.forEach((s, i) => { start[i] = n; n += s; }); start[sizes.length] = n; return { pack, from, start, tags }; }) });
// path: data/s/e-012.json
export function placeOf(path) {
  const m = /^data\/((?:s|said|lib)\/[a-z]+-)(\d+)\.json$/.exec(path), k = m && at.get(m[1]); if (!k) return null; const n = +m[2]; if (String(n).padStart(k.w, '0') !== m[2]) return null;
  for (const r of k.runs) if (n >= r.from && n - r.from < r.start.length - 1) { const i = n - r.from; return r.start[i + 1] === r.start[i] ? null : { key: `packs/${r.pack}.bin`, offset: r.start[i], length: r.start[i + 1] - r.start[i], tag: r.tags.slice(i * 8, i * 8 + 8) }; }
  return null;
}
// There are two copies, one in Europe and one in North America. A Worker lives in one place, so it asks the nearer one for as long as it lives, and the other when that fails
let far = false; export const from = request => { if (request.cf?.continent) far = /^(NA|SA)$/.test(request.cf.continent); };
const copies = env => (env.STORE_US ? (far ? [env.STORE_US, env.STORE] : [env.STORE, env.STORE_US]) : [env.STORE, env.STORE]);
const near = x => new Request(`https://store.juthoor/${x.key}/${x.offset}`), YEAR = 'public, max-age=31536000';
async function read(env, x) { let e; for (const b of copies(env)) try { const o = await b.get(x.key, { range: { offset: x.offset, length: x.length } }); if (o) return await o.arrayBuffer(); e = Error('not in the store: ' + x.key); } catch (why) { e = why; } throw e; }
// Keeps the Worker up until a piece is kept near the reader, so that no reader waits for that. Outside Cloudflare, in the tests, it is waited for
const later = await import('cloudflare:workers').then(m => m.waitUntil, () => null);
// the piece, packed: kept near the reader, or read
async function packed(env, x) {
  const c = globalThis.caches?.default, had = await c?.match(near(x)).catch(() => null); if (had) return [await had.arrayBuffer(), 'near']; const b = await read(env, x);
  if (c) { const p = c.put(near(x), new Response(b, { headers: { 'cache-control': YEAR, 'content-type': 'application/octet-stream' } })).catch(() => {}); if (later) later(p); else await p; } return [b, 'read'];
}
// for the Worker itself: the text of a piece
export const text = async (env, x) => new Response(new Response((await packed(env, x))[0]).body.pipeThrough(new DecompressionStream('gzip'))).text();
// for the page: the piece as it lies in the store, still packed. null when it is none of ours
export async function serve(request, env, path) {
  const x = placeOf(path); if (!x) return null; const etag = `"${x.tag}"`, head = { 'content-type': 'application/json', etag, 'cache-control': 'public, max-age=0, must-revalidate', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex' };
  if ((request.headers.get('if-none-match') || '').split(',').some(t => t.trim().replace(/^W\//, '') === etag)) return new Response(null, { status: 304, headers: head });
  const t = Date.now(), [b, how] = await packed(env, x);
  return new Response(request.method === 'HEAD' ? null : b, { encodeBody: 'manual', headers: { ...head, 'content-encoding': 'gzip', 'server-timing': `store;desc=${how};dur=${Date.now() - t}` } });
}
// One large file of it, whole: the table of the word check. What is kept near the reader is asked first
export async function whole(env, key) {
  const c = globalThis.caches?.default, id = new Request(`https://store.juthoor/whole/${key}`), had = await c?.match(id).catch(() => null); if (had) return had.arrayBuffer();
  let e; for (const s of copies(env)) try { const o = await s.get(key); if (!o) throw Error('not in the store: ' + key); const b = await o.arrayBuffer(), p = c?.put(id, new Response(b, { headers: { 'cache-control': YEAR } })).catch(() => {}); if (later && p) later(p); else await p; return b; } catch (why) { e = why; } throw e;
}
