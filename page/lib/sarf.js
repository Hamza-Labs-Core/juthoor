// How a word came to look as it does: the word as its pattern asks for it, with every letter of the root in its place, and then the known rules of صرف one after another.
// Nothing is guessed: the steps are given only when the last of them is the word itself, letter for letter and vowel for vowel. Otherwise the answer says that it is not explained.
const V = { a: '\u064e', i: '\u0650', u: '\u064f', 0: '\u0652', an: '\u064b', in: '\u064d', un: '\u064c' }, OF = Object.fromEntries(Object.entries(V).map(([k, v]) => [v, k]));
const NAME = { ء: 'الهمزة', ا: 'الألف', ب: 'الباء', ت: 'التاء', ث: 'الثاء', ج: 'الجيم', ح: 'الحاء', خ: 'الخاء', د: 'الدال', ذ: 'الذال', ر: 'الراء', ز: 'الزاي', س: 'السين', ش: 'الشين', ص: 'الصاد', ض: 'الضاد', ط: 'الطاء', ظ: 'الظاء', ع: 'العين', غ: 'الغين', ف: 'الفاء', ق: 'القاف', ك: 'الكاف', ل: 'اللام', م: 'الميم', ن: 'النون', ه: 'الهاء', و: 'الواو', ي: 'الياء', ة: 'التاء' }, MOVE = { a: 'فتحة', i: 'كسرة', u: 'ضمة' };
const weak = l => l && (l.c === 'و' || l.c === 'ي'), moved = l => l && 'aiu'.includes(l.v) && l.v !== '';
// A written word as letters with their vowels. A doubled letter is two, the first without a vowel. A letter that only lengthens has 0
export function read(w) {
  const out = []; for (const m of w.normalize('NFC').replace(/[\u0640\u0670]/g, x => x === '\u0670' ? 'ا' : '').replace(/ٱ/g, 'ا').matchAll(/([\u0621-\u064a])([\u064b-\u0652]*)/g)) {
    let c = m[1]; const two = m[2].includes('\u0651'), v = OF[m[2].replace('\u0651', '')[0]] ?? ''; if (c === 'آ') { out.push({ c: 'ء', v: 'a' }, { c: 'ا', v: '0' }); continue; }
    if ('أإؤئ'.includes(c)) c = 'ء'; const y = c === 'ى'; if (y) c = 'ا'; if (two) out.push({ c, v: '0' }); out.push({ c, v, ...(y && { y: 1 }) });
  }
  out.forEach((l, i) => { const p = out[i - 1]; if (l.c === 'ا' && i) { l.v = l.v === 'an' ? 'an' : '0'; if (p && !p.v) p.v = 'a'; } else if (l.v === '' && i < out.length - 1 && ((l.c === 'و' && p?.v === 'u') || (l.c === 'ي' && p?.v === 'i'))) l.v = '0'; });
  // فَتًى and عَصًا: the tanwin is written on the letter before the alif
  for (let i = out.length - 1; i > 0; i--) if (out[i].c === 'ا' && out[i - 1].v === 'an' && i === out.length - 1) { out[i - 1].v = 'a'; out[i].v = 'an'; } return out;
}
const seat = (L, i) => { const p = L[i - 1], l = L[i], n = L[i + 1]; if (!i) return l.v === 'i' ? 'إ' : 'أ'; const end = i === L.length - 1, pv = p.v, rank = v => ({ i: 3, in: end ? 0 : 3, u: 2, un: end ? 0 : 2, a: 1, an: end ? 0 : 1 }[v] || 0); if (end) return pv === 'i' ? 'ئ' : pv === 'u' ? 'ؤ' : pv === 'a' ? 'أ' : 'ء'; if (pv === '0' && p.c === 'ا') return l.v === 'i' ? 'ئ' : l.v === 'u' ? 'ؤ' : 'ء'; if (pv === '0' && p.c === 'ي') return 'ئ'; if (pv === '0' && p.c === 'و' && l.v === 'a') return 'ء'; const r = Math.max(rank(pv), rank(l.v)); return r === 3 ? 'ئ' : r === 2 ? 'ؤ' : 'أ'; };
export function write(L) {
  let s = ''; for (let i = 0; i < L.length; i++) { const l = L[i], n = L[i + 1], p = L[i - 1];
    if (l.c === 'ء' && l.v === 'a' && n?.c === 'ا' && n.v === '0' && !n.y) { s += 'آ'; i++; continue; } if (l.v === '0' && n && n.c === l.c && l.c !== 'ا' && !(p && ((l.c === 'و' && p.v === 'u' && l.long) || (l.c === 'ي' && p.v === 'i' && l.long)))) { const at = l.c === 'ء' ? seat(L, i + 1) : l.c; s += at + '\u0651' + (V[n.v] || ''); i++; continue; }
    if (l.c === 'ا' && i) { if (l.v === 'an') s = s.replace(/\u064e$/, '\u064b'); s += l.y && i === L.length - 1 ? 'ى' : 'ا'; continue; }
    const long = l.v === '0' && p && ((l.c === 'و' && p.v === 'u') || (l.c === 'ي' && p.v === 'i')); s += (l.c === 'ء' ? seat(L, i) : l.c) + (long ? '' : V[l.v] || ''); }
  return s;
}
const same = (a, b) => a.length === b.length && a.every((l, i) => { const m = b[i], end = i === a.length - 1; return l.c === m.c && (l.v === m.v || (!i && l.c === 'ا') || (end && (!l.v || !m.v)) || (end && l.c === 'ا')); });
const copy = L => L.map(l => ({ ...l }));

