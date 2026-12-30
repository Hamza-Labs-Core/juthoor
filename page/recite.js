// Plays a verse in a reciter's voice, and lights each word as he says it. The sound comes straight from Quran Foundation's servers and is never kept here. A computer's voice never reads a verse: with no sound, the page says so.
// Off unless "recitation" is on in site.json. See docs/RECITATION.md.
import { take, held, quiet, mute, make, PLAY } from './voice.js';
export const PART = 40;                                          // verses in one file of times
const LATE = 12000, DAY = 864e5, HUSH = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQQAAACAgICA', base = new URL('./data/recite/', import.meta.url), three = n => String(n).padStart(3, '0'), kept = new Map(); let R = null, au = null;
// r: { name, at, api } where at is the folder of his recordings. api: each verse is first asked of the site (worker/recite.js), and when no answer comes the folder and the open times stand in
export const allow = r => { R = r && globalThis.Audio ? r : null; }, on = () => !!R, name = () => R?.name || '';
const get = u => { const x = kept.get(u); if (x && x.till > Date.now()) return x.p; const p = fetch(u, { signal: AbortSignal.timeout?.(LATE) }).then(r => { if (!r.ok) throw Error(String(r.status)); return r.json(); }); p.catch(() => kept.delete(u)); kept.set(u, { p, till: Date.now() + DAY }); return p; };
// the times as [first word, the word after the last, start, end] in milliseconds
const threes = l => { const out = []; for (let i = 0; i < l.length; i += 3) out.push([l[i], l[i] + 1, l[i + 1] * 10, (l[i + 1] + l[i + 2]) * 10]); return out; };
const own = (s, a) => ({ url: `${R.at}${three(s)}${three(a)}.mp3`, times: get(new URL(`${s}-${Math.floor((a - 1) / PART)}.json`, base).href).then(l => threes(l[(a - 1) % PART])) });
// Quran.com gives each word one place, so where he stops, goes back and says words again its times have a gap or one endless word. The times of this repository have both sayings (pipelines/recitation/repeats.py).
// They stand in for such a verse when both speak of the same recording: most words that he says once begin at the same moment
export const again = l => l.some((x, i) => i && (x[0] <= l[i - 1][0] || x[2] === x[3] || x[2] - l[i - 1][3] > 1200));
export const alike = (a, b) => { const at = new Map(), d = []; for (const x of b) at.set(x[0], at.has(x[0]) ? null : x[2]); for (const x of a) if (at.get(x[0]) != null) d.push(Math.abs(x[2] - at.get(x[0]))); d.sort((x, y) => x - y); return d.length > 0 && d[d.length >> 1] < 400; };
// Which words are being said at this moment. He may go back and say a phrase again, so the last one begun counts. In a long silence none is lit, nor for the rest of a word that seems to last more than any word does: there he is saying a phrase again and the times lost him. A word of no length says the same: from there on he says something that could not be timed surely, and no word is lit rather than a wrong one
const LONG = 5500;
export const now = (times, ms) => { let i = -1; for (let k = 0; k < times.length && times[k][2] <= ms; k++) i = k; if (i < 0) return null; const next = times[i + 1]?.[2] ?? Infinity; const [, , from, to] = times[i]; if (from === to) return null; return ms < (to - from > LONG ? from + LONG : to + Math.min(900, next - to)) ? times[i] : null; };
// p: the verse on the page, whose p.words are its words one by one, without the basmala that stands above it
// one verse can stand twice on the page, on the stand and in its tab: both buttons say that it is being recited, and either stops it
let said = ''; const show = (c, on) => { for (const b of document.querySelectorAll('.play.verse')) if (b.dataset.v === said) b.classList.toggle(c, on); };
export function button(s, a, p) {
  const b = make('play verse', `استمع إلى الآية بصوت ${R.name}`, PLAY), W = p.words || []; let lit = [], clock = 0, late = 0; const key = b.dataset.v = `${s}:${a}`; if (said === key) b.classList.add('on');
  const light = x => { if (x === lit.from) return; for (const w of lit) w.classList.remove('now'); lit = x ? W.slice(x[0], x[1]) : []; lit.from = x; for (const w of lit) w.classList.add('now'); };
  b.onclick = async e => {
    e.stopPropagation(); mute(b); if (held(b) || said === key) return quiet(); au ??= new Audio(); let times = [], begun = false;
    const me = take(b, () => { clearInterval(clock); clearTimeout(late); au.onplaying = au.onended = au.onerror = null; au.pause(); light(null); b.classList.remove('soon'); show('on', false); show('soon', false); said = ''; }), lost = () => { if (!me.mine()) return; me.end(); mute(b, 'تعذر تشغيل التلاوة الآن.'); };
    // the word lights are an addition: Quran.com's times are used when its words are ours. When it counts them in another way (إل ياسين is one word there and two here), or sends no times, the open times stand in, which are counted by the words on the page. The text never changes
    const fit = l => { if (Array.isArray(l) && l.length && Math.max(...l.map(x => x[1])) === W.length) times = l; return times.length > 0; }, start = url => { au.onerror = lost; au.onended = () => me.end(); au.onplaying = () => { begun = true; clearTimeout(late); b.classList.remove('soon'); }; au.src = url; au.play()?.catch?.(x => { if (x?.name !== 'AbortError') lost(); }); };
    said = key; show('on', true); b.classList.add('soon'); late = setTimeout(() => { if (!begun) lost(); }, LATE); clock = setInterval(() => { if (!b.isConnected) me.end(); else if (begun) light(now(times, au.currentTime * 1000)); }, 50);        // when the reader leaves the verse, it stops
    const alone = () => { const v = own(s, a); start(v.url); v.times.then(l => { if (me.mine()) fit(l); }, () => {}); }; if (!R.api) return alone();
    au.src = HUSH; au.play()?.catch?.(() => {});                    // a phone lets a page play later only what a touch has started
    try { const v = await get(`/api/recite?v=${s}:${a}`); if (!me.mine()) return; const ok = fit(v.times), first = times; start(v.url); own(s, a).times.then(l => { if (me.mine() && (!ok || (again(l) && alike(first, l)))) fit(l); }, () => {}); } catch { if (me.mine()) alone(); }
  };
  return b;
}
