// Reads a word aloud: with the site's own voice where it has one (made.js), else with the Arabic voice of the reader's own device.
import { atRest, alone } from './voice-text.js'; import * as made from './made.js'; import { evened, HUSH } from './even.js'; export { atRest };
const S = globalThis.speechSynthesis; let voices = [], now = null; const load = () => { voices = S?.getVoices?.() || []; }; load(); S?.addEventListener?.('voiceschanged', load);
// ar-SA on a computer, ar_SA in Chrome on Android, ara-SAU-f00 in Firefox on Android
const LAND = { sau: 'sa', egy: 'eg', are: 'ae', lbn: 'lb', irq: 'iq', yem: 'ye', lby: 'ly', mar: 'ma', sdn: 'sd', tun: 'tn', dza: 'dz', omn: 'om' }, tongue = v => { const [l, r = ''] = (v.lang || '').toLowerCase().replace(/_/g, '-').split('-'); return (l === 'ara' ? 'ar' : l) + (r ? '-' + (LAND[r] || r) : ''); };
const arabic = () => voices.filter(v => /^ar(-|$)/.test(tongue(v))), pick = where => { const l = arabic(); return l.find(v => where && tongue(v) === where) || l.find(v => v.default) || l.find(v => /-(sa|001)$/.test(tongue(v))) || l[0]; };
let turn = 0; const quiet = () => { turn++; if (S?.speaking || S?.pending) S.cancel();      // on some phones a cancel with nothing to stop swallows the next word
  if (now) { now.classList.remove('on'); const f = now.over; now = null; f?.(); } };
