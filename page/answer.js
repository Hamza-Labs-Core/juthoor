// What the word means, before anything else: one to three short lines in the books' own words, under the word itself. The whole passages are one tap away.
import { el, bare, ar, wsp } from './lib/dictionary.js'; import * as Said from './lib/said.js'; import { toldAs } from './lib/small.js';
const nfc = s => (s || '').normalize('NFC').replace(/ٱ/g, 'ا'), rest = s => s.replace(/[\u064b-\u0650]$/, ''), LETTER = '[\\u0621-\\u0652\\u0670\\u0671]';
// the print of some books puts the words of an older book in brackets, and an editor what he added: «الكوكب: [النجم]». In one short line the marks say nothing to the reader, and a place in the Quran goes with them
const clean = t => t.replace(/[⟦⟧()«»"]/g, '').replace(/\s*\[(?:[^\]]*[\d٠-٩/][^\]]*\]?|[^\]]*$)/g, '').replace(/[[\]]/g, '').replace(/\s+([،,.؛:])/g, '$1').replace(/\s+/g, ' ').replace(/^[،,.\s]+|[،,:\s]+$/g, '').trim();
// the places of the short lines of a word (build/gists.mjs), found in the passages that the page has anyway
export async function lines(a, key, small) {
  if (!key || !a || a.asRoot) return []; const verb = a.pos === 'verb' || a.kind === 'v', w = nfc(a.listed || a.lex), got = await Said.gists(key).catch(() => null); let l = small ? got?.[bare(toldAs(a.lex)) + '|t'] : got?.[w + (verb ? '|v' : '')] || got?.[rest(w) + (verb ? '|v' : '')];
  if (!l && got && !small) { const flat = s => bare(s), same = Object.keys(got).filter(k => k.endsWith('|v') === verb && flat(k.replace('|v', '')) === flat(w)); if (same.length === 1) l = got[same[0]]; }
  if (!l) return []; const rows = (await Said.raw(key))?.m || []; return l.filter(([i]) => rows[i]).map(([i, from, to]) => ({ i, from, to, t: clean(rows[i][1].replace(/[⟦⟧]/g, ' ').slice(from, to)), books: [...rows[i][2]].map(b => parseInt(b, 16)) }));
}
// what Ibn Faris says that all the words of a root come back to: his own sentence, without the names of its letters before it
export function core(entries, books) {
  const e = entries.find(e => books[e.b]?.id === 'maqayis'), t = e?.start?.[0]; if (!t) return ''; const end = t.search(/[.]/), s = (end < 0 ? t : t.slice(0, end)).trim(), b = bare(s), at = b.match(/(?:يدل|تدل|يدلان|وهو|وهي|معظم بابه|عظم بابه)\s/); if (!at || at.index > 90 || b.length > 210) return '';
  let n = 0, i = 0; const two = /أصلان|أصول|كلمتان|كلمات|ثلاث/.test(b.slice(0, at.index + 30)), from = two ? b.search(/أصل|أصول|كلمت|كلمات|ثلاث/) : at.index; for (; i < s.length && n < from; i++) if (!/[\u064b-\u065f\u0670]/.test(s[i])) n++; while (/[\u064b-\u065f\u0670]/.test(s[i] || '')) i++; return clean(s.slice(i));
}
// one line, with the word in it in the colour of its root
function put(t, word) { const p = el('p'), m = word && t.match(RegExp(`(?<!${LETTER})(?:ال)?${[...bare(word)].join('[\\u064b-\\u0652\\u0670]*')}[\\u064b-\\u0652\\u0670]*(?!${LETTER})`)); if (!m) { p.append(t); return p; } p.append(t.slice(0, m.index), el('b', '', m[0]), t.slice(m.index + m[0].length)); return p; }
// X: { model, books, link, btn, same, visit, short }
export async function answer(X) {
  const m = X.model, a = m.a, box = el('div'); let l = [], word = a?.lex ? rest(nfc(a.lex)) : '';
  if (a?.asRoot) { const c = core(m.entries, X.books); if (!c) return null; box.append(el('p', '', c)); box.append(foot([el('span', '', 'ابن فارس في مقاييس اللغة')])); box.dataset.kind = 'root'; return box; }
  // a slip of the pen: the right word, and what it means. A spoken word: what its lists say that it means, and what the books say of that
  const c = m.check, slip = c?.verdict === 'spelling' && c.write?.[0], told = c?.grade === 'spoken' && (m.guess || !a) && (await X.means?.()), right = slip || told || (c?.grade === 'spoken' && c.write?.[0]) || '';
  if (right && !/ /.test(right) && (m.guess || !a || c.grade === 'spoken')) { const t = await X.short(right), full = t[0] && X.full?.(right) || right; box.dataset.kind = 'right'; const p = el('p', 'right'); p.append(el('small', '', slip ? 'الصواب' : 'معناها'), X.link(full)); box.append(p); for (const x of t.slice(0, 1)) { const q = put(x.t, right); q.className = 'next'; box.append(q); } return box; }
  if (m.guess || !a) return null; l = await lines(a, m.key, m.small); if (!l.length && m.lead) l = [m.lead];
  if (!l.length) return null; l.forEach((x, i) => { const p = put(x.t, word); if (i) p.className = 'next'; p.title = x.books.map(b => X.books[b].title).join('، '); box.append(p); }); box.dataset.long = String(bare(l[0].t).length > 46);
  const by = [...new Set(l.flatMap(x => x.books.slice(0, 1)))]; box.append(foot([el('span', '', by.map(b => X.books[b].title.replace(/ (?:في|والمحيط) .*/, '')).join('، ')), X.btn('كل المعاني', 'every', () => X.same({ tab: 'm', spot: '' }))])); return box;
}
const foot = l => { const p = el('p', 'from'); p.append(...l); return p; };
