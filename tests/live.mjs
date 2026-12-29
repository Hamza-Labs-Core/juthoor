// Starts the site as Cloudflare runs it (wrangler dev) and checks the parts Node alone can't: static files, routing and the real rate limiter.
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const kept = fs.mkdtempSync(path.join(os.tmpdir(), 'juthoor-live-'));   // a fresh count every run
const port = 8791, base = `http://127.0.0.1:${port}`, p = spawn('npx', ['wrangler', 'dev', '--local', '--ip', '127.0.0.1', '--port', port, '--persist-to', kept], { env: { ...process.env, WRANGLER_SEND_METRICS: 'false', WRANGLER_HIDE_BANNER: 'true', NO_PROXY: '127.0.0.1' }, detached: true });
let log = '', bad = 0; for (const s of [p.stdout, p.stderr]) s.on('data', d => { log += d; });
const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, x); }, stop = c => { try { process.kill(-p.pid); } catch {} process.exit(c); };
process.on('uncaughtException', e => { console.log(e); stop(1); });
for (let i = 0; ; i++) { try { await fetch(base); break; } catch { if (i > 60) { console.log(log); stop(1); } await new Promise(r => setTimeout(r, 500)); } }
const get = f => fetch(base + f), q = encodeURIComponent('استقاموا');
const h = await get('/'), r = await get('/api/lookup?q=' + q), j = await r.json();
ok('page', h.status === 200 && (await h.text()).includes('main.js') && (await get('/data/s/index.json')).status === 200 && (await get('/llms.txt')).status === 200);
ok('lookup', r.status === 200 && r.headers.get('access-control-allow-origin') === '*' && j.readings[0].root === 'قوم' && j.entries.length > 10, j.entries.length + ' entries');
const c = await get('/api/check?q=' + encodeURIComponent('أصتاذ')), cj = await c.json(); ok('word check', c.status === 200 && cj.words[0].near[0].word === 'أستاذ');
const codes = []; for (let i = 0; i < 45; i++) codes.push((await get('/api/books')).status);
ok('real rate limiter', codes[0] === 200 && codes.includes(429) && codes.every(c => c === 200 || c === 429), `${codes.filter(c => c === 200).length} answered, then ${codes.filter(c => c === 429).length} refused`);
ok('the page itself is never limited', (await get('/')).status === 200);
console.log(bad ? bad + ' failed' : 'all live checks pass'); stop(bad ? 1 : 0);
