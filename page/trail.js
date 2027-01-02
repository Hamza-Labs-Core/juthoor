// Where the reader has been. Every step keeps the word, what was open and how far down the page they were, so back and forward return to the same place.
import { pathOf, wordAt } from './lib/names.js';
const S = { list: [], i: -1 }, KEY = 'trail'; let show, busy = false, id = Math.random().toString(36).slice(2);
const blank = o => ({ q: '', at: 0, verse: '', from: '', part: -1, tab: '', spot: '', sub: {}, seen: {}, open: [], notes: [], pair: null, all: false, y: 0, ...o });
const store = () => { try { sessionStorage.setItem(KEY, JSON.stringify({ ...S, id, list: S.list.slice(-60), i: S.i - Math.max(0, S.list.length - 60) })); } catch {} };
// On the site a word's address is the word itself: /كلمة/كتاب, and /جذر/كتب for a root. A private copy of the page has one address only, so there the word stands
// behind a # as plain letters and digits. That older form, and a typed #word, open the right word on the site too.
export const PATHS = (() => { try { return new URL(document.querySelector('link[rel=canonical]').href).host === location.host || /^(localhost|127\.0\.0\.1)$/.test(location.hostname); } catch { return false; } })();
const hashOf = w => '#w-' + [...w.normalize('NFC').replace(/[^\u0621-\u0652\u0670 ]/g, '')].map(c => c === ' ' ? 'x' : (c.codePointAt(0) - 0x600).toString(16)).join('');
const wordIn = h => { h = h.slice(1); if (!/^w-[0-9a-fx]+$/.test(h)) try { return decodeURIComponent(h); } catch { return ''; } return h.slice(2).replace(/x|../g, s => s === 'x' ? ' ' : String.fromCodePoint(0x600 + parseInt(s, 16))); };
export const address = q => PATHS ? encodeURI(pathOf(q)) : q ? hashOf(q) : '#';
const here = () => location.hash.length > 1 ? wordIn(location.hash) : PATHS ? wordAt(location.pathname) : '';
export const now = () => S.list[S.i], trail = S;
export function keep(o) { if (!now() || busy) return; Object.assign(now(), o); store(); }           // the same step, changed a little
export async function step(o, how, y = scrollY) {                                                                  // a new step
  if (now()) now().y = y; S.list.length = S.i + 1; S.list.push(blank(o)); S.i++; try { history.pushState({ id, i: S.i }, '', address(o.q)); } catch {} store(); await turn(how || 'new');
}
export function go(d) { const i = S.i + d; if (i < 0 || i >= S.list.length) return; if (history.state?.id === id) return history.go(d); move(i); }
async function move(i) { if (now() && !busy) now().y = scrollY; S.i = i; store(); await turn('back'); }
async function turn(how) { busy = true; try { await show(now(), how); } finally { busy = false; } }
export async function start(f) {
  show = f; try { history.scrollRestoration = 'manual'; } catch {} const q = here(); let old; try { old = JSON.parse(sessionStorage.getItem(KEY)); } catch {}
  if (old && history.state?.id === old.id && old.list[history.state.i]) { id = old.id; S.list = old.list; S.i = history.state.i; await turn('back'); }
  else { S.list = [blank({ q })]; S.i = 0; try { history.replaceState({ id, i: 0 }, '', address(q)); } catch {} store(); await turn('new'); }
  addEventListener('popstate', e => { if (e.state?.id === id && S.list[e.state.i]) return move(e.state.i); const w = here(); if (w === now().q) return; S.list.length = S.i + 1; S.list.push(blank({ q: w })); S.i++; try { history.replaceState({ id, i: S.i }, '', address(w)); } catch {} store(); turn('new'); });
  let t; addEventListener('scroll', () => { clearTimeout(t); t = setTimeout(() => keep({ y: scrollY }), 150); }, { passive: true });
}
