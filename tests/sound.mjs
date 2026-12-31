// How a word is written beside its play button, cut into syllables, and given to the voice. No data needed
import fs from 'node:fs'; import { said } from '../page/lib/word.js'; import { say, show } from '../page/sound.js'; import { wordText, partText } from '../page/voice-text.js';
const latin = w => show(say(w).p).latin; let n = 0, bad = 0; const ok = (what, yes, saw = '') => { n++; if (!yes) { bad++; console.log('FAIL', what, saw); } };
// word, the line, its syllables, what the voice is given
for (const [w, line, cut, voice = w] of [
  // a last و or ي after a sukun is a letter of its own, not a long vowel
  ['رَأْي', 'رَأْي', 'رَأْي'], ['سَعْي', 'سَعْي', 'سَعْي'], ['وَحْي', 'وَحْي', 'وَحْي'], ['ظَبْي', 'ظَبْي', 'ظَبْي'], ['دَلْو', 'دَلْو', 'دَلْو'], ['نَحْو', 'نَحْو', 'نَحْو'], ['عُضْو', 'عُضْو', 'عُضْو'], ['الرَّأْي', 'أَرَّأْي', 'أَرْ-رَأْي'], ['رَأْيٌ', 'رَأْي', 'رَأْي', 'رَأْي'], ['كَرْوا', 'كَرْو', 'كَرْو', 'كَرْوَا'],
  // and inside a word too, where a long vowel follows
  ['أَشْياء', 'أَشْيَاء', 'أَشْ-يَاء', 'أَشْيَاء'], ['دُنْيا', 'دُنْيَا', 'دُنْ-يَا', 'دُنْيَا'], ['عُدْوان', 'عُدْوَان', 'عُدْ-وَان', 'عُدْوَان'], ['تَرْوي', 'تَرْوِي', 'تَرْ-وِي', 'تَرْوِي'],
  // the long vowels stay
  ['قَاضِي', 'قَاضِي', 'قَا-ضِي'], ['يَرْمِي', 'يَرْمِي', 'يَرْ-مِي'], ['يَدْعُو', 'يَدْعُو', 'يَدْ-عُو'], ['مَكْتوب', 'مَكْتُوب', 'مَكْ-تُوب', 'مَكْتُوب'], ['كَرِيم', 'كَرِيم', 'كَ-رِيم'], ['شَيْء', 'شَيْء', 'شَيْء'],
  // a hamza sits where the word writes it
  ['رِئَاسَة', 'رِئَاسَه', 'رِ-ئَا-سَه'], ['مُؤْمِن', 'مُؤْمِن', 'مُؤْ-مِن'], ['سُئِلَ', 'سُئِل', 'سُ-ئِل', 'سُئِل'], ['قُرْآن', 'قُرْآن', 'قُرْ-آن'], ['قِرَاءَة', 'قِرَاءَه', 'قِ-رَا-ءَه'], ['إِذَا', 'إِذَا', 'إِ-ذَا'],
]) {
  const s = await said(w), v = wordText(w); ok(`${w} is written ${line}`, s.line.normalize('NFC') === line.normalize('NFC'), s.line); ok(`${w} is cut ${cut}`, s.look.join('-').normalize('NFC') === cut.normalize('NFC'), s.look.join('-')); ok(`the voice is given ${voice}`, v === voice && wordText(v) === v, v); ok(`each syllable of ${w} can be said`, s.syl.length < 2 || s.syl.every(partText), s.syl.join('-'));
}
// a long a that is said and not written: in the small words that have one, and in no other word of the list, though it begins like one
for (const [w, l] of Object.entries({ هَذَا: 'hādhā', هَؤُلَاءِ: 'hāʾulāʾ', كَذَلِكَ: 'kadhālik', هَكَذَا: 'hākadhā', لَكِنَّهُ: 'lākinnah', أُولَئِكَ: 'ūlāʾik', إِلَهِيّ: 'ilāhiyy', لكن: 'lākin', الرحمن: 'arraḥmān', داود: 'dāwūd' })) ok(`${w} is said ${l}`, latin(w) === l, latin(w));
{ const D = new URL('../page/data/w/', import.meta.url), odd = []; let m = 0; const long = x => (x.match(/[اآى]/g) || []).length, SMALL = /^(?:هذ[اهي]|هذاك|هكذا|ههنا|هؤلاء|لكن|لكنما|(?:ال)?رحمن|إله.{0,3})$/;
  if (fs.existsSync(D)) for (const f of fs.readdirSync(D)) for (const [k, l] of Object.entries(JSON.parse(fs.readFileSync(new URL(f, D), 'utf8')))) if (!'!?+'.includes(k) && /^[وفبكل]?(?:هذ|هه|هك|لكن|اله|رحمن)/.test(k)) for (const [w] of l) if (/[\u064b-\u0652]/.test(w) && !/\u0670/.test(w)) { m++; if ((latin(w).match(/ā/g) || []).length > long(w) && !SMALL.test(w.replace(/[\u064b-\u0652]/g, ''))) odd.push(w + ' ' + latin(w)); }
  if (m) ok(`${m} words that begin like one of them have no a that is not in them`, !odd.length, odd.slice(0, 9).join('، ')); }
console.log(`${n} checks, ${bad} failed`); process.exit(bad ? 1 : 0);
