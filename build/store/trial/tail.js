const wait = ms => new Promise(r => setTimeout(r, ms));
export default { async fetch(request, env) {
  if (request.headers.get('x-trial') !== env.TRIAL) return new Response('Not found\n', { status: 404 });
  const { way, key, offset, length } = await request.json(), get = async b => { const o = await env[b].get(key, { range: { offset, length } }); if (!o) throw Error('none'); return [b, await o.arrayBuffer()]; }, T = Date.now();
  const id = new Request('https://trial.store/' + way + key + offset); await caches.default.match(id); const missed = Date.now() - T, a = Date.now(); let second = 0;
  const hedge = async (b, ms) => { const first = get('US'), late = wait(ms).then(() => null), r = await Promise.race([first, late]); if (r) return r; second = 1; return Promise.any([first, get(b)]); };
  const [from, x] = await (way === 'plain' ? get('US') : way === 'far' ? get('EU') : way === 'same80' ? hedge('US', 80) : way === 'same130' ? hedge('US', 130) : way === 'other80' ? hedge('EU', 80) : Promise.any([get('US'), get('US')]));
  return Response.json({ ms: Date.now() - a, missed, second, from, size: x.byteLength, at: request.cf.colo });
} };
