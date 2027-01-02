// Runs for /api/* and /mcp (run_worker_first in wrangler.jsonc) and for an address that is not a file, such as /كلمة/كتاب (pages.js) or a page of a manuscript (manuscripts.js). The files never reach this code.
import { BadRequest } from './refuse.js';
import { report, sweep } from './reports.js';
export { Reports } from './reports.js';
import { voice, keeper } from './voice.js';
import { recite } from './recite.js';
import { keyed } from './key.js';
import { serve, from } from './store.js';
import { slower } from './crawlers.js';
import { picture } from './manuscripts.js';
import site from '../site.json' with { type: 'json' };
export { Voices } from './voice.js';

// What looks words up is large, and takes a tenth of a second to set up. A page asks for the text of its books far more often, and that needs none of it, so it is made ready when the first word is looked up
let words; const ready = () => words ||= Promise.all([import('./api.js'), import('./check.js'), import('./mcp.js'), import('./pages.js')]).then(l => Object.assign({}, ...l)).catch(e => { words = null; throw e; });
const OPEN = { 'access-control-allow-origin': '*', 'x-content-type-options': 'nosniff' };
const say = (code, message, status, extra) => Response.json({ error: { code, message } }, { status, headers: extra });

// One caller is one IPv4 address, or one IPv6 /64, since a single connection usually holds a whole /64.
export function callerOf(ip) {
  if (!ip?.includes(':')) return ip || 'unknown';
  const [a, b = ''] = ip.toLowerCase().split('::'), x = a.split(':').filter(Boolean), y = b.split(':').filter(Boolean);
  const full = ip.includes('::') ? [...x, ...Array(Math.max(0, 8 - x.length - y.length)).fill('0'), ...y] : x;
  return full.slice(0, 4).map(h => h.replace(/^0+(?=.)/, '')).join(':') + '::/64';
}

export default {
  async scheduled(event, env) { await sweep(env); },
  async fetch(request, env, ctx) {
    const url = new URL(request.url), caller = callerOf(request.headers.get('cf-connecting-ip')); let r;
    try {
      if (url.pathname.startsWith('/manuscripts/')) return await slower(request, env) || await picture(request, env, url.pathname, { wait: p => ctx?.waitUntil(p) });
      from(request); const piece = request.method === 'GET' || request.method === 'HEAD' ? await serve(request, env, url.pathname.slice(1)) : null; if (piece) return piece;
      // A file that is not here yet, asked for in the seconds while a new version of the site spreads: a plain no, that nobody keeps. A kept one would leave the page broken for as long as it is kept
      if (/\.(js|css|json|txt|xml|woff2|webp|png|jpg|svg|ico|webmanifest|map)$/i.test(url.pathname)) return new Response('Not found\n', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'x-content-type-options': 'nosniff', 'cache-control': 'no-store' } });
      if (!/^\/(api(\/|$)|mcp$)/.test(url.pathname)) return request.method === 'GET' || request.method === 'HEAD' ? await slower(request, env) || await (await ready()).page(request, env, ctx) : say('method_not_allowed', 'Use GET.', 405, { allow: 'GET' });
      if (url.pathname === '/api/report') return await report(request, env, caller);
      if (url.pathname === '/api/voice') {
        if (request.headers.has('authorization')) return !(await env.LISTENER.limit({ key: 'keeper' })).success ? say('too_many_requests', 'Wait a minute.', 429) : await keyed(request, env) ? await keeper(request, env, { site }) : say('not_found', 'No such page.', 404);
        return await voice(request, env, caller, { site, wait: p => ctx?.waitUntil(p), forms: async w => (await (await ready()).lexicon(env).analyze(w.replace(/[\u064b-\u0652\u0670]/g, ''))).list.filter(a => a.x !== 'guess').map(a => a.diac) });
      }
      if (url.pathname === '/api/recite') return await recite(request, env, caller, { site, wait: p => ctx?.waitUntil(p) });
      if (request.method === 'OPTIONS') r = new Response(null, { status: 204, headers: { 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type, accept, mcp-protocol-version, mcp-method, mcp-name', 'access-control-max-age': '86400' } });
      // the page asks for itself when a browser says so. A program that says the same gets the page's limit for this one question, and no other
      else if (!(await (url.pathname === '/api/check' && request.headers.get('sec-fetch-site') === 'same-origin' ? env.READER : env.CALLER).limit({ key: caller })).success)
        r = say('too_many_requests', 'Too many requests from this address. Wait a minute, then go on more slowly. The limits are in /llms.txt.', 429, { 'retry-after': '60' });
      else if (url.pathname === '/mcp') r = await (await ready()).mcp(request, env);
      else if (request.method !== 'GET' && request.method !== 'HEAD') r = say('method_not_allowed', 'Use GET.', 405, { allow: 'GET' });
      else if (url.pathname === '/api/lookup') { const p = url.searchParams; r = Response.json(await (await ready()).lookup(env, { q: p.get('q'), reading: p.get('reading') ?? undefined, book: p.get('book') ?? undefined, chars: p.get('chars') ?? undefined }), { headers: { 'cache-control': 'public, max-age=86400' } }); }
      else if (url.pathname === '/api/books') r = Response.json((await ready()).listBooks(), { headers: { 'cache-control': 'public, max-age=86400' } });
      else if (url.pathname === '/api/check') { const p = url.searchParams; const w = await ready(); if (!p.has('spelling')) w.lexicon(env); r = Response.json(p.has('spelling') ? await w.spelling(env, p.get('spelling')) : await w.checkWords(env, p.get('q')), { headers: { 'cache-control': 'public, max-age=86400' } }); }
      else r = say('not_found', 'There is /api/lookup, /api/check and /api/books. See /llms.txt.', 404);
    } catch (e) {
      if (e instanceof BadRequest) r = say('bad_request', e.message, 400);
      else { console.error(e); if (/^\/api\/(report|voice|recite)$/.test(url.pathname)) return say('server_error', 'It failed. Try again.', 500); r = say('server_error', 'The lookup failed. Try again.', 500); }
    }
    r = new Response(r.body, r); r.headers.set('x-robots-tag', 'noindex'); for (const [k, v] of Object.entries(OPEN)) r.headers.set(k, v);
    return r;
  },
};
