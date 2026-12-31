const wait = ms => new Promise(r => setTimeout(r, ms));
export default { async fetch(request, env) {
  if (request.headers.get('x-trial') !== env.TRIAL) return new Response('Not found\n', { status: 404 });
  const { way, key, offset, length } = await request.json(), get = async b => (await (await env[b].get(key, { range: { offset, length } })).arrayBuffer()).byteLength, T = Date.now(); let second = 0;
  const after = async (b, ms) => { const first = get('US'), r = await Promise.race([first, wait(ms)]); if (r) return r; second = 1; return Promise.any([first, get(b)]); };
  await (way === 'plain' ? get('US') : way === 'twice at once' ? Promise.any([get('US'), get('US')]) : way === 'again after 150' ? after('US', 150) : after('EU', 150));
  return Response.json({ ms: Date.now() - T, second, at: request.cf.colo });
} };
