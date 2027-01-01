// A shadda is a letter and not a haraka (page/lib/letters.js), a word names the others that have its letters, and a word that the books call a tribe says so in its meanings (build/peoples.mjs).
import fs from 'fs'; import { sameLetters, skeleton, plainEnd } from '../page/lib/letters.js'; import { TWIN, fileOf, letters } from '../page/lib/placed.js'; import { which } from '../page/lib/which.js'; import { same } from '../page/lib/exact.js'; import { agree, tail } from '../page/lib/found.js'; import { fits } from '../page/lib/kin.js'; import { sounds } from '../page/lib/names.js'; import { open } from './browser.mjs'; import { mend, odd } from '../page/lib/ta.js';
let bad = 0; const D = new URL('../page/data/', import.meta.url), J = f => JSON.parse(fs.readFileSync(new URL(f, D), 'utf8')), ok = (t, v, more = '') => { console.log(v ? 'ok  ' : 'FAIL', t, v ? '' : more); if (!v) bad++; };
const bare = w => w.normalize('NFC').replace(/[\u064b-\u0652\u0670]/g, ''), noShadda = w => w.normalize('NFC').replace(/[\u0651\u0652]/g, '');
ok('a doubled letter is counted twice, and harakat are not', skeleton('غَفَّار') === 'غففار' && skeleton('غِفَار') === skeleton('غُفَار') && skeleton('رَبّ') === 'ربب' && skeleton('نَّجْم') === 'نجم');

/* over every word of the books */
const files = fs.readdirSync(new URL('w/', D)), all = files.flatMap(f => Object.entries(J('w/' + f)).filter(([k, l]) => /^[\u0621-\u064a]+$/.test(k) && Array.isArray(l))); let words = 0, sets = 0, uneven = [], ends = [], mixed = [], drop = {}, pairs = 0;
for (const [, l] of all) {
  const own = l.filter(r => parseInt(r[2], 16)); for (const r of own) {
    const verb = r[2].at(-1) === 'v', set = sameLetters(r[0], verb, l, TWIN), key = s => s.map(o => o.t).join(' '); words++; if (set.filter(o => o.on).length !== 1) uneven.push(r[0]); if (set.length < 2) continue; sets++;
    for (const o of set) { if (/[\u064b-\u064d]\u0651?$|[\u064f\u0650]\u0651?$/.test(o.t)) ends.push(o.t); if (skeleton(o.w) !== skeleton(r[0])) mixed.push(r[0] + ' ' + o.t); const back = sameLetters(o.w, o.v ?? /\u064e$/.test(o.t), l, TWIN); if (key(back) !== key(set)) uneven.push(r[0] + ' ' + o.t); }
  }
  // two words of the list that differ in a shadda, with the letters after it written in full, are never taken for one
  const at = w => w.normalize('NFC').match(/[\u0621-\u064a][\u064b-\u0652\u0670]*/g) || [], clear = (a, b) => { const x = at(a), y = at(b); return x.every((c, i) => { const p = c.includes('\u0651'), q = y[i]?.includes('\u0651'); return p === q || i === x.length - 1 || /[\u064b-\u0650\u0652]/.test(p ? y[i] : c); }); };
  for (const r of own) for (const s of own) if (r !== s && /\u0651/.test(r[0]) && clear(r[0], s[0]) && (r[0].match(/\u0651/g).length > (s[0].match(/\u0651/g) || []).length) && bare(r[0]) === bare(s[0]) && noShadda(r[0]) === noShadda(s[0]) && skeleton(r[0]) !== skeleton(s[0])) { pairs++; const a = r[0].normalize('NFC'), b = s[0].normalize('NFC') + (/\u0651[\u064b-\u0650]?$/.test(a) ? '\u064f' : ''), c = bare(a);
    for (const [n, one] of [['sounds', sounds(a) === sounds(b)], ['which', which(a, b) > 0 && /[\u064b-\u0650]$/.test(b)], ['same', same(a, b, true) > 1 || same(b, a, true) > 1], ['agree', agree(tail(a, c), tail(b, c))], ['fits', fits(a, b)]]) if (one) (drop[n] ??= []).push(`${a}/${b}`); }
}
ok(`each of ${words} words stands once among the words of its letters, and ${sets} name the same others whichever is open`, !uneven.length, uneven.length + ' ' + uneven.slice(0, 9)); ok('none with the ending that a sentence gives', !ends.length, ends.slice(0, 9)); ok('none with a letter more or less', !mixed.length, mixed.slice(0, 9));
ok(`${pairs} pairs that differ in a shadda alone are two words everywhere`, !Object.keys(drop).length, Object.entries(drop).map(([k, v]) => k + ' ' + v.length + ' ' + v.slice(0, 6)).join(' | '));

