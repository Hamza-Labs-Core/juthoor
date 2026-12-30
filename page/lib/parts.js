// Splits an analyzed word into the parts a reader can touch, and says what each one does.
// kind: root (a letter of the root), pattern (a letter the pattern adds), added (a piece attached to the finished word)
import { lettersOf, FORM } from './dictionary.js';
const WHO = { 'المتكلم': 'أنا', 'المتكلمين': 'نحن', 'المخاطب': 'أنتَ', 'المخاطبة': 'أنتِ', 'المخاطبين': 'أنتم', 'المخاطبات': 'أنتنّ', 'الغائب': 'هو', 'الغائبة': 'هي', 'الغائبين': 'هم', 'الغائبات': 'هنّ', 'جماعة الذكور': 'جماعة الذكور', 'جماعة الإناث': 'جماعة الإناث', 'المثنى': 'الاثنين' };
const PREP = { ب: 'الباء حرف جر، ومن معانيها الاستعانة والإلصاق: كتبت بالقلم.', ل: 'اللام حرف جر، ومن معانيها المِلك والغاية: الكتاب لزيد.', ك: 'الكاف حرف جر للتشبيه: وجه كالقمر.' };
const SAY = [
  ['حرف عطف أو سبب', 'فاء تربط ما بعدها بما قبلها، وقد تدل على أن الأول سبب للثاني.'], ['حرف عطف', { و: 'الواو تجمع ما بعدها مع ما قبلها، بلا ترتيب.', ف: 'الفاء تعطف ما بعدها على ما قبلها مع الترتيب: حدث هذا ثم تلاه ذاك سريعا.' }],
  ['حرف استئناف', 'حرف يبدأ به كلام جديد.'], ['فاء الجواب', 'فاء تدخل على جواب الشرط.'], ['حرف جر', PREP], ['أداة تعريف', '«ال» تجعل الاسم معرفة: كتاب، الكتاب.'], ['حرف نداء', 'حرف ينادى به.'], ['حرف استقبال', 'السين تجعل المضارع للمستقبل القريب.'], ['همزة استفهام', 'همزة يُسأل بها، وجوابها نعم أو لا.'],
  ['لام التوكيد', 'لام تؤكد المعنى.'], ['لام الأمر', 'لام يُطلب بها الفعل، ويُجزم المضارع بعدها.'], ['حرف نفي', 'حرف ينفي ما بعده.'], ['حرف مضارعة', w => `حرف من أحرف «أنيت» يجعل الفعل مضارعا، ويدل هنا على ${WHO[w] || w}.`],
  ['ضمير الفاعل', w => `ضمير متصل يدل على من قام بالفعل: ${WHO[w] || w}.`], ['مفعول به أول', w => `ضمير متصل في محل المفعول به الأول: من وقع عليه الفعل، وهو هنا ${WHO[w] || w}.`], ['مفعول به ثان', w => `ضمير متصل في محل المفعول به الثاني، وهو هنا ${WHO[w] || w}.`], ['مفعول به', w => `ضمير متصل يدل على من وقع عليه الفعل: ${WHO[w] || w}.`],
  ['مضاف إليه', w => `ضمير متصل يدل على صاحب الشيء: ${WHO[w] || w}.`], ['ضمير', w => `ضمير متصل: ${WHO[w] || w}.`], ['تاء التأنيث', 'تاء تلحق الاسم فتؤنثه، أو تجعله واحدا من جنسه.'], ['جمع مؤنث سالم', 'ألف وتاء تجمعان الاسم جمع مؤنث سالما.'], ['جمع مذكر سالم', 'واو ونون، أو ياء ونون، تجمعان الاسم جمع مذكر سالما.'], ['علامة التثنية', 'ألف ونون، أو ياء ونون، تدلان على اثنين.'],
];
// What the verb forms usually add to the plain meaning. "Usually" is said on the page: each verb has its own story.
export const SENSE = { I: 'هو الوزن المجرد: أحرف الجذر وحدها، بلا زيادة.', II: 'تضعيف الحرف الثاني، ويفيد غالبا التكثير أو التعدية: كَسَرَ، كَسَّرَ.', III: 'ألف بعد الحرف الأول، ويفيد غالبا المشاركة: كَتَبَ، كاتَبَ.', IV: 'همزة قبل الجذر، وتفيد غالبا التعدية: خَرَجَ، أَخْرَجَ.', V: 'تاء مع تضعيف الثاني، ويفيد غالبا قبول أثر فَعَّل: عَلَّمَ، تَعَلَّمَ.', VI: 'تاء وألف، ويفيد غالبا أن اثنين أو أكثر فعلوا معا: تَعاوَنَ.', VII: 'نون قبل الجذر، ويفيد غالبا قبول الأثر: كَسَرَ، انْكَسَرَ.', VIII: 'تاء بعد الحرف الأول، ويفيد غالبا قبول الأثر أو الاجتهاد في الفعل: جَمَعَ، اجْتَمَعَ.', IX: 'تضعيف الحرف الأخير، ويكون في الألوان والعيوب: احْمَرَّ.', X: 'ألف وسين وتاء، ويفيد غالبا الطلب: غَفَرَ، اسْتَغْفَرَ.' };
const NTH = ['الأول', 'الثاني', 'الثالث', 'الرابع', 'الخامس'], NAMES = { ء: 'الهمزة', أ: 'الهمزة', إ: 'الهمزة', ؤ: 'الهمزة', ئ: 'الهمزة', آ: 'الألف', ا: 'الألف', ى: 'الألف', ب: 'الباء', ت: 'التاء', ث: 'الثاء', ج: 'الجيم', ح: 'الحاء', خ: 'الخاء', د: 'الدال', ذ: 'الذال', ر: 'الراء', ز: 'الزاي', س: 'السين', ش: 'الشين', ص: 'الصاد', ض: 'الضاد', ط: 'الطاء', ظ: 'الظاء', ع: 'العين', غ: 'الغين', ف: 'الفاء', ق: 'القاف', ك: 'الكاف', ل: 'اللام', م: 'الميم', ن: 'النون', ه: 'الهاء', ة: 'التاء', و: 'الواو', ي: 'الياء' };
export const nameOf = c => NAMES[c[0]] || c;
function explain(role, t) { const [head, who = ''] = role.split(': '), x = SAY.find(([k]) => head.trim() === k); if (!x) return ''; return typeof x[1] === 'string' ? x[1] : typeof x[1] === 'function' ? x[1](who) : x[1][t[0]] || Object.values(x[1])[0]; }
export function partsOf(a) {
  if (!a || a.asRoot || a.x === 'guess' || a.x === 'near') return [];
  const letters = lettersOf(a), out = [], root = [...(a.root || '')]; let i = 0;
  const add = (n, o) => { out.push({ id: out.length, t: letters.slice(i, i + n).map(l => l.t).join(''), from: i, n, ...o }); i += n; }, count = s => [...s.replace(/[\u064b-\u065f\u0670]/g, '')].length;
  for (const s of a.segs) {
    let n = count(s.t); if (!n) continue;
    if (s.k !== 'stem') {
      const link = s.k === 'suf' && /^[كهت]\u064f?م\u064f?و$/.test(s.t); if (link) n -= 1;    // كُمُو: the waw only links the two pronouns
      add(n, { kind: 'added', side: s.k, role: s.ar.split(': ')[0], title: s.ar, say: explain(s.ar, s.t) });
      if (link) add(1, { kind: 'added', side: 'suf', role: 'واو الإشباع', title: 'واو الإشباع', say: 'واو تصل ميم الضمير بالضمير الذي بعدها، وليس لها معنى وحدها.' });
      continue;
    }
    for (const end = i + n; i < end;) {
      const l = letters[i]; if (l.r >= 0) { const c = root[l.r], same = c === l.t[0]; add(1, { kind: 'root', r: l.r, role: 'الجذر', title: 'الجذر', say: ' ', turned: same ? '' : `${nameOf(c)} ظهرت هنا ${nameOf(l.t)}.` }); continue; }
      let k = 1; while (i + k < end && letters[i + k].r < 0) k++; add(k, { kind: 'pattern', role: 'من الوزن', title: a.wazn ? `زيادة من وزن ${a.wazn}` : 'زيادة على الجذر', say: a.form && SENSE[a.form] ? SENSE[a.form] : `حرف زاده الوزن على الجذر ليبني الكلمة${a.wazn ? ` على ${a.wazn}` : ''}.` });
    }
  }
  letters.forEach((l, k) => { l.p = out.findIndex(p => k >= p.from && k < p.from + p.n); });
  // the letters of the root are one thing: they are touched together and explained together
  const own = out.filter(p => p.kind === 'root'), lost = root.filter((c, r) => !own.some(p => p.r === r)), say = ['أحرفه باقية في كل كلمة منه.', ...own.map(p => p.turned), lost.length ? `ولا تظهر هنا ${lost.map(nameOf).join(' و')}.` : ''].filter(Boolean).join(' '); for (const p of own) Object.assign(p, { say, whole: root.join(' '), lead: own[0].id });
  return Object.assign(out, { letters });
}
export const formName = f => FORM[f];
