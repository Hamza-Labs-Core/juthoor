// Where a word stands: sound, weak, borrowed, modern, called wrong, and who says so. Only what a source says, each with its name; where books differ, both. No drawing here.
import { sounds } from './names.js'; import { which } from './which.js';
export const letters = w => bare(w).replace(/ى$/, 'ا').replace(/[أإآٱى]/g, c => (c === 'ى' ? 'ي' : 'ا')).replace(/^ا(?:ئت|ءت|يت|وت|تت)(?=..)/, 'ات');
const bare = s => s.replace(/[\u064b-\u065f\u0670]/g, '');
const shard = (c, d = 'st') => { let h = 0; for (const x of c) h = (h * 31 + x.charCodeAt(0)) >>> 0; return `data/${d}/${String(h % 256).padStart(3, '0')}.json`; };
// The word that a page opens, in short: ok (books have it and none here finds fault), wrong, differ, weak, better, borrowed, later, modern, name, place, wrong form
const SHORT = { ok: 'فصيحة', wrong: 'عدت خطأ', differ: 'فيها خلاف', usual: 'لها كتابة أشهر', weak: 'لغة ضعيفة', better: 'هي الأفصح', borrowed: 'معربة', later: 'مولدة', left: 'مهجورة', people: 'من كلام العامة', doubt: 'فيها شك', modern: 'حديثة', name: 'اسم علم', place: 'اسم موضع', old: 'من كتب قديمة أخرى', rule: 'قياسية مستعملة', few: 'قياسية نادرة', new: 'قياسية حديثة', may: 'ممكنة، ولم أجدها', said: 'في كلام المعاجم', used: 'مستعملة، بلا معجم', loan: 'دخيلة' };
// A word that is made by rule, in two short sentences: what it is to the word that it is made from, and how far it was found
const MADE = { m: 'مصدر', a: 'اسم فاعل من', af: 'مؤنث اسم الفاعل من', p: 'اسم مفعول من', pf: 'مؤنث اسم المفعول من', l: 'جمع', f: 'مؤنث', c: 'اسم تفضيل من', t: 'اسم مكان أو زمان من', o: 'اسم مرة من', h: 'اسم هيئة من', d: 'تصغير', n: 'نسبة إلى', nf: 'نسبة مؤنثة إلى، أو مصدر صناعي من' };
const FAR = ['صيغت على قياس العربية، وهي مستعملة في كتب، ولم أجد لها مدخلا في معجم.', 'صيغت على قياس العربية، وهي في قليل من الكتب، ولم أجد لها مدخلا في معجم.', 'صيغت على قياس العربية، وهي في الكتابة الحديثة، ولم أجد لها مدخلا في معجم.', 'صيغت على قياس العربية، وهي في قليل من الكتابة الحديثة، ولم أجد لها مدخلا في معجم.', 'تجيزها قواعد الصرف، ولم أجدها. وحروفها في الكتب، وقد تكون لكلمة أخرى.', 'تجيزها قواعد الصرف، ولم أجدها في كتاب.', 'صيغت على قياس العربية، وأوردتها مجامع اللغة في قوائم مصطلحاتها، ولم أجد لها مدخلا في معجم.'];
const SEEN = { u: 'تستعملها كتب قديمة، ولم أجد لها مدخلا في معجم.', f: 'كلمة دخيلة تستعملها كتب، ولم أجد لها مدخلا في معجم.', m: 'وجدتها اسما، ولا مدخل لها في المعاجم.', c: 'أوردتها مجامع اللغة في قوائم مصطلحاتها، ولم أجد لها مدخلا في معجم.', use: 'وردت في كلام المعاجم، ولا مدخل لها فيها.' };
export const madeOf = a => { const m = a?.more, seen = m && SEEN[m.use ? 'use' : m.l]; if (!m || !(m.of || seen)) return null; const h = m.of?.[1] || ''; return { how: m.of ? MADE[h.replace('*', '')] : '', of: m.of?.[0] || '', heard: h.endsWith('*'), far: m.of ? m.far || 0 : -1, says: m.of ? (m.use && (m.far === 4 || m.far === 5) ? 'صيغت على قياس العربية، ووردت في كلام المعاجم، ولا مدخل لها فيها.' : FAR[m.far || 0]) : seen }; };
const FIRST = [['differ', 'accepted'], ['wrong', 'wrong'], ['wrong', 'spelling'], ['weak', 'weak'], ['people', 'people'], ['left', 'left'], ['better', 'better'], ['borrowed', 'borrowed'], ['later', 'later'], ['doubt', 'doubt'], ['borrowed', 'borrowed?'], ['later', 'later?']];
export const fileFor = a => shard(letters(a.listed || a.lex || ''));
export async function standing(a, get) {
  if (a.x === 'rule' || a.more?.of || a.more?.l === 'u') { const l = a.more.l, is = l === 'r' ? (a.more.use ? 'rule' : ['rule', 'few', 'new', 'new', 'may', 'may', 'new'][a.more.far || 0]) : { u: 'used', f: 'loan', m: 'name', c: 'modern' }[l]; return { is, short: SHORT[is], says: [], src: [], made: madeOf(a) }; }
  const w = a.listed || a.lex || '', c = letters(w), l = a.more?.l, file = await get(shard(c)).catch(() => null); if (!file) return null;      // what the sources say could not be read: nothing is said, and the word is not called sound
  const all = (file[c] || []).filter(r => sounds(r[0]) === sounds(w) && (!r[1] || !a.key || (a.roots || [a.key]).includes(r[1]))), says = all.flatMap(r => r[2]).map(([is, by, v, p, who, via, other, lang, one]) => ({ is, by, v, p, who, via, other, lang, one }));
  const whole = says.filter(s => !s.one), has = k => whole.some(s => s.is === k); let is = FIRST.find(([, k]) => has(k))?.[0] || '';
  // A word is wrong when a source calls it so and no other book has it, the one that calls it wrong left out. One other book is enough: then they differ, and both are named (build/standing.py reads who uses it)
  const blame = whole.filter(s => s.is === 'wrong' || s.is === 'spelling'), own = new Set([...blame.map(s => s.by), ...all.flatMap(r => r[4] || [])]), others = blame.length ? [...new Set([...all.flatMap(r => (r[3] || []).map(x => x[0])), ...(a.in || [])])].filter(b => !own.has(b)).sort((x, y) => x - y) : [];
  if (is === 'wrong' && others.length) is = has('wrong') ? 'differ' : 'usual'; if (is === 'weak' && a.in?.length > 3 && !whole.some(s => s.is === 'weak' && s.other)) is = 'ok'; if (!is) is = l === 'x' ? 'wrong' : l === 'p' ? 'place' : l === 'n' ? 'name' : l === 'w' || a.out && !l ? (a.more?.use ? 'said' : 'modern') : l === 'o' ? 'old' : a.in?.length ? 'ok' : a.pos === 'noun_prop' ? 'name' : '';
  return !is ? null : { is, short: SHORT[is], says, ...(others.length && { others }), src: is === 'said' ? [] : a.more?.src || (is === 'modern' || is === 'name' ? ['camel'] : []), ...(a.more?.use && { made: madeOf(a) }) };
}
// The fusha word of a borrowed or spoken one, as sources that can be named give it: { [{ is, t the word, opens a page of its own, by its sources }], none: borrowed, with no fusha word found; mute: no source names one; uses: who uses the word itself }.
// one: the word as it was typed. a: the reading on the page. talk: the page stands on a word of the books, and this is asked of the spoken word with the same letters
export const borrowed = (a, S, guess) => !a || guess || a.out || a.x === 'rule' || !!a.more?.of || /^[wsufmx]$/.test(a.more?.l || '') || ['borrowed', 'later', 'people', 'modern'].includes(S?.is);
export async function fusha(one, a, get, talk) {
  const own = a?.listed || a?.lex || ''; let rows, file, all; for (const c of new Set([letters(one || own), letters(own)])) if (c && (file = await get(shard(c, 'fu')).catch(() => ({})))[c]) { rows = all = file[c]; break; } if (!rows) return null; const books = !talk && a?.in?.length; if (books || talk) rows = rows.filter(r => r[1] === (talk ? 's' : 'w'));
  // the harakat choose where they can: those that were typed, or those of the word on the page
  const typed = bare(one || '') !== (one || ''), w = typed ? one : talk ? '' : own, by = f => { const l = rows.filter(r => r[0].some(f)); return l.length ? l : null; }; if (w) rows = by(x => sounds(x) === sounds(w)) || by(x => which(x, w) > 0) || (typed || books ? [] : rows); if (!rows.length) return null;
  const say = [], at = new Map(), keys = l => l.map(i => file['?'][i]); for (const r of rows) for (const [is, t, opens, src] of r[2]) { if (!t) continue; const id = letters(t), had = at.get(id); if (had) { had.by = [...new Set([...had.by, ...keys(src)])]; if (opens && !had.opens) { had.t = t; had.opens = true; } if (is === 'top') had.is = is; } else { const x = { is, t, opens: !!opens, by: keys(src) }; at.set(id, x); say.push(x); } }
  for (const x of say) if (!x.opens) for (const r of all) for (const [, t, opens] of r[2]) if (opens && letters(t) === letters(x.t)) { x.t = t; x.opens = true; }      // another list may give the same word with its harakat
  const none = say.length ? '' : rows.some(r => r[2].some(x => x[0] === 'none')) ? 'none' : 'mute';
  // said only of a spoken word, on the page of a word that is known otherwise: it is the spoken one's fusha word, and where none is found nothing is said, for the word itself may be sound
  const theirs = talk || (!!a && a.x !== 'guess' && a.more?.l !== 's' && rows.every(r => r[1] === 's')); return theirs && none ? null : { say, none, uses: none ? [...new Set(rows.flatMap(r => r[2].flatMap(x => keys(x[3]))))] : [], talk: theirs };
}
const LEAD = { top: ['الفصيح: ', 'فصيح الكلمة العامية: '], same: ['في الفصحى: ', 'في الفصحى: '], also: ['وفي الفصحى أيضا: ', 'وتقال في العامية بمعنى: '], means: ['معناها: ', 'معناها في العامية: '] }, NONE = { none: 'كلمة معربة، ولم أجد لها بديلا فصيحا.', mute: 'لم أجد من ذكر فصيحها.' };
// a word of the books that people also say in another sense: what its spoken sense is in fusha stands with the spoken words, not over the books' meanings
export const aside = m => !!(m?.fusha?.talk && m.a?.in?.length && !m.a.segs?.some(s => s.k === 'pre' && !/مضارع|تعريف/.test(s.ar)));
// the kinds of what is said, the surest first: [what stands before the words, the words]
export const fushaSays = F => (F.none ? [[NONE[F.none], []]] : Object.keys(LEAD).map(k => [LEAD[k][+F.talk], F.say.filter(x => x.is === k)]).filter(x => x[1].length));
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
