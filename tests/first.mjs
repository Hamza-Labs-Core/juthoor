// The first look at a word: every word comes with its branch, soon, and none is ever lost. Run with: silent (the painter never answers), broken (no canvas can be had), still (the reader wants nothing to move), or nothing
import fs from 'node:fs'; import { open, page } from './browser.mjs';
const SLOW = process.env.CI ? 1.6 : 1;                      // GitHub's machines are shared, and some run at half the pace
const how = process.argv[2] || 'well', bad = []; const ok = (what, f) => { console.log(f ? 'ok  ' : 'FAIL', what); if (!f) bad.push(what); };
if (how === "silent") { globalThis.PATIENCE = 2500; globalThis.Worker = class { postMessage() {} terminate() { globalThis.ended = true; } }; }
const t0 = Date.now(), b = await open({ width: 412, height: 900, motion: how !== 'still', silent: how === 'silent' }), words = () => b.all('#leaves .berry');
if (how === 'broken') b.w.HTMLCanvasElement.prototype.getContext = () => null;
const L = b.$('#leaves'), hidden = () => L.classList.contains('grow') && !L.classList.contains('shown') && !L.classList.contains('plain') ? b.all('#leaves :is(.berry,.blade,.wazn)').filter(w => !w.classList.contains('in')) : [], lines = () => b.all('#tree svg path').length;
for (const [q, least] of [['كتاب', 12], ['جدف', 5], ['علم', 12], ['قلت', 12]]) {
  const t = Date.now(), last = words()[0]; b.$('#q').value = q; b.$('#f').dispatchEvent(new b.w.Event('submit', { cancelable: true })); await b.until(() => words()[0] !== last && words().length >= least && b.text('#word').length > 1); const t1 = Date.now(), n = words().length, first = hidden().length;
  ok(`${q}: ${n} words are there to be touched (${how})`, n >= least && words().every(w => (w.tagName !== 'A' || w.getAttribute('href')) && w.textContent.trim()));
  if (how === 'broken' || how === 'still') { await b.until(() => how === 'still' || (lines() > words().length && !hidden().length)); await b.wait(50); ok('   and none is hidden, for each has a branch', !hidden().length && (how === 'still' || lines() > words().length)); }
  else { ok('   none hangs in the air before the tree is there', first === b.all('#leaves :is(.berry,.blade,.wazn)').length); let half = 0; await b.until(() => { half ||= hidden().length < first ? Date.now() - t1 : 0; return !hidden().length; }); ok(`   the first comes after ${half} ms and the last after ${Date.now() - t1}`, !hidden().length && half < 2200 * SLOW && Date.now() - t1 < 4500 * SLOW); }
  await b.wait(400);
}
if (how !== 'broken' && how !== 'still') { for (const e of ['wheel', 'touchmove', 'keydown']) { const last = words()[0]; b.$('#q').value = { wheel: 'صبر', touchmove: 'روح', keydown: 'قطع' }[e]; b.$('#f').dispatchEvent(new b.w.Event('submit', { cancelable: true })); await b.until(() => words()[0] !== last && words().length > 4); await b.wait(150); const n = hidden().length, t = Date.now(); b.w.document.body.dispatchEvent(e === 'keydown' ? new b.w.KeyboardEvent(e, { key: 'PageDown', bubbles: true }) : new b.w.Event(e, { bubbles: true })); await b.until(() => !hidden().length); ok(`${e} ends the growth (${n} words, ${Date.now() - t} ms)`, n > 4 && Date.now() - t < 900); } }
if (how === 'silent') { ok('a painter that does not answer is given up', await b.until(() => globalThis.ended)); }
{ const w = words().find(w => w.tagName === 'A' && w.textContent.trim() !== 'قلت'), t = w.textContent; w.click(); await b.wait(900); ok('a word opens when touched: ' + t.trim(), b.w.location.href !== 'https://x.test/' && b.text('#word').length > 1); }
// the rule that brings the words in is a rule of the page alone
const css = fs.readFileSync(page + '/style.css', 'utf8'); const rules = css.replace(/\/\*[^]*?\*\//g, '').replace(/@keyframes[^{]*\{(?:[^{}]*\{[^}]*\})*\}/g, '').match(/[^{}]*:is\(\.berry[^{}]*\{[^}]*opacity:0[^}]*\}/g) || []; ok('a word is hidden by one rule alone, and only while its branch is on its way', rules.length === 1 && /^\s*\.grow:not\(\.shown\):not\(\.plain\)[^{]*:not\(\.in\)\{/.test(rules[0]));
ok('no strip of books on the edge', !b.$('#core') && !css.includes('#core'));
// the list of files asked for at once must stay complete
{ const html = fs.readFileSync(page + '/index.html', 'utf8'), seen = new Set(), walk = f => { if (seen.has(f)) return; seen.add(f); for (const [, to] of fs.readFileSync(page + '/' + f, 'utf8').matchAll(/^(?:import|export)[^\n;]*?from '([^']+)'/gm)) walk(new URL(to, 'https://x/' + f).pathname.slice(1)); }; walk('main.js');
  const listed = new Set([...html.matchAll(/modulepreload" href="([^"]+)"/g)].map(m => m[1])), miss = [...seen].filter(f => !listed.has(f)), extra = [...listed].filter(f => !seen.has(f)); ok('the first files are asked for at once ' + [...miss, ...extra], !miss.length && !extra.length);
  ok('and they exist', [...html.matchAll(/rel="preload"[^>]* href="([^"]+)"/g)].every(m => fs.existsSync(page + '/' + m[1]))); }
process.exit(bad.length ? 1 : 0);