// The recitation (recite.js) takes its turn like every other sound: what was playing stops, and the next tap on anything stops it
export const held = b => now === b, take = (b, over) => { quiet(); loud(); const me = turn; now = b; b.over = over; b.classList.add('on'); return { mine: () => me === turn, end: () => { if (me === turn) quiet(); } }; };
const APPLE = () => /iPhone|iPad|iPod/.test(navigator.userAgent || '') || (/Mac/.test(navigator.userAgent || '') && navigator.maxTouchPoints > 1), TIP = 'إن لم تسمع شيئا فأوقف الوضع الصامت في جهازك.'; let ready = false, told = false;
// On an iPhone the switch for silence mutes the device's voice, and a page can't see it. It must also be opened inside the touch itself, or it stays mute when it is needed a moment later
const loud = () => { try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch {} }, prime = () => { if (ready || !S || !APPLE()) return; ready = true; const u = new SpeechSynthesisUtterance(' '); u.volume = 0; S.speak(u); };
const NONE = 'لا صوت عربي على جهازك.', UNSURE = 'ليس في قائمة جهازك صوت عربي.';
// How to give a phone an Arabic voice. The names of the settings stand in both languages, as many phones here are set to English
const STEPS = { android: ['أندرويد', ['افتح الإعدادات (Settings)، ثم إمكانية الوصول (Accessibility)، ثم تحويل النص إلى كلام (Text-to-speech output). وفي سامسونج: الإدارة العامة (General management)، ثم تحويل النص إلى كلام (Text-to-speech).', 'المس الترس بجانب المحرك المفضل (Preferred engine)، ثم تثبيت بيانات الصوت (Install voice data).', 'اختر العربية (Arabic) ونزلها، ثم عد إلى هنا وأعد تحميل الصفحة.']], apple: ['آيفون وآيباد', ['افتح الإعدادات (Settings)، ثم تسهيلات الاستخدام (Accessibility)، ثم Read & Speak، واسمها في الإصدارات الأقدم Spoken Content.', 'المس الأصوات (Voices)، ثم العربية (Arabic)، واختر صوتا ونزله.', 'عد إلى هنا وأعد تحميل الصفحة.']] };
export function howTo(label = 'كيف أضيفه؟') {
  const b = document.createElement('button'), ua = navigator.userAgent || '', mine = /Android/i.test(ua) ? ['android'] : /iPhone|iPad|iPod/.test(ua) ? ['apple'] : ['android', 'apple']; b.type = 'button'; b.className = 'how';  b.textContent = label;
  b.onclick = e => {
    e.stopPropagation(); document.getElementById('voice-steps')?.remove(); const box = document.createElement('section'), x = document.createElement('button'), title = document.createElement('h2'), shut = () => { box.remove(); b.focus({ preventScroll: true }); }; box.id = 'voice-steps'; box.setAttribute('role', 'dialog'); box.ariaLabel = title.textContent = 'إضافة صوت عربي'; x.type = 'button'; x.textContent = 'أغلق'; x.onclick = shut; box.onkeydown = q => { if (q.key === 'Escape') shut(); }; box.append(title);
    for (const k of mine) { const [name, l] = STEPS[k], h = document.createElement('b'), o = document.createElement('ol'); h.textContent = name; for (const t of l) { const li = document.createElement('li'); li.textContent = t; o.append(li); } box.append(h, o); } box.append(x); document.body.append(box); x.focus({ preventScroll: true });
  }; return b;
}
// says a list of pieces with a rest between them; each(i) tells which one is being said. Answers '' or why there is no sound.
// tell: for a country's own word { land, text, rec }: whose voice, what it is given, and a speaker's recording, which comes first. The standard voice is never put in their place where the device can take that country's own
function speak(list, o = {}) {
  const T = o.tell || {}, c = T.land && made.can([T.text], 'w', T.land) ? T.land : '', from = T.rec && made.landed() ? wiki(T.rec) : ''; if (c || from) return ours(c ? [T.text] : list, list, o, { land: c, from, only: !c && !!o.where });
  const { k = 'w', b } = o; if (o.where || !made.can(list, k)) return device(list, o); return ours(list, list, o, {});
}
function ours(list, shown, o, how) {
  const { k = 'w', b } = o; quiet(); loud(); prime(); const me = turn; now = b; b.classList.add('on'); b.over = () => { made.stop(); o.over?.(); };
  made.play(list, k, { ...how, rest: k === 's' && list.length > 1 ? 40 : o.rest, each: i => { if (me === turn) o.each?.(i); }, over: () => { if (me === turn) quiet(); },
    fail: i => { if (me !== turn) return; const why = device(shown.slice(i), { ...o, each: n => o.each?.(n + i) }); if (why) { quiet(); mute(b, why); } } });
  return '';
}
function device(list, { where = '', rate = .9, rest = 170, each, over, mark, b }) {
  load(); const v = pick(where); if (!S) return 'هذا المتصفح لا ينطق'; if (v && list.some(t => t.includes('گ')) && tongue(v) !== 'ar-eg') return 'يحتاج إلى صوت مصري على جهازك';
  quiet(); loud(); ready = true; const me = turn; now = b; b.over = over; b.classList.add('on'); if (APPLE() && !told) { told = true; setTimeout(() => { if (!b.closest('.sounds')?.nextElementSibling?.matches('.mute') && !b.nextElementSibling?.matches('.mute')) { mute(b, TIP); setTimeout(() => { const n = (b.closest('.sounds') || b).nextElementSibling; if (n?.textContent === TIP) n.remove(); }, 9000); } }, 600); } let began = 0; const blind = !v && voices.length > 0, end = why => { if (me !== turn) return; quiet(); if (why) mute(b, why); };
  const next = i => { if (me !== turn) return; if (i >= list.length) return end(blind ? UNSURE : ''); const u = new SpeechSynthesisUtterance(alone(list[i]).replace(/گ/g, 'ج').replace(/چ/g, 'تش')); u.lang = v?.lang || 'ar-SA'; if (v) u.voice = v; u.rate = Array.isArray(rate) ? rate[i] : rate; let done = false; u.onstart = () => { began ||= Date.now(); if (me === turn) each?.(i); }; u.onboundary = x => { if (me === turn && x.name !== 'sentence') mark?.(x.charIndex); }; u.onend = () => { if (done) return; done = true; if (blind && Date.now() - (began || Date.now()) < 160) return end(NONE); if (i + 1 >= list.length) next(i + 1); else setTimeout(() => next(i + 1), rest); }; u.onerror = x => { if (!/interrupted|canceled/.test(x.error)) end(!v || /language|voice/.test(x.error) ? NONE : 'تعذر تشغيل الصوت على جهازك'); }; S.resume?.(); S.speak(u); speak.last = u; };   // the last one is kept, or some browsers drop it before it ends
  next(0); setTimeout(() => { if (!began && me === turn) end(NONE); }, 5000); return '';
}
export function mute(b, t) { const at = b.closest('.sounds') || b; if (at.nextElementSibling?.classList.contains('mute')) at.nextElementSibling.remove(); if (!t) return; const n = document.createElement('small'); n.className = 'mute'; n.textContent = t; n.setAttribute('role', 'status'); if (t === NONE || t === UNSURE) n.append(' ', howTo()); at.after(n); }
export { quiet };
export const PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="go" d="M8 5.2v13.6L19 12z"/><path class="halt" d="M7 6h4v12H7zM13 6h4v12h-4z"/></svg>';
export const make = (cls, label, html) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.ariaLabel = b.title = label; b.innerHTML = html; return b; };
export function player(text, label, where, tell) {
  const b = make('play', 'استمع: ' + label, PLAY);
  b.onclick = e => { e.stopPropagation(); mute(b); if (now === b) return quiet(); mute(b, speak([text], { where, b, tell })); }; return b;
}
// The word whole, and beside it a button that opens it into its parts. Each part can be heard alone; the button says them one after another in one breath.
// the parts in one breath, hardly slower than the word itself; each lights up as the voice reaches it
function spell(syl, b, light) {
  if (made.can(syl, 's')) return speak(syl, { k: 's', b, rate: .92, each: light, over: () => light(-1) });
  const T = syl.map(alone), text = T.join(' '), starts = T.map((_, i) => T.slice(0, i).join(' ').length + (i ? 1 : 0)), size = syl.map(t => t.replace(/[^\u0621-\u064a]/g, '').length + 1.2), all = size.reduce((a, x) => a + x, 0); let marks = false, clock = [];
  const why = speak([text], { rate: .92, b, each: () => { const me = turn, ms = all * 105; let at = 0; light(0); size.forEach((z, i) => { if (i) clock.push(setTimeout(() => { if (!marks && me === turn) light(i); }, at * ms / all)); at += z; }); }, mark: n => { marks = true; light(starts.findLastIndex(x => x <= n)); }, over: () => { clock.forEach(clearTimeout); light(-1); } }); return why;
}
export function parted(word, s, label) {
  const out = document.createElement('span'), whole = player(word, label), box = document.createElement('span'), flat = document.createElement('span'); out.className = 'sounds'; box.className = 'ut'; flat.textContent = s.line || s.flat; box.append(flat); out.append(whole, box); if (s.syl.length < 2) return out;
  const b = make('apart', 'اسمعها مقطعا مقطعا', '<span>مقاطع</span>'), chips = s.syl.map((t, i) => { const c = make('syl' + (i === s.at ? ' strong' : ''), 'المقطع ' + (s.look?.[i] || t), ''); c.textContent = s.look?.[i] || t; c.onclick = e => { e.stopPropagation(); mute(b); mute(b, speak([t], { k: 's', rate: .85, b: c, each: () => light(i), over: () => light(-1) })); }; return c; }), light = n => chips.forEach((c, i) => c.classList.toggle('now', n === i));
  const open = on => { b.ariaPressed = String(on); out.classList.toggle('open', on); box.replaceChildren(...(on ? chips : [flat])); }; open(false);
  b.onclick = e => { e.stopPropagation(); mute(b); if (now === b) { quiet(); return; } if (b.ariaPressed === 'true') return open(false); open(true); mute(b, spell(s.syl, b, light)); };
  out.append(b); return out;
}
// A speaker's own recording, on Wikimedia. a: [place, file, speaker, licence, folder]
const file = f => encodeURIComponent(f.replace(/ /g, '_')), wiki = ([, f, , , dir]) => `https://upload.wikimedia.org/wikipedia/commons/${dir[0]}/${dir}/${file(f)}`;
export function recording(rec, place) {
  const [, f, who, licence] = rec;
  const out = document.createElement('span'), b = make('voice', `تسجيل بصوت ${who}، ${place}`, `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11v1a6 6 0 0 0 12 0v-1M12 18v3"/></svg><span></span>`), c = document.createElement('a'); let au; b.lastChild.textContent = `تسجيل، ${place}`; c.href = 'https://commons.wikimedia.org/wiki/File:' + file(f); c.target = '_blank'; c.rel = 'noopener'; c.textContent = `${who}، ${licence}`; c.dir = 'auto';
  b.onclick = e => { e.stopPropagation(); mute(b); if (now === b) return quiet(); quiet(); const me = turn, fail = () => { if (me !== turn) return; quiet(); mute(b, 'تعذر تشغيل التسجيل هنا'); }; now = b; b.classList.add('on'); au = new Audio(); const go = u => { if (me !== turn) return; au.onended = () => { if (me === turn) quiet(); }; au.onerror = fail; au.src = u; au.play()?.catch?.(fail); }; b.over = () => au.pause(); if (!evened.can) return go(wiki(rec)); au.src = HUSH; au.play()?.catch?.(() => {}); evened(wiki(rec)).then(go); };
  out.className = 'by'; out.append(b, c); return out;
}
