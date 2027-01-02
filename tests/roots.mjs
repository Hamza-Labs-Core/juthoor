// The roots after the audit (texts/roots.tsv): nothing is filed under a root that is none, and every old address leads to the right page. usage: node tests/roots.mjs
import fs from 'node:fs'; import { rootKey } from '../page/morph.js'; import { slug } from '../page/lib/names.js';
globalThis.fetch = async u => { try { return new Response(fs.readFileSync(new URL(u))); } catch { return new Response('', { status: 404 }); } };
const D = await import('../page/lib/dictionary.js'); await D.open(); let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : x); }, J = f => JSON.parse(fs.readFileSync(new URL('../page/data/' + f, import.meta.url), 'utf8'));
const ix = J('s/index.json'), at = new Map(ix.r.map(r => [r[0], r])), names = new Set(ix.names), old = Object.entries(ix.old), wsp = k => [...slug(k)].join(' ');
ok('roots that were none are gone', old.length > 500 && !old.some(([r]) => at.has(r)), old.length); ok('and each leads to one that is there', old.every(([, r]) => at.has(r)), old.filter(([, r]) => !at.has(r)).slice(0, 5));
let lost = []; for (const [r, to] of old) { const m = await D.search(wsp(r)); if ((names.has(to) ? !m.small || m.key !== to : m.key !== to || !m.a?.asRoot) || !m.entries.length && at.get(to)[2]) lost.push([r, to, m.key]); } ok(`all ${old.length} old addresses open their root`, !lost.length, JSON.stringify(lost.slice(0, 8)));
lost = []; for (const n of names) { const m = await D.search(wsp(n)); if (m.key !== n || !m.small || m.root?.length || !m.entries.length) lost.push([n, m.key, (m.root || []).join(""), m.entries.length]); } ok(`${names.size} words with no root open their article, and no tree`, !lost.length, JSON.stringify(lost.slice(0, 8)));
// a letter that is not in the heading is never made up: what stands in a root stands in its headings or its text
{ const odd = [...at.keys()].filter(r => !names.has(r) && (!/^[ءبتثجحخدذرزسشصضطظعغفقكلمنهوي]{3,7}$/.test(r))); ok('every root is of root letters, and no letter was made up for an alif', !odd.length, odd.slice(0, 12).join(' ')); }
const F = [['ر ي ه ق و ن', 'رهق'], ['ق ي م', 'قوم'], ['ت ر ث', 'ورث'], ['ج ن د ب', 'جدب']]; for (const [a, r] of F) { const m = await D.search(a); ok(`${a} is ${r}`, m.key === r, m.key); }
const roots = async w => { const a = (await D.search(w)).a; return (a?.roots || [a?.key]).join(' '); };
const T = JSON.parse(fs.readFileSync(new URL('../texts/two-roots.json', import.meta.url), 'utf8')).words, two = w => (T[w] || []).map(x => x[0]).sort().join(' ');
ok('مُتَّخَذ and استَخَذ have the two roots of اتَّخَذ', two('مُتَّخَذ') === 'ءخذ تخذ' && two('استَخَذ') === 'ءخذ تخذ' && two('اتَّخَذ') === 'ءخذ تخذ'); ok('مُؤتَخِذ has one', !Object.keys(T).some(w => /^مُؤتَ?خ/.test(w)));
ok('and so they open', /ءخذ/.test(await roots('مُتَّخَذ')) && /تخذ/.test(await roots('مُتَّخَذ')), await roots('مُتَّخَذ'));
// entries that القاموس had and the site did not
const books = ix.books.map(b => b.id); if (fs.existsSync(new URL('../.data/added.jsonl', import.meta.url))) for (const r of ['ذهب', 'كمل', 'كيل', 'ذنب', 'عشب', 'فيل', 'شجر', 'وهب']) ok(`القاموس explains ${r}`, at.get(r)?.[2] >> books.indexOf('qamus') & 1);
// roots whose article in تهذيب اللغة stood inside another root's, on pages without breaks (قرح under محح) or after a joint heading (وحد under دوح)
for (const r of ['قرح', 'لقح', 'حمق', 'صبح', 'نصح', 'وحد', 'كذب', 'نور', 'عور', 'ضحي']) ok(`تهذيب اللغة explains ${r}`, at.get(r)?.[2] >> books.indexOf('tahdhib') & 1);
// an inflected form of a word whose root is gone, that no list has
for (const [w, r] of [['زلزلت', 'زلل'], ['جلجلت', 'جلل'], ['كبكبوا', 'كبب']]) { const m = await D.search(w); ok(`${w} opens ${r}`, m.key === r && m.entries.length > 3, m.key); }
// the opening of an entry shows nothing of the sign of a page's turn
{ let n = 0; const l = []; for (const f of fs.readdirSync(new URL('../page/data/s', import.meta.url)).filter(f => /^h-\d/.test(f))) for (const r of J('s/' + f)) if (r[1] !== 'words' && Array.isArray(r[6])) { n++; const t = D.opening(r[6]); if (!t.length || /⟦[\d:]*(?!\d*:?\d*⟧)/.test(t.join(' ').replace(/⟦\d+:\d+⟧/g, ''))) l.push(t.join(' ').slice(-30)); } ok(`no opening of ${n} ends inside a page's sign`, n > 50000 && !l.length, l.length + ' ' + l.slice(0, 3).join(' | ')); }
console.log(bad ? `${bad} wrong` : 'roots: all right'); process.exit(bad ? 1 : 0);
