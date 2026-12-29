// Reads a word aloud with the Arabic voice of the reader's own device. Nothing is downloaded or sent by this page.
const S = globalThis.speechSynthesis; let voices = [], now = null; const load = () => { voices = S?.getVoices?.() || []; }; load(); S?.addEventListener?.('voiceschanged', load);
const arabic = () => voices.filter(v => /^ar\b/i.test(v.lang.replace('_', '-'))), pick = where => { const l = arabic(); return l.find(v => where && v.lang.replace('_', '-').toLowerCase() === where) || l.find(v => v.default) || l.find(v => /SA|001/.test(v.lang)) || l[0]; };
// At a stop the last short vowel or tanwin is not said
export const atRest = w => w.replace(/[\u064b\u064c\u064d\u064e\u064f\u0650]+$/, '').replace(/\u064b(?=[اى]$)/, '\u064e');
// A lone letter with a short vowel is often read as the name of the letter, so its vowel is cut short with a hamza, as a speaker stops it: تَ is given as تَأْ, إِ as إِئْ
const STOP = { '\u064e': 'أ\u0652', '\u064f': 'ؤ\u0652', '\u0650': 'ئ\u0652' }, alone = t => /^[\u0621-\u064a]\u0651?[\u064e\u064f\u0650]$/.test(t) ? t + (/^[أء]\u064e/.test(t) ? 'ء\u0652' : STOP[t.at(-1)]) : t;
let turn = 0; const quiet = () => { turn++; S?.cancel(); if (now) { now.classList.remove('on'); const f = now.over; now = null; f?.(); } };
// says a list of pieces with a rest between them; each(i) tells which one is being said. Answers '' or why there is no sound.
function speak(list, { where = '', rate = .9, rest = 170, each, over, mark, b }) {
  load(); const v = pick(where); if (!S || (voices.length && !v)) return 'لا صوت عربي على جهازك'; if (list.some(t => t.includes('گ')) && v?.lang.replace('_', '-').toLowerCase() !== 'ar-eg') return 'يحتاج إلى صوت مصري على جهازك';
  quiet(); const me = turn; now = b; b.over = over; b.classList.add('on'); let began = false; const end = why => { if (me !== turn) return; quiet(); if (why) mute(b, why); };
  const next = i => { if (me !== turn) return; if (i >= list.length) return end(); const u = new SpeechSynthesisUtterance(alone(list[i]).replace(/گ/g, 'ج').replace(/چ/g, 'تش')); u.lang = v?.lang || 'ar-SA'; if (v) u.voice = v; u.rate = Array.isArray(rate) ? rate[i] : rate; let done = false; u.onstart = () => { began = true; if (me === turn) each?.(i); }; u.onboundary = x => { if (me === turn && x.name !== 'sentence') mark?.(x.charIndex); }; u.onend = () => { if (done) return; done = true; if (i + 1 >= list.length) next(i + 1); else setTimeout(() => next(i + 1), rest); }; u.onerror = x => { if (!/interrupted|canceled/.test(x.error)) end('تعذر تشغيل الصوت على جهازك'); }; S.speak(u); speak.last = u; };   // the last one is kept, or some browsers drop it before it ends
  next(0); setTimeout(() => { if (!began && me === turn) end('لا صوت عربي على جهازك'); }, 3500); return '';
}
function mute(b, t) { const at = b.closest('.sounds') || b; if (at.nextElementSibling?.classList.contains('mute')) at.nextElementSibling.remove(); if (!t) return; const n = document.createElement('small'); n.className = 'mute'; n.textContent = t; n.setAttribute('role', 'status'); at.after(n); }
const make = (cls, label, html) => { const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.ariaLabel = b.title = label; b.innerHTML = html; return b; };
export function player(text, label, where) {
  const b = make('play', 'استمع: ' + label, '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="go" d="M8 5.2v13.6L19 12z"/><path class="halt" d="M7 6h4v12H7zM13 6h4v12h-4z"/></svg>');
  b.onclick = e => { e.stopPropagation(); mute(b); if (now === b) return quiet(); mute(b, speak([text], { where, b })); }; return b;
}
// The word whole, and beside it a button that opens it into its parts. Each part can be heard alone; the button says them one after another in one breath.
// the parts in one breath, hardly slower than the word itself; each lights up as the voice reaches it
function spell(syl, b, light) {
  const T = syl.map(alone), text = T.join(' '), starts = T.map((_, i) => T.slice(0, i).join(' ').length + (i ? 1 : 0)), size = syl.map(t => t.replace(/[^\u0621-\u064a]/g, '').length + 1.2), all = size.reduce((a, x) => a + x, 0); let marks = false, clock = [];
  const why = speak([text], { rate: .92, b, each: () => { const me = turn, ms = all * 105; let at = 0; light(0); size.forEach((z, i) => { if (i) clock.push(setTimeout(() => { if (!marks && me === turn) light(i); }, at * ms / all)); at += z; }); }, mark: n => { marks = true; light(starts.findLastIndex(x => x <= n)); }, over: () => { clock.forEach(clearTimeout); light(-1); } }); return why;
}
export function parted(word, s, label) {
  const out = document.createElement('span'), whole = player(word, label), box = document.createElement('span'), flat = document.createElement('span'); out.className = 'sounds'; box.className = 'ut'; flat.textContent = s.flat; box.append(flat); out.append(whole, box); if (s.syl.length < 2) return out;
  const b = make('apart', 'اسمعها مقطعا مقطعا', '<span>مقاطع</span>'), chips = s.syl.map((t, i) => { const c = make('syl' + (i === s.at ? ' strong' : ''), 'المقطع ' + t, ''); c.textContent = t; c.onclick = e => { e.stopPropagation(); mute(b); mute(b, speak([t], { rate: .85, b: c, each: () => light(i), over: () => light(-1) })); }; return c; }), light = n => chips.forEach((c, i) => c.classList.toggle('now', n === i));
  const open = on => { b.ariaPressed = String(on); out.classList.toggle('open', on); box.replaceChildren(...(on ? chips : [flat])); }; open(false);
  b.onclick = e => { e.stopPropagation(); mute(b); if (now === b) { quiet(); return; } if (b.ariaPressed === 'true') return open(false); open(true); mute(b, spell(s.syl, b, light)); };
  out.append(b); return out;
}
// A speaker's own recording, on Wikimedia. a: [place, file, speaker, licence, folder]
const file = f => encodeURIComponent(f.replace(/ /g, '_'));
export function recording([, f, who, licence, dir], place) {
  const out = document.createElement('span'), b = make('voice', `تسجيل بصوت ${who}، ${place}`, `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11v1a6 6 0 0 0 12 0v-1M12 18v3"/></svg><span></span>`), c = document.createElement('a'); let au; b.lastChild.textContent = `تسجيل، ${place}`; c.href = 'https://commons.wikimedia.org/wiki/File:' + file(f); c.target = '_blank'; c.rel = 'noopener'; c.textContent = `${who}، ${licence}`; c.dir = 'auto';
  b.onclick = e => { e.stopPropagation(); mute(b); if (now === b) return quiet(); quiet(); const me = turn, fail = () => { if (me !== turn) return; quiet(); mute(b, 'تعذر تشغيل التسجيل هنا'); }; now = b; b.classList.add('on'); au = new Audio(`https://upload.wikimedia.org/wikipedia/commons/${dir[0]}/${dir}/${file(f)}`); b.over = () => au.pause(); au.onended = () => { if (me === turn) quiet(); }; au.onerror = fail; au.play()?.catch?.(fail); };
  out.className = 'by'; out.append(b, c); return out;
}
