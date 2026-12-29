// The first look at a word: the words never wait for the drawing. Run with: silent (the painter never answers), broken (no canvas can be had), or nothing
import fs from 'node:fs'; import { open, page } from './browser.mjs';
const how = process.argv[2] || 'well', bad = []; const ok = (what, f) => { console.log(f ? 'ok  ' : 'FAIL', what); if (!f) bad.push(what); };
if (how === "silent") { globalThis.PATIENCE = 2500; globalThis.Worker = class { postMessage() {} terminate() { globalThis.ended = true; } }; }
const t0 = Date.now(), b = await open({ width: 412, height: 900, motion: true, silent: how === 'silent' }), words = () => b.all('#leaves .berry');
if (how === 'broken') b.w.HTMLCanvasElement.prototype.getContext = () => null;
for (const [q, least] of [['كتاب', 12], ['جدف', 5], ['علم', 12], ['قلت', 12]]) {
  const t = Date.now(), last = words()[0]; b.$('#q').value = q; b.$('#f').dispatchEvent(new b.w.Event('submit', { cancelable: true })); await b.until(() => words()[0] !== last && words().length >= least && b.text('#word').length > 1);
  ok(`${q}: ${words().length} words are on the page, ready to be touched (${how})`, words().length >= least && words().every(w => (w.tagName !== 'A' || w.getAttribute('href')) && w.textContent.trim())); console.log('     after', Date.now() - t, 'ms'); await b.wait(400);
}
if (how === 'silent') { ok('a painter that does not answer is given up', await b.until(() => globalThis.ended)); }
{ const w = words().find(w => w.tagName === 'A' && w.textContent.trim() !== 'قلت'), t = w.textContent; w.click(); await b.wait(900); ok('a word opens when touched: ' + t.trim(), b.w.location.href !== 'https://x.test/' && b.text('#word').length > 1); }
// the rule that brings the words in is a rule of the page alone
const css = fs.readFileSync(page + '/style.css', 'utf8'); ok('no rule hides the words until the drawing is done', !/\.grow [^{}]*\{[^}]*opacity:0\}/.test(css.replace(/@keyframes[^{]*\{(?:[^{}]*\{[^}]*\})*\}/g, '')) && /animation:early/.test(css));
ok('no strip of books on the edge', !b.$('#core') && !css.includes('#core'));
// the list of files asked for at once must stay complete
{ const html = fs.readFileSync(page + '/index.html', 'utf8'), seen = new Set(), walk = f => { if (seen.has(f)) return; seen.add(f); for (const [, to] of fs.readFileSync(page + '/' + f, 'utf8').matchAll(/^(?:import|export)[^\n;]*?from '([^']+)'/gm)) walk(new URL(to, 'https://x/' + f).pathname.slice(1)); }; walk('main.js');
  const listed = new Set([...html.matchAll(/modulepreload" href="([^"]+)"/g)].map(m => m[1])), miss = [...seen].filter(f => !listed.has(f)), extra = [...listed].filter(f => !seen.has(f)); ok('the first files are asked for at once ' + [...miss, ...extra], !miss.length && !extra.length);
  ok('and they exist', [...html.matchAll(/rel="preload"[^>]* href="([^"]+)"/g)].every(m => fs.existsSync(page + '/' + m[1]))); }
process.exit(bad.length ? 1 : 0);
