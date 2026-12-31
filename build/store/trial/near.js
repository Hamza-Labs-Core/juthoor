export default { async fetch(request, env) {
  if (request.headers.get('x-trial') !== env.TRIAL) return new Response('Not found\n', { status: 404 });
  const { bucket, key, offset, length, hit } = await request.json(), t = performance.now(), b = env[bucket], c = caches.default, id = new Request('https://trial.store/' + bucket + key + offset);
  if (hit) { await c.match(id); return Response.json({ ms: Date.now() - hit }); }
  const a = Date.now(), o = await b.get(key, length ? { range: { offset, length } } : undefined), head = Date.now(), x = await o.arrayBuffer(), all = Date.now(); return Response.json({ head: head - a, all: all - a, size: x.byteLength, at: request.cf.colo });
} };
