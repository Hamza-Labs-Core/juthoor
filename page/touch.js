// Any Arabic word on the page opens. The word under the finger or the pointer lights up, and the first time the page shows how.
import { modern } from './lib/exact.js';
const AREA = '#more,#strata,#rock,#tell,#aloft .sheet,.v-pane,.v-stand .sheet,dialog', NOT = '#report,button,a,input,summary,label,canvas,.year,[dir=ltr]', L = /[ء-ي\u0671\u064b-\u065f\u0670\u06d6-\u06dc\u06df-\u06e8\u06ea-\u06ed]/, bare = s => s.replace(/[\u064b-\u065f\u0670]/g, '').replace(/ٱ/g, 'ا'), $ = i => document.getElementById(i);
let open, done = 0; try { done = +localStorage.getItem('opened') || 0; } catch {}
function wordAt(x, y) {
  const at = document.caretPositionFromPoint?.(x, y) || (() => { const r = document.caretRangeFromPoint?.(x, y); return r && { offsetNode: r.startContainer, offset: r.startOffset }; })(), n = at?.offsetNode; if (n?.nodeType !== 3 || !n.parentElement?.closest(AREA) || n.parentElement.closest(NOT)) return null;
  // a word can be cut in two where a part of it is coloured, so look past the edges of the piece that was touched
  const all = n.parentElement.closest('p,li,h2,h3,h4,b,summary') || n.parentElement, walk = document.createTreeWalker(all, 4), T = []; let k, whole = '', from = 0; while ((k = walk.nextNode())) { if (k === n) from = whole.length + at.offset; T.push([k, whole.length]); whole += k.data; }
  let a = from, b = from; while (a > 0 && L.test(whole[a - 1])) a--; while (b < whole.length && L.test(whole[b])) b++; const w = modern(whole.slice(a, b)).replace(/ٱ/g, 'ا'); if (bare(w).length < 2) return null; const spot = (p, end) => { const t = T.findLast(([, o]) => end ? o < p : o <= p) || T[0]; return [t[0], p - t[1]]; }, r = document.createRange(); r.setStart(...spot(a)); r.setEnd(...spot(b, true)); const q = r.getBoundingClientRect(); return x >= q.left - 5 && x <= q.right + 5 && y >= q.top - 5 && y <= q.bottom + 5 ? { w, q } : null;
}
const box = (n, a, b) => { const r = document.createRange(); r.setStart(n, a); r.setEnd(n, b); return r.getBoundingClientRect(); };
function light(h) { const p = $('lit'); if (!h) { p.hidden = true; return; } const d = document.querySelector('dialog[open]'); if (p.parentNode !== (d || document.body)) (d || document.body).append(p); const o = d ? { x: d.scrollLeft - d.getBoundingClientRect().left, y: d.scrollTop - d.getBoundingClientRect().top } : { x: scrollX, y: scrollY }, k = h.q.height * .12; p.hidden = false; p.style.cssText = `left:${h.q.left + o.x - 4}px;top:${h.q.top + o.y + k}px;width:${h.q.width + 8}px;height:${h.q.height - 2 * k}px`; }
// three words of the first text in turn, as a finger would pass over them
async function show(still) {
  if (done > 1 || document.querySelector('dialog[open]')) return; const p = [...document.querySelectorAll('.mean>p,.quote,.ex p,.text p,.sense')].find(p => { const r = p.getBoundingClientRect(); return r.height && r.top > 120 && r.bottom < innerHeight; }); if (!p) return; const walk = document.createTreeWalker(p, 4), spots = []; let n; while (spots.length < 3 && (n = walk.nextNode())) { if (n.parentElement.closest(NOT)) continue; for (const m of n.data.matchAll(/[ء-ي\u0671\u064b-\u065f\u0670\u06d6-\u06dc\u06df-\u06e8\u06ea-\u06ed]{4,}/g)) if (spots.length < 3) spots.push([n, m.index, m.index + m[0].length]); }
  shown = true; for (const s of still ? spots.slice(0, 1) : spots) { if (!shown || !s[0].isConnected) return; light({ q: box(...s) }); $('lit').classList.add('demo'); await new Promise(r => setTimeout(r, still ? 2500 : 750)); } if (shown) { light(null); $('lit').classList.remove('demo'); shown = null; }
}
let shown = false, wait, tip;
export const seen = still => { hint(); clearTimeout(wait); if (shown === false) wait = setTimeout(() => show(still), 1200); };
const stop = () => { if (shown) { shown = null; $('lit').classList.remove('demo'); light(null); } };
function hint() { tip ??= $('tip'); const m = [$('more'), $('strata')].some(n => !n.hidden && n.firstChild && n.getBoundingClientRect().top < innerHeight - 160 && n.getBoundingClientRect().bottom > 200); tip.hidden = done > 1 || !m; }
export function start(f) {
  open = f; $('tip').querySelector('button').onclick = () => { done = 2; try { localStorage.setItem('opened', '2'); } catch {} hint(); };
  let raf; document.addEventListener('pointermove', e => { if (e.pointerType === 'touch' || raf) return; raf = requestAnimationFrame(() => { raf = 0; if (e.buttons) return; const h = e.target.closest?.(AREA) ? wordAt(e.clientX, e.clientY) : null; if (h) stop(); if (h || !shown) light(h); document.documentElement.classList.toggle('over', !!h); }); }, { passive: true });
  document.addEventListener('pointerdown', e => { stop(); if (e.pointerType === 'touch') light(e.target.closest?.(AREA) ? wordAt(e.clientX, e.clientY) : null); }, { passive: true });
  document.addEventListener('pointercancel', () => light(null)); let t; addEventListener('scroll', () => { if (!shown) light(null); clearTimeout(t); t = setTimeout(hint, 120); }, { passive: true });
  document.addEventListener('click', e => { if (String(globalThis.getSelection?.() || '') || !e.target.closest?.(AREA) || e.target.closest(NOT)) return; const h = wordAt(e.clientX, e.clientY); if (!h) return light(null); light(null); done++; try { localStorage.setItem('opened', String(done)); } catch {} document.querySelector('dialog[open]')?.close(); open(h.w, e.target.closest('[data-aya]')?.dataset.aya); });
}