const k0 = (L, i) => i < L.length - 1;
/* the rules, in the order in which they work. Each changes L and says what it did */
function run(L, o) {
  const steps = [], did = say => { steps.push({ L: copy(L), say }); }, at = r => L.findIndex(l => l.r === r), N = l => NAME[l.c] || l.c, last = () => L.length - 1, out = i => L.splice(i, 1);
  let i, j;
  // خُذ كُل مُر
  if (o.verb === 'c' && o.F === 'I' && L[1]?.c === 'ء' && L[1].r === 1 && o.lost1) { L.splice(0, 2); did('حذفت الهمزتان تخفيفا، لكثرة الاستعمال.'); }
  // افتعل
  i = at('t'); if (i > 0) { const p = L[i - 1], t = L[i]; if (weak(p) || (p.c === 'ء' && o.taken)) { const n = N(p); p.c = 'ت'; did(`أبدلت ${n} تاء وأدغمت في تاء افتعل.`); } else if ('صض'.includes(p.c)) { t.c = 'ط'; did(`أبدلت تاء افتعل طاء لتوافق ${N(p)} في التفخيم.`); if (o.v2 === 'one') { t.c = p.c; did(`ثم أبدلت الطاء من جنس ${N(p)} وأدغمت.`); } } else if (p.c === 'ط') { t.c = 'ط'; did('أبدلت تاء افتعل طاء وأدغمت الطاء فيها.'); } else if (p.c === 'ظ') { t.c = 'ط'; did('أبدلت تاء افتعل طاء لتوافق الظاء.'); if (o.v2 === 'one') { t.c = 'ظ'; did('ثم أبدلت الطاء ظاء وأدغمت.'); } if (o.v2 === 'two') { p.c = 'ط'; did('ثم أبدلت الظاء طاء وأدغمت.'); } } else if (p.c === 'د') { t.c = 'د'; did('أبدلت تاء افتعل دالا وأدغمت الدال فيها.'); } else if (p.c === 'ذ') { t.c = 'د'; did('أبدلت تاء افتعل دالا لتوافق الذال.'); if (o.v2 === 'one') { t.c = 'ذ'; did('ثم أبدلت الدال ذالا وأدغمت.'); } if (o.v2 === 'two') { p.c = 'د'; did('ثم أبدلت الذال دالا وأدغمت.'); } } else if (p.c === 'ز') { t.c = 'د'; did('أبدلت تاء افتعل دالا لتوافق الزاي.'); } else if (p.c === 'ث' && o.v2) { if (o.v2 === 'one') t.c = 'ث'; else p.c = 'ت'; did('أدغمت الثاء والتاء.'); } }
  // what a few nouns do and no rule asks for: it is told as such
  if (o.odd === 'last' && (i = at(3)) > 0 && weak(L[i])) { const l = L[i], p = L[i - 1], f = L[at(1)], n = N(l), fem = L[i + 1]; out(i); if (fem?.c === 'ة' && o.goal[0].c === 'ا') { p.v = 'a'; did(`حذفت ${n}. وهذا سماع لا قياس.`); f.v = '0'; L.unshift({ c: 'ا', v: 'i', w: 1 }); did(`سكنت ${N(f)} وجيء بهمزة الوصل عوضا عن المحذوف.`); } else if (fem?.c === 'ة') { p.v = 'a'; did(`حذفت ${n} من آخره، وعوض عنها بالتاء. وهذا سماع لا قياس.`); } else { if (p.v === '0' || !fem) p.v = l.v; if (/^ا/.test(o.goal[0].c)) { did(`حذفت ${n} من آخره. وهذا سماع لا قياس.`); f.v = '0'; L.unshift({ c: 'ا', v: 'i', w: 1 }); did(`سكنت ${N(f)} وجيء بهمزة الوصل عوضا عن المحذوف.`); } else { if (fem) p.v = 'a'; did(`حذفت ${n} من آخره تخفيفا. وهذا سماع لا قياس.`); } } }
  if (o.odd === 'soft') { i = L.findIndex((l, k) => k && l.c === 'ء' && l.r && weak(L[k - 1]) && L[k - 1].v === '0'); if (i > 0) { L[i].c = L[i - 1].c; did(`أبدلت الهمزة ${NAME[L[i].c].slice(2)} وأدغمت في التي قبلها.`); } else { i = L.findIndex((l, k) => k && l.c === 'ه' && l.r === 3); if (i > 0 && 'مش'.includes(o.R[0]) && o.R[1] === 'و') { L[i].c = 'ء'; did('أبدلت الهاء همزة. وهذا سماع لا قياس.'); } } }
  if (o.odd === 'first' && (i = at(1)) >= 0 && L[i].c === 'و' && L[i].v !== '0') { L[i].c = 'ء'; did(L[i].v === 'u' ? 'أبدلت الواو همزة لأنها مضمومة.' : 'أبدلت الواو همزة. وهذا سماع لا قياس.'); }
  if (o.odd === 'tee' && (i = at(1)) >= 0 && L[i].c === 'و' && o.goal[i]?.c === 'ت') { L[i].c = 'ت'; did('أبدلت الواو تاء. وهذا سماع لا قياس.'); }
  if ((o.odd === 'like' || o.odd === 'tee') && (i = at(3)) > 0 && L[i - 1].v === '0' && L[i + 1]) { if (L[i].c === 'و' && L[0].v === 'u' && L[i + 1].y) { L[i].c = 'ي'; did('قلبت الواو ياء لأنها آخر الأصل في صيغة فُعْلى.'); L[i + 1].y = 0; } else if (L[i].c === 'ي' && L[0].v === 'a' && L[i + 1].y) { L[i].c = 'و'; did('قلبت الياء واوا لأنها آخر الأصل في صيغة فَعْلى.'); } else if (L[i].c === 'و' && L[0].v === 'i') { L[i].c = 'ي'; did('قلبت الواو ياء للكسرة قبلها، ولم يعتد بالساكن بينهما.'); } }
  if (o.odd === 'like' && (i = L.findIndex((l, k) => k && l.c === 'ء' && l.v === '0' && moved(L[k - 1]))) > 0 && k0(L, i)) { L[i].c = { a: 'ا', i: 'ي', u: 'و' }[L[i - 1].v]; did('خففت الهمزة الساكنة فصارت حرف مد من جنس الحركة قبلها.'); }
  if (o.odd === 'swap' && o.R[1] === 'ء' && L[0].c === 'ء' && !L[0].r && (i = at(1)) === 1 && L[2]?.r === 2) { const a = L[1], b = L[2]; L[1] = { ...b, v: '0' }; L[2] = { ...a, v: b.v }; did(`قدمت الهمزة على ${N(a)}، وهو القلب المكاني.`); }
  // the first radical
  i = at(1); if (i >= 0 && L[i].c === 'و' && L[i].v === '0' && o.F === 'I' && o.verb !== 'p' && o.verb && !o.pass && L[i - 1]?.v !== 'u' && o.lost1) { const n = L[i + 1]; if (n.v === 'i') { out(i); did('حذفت الواو لأنها ساكنة وبعدها كسرة، وتبع سائر الفعل المضارع في ذلك.'); } else { out(i); did(/[ءهعحغخ]/.test(o.R[1] + o.R[2]) ? 'حذفت الواو كما حذفت في يَعِدُ، وفتح ما بعدها لأجل حرف الحلق.' : 'حذفت الواو تخفيفا.'); } }
  if (o.noun && o.lost1 && (i = at(1)) >= 0 && L[i].c === 'و' && (L.at(-1).c === 'ة' || L.some(l => l.s && l.c === 'ت'))) { const n = L[i + 1], v = o.first || L[i].v; out(i); n.v = v; did(`حذفت الواو، ونقلت حركتها إلى ${N(n)}، وعوض عنها بالتاء في آخره.`); }
  // two hamzas
  for (i = 1; i < L.length; i++) if (L[i].c === 'ء' && L[i].v === '0' && L[i - 1].c === 'ء' && moved(L[i - 1])) { const v = L[i - 1].v; L[i].c = { a: 'ا', i: 'ي', u: 'و' }[v]; did(`اجتمعت همزتان والثانية ساكنة، فقلبت ${NAME[L[i].c].replace('ال', '')}ا من جنس حركة الأولى.`.replace('ألفا', 'ألفا').replace('ياءا', 'ياء').replace('واوا', 'واوا')); }
  // رأى: يرى أرى
  i = at(2); if (o.R.join('') === 'رءي' && i > 0 && L[i - 1].v === '0' && moved(L[i]) && o.lost2) { L[i - 1].v = L[i].v; out(i); did('نقلت حركة الهمزة إلى الراء وحذفت الهمزة تخفيفا.'); if (L[0].c === 'ا' && L[1]?.v !== '0' && o.verb === 'c') { out(0); did('استغني عن همزة الوصل لأن ما بعدها تحرك.'); } }
  // a waw without a vowel after a kasra, a ya without one after a damma
  const settle = () => { for (let i = 1; i < L.length; i++) { const l = L[i], p = L[i - 1], n = L[i + 1]; if (l.v !== '0' || (n && n.c === l.c && i < last() && !l.long && !(l.r === 1)) || i === last()) continue; if (l.c === 'و' && p.v === 'i') { l.c = 'ي'; did('قلبت الواو ياء لأنها ساكنة بعد كسرة.'); } else if (l.c === 'ي' && p.v === 'u' && !o.pp) { l.c = 'و'; did('قلبت الياء واوا لأنها ساكنة بعد ضمة.'); } } }; settle();
  // the middle radical
  const L3weak = weak({ c: o.R[2] }), dbl = o.R[1] === o.R[2]; i = at(2); let gone = '';
  if (i > 0 && weak(L[i]) && (!L3weak || o.odd === 'mid') && (!dbl || (o.R[1] === 'ي' && o.odd === 'mid')) && o.hollow) {
    const l = L[i], p = L[i - 1], n = L[i + 1], was = N(l);
    if (o.verb === 'p' && o.pass && p.v === 'u' && l.v === 'i') { p.v = 'i'; l.v = '0'; did(`ثقلت الكسرة على ${was}، فنقلت إلى ${N(p)} بعد حذف ضمتها.`); if (l.c === 'و') { l.c = 'ي'; did('قلبت الواو ياء لأنها ساكنة بعد كسرة.'); } }
    else if (p.c === 'ا' && l.v === 'i' && o.agent) { l.c = 'ء'; did(`قلبت ${was} همزة لوقوعها بعد ${o.many ? 'الألف في صيغة منتهى الجموع' : 'ألف فاعل'}.`); }
    else if (p.v === '0' && p.c !== 'ا' && moved(l) && !(weak(p) && o.fayil)) { const v = l.v; p.v = v; l.v = '0'; did(`نقلت حركة ${was} إلى ${N(p)} قبلها.`); if (v === 'a') { l.c = 'ا'; did(`قلبت ${was} ألفا، لأنها متحركة في الأصل وانفتح ما قبلها الآن.`); } else if (v === 'i' && l.c === 'و') { l.c = 'ي'; did('قلبت الواو ياء لأنها ساكنة بعد كسرة.'); }
      if (L[0].c === 'ا' && L[0].w && L[1].v !== '0') { out(0); did(`استغني عن همزة الوصل لأن ${N(L[0])} تحركت.`); } }
    else if (p.v === 'a' && moved(l) && !(n?.c === 'ا' && o.verb)) { l.c = 'ا'; l.v = '0'; did(`قلبت ${was} ألفا لتحركها وانفتاح ما قبلها.`); }
    else if (p.v === 'i' && l.c === 'و' && l.v === 'a' && n?.c === 'ا') { l.c = 'ي'; did('قلبت الواو ياء لوقوعها بين كسرة وألف.'); }
    // two letters in a row without a vowel: the long one goes
    i = L.findIndex((x, k) => k && x.r === 2 && x.v === '0' && (x.c === 'ا' || weak(x)) && L[k + 1]?.v === '0'); if (i > 0) { const x = L[i], q = L[i + 1]; if (q.c === 'و' && o.pp) { if (o.R[1] === 'ي') { out(i + 1); L[i - 1].v = 'i'; did('التقى ساكنان فحذفت واو مفعول، وكسر ما قبل الياء لتسلم.'); } else { out(i); did('التقى ساكنان، الواو الأصلية وواو مفعول، فحذفت إحداهما.'); } } else if (q.c === 'ا') { out(i); did('التقى ألفان، فحذفت إحداهما وعوض عنها بالتاء في آخره.'); } else { gone = x.c; out(i); did(`التقى ساكنان، ${N(x)} و${N(q)}، فحذفت ${N(x)}.`); if (o.verb === 'p' && o.F === 'I' && !o.pass) { const f = L[at(1)], v = o.pv === 'i' ? 'i' : o.R[1] === 'و' ? 'u' : 'i'; if (f.v !== v) { f.v = v; did(o.pv === 'i' && o.R[1] === 'و' ? `كسرت ${N(f)} لتدل على كسرة الواو في الأصل.` : `${v === 'u' ? 'ضمت' : 'كسرت'} ${N(f)} لتدل على ${NAME[o.R[1]]} المحذوفة.`); } } } }
  }
  // سيّد طيّ مرميّ عليّ: a waw and a ya meet, the first without a vowel
  for (i = 0; i < last(); i++) { const a = L[i], b = L[i + 1]; if (a.v === '0' && weak(a) && weak(b) && a.c !== b.c && !(o.verb && o.F !== 'I')) { const p = L[i - 1]; a.c = b.c = 'ي'; did('اجتمعت الواو والياء وأولاهما ساكنة، فقلبت الواو ياء وأدغمت الياء في الياء.'); if (p?.v === 'u') { p.v = 'i'; did(`كسرت ${N(p)} لتناسب الياء.`); } } }
  // the last radical
  i = at(3); if (i > 0 && weak(L[i])) {
    let l = L[i], p = L[i - 1]; const n = () => L[i + 1];
    if (l.c === 'و' && !(p.v === '0' && weak(p)) && (p.v === 'i' || (o.verb && (o.F !== 'I' || (o.verb !== 'p' && p.v === 'a'))) || (o.noun && p.v === 'a' && i > 2 + (L[0].c === 'ا' && L[0].w ? 1 : 0) && at(2) >= 2)) && !(p.c === 'ا')) { l.c = 'ي'; did(p.v === 'i' ? 'قلبت الواو ياء لأن قبلها كسرة.' : 'قلبت الواو ياء لأنها صارت رابعة أو أبعد، وليس قبلها ضمة.'); }
    if (o.noun && p.v === 'u' && p.c !== l.c) { if (l.c === 'و') l.c = 'ي'; p.v = 'i'; did(`ليس في الأسماء اسم آخره حرف علة قبله ضمة، فقلبت الضمة كسرة${o.R[2] === 'و' ? ' والواو ياء' : ''}.`); }
    const was = N(l), isY = l.c === 'ي';
    if (p.c === 'ا' && p.v === '0' && (i === last() || (n() && n().s))) { if (n()?.c !== 'ة') { l.c = 'ء'; did(`قلبت ${was} همزة لأنها جاءت في الآخر بعد ألف زائدة.`); } }
    else if (p.v === 'a' && (moved(l) || ['an', 'in', 'un'].includes(l.v)) && !(n()?.c === 'ا')) {
      const f = l.v, q = n(); l.c = 'ا'; l.y = isY; l.v = '0'; did(`قلبت ${was} ألفا لتحركها وانفتاح ما قبلها.`);
      if (q?.v === '0' || (q?.c === 'ت' && L[i + 2]?.c === 'ا' && o.verb)) { out(i); did(q.v === '0' ? `التقى ساكنان، الألف و${N(q)}، فحذفت الألف.` : 'حذفت الألف لأن تاء التأنيث ساكنة في الأصل.'); } else if (['an', 'in', 'un'].includes(f)) l.v = 'an';
    }
    else if ((p.v === 'i' || p.v === 'u') && l.v === 'u' && !n()) { l.v = '0'; did(`حذفت ضمة ${was} لثقلها عليها.`); }
    else if ((p.v === 'i' || p.v === 'u') && ['un', 'in'].includes(l.v) && p.v === 'i') { out(i); L[i - 1].v = 'in'; did(`حذفت حركة ${was} لثقلها، ثم حذفت ${was} لسكونها وسكون التنوين، وبقي التنوين على ما قبلها.`); }
    else if ((p.v === 'i' || p.v === 'u') && (l.v === 'u' || l.v === 'i') && n()?.v === '0') { const q = n(), v = l.v; out(i); did(`حذفت حركة ${was} لثقلها، فالتقى ساكنان وحذفت ${was}.`); const b = L[i - 1]; if (b.v !== v) { b.v = v; did(`${v === 'u' ? 'ضمت' : 'كسرت'} ${N(b)} لتناسب ${N(q)}.`); } }
    else if (l.v === '0' && !n() && (o.mood === 'J' || o.verb === 'c')) { out(i); did(o.verb === 'c' ? `حذفت ${was} من آخره، لأن الأمر من معتل الآخر يبنى على حذفها.` : `حذفت ${was} من آخره علامة للجزم.`); }
  }
  // مدّ: two of the same letter
  i = at(2); j = at(3); if (dbl && i > 0 && j === i + 1 && o.R[1] !== 'ي' && o.merge) { const a = L[i], b = L[j], p = L[i - 1]; const free = !moved(b) && !['an', 'in', 'un', ''].includes(b.v);
    if (moved(a) && p.v === '0' && p.c !== 'ا' && !(weak(p) && L[i - 2]?.v !== 'a')) { p.v = a.v; a.v = '0'; did(`نقلت حركة ${N(a)} الأولى إلى ${N(p)}، وأدغمت في الثانية.`); } else if (moved(a)) { a.v = '0'; did(`حذفت حركة ${N(a)} الأولى وأدغمت في الثانية.`); } else if (a.v === '0' && !free) did(`أدغمت ${N(a)} الأولى في الثانية.`);
    if (free) { b.v = o.end || 'a'; did(`التقى ساكنان، فحركت ${N(b)} الثانية بال${MOVE[b.v]}.`); } if (L[0].c === 'ا' && L[0].w && L[1].v !== '0') { const n = L[1]; out(0); did(`استغني عن همزة الوصل لأن ${N(n)} تحركت.`); } }
  if (L[0].c === 'ا' && L[0].w && L[1]?.v && L[1].v !== '0') { const n = L[1]; out(0); did(`استغني عن همزة الوصل لأن ${N(n)} متحركة.`); }
  return { L, steps };
}

