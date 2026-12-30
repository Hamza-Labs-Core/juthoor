// Where a word stands: sound, weak, borrowed, modern, called wrong, and who says so. Only what a source says, each with its name; where books differ, both. No drawing here.
import { sounds } from './names.js';
const bare = s => s.replace(/[\u064b-\u065f\u0670]/g, ''), letters = w => bare(w).replace(/ى$/, 'ا').replace(/[أإآٱى]/g, c => (c === 'ى' ? 'ي' : 'ا')).replace(/^ا(?:ئت|ءت|يت|وت|تت)(?=..)/, 'ات');
const shard = c => { let h = 0; for (const x of c) h = (h * 31 + x.charCodeAt(0)) >>> 0; return 'data/st/' + String(h % 256).padStart(3, '0') + '.json'; };
// The word that a page opens, in short: ok (books have it and none here finds fault), wrong, differ, weak, better, borrowed, later, modern, name, place, wrong form
const SHORT = { ok: 'فصيحة', wrong: 'عدت خطأ', differ: 'فيها خلاف', weak: 'لغة ضعيفة', better: 'هي الأفصح', borrowed: 'معربة', later: 'مولدة', left: 'مهجورة', people: 'من كلام العامة', doubt: 'فيها شك', modern: 'حديثة', name: 'اسم علم', place: 'اسم موضع', old: 'من كتب قديمة أخرى', rule: 'قياسية مستعملة', few: 'قياسية نادرة', new: 'قياسية حديثة', may: 'ممكنة، ولم أجدها', used: 'مستعملة، بلا معجم', loan: 'دخيلة' };
// A word that is made by rule, in two short sentences: what it is to the word that it is made from, and how far it was found
const MADE = { m: 'مصدر', a: 'اسم فاعل من', af: 'مؤنث اسم الفاعل من', p: 'اسم مفعول من', pf: 'مؤنث اسم المفعول من', l: 'جمع', f: 'مؤنث', c: 'اسم تفضيل من', t: 'اسم مكان أو زمان من', o: 'اسم مرة من', h: 'اسم هيئة من', d: 'تصغير', n: 'نسبة إلى', nf: 'نسبة مؤنثة إلى، أو مصدر صناعي من' };
const FAR = ['صيغت على قياس العربية، وهي مستعملة في كتب، ولم أجد لها مدخلا في معجم.', 'صيغت على قياس العربية، وهي في قليل من الكتب، ولم أجد لها مدخلا في معجم.', 'صيغت على قياس العربية، وهي في الكتابة الحديثة، ولم أجد لها مدخلا في معجم.', 'صيغت على قياس العربية، وهي في قليل من الكتابة الحديثة، ولم أجد لها مدخلا في معجم.', 'تجيزها قواعد الصرف، ولم أجدها. وحروفها في الكتب، وقد تكون لكلمة أخرى.', 'تجيزها قواعد الصرف، ولم أجدها في كتاب.'];
const SEEN = { u: 'تستعملها كتب قديمة، ولم أجد لها مدخلا في معجم.', f: 'كلمة دخيلة تستعملها كتب، ولم أجد لها مدخلا في معجم.', m: 'وجدتها اسما، ولا مدخل لها في المعاجم.' };
export const madeOf = a => { const m = a?.more; if (!m || !(m.of || SEEN[m.l])) return null; const h = m.of?.[1] || ''; return { how: m.of ? MADE[h.replace('*', '')] : '', of: m.of?.[0] || '', heard: h.endsWith('*'), far: m.of ? m.far || 0 : -1, says: m.of ? FAR[m.far || 0] : SEEN[m.l] }; };
const FIRST = [['differ', 'accepted'], ['wrong', 'wrong'], ['wrong', 'spelling'], ['weak', 'weak'], ['people', 'people'], ['left', 'left'], ['better', 'better'], ['borrowed', 'borrowed'], ['later', 'later'], ['doubt', 'doubt'], ['borrowed', 'borrowed?'], ['later', 'later?']];
export async function standing(a, get) {
  if (a.x === 'rule' || a.more?.of || a.more?.l === 'u') { const l = a.more.l, is = l === 'r' ? ['rule', 'few', 'new', 'new', 'may', 'may'][a.more.far || 0] : { u: 'used', f: 'loan', m: 'name' }[l]; return { is, short: SHORT[is], says: [], src: [], made: madeOf(a) }; }
  const w = a.listed || a.lex || '', c = letters(w), l = a.more?.l, file = await get(shard(c)).catch(() => ({})), all = (file[c] || []).filter(r => sounds(r[0]) === sounds(w) && (!r[1] || !a.key || (a.roots || [a.key]).includes(r[1]))), says = all.flatMap(r => r[2]).map(([is, by, v, p, who, via, other, lang, one]) => ({ is, by, v, p, who, via, other, lang, one }));
  const whole = says.filter(s => !s.one), has = k => whole.some(s => s.is === k); let is = FIRST.find(([, k]) => has(k))?.[0] || '';
  // a book calls it wrong because it has another form in mind as better: with no other form given and books that have the word, that is a difference
  if (is === 'wrong' && a.in?.length > 2 && !has('spelling')) is = 'differ'; if (is === 'weak' && a.in?.length > 3 && !whole.some(s => s.is === 'weak' && s.other)) is = 'ok'; if (!is) is = l === 'x' ? 'wrong' : l === 'p' ? 'place' : l === 'n' ? 'name' : l === 'w' || a.out && !l ? 'modern' : l === 'o' ? 'old' : a.in?.length ? 'ok' : a.pos === 'noun_prop' ? 'name' : '';
  return !is ? null : { is, short: SHORT[is], says, src: a.more?.src || (is === 'modern' || is === 'name' ? ['camel'] : []) };
}
// the word of the books that a spoken word is, where a dictionary of spoken Arabic says so
export const fushaOf = async (w, get) => (await get(shard(letters(w))).catch(() => ({})))['~']?.[letters(w)] || [];
export const sources = get => get('data/st/sources.json').catch(() => ({}));

