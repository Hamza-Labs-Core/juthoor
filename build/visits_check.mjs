// Is a visit to the live site counted? It opens the site in Chrome as a reader does, then a second word from the search box, and says whether Cloudflare's counter is on the page and what it sends (docs/VISITS.md).
// It makes two visits of its own in the count. It has no key and prints only addresses and outcomes. usage: node build/visits_check.mjs [https://juthoor.hamzalabs.dev]     needs Chrome
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { spawn } from 'node:child_process';
const site = process.argv[2] || 'https://juthoor.hamzalabs.dev', wait = ms => new Promise(f => setTimeout(f, ms)), home = fs.mkdtempSync(path.join(os.tmpdir(), 'chrome-'));
const chrome = spawn(process.env.CHROME || 'google-chrome', ['--headless=new', '--remote-debugging-port=9333', `--user-data-dir=${home}`, '--no-first-run', 'about:blank'], { stdio: 'ignore' });
let info; for (let i = 0; i < 60 && !info; i++) { await wait(250); info = await fetch('http://127.0.0.1:9333/json/version').then(r => r.json()).catch(() => null); }
const tab = await (await fetch('http://127.0.0.1:9333/json/new?about:blank', { method: 'PUT' })).json(), ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise(f => { ws.onopen = f; });
let n = 0, bad = 0; const got = new Map(), sent = new Map(), at = Date.now(), ok = (what, yes, more = '') => { console.log(yes ? 'ok  ' : 'FAIL', what, more); if (!yes) bad++; };
const counter = u => /cloudflareinsights\.com|\/cdn-cgi\/rum/.test(u), short = u => { const x = new URL(u); return x.host + x.pathname; };
ws.onmessage = e => {
  const m = JSON.parse(e.data), p = m.params; if (m.id) { got.get(m.id)?.(m.result); got.delete(m.id); return; }
  if (m.method === 'Network.requestWillBeSent' && counter(p.request.url)) { let page = ''; try { const b = JSON.parse(p.request.postData); page = decodeURI(new URL(b.location).pathname); } catch {} sent.set(p.requestId, { url: short(p.request.url), kind: p.request.method, page, t: Date.now() - at }); }
  if (m.method === 'Network.responseReceived' && sent.has(p.requestId)) sent.get(p.requestId).status = p.response.status;
  if (m.method === 'Network.loadingFailed' && sent.has(p.requestId)) sent.get(p.requestId).failed = p.errorText;
};
const send = (method, params = {}) => new Promise(f => { const id = ++n; got.set(id, f); ws.send(JSON.stringify({ id, method, params })); }), js = async x => (await send('Runtime.evaluate', { expression: x, awaitPromise: true, returnByValue: true })).result?.value;
const said = () => [...sent.values()].filter(x => x.kind === 'POST'), ready = async () => { for (let i = 0; i < 120 && !(await js(`document.documentElement.dataset.ready === '1'`)); i++) await wait(250); await wait(4000); };
await send('Page.enable'); await send('Network.enable'); await send('Page.navigate', { url: `${site}/${encodeURI('كلمة/كتاب')}` }); await ready();
const tags = await js(`[...document.scripts].map(s => s.src).filter(s => /cloudflareinsights/.test(s))`); ok("Cloudflare's counter is on the page, once", tags?.length === 1, (tags || []).map(short).join());
ok('  and it loads', [...sent.values()].some(x => /cloudflareinsights/.test(x.url) && x.status === 200)); const first = said().length;
await js(`(() => { document.getElementById('q').value = 'صبر'; document.getElementById('f').requestSubmit(); })()`); await wait(1000); await ready(); const second = said().length; console.log('now at', decodeURI(await js('location.pathname')));
if (process.env.LOOK) { console.log('settings:', await js(`Object.keys(JSON.parse(document.querySelector('script[data-cf-beacon]').dataset.cfBeacon)).join()`)); const t = await (await fetch(tags[0])).text(); console.log('length', t.length); for (const w of ['pushState', 'visibilitychange', 'spa']) for (let i = t.indexOf(w), k = 0; i >= 0 && k < 6; i = t.indexOf(w, i + 400), k++) console.log(`[${w} ${i}]`, t.slice(Math.max(0, i - 500), i + 700)); await js(`(() => { document.getElementById('q').value = 'قلب'; document.getElementById('f').requestSubmit(); })()`); await wait(1000); await ready(); console.log('after a third word:', said().length); }
await send('Page.navigate', { url: 'about:blank' }); await wait(3000);
for (const x of said()) console.log(' ', x.kind, x.url, x.status || x.failed || 'no answer seen', x.page, x.t + ' ms'); ok('the first word is counted', said().some(x => /كتاب/.test(x.page)), `${first} sent before the second word`); ok('the second word is counted, with no new page load', said().some(x => /صبر/.test(x.page)), `${second - first} sent on it`);
chrome.kill(); console.log(bad ? `${bad} failed` : 'all right'); process.exit(bad ? 1 : 0);