/* the word as the pattern asks for it */
const PAST = { الغائب: ['a'], الغائبة: ['a', 'ت0'], 'الغائبين (مثنى)': ['a', 'ا0'], الغائبتين: ['a', 'تa', 'ا0'], الغائبين: ['u', 'و0', 'ا0'], الغائبات: ['0', 'نa'], المخاطب: ['0', 'تa'], المخاطبة: ['0', 'تi'], 'المخاطبين (مثنى)': ['0', 'تu', 'مa', 'ا0'], المخاطبين: ['0', 'تu', 'م0'], المخاطبات: ['0', 'تu', 'ن0', 'نa'], المتكلم: ['0', 'تu'], المتكلمين: ['0', 'نa', 'ا0'] };
const P = s => [...s.matchAll(/([\u0621-\u064a1-4])(an|in|un|[aiu0]?)/g)].map(m => ({ c: m[1], v: m[2] }));
// the stems of the verb. m: the vowel of the middle letter of form I
const STEM = { I: { p: '1a2m3', i: '102m3', pp: '1u2i3', ip: '102a3' }, II: { p: '1a202a3', i: '1a202i3', pp: '1u202i3', ip: '1a202a3' }, III: { p: '1aا02a3', i: '1aا02i3', pp: '1uو02i3', ip: '1aا02a3' }, IV: { p: 'ءa102a3', i: '102i3', pp: 'ءu102i3', ip: '102a3' }, V: { p: 'تa1a202a3', i: 'تa1a202a3', pp: 'تu1u202i3', ip: 'تa1a202a3' }, VI: { p: 'تa1aا02a3', i: 'تa1aا02a3', pp: 'تu1uو02i3', ip: 'تa1aا02a3' }, VII: { p: 'اiن01a2a3', i: 'ن01a2i3', pp: 'اuن01u2i3', ip: 'ن01a2a3' }, VIII: { p: 'اi10تa2a3', i: '10تa2i3', pp: 'اu10تu2i3', ip: '10تa2a3' }, X: { p: 'اiس0تa102a3', i: 'س0تa102i3', pp: 'اuس0تu102i3', ip: 'س0تa102a3' } };
const put = (s, R, m) => [...s.replace(/m/g, m).matchAll(/([1-4]|[\u0621-\u064a])([aiu0]?)/g)].map((x, k, all) => { const d = /[1-4]/.test(x[1]), l = { c: d ? R[x[1] - 1] : x[1], v: x[2] }; if (d) l.r = +x[1]; return l; });
const tagT = L => { const i = L.findIndex(l => l.r === 1); if (L[i + 1]?.c === 'ت' && !L[i + 1].r) L[i + 1].r = 't'; return L; };
// 1a202a3: the middle letter stands twice. Only the second carries the number, so that no rule for a single letter touches it
const twice = L => { for (let i = 0; i < L.length - 1; i++) if (L[i].r === 2 && L[i + 1].r === 2) { delete L[i].r; L[i + 1].r = 22; } return L; };

