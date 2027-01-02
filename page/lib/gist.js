// The short answer: of all that the books say of a word, the one line that says it in the fewest words, as the book has it. Nothing is written here and nothing is cut inside: the line ends where the book ends its clause, and the whole passage is one tap away.
const bare = s => s.replace(/[\u064b-\u065f\u0670]/g, ''), flat = s => bare(s).replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي');
const words = s => flat(s).match(/[\u0621-\u064a]+/g) || [];
// what a line says when it says nothing: "well known", "see above", how it is vowelled, its plural alone
const EMPTY = /^(?:و?(?:بين|معروف|معروفه|معروفة|معروفان|م|ج|مثله|مثلها|منه|ايضا|كذلك|واحد|واحدته|واحدتها|بالضم|بالفتح|بالكسر|بالتحريك|محركه|محركة|والجمع|جمعه|جمعها|جمع|اي|هو|هي|قد|مضي|ذكره|ذكرها|تقدم|لغه|لغة|فيه|فيها|مصدر|الاسم|اسم|وهو|وهي|ما|في|من|علي|عن|به|بها|له|لها)$)/;
const VOICE = /^(?:جمعه|جمعها|قال|وقال|قالت|يقال|ويقال|فيقال|تقول|وتقول|يقول|يقولون|ويقولون|انشد|وانشد|قوله|وقوله|كقوله|كقولك|كقولهم|ومنه|وفي|وفلان|وقيل|قيل|وقد|فقال|والجمع|وجمعه|وجمعها|ج|واحدته|والواحده|والواحدة|وتصغيره|والنسبه|والنسبة|كما|ولا|ولم|وليس|لانه|لان|سمي|سميت|وسمي|واصله|وبه|بالضم|بالفتح|بالكسر|والضم|والفتح|والكسر|مثل|وزان|كصبور|محركه|محركة)$/;
// how a word is built and read, which is not what it means: its باب, its وزن, its plural, that it is one for one and for many
const GRAMMAR = /^(?:و|او|غيره|وقوم|قوم|فهو|فهي|وهم|عليه|اليه|عنه|المقيس|القياس|لازم|متعد|كسمع|كضرب|كنصر|كمنع|كفرح|ككرم|ويثلث|كمتربه|كمتربة|باب|وبابه|نصر|ضرب|طرب|فهم|دخل|قطع|جلس|ظرف|سهل|بوزن|وزن|يتعدي|ويلزم|المصدر|الاخيره|الاخيرة|للواحد|والجمع|والجميع|وجمع|يكون|تكون|يقال|بضم|بفتح|بكسر|وكسر|وضم|وفتح|الزجاج|سيبويه|اللحياني|كراع|كذلك|وكذلك)$/;
// A line may end at a full stop or a semicolon. At a comma only when what follows begins something else: a plural, a form of the verb, who said it
// and where the book goes on, with no mark, to the plural, the باب, or that the thing is well known: "الرَّجُلُ ضِدُّ الْمَرْأَةِ وَالْجَمْعُ رِجَالٌ"
const H = '[\\u064b-\\u0652\\u0670]*', soft = l => l.split('|').map(w => [...w].join(H) + H).join('|'), ON = RegExp(`\\s(?=(?:${soft('والجمع|وجمعه|وجمعها|وبابه|ويقال|ومعروف|معروف|معروفة|معروفان|ومعروفة|والانثى|والأنثى|وواحدته|وواحده|وتصغيره|وتصغيرها|بالكسر|بالفتح|بالضم|بضم|بفتح|بكسر|الواحدة|الواحد|واحدته|واحدتها|واحده|واحدها')})(?![\\u0621-\\u064a]))`, 'g');
function clauses(t) {
  const out = []; let at = 0; const all = [...t.matchAll(/[.؛:;،,](?=[\s()\]»"]|$)|\s\.\.\.\s|\s\(/g), ...[...t.matchAll(ON)].map(m => ({ 0: '~', index: m.index }))].sort((a, b) => a.index - b.index); for (const m of all) { const end = m.index, c = m[0].trim(); if (end - at < 2) continue; out.push([end, c]); } out.push([t.length, '']); return out;
}
// one line out of a passage: [the text, how good it is], or null. head: where the word itself stands in it, [from, to]
// key: the letters of the root. At a comma before a form of the same root the meaning is over, and how the word is built begins
export function lineOf(text, from, to, key = '') {
  const own = [...flat(key)].filter(c => !'اويء'.includes(c)), form = w => own.length > 1 && own.every((c, i) => { const at = w.indexOf(c, i ? w.indexOf(own[i - 1]) + 1 : 0); return at >= 0; }) && w.length < own.length + 4;
  const t = text.replace(/[⟦⟧]/g, ' '), rest = t.slice(to); let lead = rest.match(/^["»)\]]*\s*(?:[:،,]|\s)\s*/)?.[0] ?? ''; const colon = /[:]/.test(lead); let set = colon || (/^\s*["»)\]]/.test(rest) && /[(«\["]\s*$/.test(t.slice(0, from + 1).slice(-3) + t.slice(from, from + 1)));
    // "كَتَبَه كَتْباً وكِتاباً: خَطَّه": what stands before the colon is only how the word is built, and the meaning comes after it
  if (!set && own.length > 1) { const m = rest.match(/^[^:.؛]{2,60}:\s/); if (m && words(m[0]).length && words(m[0]).every(x => form(x) || EMPTY.test(x) || GRAMMAR.test(x) || /^ك[\u0621-\u064a]{3,5}$/.test(x))) { lead = m[0]; set = true; } }
  // and how it is read, or of what it is said: «الورد بالفتح: مشموم», «الورد من كل شجرة: نورها»
  { const m = t.slice(to + lead.length).match(/^[\s(]*ب\u0650?ال(?:\u0652)?(?:فَ?تْ?ح|ضَّ?مّ?َ?|كَ?سْ?ر|تَّ?حْ?رِ?يك)[\u064b-\u0652]*[\s):،]+/) || (!set && t.slice(to + lead.length).match(/^(?:مِ?نْ?|فِ?ي)[\u064b-\u0652]*\s(?:ك[\u064b-\u0652]*ل[\u064b-\u0652]*|ج[\u064b-\u0652]*م[\u064b-\u0652]*ي[\u064b-\u0652]*ع[\u064b-\u0652]*)\s[^:.؛،,]{2,24}:\s/)); if (m) { lead += m[0]; if (/:\s*$/.test(m[0])) set = true; } }
  if (/^\s*[.؛]/.test(t.slice(to + lead.length))) return null; // the print lost what stood after the colon: «الكوكب:. ويسمى الثور كوكبا»
  const said = t.slice(to + lead.length), ends = clauses(said); let best = null;
  for (const [e, c] of ends) {
    let body = said.slice(0, e).trim(), cut = 0; if (/\($/.test(t.slice(0, from + 1).replace(/[^(]$/, '')) && /\)$/.test(body) && !body.includes('(')) { body = body.slice(0, -1); cut = e - said.slice(0, e).lastIndexOf(')'); } const w = words(body); if (c === ':' || c === '(' || c === '...') { if (c === ':' || e > 110) break; }
    if (e > 130) break; let real = w.filter(x => !EMPTY.test(x) && !GRAMMAR.test(x) && !(own.length > 1 && form(x))).length; if (!real && /^(?:ما|الذي|التي|من)$/.test(w[0]) && w.length > 1) real = 1; if (!real || (w.length < 2 && !set && e < said.length)) continue; const next = words(said.slice(e, e + 60))[0] || '', ends_ = c === '~' || VOICE.test(next) || form(next), ok = c === '.' || c === '؛' || c === '' || c === '~' || (/[،,]/.test(c) && (ends_ || real > 1 || (set && /^و/.test(next)))); if (!ok) continue;
    if (VOICE.test(w[0]) || EMPTY.test(w[0]) && real < 2 && !(w[0] === 'من' && c === '~') && !(w[0] === 'اسم' && w.length > 1 && !EMPTY.test(w[1])) && !(/^(?:ما|الذي|التي)$/.test(w[0]) && w.length > 1)) break; if ((body.match(/[(«[]/g) || []).length !== (body.match(/[)»\]]/g) || []).length) continue;
    // the best line is one clause of four to ten words that opens with its word and a colon
    const n = w.length, s = (set ? 20 : 0) + (c === '.' || c === '؛' || !c ? 12 : ends_ ? 11 : 0) - (w.some((x, i) => i > 1 && form(x)) ? 5 : 0) - Math.abs(n - 5) * 2.2 - (n > 14 ? 12 : 0) - (/[؟!\d٠-٩]/.test(body) ? 12 : 0) + Math.min(real, 4) * 2; if (!best || s > best[1]) best = [e - cut, s]; if (c === '~' || (/[،,]/.test(c) && form(next)) || (c === '.' && /^(?:ضد|نقيض|خلاف)$/.test(w[0]))) break;
  }
  if (!best) return null; const end = to + lead.length + best[0]; return { set, t: t.slice(from, end).replace(/\s+/g, ' ').trim().replace(/[،,:\s]+$/, ''), s: best[1], whole: end >= t.replace(/[.\s]+$/, '').length, end };
}
// rows: [{ i, t, from, to, books: how many, first: it opens the passage }]
export function gist(rows) {
  let best = null; for (const r of rows) { const l = lineOf(r.t, r.from, r.to); if (!l) continue; const s = l.s + Math.min(r.books, 6) * 3 + (r.first ? 10 : 0) + (l.whole ? 5 : 0); if (!best || s > best.s) best = { ...l, s, i: r.i }; } return best;
}
// A quality is told with the verb it comes from: "الجَمَال: الحُسْن، وقد جَمُلَ فهو جَمِيل". The line runs from the start of the passage to the word
export function madeOf(text, at, len) {
  const t = text.replace(/[⟦⟧]/g, ' '), before = t.slice(0, at), m = before.match(/(?:^|[.؛]\s*)([^.؛]{6,110}?)(?:فهو|فهي|وهو|فأنا|فَهُوَ|فَهُوَ|وَهُوَ|فَهِيَ)\s*\(?$/); if (!m) return null; const from = before.length - m[0].length + (m[0].length - m[0].trimStart().length) + (/^[.؛]/.test(m[0].trim()) ? 1 : 0), line = t.slice(from, at + len).replace(/\s+/g, ' ').trim(), w = words(line); if (w.length < 4 || w.length > 18 || VOICE.test(w[0]) || /\.\.\./.test(line)) return null;
  return { t: line, s: 30 - Math.abs(w.length - 7) * 1.5, from, end: at + len, whole: false };
}
// a line that only sends the reader to another place is no meaning: «ذُرِّيَّةٌ في ذ ر أ», «الكلام عليه في بابه»
export const POINTS = /(?:^|[\s(])(?:في|من|الي|إلى|انظر|راجع)\s+(?:مادة\s+|باب\s+|تركيب\s+|فصل\s+|ترجمة\s+)?(?:[\u0621-\u064a]\s+){1,4}[\u0621-\u064a](?![\u0621-\u064a])|(?:^|\s)(?:في بابه|في بابها|في موضعه|في موضعها|مذكور في|مذكورة في|ذكر في|ذكرت في|تقدم ذكره|مضي ذكره|ياتي ذكره|سياتي|سيذكر|يذكر في)(?:\s|$)/;
// a line that speaks of the word itself, its build and its gender, and not of what it means
export const ABOUT = /(?:^|\s)(?:ولا يراد|لا يراد|ذكره|ذكرها|وذكره|يذكر ويؤنث|يذكر ويونث|تذكر وتؤنث|لغتان|لغات|علي افعال|على افعال|من العوام|مضبوط|كذا قاله|بخط|رواية|روايه|اغفله|اهمله|أهمله|غير مضاف|غير مصروف|في وزنها|من حروف|حرف من|يكتب|مشتق|مشتقه|مشتقة|(?:مت|مست|ان|است|ت|م|ا)?ف[اوي]?ع[اوي]?[لع]?[اوي]?ل(?:ة|ان|اء|ي|ية|يه)? من)(?:\s|$)/;
// a line that the book itself calls a slip of its copies, or sets right at once, is no meaning: «العين: نقرة الركية، كذا في النسخ، والصواب نقرة الركبة». after: what stands behind the line
const COPY = '(?:ها?كذا|كذا|كما)(?: هو| ضبط| وجد)? في [^.:؛]{0,24}(?:النسخ|نسختنا|نسخنا|الاصول|اصول)', WRONG = 'الصواب|صوابه|صوابها|هو غلط|هو خطا|هو تصحيف|هو تحريف|هذا غلط|هذا خطا|هذا تصحيف';
const END = '(?![\\u0621-\\u064a])', SLIP = RegExp(`[^\\u0621-\\u064a]${COPY}${END}|(?:[،؛.,][^\\u0621-\\u064a]*و?|\\sو)(?:${WRONG})${END}`), AFTER = RegExp(`^[^\\u0621-\\u064a]*(?:${COPY}[^\\n]{0,70}?[^\\u0621-\\u064a]|)(?:و?(?:${WRONG})|والذي في)${END}`);
export const slipped = (line, after) => SLIP.test(flat(line)) || AFTER.test(flat(after.slice(0, 120)));
// Do two lines say the same? They share most of the words that carry the meaning
const stem = x => x.replace(/^(?:وال|فال|بال|كال|لل|ال)/, '').replace(/(?:ه|ها|هم)$/, '').replace(/[اويه]/g, '');
export const core = t => { const w = words(t), h = stem(w[0] || ''); return new Set(w.slice(1).filter(x => !EMPTY.test(x) && !VOICE.test(x) && !GRAMMAR.test(x)).map(stem).filter(x => x && x !== h)); };
// the words that two lines share
export const common = (a, b) => { const y = core(b); return [...core(a)].filter(x => y.has(x)); };
export const alike = (a, b) => { const x = core(a), y = core(b); let n = 0; for (const w of x) if (y.has(w)) n++; return n > 0 && n >= Math.min(x.size, y.size) * .5; };
// Does a line share a word of weight with what Ibn Faris says that the whole root comes back to?
export const shares = (line, root) => { const x = core(line), y = core(root); for (const w of x) if (w.length > 2 && y.has(w)) return true; return false; };
// and more strictly, so that the books can be counted together: half of the words of the longer one too
export const agree = (a, b) => { const x = core(a), y = core(b); let n = 0; for (const w of x) if (y.has(w)) n++; return n > 0 && n >= Math.max(x.size, y.size) * .5; };
// the longer line tells all that the shorter one does, and two things more at least
export const holds = (long, short) => { const x = core(long), y = core(short); for (const w of y) if (!x.has(w)) return false; return y.size > 1 && x.size > y.size + 1; };
// a line that says only that another author left the word out: «الجلفاط، بالكسر، أهمله الجوهري». What stands before that may still tell what it is, and so may what comes after a «وهو» or a colon
const LIKE = /(?:^|[^\u0621-\u064a])(?:و?ك[\u0621-\u064a]{4,7}|و?ب?ال(?:مهمله|مهملة|معجمه|معجمة|مثناه|مثناة|موحده|موحدة|مثلثه|مثلثة|دال|ذال|راء|زاي|سين|شين|صاد|ضاد|طاء|ظاء|عين|غين|فاء|قاف|كاف|نون)|تحت|فوق|و?نون)(?![\u0621-\u064a])/g;          // how a word is read and built: «كسمندل», «بالدال المهملة»
export const omitted = (line, key, verb) => { const m = flat(line).match(/^(.*?)(?:^|[^\u0621-\u064a])(?:وقد )?(?:اهمله|اهملها|اغفله|اغفلها|لم يذكره|لم يذكرها)(?![\u0621-\u064a])(.*)$/); return !!m && !/:[^\u0621-\u064a]*[\u0621-\u064a]/.test(m[1]) && !bears(m[1].replace(LIKE, ' '), key, verb) && !/(?:^|[^\u0621-\u064a])(?:وهو|وهي|وهم|اي|يعني|قلب|لغه|لغة)(?![\u0621-\u064a])|:/.test(m[2]); };
// Does a line say anything beside the word itself, its doer or its object, and how it is built? «حَزَنَه الأَمرُ يَحْزُنُه حُزْناً وأَحْزَنَه» and «ذَهِبَ الرجلُ، بالكسر» do not
export const bears = (line, key, verb) => { const own = [...flat(key)].filter(c => !'اويء'.includes(c)), form = w => own.length > 1 && own.every((c, i) => w.indexOf(c, i ? w.indexOf(own[i - 1]) + 1 : 0) >= 0) && w.length < own.length + 7; let l = words(line).slice(1); if (verb && !/^[^:]{0,24}:/.test(line) && /^(?:ال|الله|فلان|شي|قلب)/.test(l[0] || '')) l = l.slice(1); return l.some(w => !form(w) && !EMPTY.test(w) && !GRAMMAR.test(w) && !VOICE.test(w) && !/^(?:بمعني|بمعنى|ك[\u0621-\u064a]{3,4}|عند|عندنا|الرجل|الشيء|الشي|فلان|فلانا|وغيره|ايضا|لغتان|فصيحه|فصيحة|مضبوط|بالرفع|بالتشديد|بالالف|بالهمز|بالهمزه|بالهمزة|نظائر)$/.test(w)); };
