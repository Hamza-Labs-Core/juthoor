// The MCP tool check_words on the table of the site. usage: node tests/check_words.mjs [words.bin]
import fs from 'node:fs';
import { checkWords, MAX, LOOK } from '../worker/check_words.js';
const file = process.argv[2] || new URL('../page/data/words.bin', import.meta.url), env = { ASSETS: { fetch: async () => new Response(fs.readFileSync(file)) } };
let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, x); }, one = async w => (await checkWords(env, [w])).not_right[0] || { answer: 'right' };
const right = 'انطفاء مونتينيغرو قنقر الكتاب فأسقيناكموه وبالأستاذ استقاموا يدعون مسؤولية شؤون الكمبيوتر ليش التلفزيون هذا إلى قُمَّل'.split(' '), r = await checkWords(env, right);
ok('right words', r.right === right.length && !r.not_right.length, JSON.stringify(r.not_right));
for (const [w, fix] of [['أصتاذ', 'أستاذ'], ['المدرسه', 'المدرسة'], ['الاسلام', 'الإسلام'], ['هاذا', 'هذا'], ['تائفة', 'طائفة'], ['اسثهلاك', 'استهلاك'], ['شئ', 'شيء']]) { const x = await one(w); ok('a mistake: ' + w, x.answer === 'mistake' && x.nearest[0] === fix, x.nearest); }
for (const w of ['كاينش', 'رافيرتي', 'منذل']) { const x = await one(w); ok('not known, and not called a mistake: ' + w, x.answer === 'not known', x.nearest); }
{ const s = 'هقول هعمل هنقول هيعمل هتلاقي وهيعمل حيعمل بنقول كيقول يمكنش ماقالش تاخد'.split(' '), x = await checkWords(env, s); ok('spoken forms are right', x.right === s.length && x.spoken.includes('هقول'), JSON.stringify(x.not_right)); }
for (const [w, fix] of [['حسيمين', 'عثيمين'], ['الحسيمين', 'العثيمين'], ['الباغلاني', 'الباقلاني'], ['نواغض', 'نواقض'], ['استسحاب', 'استصحاب'], ['الزوهري', 'الزهري'], ['ليتكصد', 'ليتفصد']]) { const x = await one(w); ok('a misheard word: ' + w, x.answer !== 'right' && x.nearest.includes(fix), x.nearest); }
for (const [w, fix] of [['مريظ', 'مريض'], ['رمظان', 'رمضان'], ['موظوع', 'موضوع']]) { const x = await one(w); ok('a list of spoken words writes it so, still a mistake: ' + w, x.answer === 'mistake' && x.spoken === true && x.nearest[0] === fix, x.nearest); }
for (const [w, fix] of [['كزب', 'كذب'], ['إستغفار', 'استغفار'], ['علمائ', 'علماء'], ['أعضائ', 'أعضاء'], ['دعائ', 'دعاء'], ['غذائ', 'غذاء'], ['إزائ', 'إزاء'], ['حقيقت', 'حقيقة'], ['الشئ', 'الشيء'], ['دلك', 'ذلك'], ['إستفادة', 'استفادة'], ['قالو', 'قالوا'], ['نرجوا', 'نرجو'], ['المبي', 'النبي'], ['جائن', 'جاءت']]) { const x = await one(w); ok('printed somewhere, still a slip: ' + w, x.answer !== 'right' && x.nearest[0] === fix, x.nearest); }
{ const s = 'اتكلمت رايحة ناخذ صنية مناغشة وغد ساحب ملتقي مسئولية بطولة حديثة خبرة الأمام وكأن'.split(' '), x = await checkWords(env, s); ok('real words that look like a slip stay right', x.right === s.length, JSON.stringify(x.not_right)); }
{ const x = await one('وإزاا'); ok('a cut-off form is never offered', !x.nearest.some(y => /ائ$/.test(y)), x.nearest); }
{ const x = await checkWords(env, ['كداب', 'عشان', 'علمائهم', 'يعرفوش']); ok('the formal spelling stands beside a spoken word', x.right === 4 && x.formal?.['كداب'] === 'كذاب' && !('عشان' in x.formal), JSON.stringify(x)); }
ok('only words come back', Object.keys(await one('أصتاذ')).join() === 'word,answer,nearest' && Object.keys(r).join() === 'checked,right,not_right');
const many = Array.from({ length: LOOK + 5 }, (_, i) => 'قنقر' + 'بتثجحخدذرزسشصضطظعغفقكلمنهوي'[i] + 'ظث'), m = await checkWords(env, [...many, 'كتاب']); ok('the rest is given back to ask again', m.not_right.length === LOOK && m.ask_again.length === 5 && m.checked === LOOK + 1);
ok('a word sent twice, marks and other writing', (r => r.checked === 1 && r.right === 1)(await checkWords(env, ['كِتَابٌ', 'كتاب', 'hello', '12'])));
for (const [n, w] of [['nothing', undefined], ['a string', 'كتاب'], ['empty', []], ['no Arabic', ['hello']], ['too many', Array(MAX + 1).fill('كتاب')], ['not strings', [1]]]) ok('refuses ' + n, await checkWords(env, w).then(() => false, e => e.constructor.name === 'BadRequest'));
console.log(bad ? bad + ' failed' : 'all word checks pass'); process.exit(bad ? 1 : 0);