const rootOf = a => [...(a.root || '')].map(c => 'أإآؤئ'.includes(c) ? 'ء' : c === 'ا' || c === 'ى' ? 'ي' : c);
// The word without what is only joined to it: conjunctions, prepositions, ال, and the pronouns of the object or owner
function core(a) {
  const all = read(a.diac), n = s => read(s).length, inner = s => /^حرف مضارعة|^ضمير الفاعل|^تاء التأنيث|^جمع|^علامة التثنية/.test(s.ar); let from = 0, to = all.length; const count = s => [...s.t.replace(/[\u064b-\u065f\u0670]/g, '')].length + (s.t.match(/\u0651/g) || []).length + (s.t.match(/آ/g) || []).length;
  for (const s of a.segs) { if (s.k !== 'pre' || inner(s)) break; from += count(s) - (s.ar === 'أداة تعريف' && from && all[from]?.c !== 'ا' ? 1 : 0); if (s.ar === 'أداة تعريف' && all[from]?.v === '0' && all[from + 1]?.c === all[from].c) from++; } for (const s of [...a.segs].reverse()) { if (s.k !== 'suf' || inner(s)) break; to -= count(s); }
  const L = all.slice(from, to), joined = to < all.length; if (joined && L.at(-1)?.c === 'ت' && a.segs.some(s => /^تاء التأنيث/.test(s.ar)) && a.pos !== 'verb') L.at(-1).c = 'ة'; return { L, joined };
}
export function path(a) {
  if (!a?.root || a.asRoot || a.x || !a.segs) return null; const R = rootOf(a); if (R.length !== 3) return null; const { L: goal, joined } = core(a); if (!goal.length) return null; const verb = a.pos === 'verb', tries = [];
  // فَتَى is written with ى and عَصَا with ا: in a word of three letters that tells the last letter of the root, where the word list gives the other one
  if (weak({ c: R[2] }) && goal.at(-1).c === 'ا' && !joined && goal.length === 3 && goal[0].v === 'a') R[2] = goal.at(-1).y ? 'ي' : 'و';
  if (R[1] === 'و' && R[2] === 'ي' && goal.some((l, i) => l.c === 'و' && l.v === '0' && goal[i + 1]?.c === 'و')) R[2] = 'و';      // قُوَّة
  const has = k => goal.some(l => l.c === R[k - 1]), base = { R, goal };
  if (verb) {
    const F = a.form, stem = STEM[F]; if (!stem) return null; const st = a.segs.find(s => s.k === 'stem').ar, asp = /ماض/.test(st) ? 'p' : /مضارع/.test(st) ? 'i' : 'c', pass = a.feats.en.includes('passive'), who = s => s.ar.split(': ')[1], subj = a.segs.find(s => s.k === 'suf' && /^ضمير الفاعل/.test(s.ar)), mood = a.feats.en.includes('jussive') ? 'J' : a.feats.en.some(x => /^subjunctive/.test(x)) ? 'S' : 'I';
    const pre = a.segs.find(s => /^حرف مضارعة/.test(s.ar)), person = a.feats.ar.find(x => /^الفاعل/.test(x))?.split(': ')[1] || (subj ? who(subj) : asp === 'p' ? 'الغائب' : '');
    const at = person, N = goal.at(-1).c === 'ن'; let tails;
    if (asp === 'p') { const t = PAST[person]; if (!t) return null; tails = [t]; if (joined && person === 'الغائبين') tails.push(t.slice(0, -1)); if (joined && person === 'المخاطبين') tails.push(['0', 'تu', 'مu', 'و0']); }
    else if (/مثنى|تين/.test(at)) tails = [['a', 'ا0'], ...(N ? [['a', 'ا0', 'نi']] : [])]; else if (/^(المخاطبين|الغائبين)$/.test(at)) tails = [['u', 'و0', 'ا0'], ['u', 'و0'], ...(N ? [['u', 'و0', 'نa']] : [])]; else if (/^(المخاطبات|الغائبات)$/.test(at)) tails = [['0', 'نa']]; else if (at === 'المخاطبة') tails = [['i', 'ي0'], ...(N ? [['i', 'ي0', 'نa']] : [])]; else tails = [[asp === 'c' || mood === 'J' ? '0' : mood === 'S' ? 'a' : 'u']];

    const key = asp === 'p' ? (pass ? 'pp' : 'p') : pass ? 'ip' : 'i', front = pre ? P({ أ: 'ء', إ: 'ء', آ: 'ء' }[pre.t[0]] || pre.t[0]).map(l => ({ c: l.c, v: pass || F === 'II' || F === 'III' || F === 'IV' ? 'u' : 'a' })) : [];
    for (const tail of tails) for (const m of F === 'I' && !pass ? ['a', 'i', 'u'] : ['a']) { let L = twice(tagT(put(stem[key], R, m))); if (asp === 'c') { if (F === 'IV') L.unshift({ c: 'ء', v: 'a' }); else if (L[0].v === '0') L.unshift({ c: 'ا', v: m === 'u' && F === 'I' ? 'u' : 'i', w: 1 }); } if (L[0].c === 'ا') L[0].w = 1; L = [...front, ...L]; L.at(-1).v = tail[0]; for (const t of tail.slice(1)) L.push({ c: t[0], v: t[1], s: 1 });
      tries.push({ L, o: { ...base, F, verb: asp, pass, mood, pv: asp === 'p' ? m : '' }, m }); }
  } else {
    const suf = a.segs.filter(s => s.k === 'suf' && /^جمع|^علامة التثنية/.test(s.ar)), end = goal.at(-1).v, fem = a.segs.some(s => /^تاء التأنيث/.test(s.ar)); let pat = (a.pat || '').replace(/ٱ/g, 'ا').replace(/[+-]\u064e?ة$/, '\u064eة').replace(/\+/g, '').replace(/-(?:\u064f?ون|\u064e?ات)$/, ''); if (!/1/.test(pat) || !/2/.test(pat)) return null; if (!fem) pat = pat.replace(/\u064eة$/, ''); if (fem && !/ة$/.test(pat)) pat += '\u064eة';
    const pats = new Set([pat]), A = '\u064e', I = '\u0650', U = '\u064f', O = '\u0652'; pats.add(pat.replace(/2ا3\u064eة$/, `2${A}3${A}ة`)); const done = /^م\u064e1\u06522[\u064e\u0650\u064f]3/.test(pat) && pat.replace(/2[\u064e\u0650\u064f]3/, `2${U}و3`); if (done) pats.add(done); if (/^1\u064e2\u0650\u06513|^1\u064e2\u0651\u06503/.test(pat)) pats.add(pat.replace(/^1\u064e2(\u0650\u0651|\u0651\u0650)3/, `1${A}ي${O}2${I}3`)); if (/^1\u064e2$/.test(pat)) pats.add(`1${A}2${A}3`);
    if (R[1] === 'و' && R.join('') !== 'نوس' && /^1\u064e2\u06523/.test(pat) && goal.some(l => l.c === 'ا')) pats.add(pat.replace(/^1\u064e2\u0652/, `1${A}2${A}`));
    for (const p of done && a.pos === 'adj' ? [done, ...pats] : pats) { const digits = []; let q = p.replace(/[أإ]/g, 'ء').replace(/[ؤئ]/g, 'ء'); const S = read(q.replace(/1/g, 'ٮ').replace(/./gu, c => c)), raw = []; for (const m of q.matchAll(/([1-3\u0621-\u064a])([\u064b-\u0652]*)/g)) { const two = m[2].includes('\u0651'), v = OF[m[2].replace('\u0651', '')[0]] ?? '', d = /[1-3]/.test(m[1]); if (two) raw.push({ c: d ? R[m[1] - 1] : m[1], v: '0' }); raw.push({ c: d ? R[m[1] - 1] : m[1] === 'ى' ? 'ا' : m[1], v, ...(d && { r: two ? +m[1] * 11 : +m[1] }), ...(m[1] === 'ى' && { y: 1 }) }); }
      raw.forEach((l, k) => { const b = raw[k - 1]; if (l.c === 'ا' && !l.r && k) { l.v = '0'; if (b && !b.v) b.v = 'a'; } else if (l.v === '' && !l.r && k < raw.length - 1) l.v = raw[k + 1].c === 'ا' && !raw[k + 1].r ? 'a' : '0'; else if (l.v === '' && l.r && k < raw.length - 1) l.v = raw[k + 1].c === 'ا' ? 'a' : '0'; }); if (raw[0]?.c === 'ا') raw[0].w = 1; let L = twice(tagT(raw));
      const agent = /^1\u064e?وا2\u06503|^1ا2\u06503|^م\u064f1\u064eا2|^1\u064e?ا2\u0650/.test(p), pp = /^م\u064e1\u06522\u064fو3/.test(p); const endless = l => l && weak(l); L.at(-1).v = end; if (!suf.length && endless(L.at(-1)) && end === '0') L.at(-1).v = 'u'; if (suf.length) { const t = read('ب' + suf[0].t); L.at(-1).v = t[0].v || 'a'; for (const l of t.slice(1)) L.push({ ...l, s: 1 }); L.at(-1).v = goal.at(-1).v; } if (goal.at(-1).v === 'an' && goal.at(-1).c === 'ا' && !goal.at(-1).y && !suf.length) { const G = goal.slice(0, -1).map(l => ({ ...l })), K = copy(L); G.at(-1).v = 'an'; K.at(-1).v = 'an'; tries.push({ L: K, goal: G, o: { ...base, goal: G, noun: 1, agent, many: /^1\u064e?وا/.test(p), pp, fayil: /^1\u064eي\u06522/.test(p) } }); }
      tries.push({ L, o: { ...base, noun: 1, agent, many: /^1\u064e?وا/.test(p), pp, fayil: /^1\u064eي\u06522/.test(p) }, first: L[0].v }); }
  }
  // every way in which the rules may go for this word. The one that ends at the word is the one that is told
  const hits = [], G0 = goal; for (const t of tries) { const goal = t.goal || G0, plain = copy(t.L); if (same(plain, goal)) return { ok: 1, from: write(plain), steps: [], m: t.m }; const opts = []; for (const lost1 of R[0] === 'و' || (R[0] === 'ء' && t.o.verb === 'c') ? [0, 1] : [0]) for (const hollow of weak({ c: R[1] }) ? [1, 0] : [0]) for (const merge of R[1] === R[2] ? [1, 0] : [0]) for (const v2 of 'صضظذث'.includes(R[0]) && t.L.some(l => l.r === 't') ? ['', 'one', 'two'] : ['']) for (const taken of R[0] === 'ء' ? [0, 1] : [0]) for (const lost2 of R[1] === 'ء' ? [0, 1] : [0]) for (const end of merge ? ['a', 'i', 'u'] : ['']) for (const first of lost1 && t.o.noun ? ['', 'a', 'i'] : ['']) for (const odd of t.o.noun ? ['', 'last', 'soft', 'first', 'swap', 'mid', 'tee', 'like'] : ['']) opts.push({ lost1, hollow, merge, v2, taken, lost2, end, first, odd });
    for (const x of opts) { const r = run(copy(t.L), { ...t.o, ...x }); if (r.steps.length && same(r.L, goal)) { const z = r.steps.at(-1).L.at(-1), g = goal.at(-1); if (z.c === 'ا') z.y = g.y; hits.push({ ok: 1, from: write(plain), steps: r.steps.map(s => ({ t: write(s.L), say: s.say })), m: t.m, pv: t.o.pv }); break; } } }
  if (hits.length > 1 && verb && !hits[0].pv) { const h = hits.find(h => h.m === (R[2] === 'و' ? 'u' : 'i')); if (h) return h; }
  if (!hits.length) return { ok: 0, altered: altered(goal, R), tries: tries.map(t => write(t.L)) };
  if (hits.length > 1 && verb && hits[0].pv) { const pv = R.join('') === 'طول' ? 'u' : a.pv || (!weak({ c: R[1] }) && R[1] !== R[2] ? read(a.lex || '')[1]?.v : ''); if (!pv) return { ok: 0, altered: 1, open: 1 }; const h = hits.find(h => h.pv === pv); return h ? { ...h, pv } : { ok: 0, altered: 1 }; } return hits[0];
}
// Is a letter of the root missing from the word, or another one in its place?
function altered(goal, R) { let i = 0; for (const l of goal) if (i < 3 && l.c === R[i]) i++; return i < 3; }
// The vowel that the past verb hides: نَامَ was نَوِمَ, as نِمْتُ shows, and هَابَ was هَيِبَ, as يَهَابُ shows. known(spelling) gives the readings of the word list
export async function hidden(a, known) {
  const R = rootOf(a), g = R[0].replace('ء', 'أ'), T = R[2] === 'ت' ? '' : R[2]; if (a.pos !== 'verb' || a.form !== 'I' || R.length !== 3) return ''; const mine = l => l.filter(x => x.pos === 'verb' && x.lex?.replace(/[\u064b-\u0652]+$/, '') === a.lex?.replace(/[\u064b-\u0652]+$/, ''));
  if (R[1] === R[2]) { const x = mine(await known(g + R[1] + T + 'ت'))[0]; return x ? read(x.diac)[1].v : ''; }
  if (R[1] === 'و') { for (const f of R[2] === 'ء' ? [g + 'ؤت', g + 'ئت'] : [g + T + 'ت']) { const x = mine(await known(f))[0]; if (x) return read(x.diac)[0].v === 'i' ? 'i' : 'a'; } return ''; }
  if (R[1] === 'ي') return mine(await known('ي' + R[0].replace('ء', 'أ') + 'ا' + R[2])).some(x => x.ft?.[1] !== 'p') ? 'i' : 'a'; return '';
}
// the steps, with the hidden vowel looked up where the word alone does not show it
// a word of two roots is explained from the first of them that leads to it
export async function explain(a, known) { const x = await from(a, known); if (!x.altered || x.steps?.length || !(a.roots?.length > 1)) return x; for (const r of a.roots) { const root = [...r]; if (root.join('') === [...(a.root || [])].join('')) continue; const y = await from({ ...a, root, key: r }, known).catch(() => null); if (y?.steps?.length || (y && !y.altered)) return y; } return x; }
async function from(a, known) { let w = path(a); if (w?.open) { const pv = await hidden(a, known).catch(() => ''); w = pv ? path({ ...a, pv }) : { ok: 0, altered: 1 }; } return w || {}; }
