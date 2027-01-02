// The ground can rise over the whole page, with all that is in it: the tabs, the meanings, the examples, the books and their handwritten copies.
// Three ways to stand, and the last one chosen is kept for the next word and the next visit:
//   ''      the tree, and the ground under it or beside its foot, as the page opens
//   'half'  on a wide screen: the whole tree on one side, and the ground beside it from the top of the page to its end
//   'full'  the ground alone: in columns where there is room for them, in one column of easy lines where there is not
// The same button brings the tree back as it was. Each side remembers where the reader stood in it.
const html = document.documentElement, $ = i => document.getElementById(i), KEY = 'ground', MIN = 460, GAP = 52;
const read = () => { try { const v = localStorage.getItem(KEY); return v === 'full' || v === 'half' ? v : ''; } catch { return ''; } };
export const G = { on: '', want: read(), back: 0, text: null, stale: false, base: null }; let X, grip;
const phone = () => html.clientWidth < 900;

/* which way it stands now. The first page and two words side by side have no ground to raise */
export function wear(off) {
  const to = off || X.off() || (G.want === 'half' && !X.sized().wide) ? '' : G.want; G.on = to; for (const k of ['full', 'half']) html.classList.toggle('g-' + k, to === k);
  for (const b of grip.querySelectorAll('button')) { const k = b.dataset.g, on = to === k; b.ariaPressed = String(on); b.title = b.ariaLabel = on ? 'أعد الشجرة' : k === 'half' ? 'الشجرة والنص جنبا إلى جنب' : 'وسع النص على الشاشة كلها'; b.lastChild.textContent = on ? 'الشجرة' : k === 'half' ? 'جنبا إلى جنب' : 'وسع النص'; }
}
// the word and its short meaning lie in the sky beside the tree, or at the head of the ground when that has risen
export function say(wide) { const s = $('say'), scene = $('scene'), into = wide || G.on ? scene.parentNode : scene; if (s.parentNode !== into) into.insertBefore(s, into === scene ? $('leaves') : grip); }
// where the ground is painted: how wide it is, and where the root goes down through it
export function bed(at, fresh) { G.base = at; G.stale = !!G.on && !at.wide; if (fresh) { G.back = 0; G.text = null; } return lie(); }
const lie = () => { const at = G.base, W = html.clientWidth; return G.on !== 'full' ? at : { ...at, W, x: Math.round(W * (at.wide ? .04 : W < 900 ? .035 : .07)) }; };

/* the reader's place */
const pin = () => { const t = $('tabbar'), c = getComputedStyle(t); return c.position === 'sticky' ? (parseFloat(c.top) || 0) + t.offsetHeight : G.on ? 0 : $('top').offsetHeight; };
export const edge = () => { const s = $('say'), c = getComputedStyle($('tabbar')); return Math.max(0, s.offsetTop + s.offsetHeight - (c.position === 'sticky' ? parseFloat(c.top) || 0 : 0)); };
const BITS = ':is(#more,#strata):not([hidden]) :is(.finds>li,.chapters>li,.shelf>h3,.head,.text p,.tongue,.accents>li,.way>li,.kin>li)';
function mark() { const p = pin(); for (const n of document.querySelectorAll(BITS)) { const r = n.getBoundingClientRect(); if (r.height && r.bottom > p + 12 && r.top < innerHeight) return { n, over: r.top - p, h: r.height }; } return null; }
function hold(m) { const r = m.n.getBoundingClientRect(); scrollTo(0, Math.max(0, scrollY + r.top - pin() - (m.over >= 0 ? Math.min(m.over, innerHeight * .3) : m.over / m.h * r.height))); }

export async function set(k) {
  const was = G.on, to = k === was ? '' : k, wide = X.sized().wide, in_ = scrollY > X.edge() + 8, m = in_ ? mark() : null, from = scrollY; if (to === was) return; if (!was) G.back = m ? null : from;
  const turn = () => {
    G.want = to; try { to ? localStorage.setItem(KEY, to) : localStorage.removeItem(KEY); } catch {} wear();
    if ((was === 'half') !== (to === 'half') || (!to && G.stale)) bed(X.plant()); say(wide); X.place(lie()); X.written(); flow(); X.level();
    if (!was) { const t = m || (G.text?.n.isConnected && G.text.n.offsetHeight ? G.text : null); t ? hold(t) : scrollTo(0, 0); } else if (to) m ? hold(m) : scrollTo(0, 0); else { G.text = m; m && wide && G.back == null ? hold(m) : scrollTo(0, G.back || 0); }
    X.level(); X.repaint();
  };
  if (!document.startViewTransition || X.still()) return turn(); html.dataset.move = to || 'tree'; const t = document.startViewTransition(turn); t.ready.catch(() => {}); await t.finished.catch(() => {}); delete html.dataset.move;
}

