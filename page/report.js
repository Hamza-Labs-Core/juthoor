// The small form for reporting a mistake. Nothing is sent before the reader presses Send, and only what the form shows is sent.
import { el } from './lib/dictionary.js';
const KINDS = { meaning: 'المعنى', root: 'الجذر', sound: 'النطق', spoken: 'العامية', book: 'نص كتاب', example: 'مثال', other: 'غير ذلك' }, OF = { m: 'meaning', say: 'sound', ammiya: 'spoken', dia: 'spoken', books: 'book', ex: 'example', words: 'root' }, d = () => document.getElementById('report');
let kept = '';   // what was written stays if the form is closed by mistake
export function open({ word, tab, title, place, contact }) {
  const box = d(), f = el('form'), set = el('fieldset'), area = el('textarea'), label = el('label', 'box', 'ما الخطأ؟ وما الصواب إن كنت تعرفه؟'), trap = el('input', 'hp'), said = el('p', 'said'), send = el('button', 'send', 'أرسل البلاغ'), shut = el('button', 'shut', 'أغلق'), row = el('div', 'do'), h = el('h2', '', 'أبلغ عن خطأ');
  h.id = 'report-t'; set.append(el('legend', '', 'أين الخطأ؟')); for (const [k, t] of Object.entries(KINDS)) { const l = el('label', '', t), i = el('input'); i.type = 'radio'; i.name = 'kind'; i.value = k; i.checked = k === (OF[tab] || 'other'); l.append(i); set.append(l); }
  area.name = 'text'; area.maxLength = 1000; area.required = true; area.value = kept; area.oninput = () => { kept = area.value; said.textContent = ''; }; label.append(area); trap.name = 'site'; trap.tabIndex = -1; trap.autocomplete = 'off'; trap.ariaHidden = 'true'; said.setAttribute('role', 'status'); send.type = 'submit'; shut.type = 'button'; shut.onclick = () => box.close(); row.append(send, shut);
  f.noValidate = true; f.append(h, el('p', '', word ? `عن كلمة «${word}»${title ? `، في تبويب ${title}` : ''}. لا تكتب معلومات خاصة بك.` : 'لا تكتب معلومات خاصة بك.'), set, label, trap, row, said);
  f.onsubmit = async e => {
    e.preventDefault(); if (area.value.trim().length < 3) { said.textContent = 'اكتب ما الخطأ أولا.'; area.focus(); return; } send.disabled = true; said.textContent = 'جار الإرسال';
    try {
      const r = await fetch('/api/report', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ word, kind: f.elements.kind.value, place: (tab ? tab + ' ' : '') + place, text: area.value, site: trap.value }) });
      if (r.status === 429) { said.textContent = 'أرسلت عدة بلاغات متتابعة. انتظر دقيقة ثم أعد الإرسال.'; send.disabled = false; return; } if (!r.ok || !(await r.json()).ok) throw 0;
      kept = ''; const back = el('button', 'send', 'عد إلى الموقع'); back.type = 'button'; back.onclick = () => box.close(); f.replaceChildren(h, el('p', '', 'وصل بلاغك، شكرا لك. سيراجع قبل أي تصحيح.'), back); back.focus();
    } catch { said.textContent = 'تعذر الإرسال، وما كتبته باق هنا. أعد المحاولة بعد قليل' + (contact ? `، أو اكتب إلى ${contact}.` : '.'); send.disabled = false; }
  };
  box.replaceChildren(f); box.onclick = e => { if (e.target === box) box.close(); }; box.showModal?.(); if (!box.open) box.setAttribute('open', ''); area.focus({ preventScroll: true });
}