// What one source says, as a sentence in parts: a string, or [word] for a word to link. name(by): the title of a source
export function sentence(s, name) {
  const o = s.other, both = (t, u) => (o ? [t, o, u || ''] : null), SAY = {
    wrong: both('خطأ، والصواب «', '»') || ['خطأ'], spelling: both('كتابتها هكذا خطأ شائع، وصوابها «', '»') || ['كتابتها هكذا خطأ شائع'], use: both('صحيحة، ولا تقال في موضع «', '»') || ['تستعمل في غير موضعها'], better: both('هي أفصح من «', '»') || ['هي الأفصح'], weak: both('لغة ضعيفة، وأفصح منها «', '»') || ['لغة ضعيفة'],
    rare: both('قليلة في الكلام، والأكثر «', '»') || ['قليلة في الكلام'], people: both('من كلام العامة، والفصيح «', '»') || ['من كلام العامة'], left: ['ترك الناس استعمالها'], doubt: ['شك في صحتها أو في أصلها'], borrowed: [s.lang ? `معربة، أصلها ${s.lang}` : 'معربة'], 'borrowed?': [s.lang ? `لعلها معربة، من ال${s.lang}`.replace('الال', 'ال') : 'لعلها معربة'],
    later: ['مولدة، ليست من كلام العرب الأوائل'], 'later?': ['لعلها مولدة'], own: ['عربية وليست معربة'], rootless: ['لا أصل لها تشتق منه في العربية'], unknown: ['لا يعرف اشتقاقها'], accepted: ['صحيحة'] };
  const at = s.p ? `، ${s.v ? `ج${ar(s.v)} ` : ''}ص${ar(s.p)}` : '';
  return { says: SAY[s.is] || [], one: s.one ? 'في أحد معانيها' : '', by: s.is === 'accepted' ? s.by.map(name).join('، ') : `${s.who ? s.who + ' في ' : ''}${name(s.by)}${at}` };
}
const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
