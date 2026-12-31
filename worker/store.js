// The site's own store (R2, docs/STORE.md). It is private: only this Worker and the publishing run read it.
// One large file of it, whole: the table of the word check. What is kept near the reader is asked first
export async function whole(env, key) {
  const c = globalThis.caches?.default, id = new Request(`https://store.juthoor/whole/${key}`), had = await c?.match(id).catch(() => null); if (had) return had.arrayBuffer();
  for (let i = 0; ; i++) try { const o = await env.STORE.get(key); if (!o) throw Error('not in the store: ' + key); const b = await o.arrayBuffer(); await c?.put(id, new Response(b, { headers: { 'cache-control': 'public, max-age=31536000' } })).catch(() => {}); return b; } catch (e) { if (i) throw e; }
}
