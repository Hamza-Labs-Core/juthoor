// A Worker for one measurement, behind a key and taken down afterwards: how long a lesson's words take on Cloudflare itself. It answers with counts, never with a word.
import { checkWords, open } from '../../../worker/check_words.js';
export default { async fetch(request, env) {
  if (request.headers.get('x-trial') !== env.TRIAL) return new Response('Not found\n', { status: 404 });
  const t = Date.now(), was = globalThis.warm; globalThis.warm = true; await open(env); const r = await checkWords(env, await request.json()); return Response.json({ cold: !was, checked: r.checked, right: r.right, not_right: r.not_right.length, left: r.ask_again?.length || 0, wait: Date.now() - t });
} };