/* the letter before ة */
const wrong = all.flatMap(([, l]) => l.filter(r => parseInt(r[2], 16) && odd(r[0])).map(r => r[0])); ok('no word of the books has another mark than a fatha before its ة', !wrong.length, wrong.length + ' ' + wrong.slice(0, 9));
const of = w => J(fileOf(w).slice(5))[letters(w)] || [], ID = J('s/page.json').books.map(b => b.id), in_ = (w, b) => of(w).some(r => r[0].normalize('NFC') === w.normalize('NFC') && parseInt(r[2], 16) >> ID.indexOf(b) & 1); const to = async w => (await mend(w, of, async () => '')).normalize('NFC');
for (const [w, is] of [['ذُرِيِّة', 'ذُرِّيَّة'], ['الذُّرِيِّةُ', 'الذُّرِّيَّةُ'], ['نُغْبُة', 'نُغْبَة'], ['شِيَعُة', 'شِيعَة'], ['طُفُولِيِّة', 'طُفُولِيَّة'], ['غُدٌة', 'غُدَّة'], ['رَضَّيْة', 'رَضَّى'], ['صِغْوُة', 'صِغْوَة'], ['صَغْوُة', 'صَغْوَة'], ['كِتَابَة', 'كِتَابَة'], ['غَفَّارَة', 'غَفَّارَة']]) { const got = await to(w); ok(`  ${w} leads to ${is}`, got === is.normalize('NFC'), got); }
ok('القاموس counts for ذُرِّيَّة, and for the other reading of it that the root has', in_('ذُرِّيَّة', 'qamus') && in_('ذِرِّيَّة', 'qamus')); ok('صِغْوَة stands beside صَغْوَة', in_('صِغْوَة', 'taj') && in_('صَغْوَة', 'taj')); ok('a word that a book gives beside another is kept', in_('فُجْوَة', 'sihah') && in_('فَجْوَة', 'sihah'));
ok('no verb with a pronoun stands as a noun', !['صَوَّحَة', 'حَاجَيْة', 'بَيَّنْة', 'شَاكَرْة'].some(w => of(w).some(r => r[0].normalize('NFC') === w.normalize('NFC') && parseInt(r[2], 16))));

/* the tribes */
const row = w => (J(fileOf(w).slice(5))[letters(w)] || []).filter(r => r[3]?.folk && which(w, r[0])), folk = all.flatMap(([, l]) => l.filter(r => r[3]?.folk)); ok(`${folk.length} words are the names of tribes, by the rule`, folk.length > 900 && folk.length < 1600);
for (const w of ['غِفَار', 'قُرَيْش', 'هُذَيْل', 'ثَقِيف', 'خُزَاعَة', 'تَمِيم', 'أَسْلَم', 'جُهَيْنَة', 'أَوْس', 'خَزْرَج', 'غَطَفَان', 'كِنَانَة', 'هَمْدَان', 'مُزَيْنَة']) ok(`  ${w}`, row(w).length > 0); for (const w of ['غَفَّار', 'غُفَار', 'كِتَاب', 'عِلْم']) ok(`  not ${w}`, !row(w).length);
const said = new Map(), rowsOf = k => said.get(k); for (const f of fs.readdirSync(new URL('said/', D)).filter(f => /^m-/.test(f))) for (const [k, v] of Object.entries(J('said/' + f))) said.set(k, Array.isArray(v) ? v : v.m);
const lost = []; for (const r of folk) for (const [b, k, i, t] of r[3].folk) { const m = rowsOf(k)?.[i], flat = s => bare(s).replace(/[^\u0621-\u064a]/g, ''); if (!m || !m[2].includes(b.toString(16)) || !t.split(' ... ').every((p, n) => flat(m[1]).includes(flat(p).slice(n ? 0 : 1)))) lost.push(r[0] + ' ' + b); } ok('what is said of each stands in the passage that it leads to, in the same words', !lost.length, lost.length + ' ' + lost.slice(0, 6));

/* a passage that only names its word */
let only = 0, sum = 0; for (const l of said.values()) for (const m of l || []) if (m?.[1]) { sum++; if ((bare(m[1]).match(/[\u0621-\u064a]+/g) || []).length < 2) only++; } ok(`${only} of ${sum} meanings only name their word`, only < 60);

/* the page */
const { go, all: q, text, until } = await open({ hash: '', width: 1300 }), chips = () => q('#alts button').map(b => b.textContent.normalize('NFC')), on = () => q('#alts button[aria-pressed=true]').map(b => b.textContent.normalize('NFC')).join();
await go('غِفَار'); ok('غِفَار names غُفَار, and غَفَّار is another word', chips().join(' ') === 'غِفَار غُفَار' && on() === 'غِفَار', chips()); ok('  it stays a noun, and its tribe comes first in the meanings, with the books named', /اسم على وزن/.test(text('#tell')) && /من العرب|قبيلة|حي/.test(bare(text('.folk') || '')) && /المصباح|تاج/.test(text('.folk')), text('.folk'));
q('#alts button')[1].click(); await until(() => on() === 'غُفَار'); ok('غُفَار names غِفَار, in the same order', chips().join(' ') === 'غِفَار غُفَار' && !q('.folk').length, chips()); await go('غَفَّار'); ok('غَفَّار stands alone', !chips().length, chips()); ok('  and its meaning is whole', /من صفات/.test(bare(text('#more'))));
await go('غفار'); ok('without harakat all three are there, the doubled one apart', chips().join(' ') === 'غِفَار غُفَار غَفَّار' && /مشدد/.test(text('#alts')), text('#alts')); await go('رَبّ'); const l = chips(); ok('a verb that sounds like the noun is a word of its own', l.includes('رَبّ') && l.includes('رَبَّ') && l.includes('رُبّ'), l); q('#alts button')[l.indexOf('رَبَّ')].click(); await until(() => on() === 'رَبَّ'); ok('  and opens as the verb, with the same words beside it', /فعل/.test(text('#tell')) && chips().join() === l.join(), text('#tell').slice(0, 60));
process.exit(bad ? 1 : 0);
