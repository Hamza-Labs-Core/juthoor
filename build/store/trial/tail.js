let born = 0; // is it the first question to this copy of the Worker?
export default { async fetch(request, env) {
  if (request.headers.get('x-trial') !== env.TRIAL) return new Response('Not found\n', { status: 404 });
  const { key, offset, length } = await request.json(), T = Date.now(), first = !born++; await caches.default.match(new Request('https://trial.store/' + key + offset)); const missed = Date.now() - T, a = Date.now();
  const x = await (await env.US.get(key, { range: { offset, length } })).arrayBuffer(); if (request.headers.has('never')) await import('./ballast.js');
  return Response.json({ ms: Date.now() - a, missed, first, size: x.byteLength, at: request.cf.colo });
} };