/* columns: each thing goes under the column that is shortest, and stays in it, so that a text that is opened moves only what stands under it */
const LISTS = '#more :is(.finds,.chapters,.tongues)', col = new WeakMap(); let eyes = null;
function list(L) {
  const kids = [...L.children].filter(n => !n.hidden), w = G.on === 'full' && eyes ? L.clientWidth : 0, n = Math.max(1, Math.min(5, Math.floor((w + GAP) / (MIN + GAP)))), was = col.get(L);
  if (n < 2 || L.parentNode.closest('.finds,.chapters,.tongues')) { if (was) { col.delete(L); L.classList.remove('cols'); L.style.height = ''; for (const k of L.children) { k.style.cssText = ''; k.classList.remove('first'); eyes?.unobserve(k); } } return; }
  const c = was?.n === n && was.w === w ? was : { n, w, at: was?.n === n ? was.at : new Map() }, one = (w - GAP * (n - 1)) / n; col.set(L, c); L.classList.add('cols');
  for (const k of kids) { if (k.dataset.w !== String(w)) { k.dataset.w = w; k.style.width = one + 'px'; } eyes.observe(k); } const h = kids.map(k => k.offsetHeight), y = Array(n).fill(0);
  kids.forEach((k, i) => { let q = c.at.get(k); if (q == null) c.at.set(k, q = y.indexOf(Math.min(...y))); k.classList.toggle('first', !y[q]); k.style.insetInlineStart = q * (one + GAP) + 'px'; k.style.top = y[q] + 'px'; y[q] += h[i] + 8; }); L.style.height = Math.max(...y) + 'px';
}
export function flow() { for (const L of document.querySelectorAll(LISTS)) list(L); }

const SVG = d => `<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
export function use(kit) {
  X = kit; grip = $('grip'); for (const [k, d] of [['half', '<path d="M4 5h16v14H4zM13 5v14M15.8 9h2M15.8 12h2M15.8 15h2"/>'], ['full', '<path class="out" d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/><path class="in" d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/><path class="lift" d="M5 15l7-7 7 7"/>']]) { const b = X.btn('', '', () => { if (!pulled) set(k); pulled = false; }); b.dataset.g = k; b.innerHTML = SVG(d); b.append(document.createElement('span')); grip.append(b); } wear(true);
  if (typeof ResizeObserver !== 'undefined') eyes = new ResizeObserver(l => { const L = new Set(l.map(e => e.target.parentNode).filter(Boolean)); for (const n of L) if (col.has(n)) list(n); });
  if (typeof MutationObserver !== 'undefined') new MutationObserver(l => { if (G.on === 'full' && l.some(r => r.target.nodeType === 1 && r.addedNodes.length)) flow(); }).observe($('more'), { childList: true, subtree: true });
  addEventListener('keydown', e => { if (e.key === 'Escape' && G.on && !e.defaultPrevented && !e.target.closest?.('input,textarea,select') && !document.querySelector('dialog[open]') && $('sets').hidden && !X.busy()) set(G.on); }, true);
  /* on a phone the ground is pulled up by its handle, and down again by the same handle or by the page itself once it is at its top */
  let y0 = null, x0 = 0, pulled = false, page = false; const pull = v => v > 0 ? html.style.setProperty('--pull', Math.round(v) + 'px') : html.style.removeProperty('--pull'), far = e => G.on ? e.clientY - y0 : y0 - e.clientY;
  grip.addEventListener('pointerdown', e => { pulled = false; if (!phone()) return; y0 = e.clientY; try { grip.setPointerCapture(e.pointerId); } catch {} }); grip.addEventListener('pointermove', e => { if (y0 != null) { if (far(e) > 6) pulled = true; if (pulled) pull(far(e)); } });
  for (const t of ['pointerup', 'pointercancel']) grip.addEventListener(t, e => { if (y0 == null) return; const v = far(e), tap = !pulled; y0 = null; pull(0); if (t === 'pointerup' && (v > 60 || tap)) { pulled = true; set('full'); } setTimeout(() => { pulled = false; }, 400); });
  addEventListener('touchstart', e => { page = G.on === 'full' && phone() && scrollY <= 0 && e.touches.length === 1 && !e.target.closest?.('#grip,#tabbar,input,dialog'); if (page) { y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; } }, { passive: true });
  addEventListener('touchmove', e => { if (!page) return; const t = e.touches[0], v = t.clientY - y0; if (scrollY > 0 || Math.abs(t.clientX - x0) > Math.max(24, v)) { page = false; y0 = null; return pull(0); } pull(v - 14); }, { passive: true });
  for (const t of ['touchend', 'touchcancel']) addEventListener(t, e => { if (!page) return; const v = e.changedTouches[0].clientY - y0; page = false; y0 = null; pull(0); if (t === 'touchend' && v > 110) set('full'); }, { passive: true });
}
