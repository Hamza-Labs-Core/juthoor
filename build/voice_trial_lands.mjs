// Why do the countries' voices sound like formal Arabic? The same words given to Hamsa in several ways: as the site asks today (now), written as the source says they sound (sound), in everyday spelling with no harakat (plain), in Hamsa's newer and looser way of speaking (loose), and by the other voice of that country (other).
// 33 short sounds, about two thirds of one free credit at Hamsa, and nothing at Silma. It puts nothing on the site. Each sound is in the log in lines of base64; node build/voice_trial_listen.mjs LOG OUT each makes a file of every one.
// The trials before it: may the key use such voices (nine words), and two words each as the site asks (twenty), docs/VOICE.md. Run by .github/workflows/voice-trial-lands.yml. It never prints a key. Change this line to run it again: trial 4
import { MAKERS, sound } from '../worker/voice-makers.js'; import { measure } from '../worker/heard.js';
const T = [
  ['syr', 'qahwa', { now: 'قَهْوَة', sound: 'أَهْوِة', plain: 'قهوة' }], ['syr', 'ktir', { plain: 'كتير', loose: 'كتير', other: 'كتير' }], ['syr', 'mbareh', { plain: 'مبارح' }],
  ['pls', 'qahwa', { now: 'قَهْوَة', sound: 'أَهْوِة', plain: 'قهوة' }], ['pls', 'garson', { sound: 'گَرْسون', plain: 'غرسون' }], ['pls', 'hallaq', { sound: 'هَلَّأ', loose: 'هلق' }],
  ['leb', 'qadim', { now: 'قَدِيم', sound: 'أَدِيم', plain: 'قديم' }],
  ['irq', 'gaa', { sound: 'گَاع', plain: 'گاع' }], ['irq', 'galb', { now: 'قَلْب', sound: 'گَلُب' }], ['irq', 'mraya', { plain: 'مراية', loose: 'مراية', other: 'مراية' }],
  ['uae', 'gahwa', { now: 'قَهْوَة', sound: 'گَهْوَة', plain: 'قهوة' }],
  ['egy', 'alb', { now: 'قَلْب', sound: 'أَلْب', plain: 'قلب' }],
  ['ksa', 'shakush', { plain: 'شاكوش' }], ['ksa', 'gal', { sound: 'گَال', plain: 'قال' }],
], VOICES = { syr: ['Dalal', 'Mais'], pls: ['Amjad', 'Layan'], leb: ['Majd', 'Carla'], irq: ['Lyali', 'Fatma'], uae: ['Salma', 'Dima'], egy: ['Samir', 'Mariam'], ksa: ['Fahd', 'Hiba'] };
const M = MAKERS.hamsa, key = process.env[M.secret], at = process.env.VOICE_AT || M.at, wait = ms => new Promise(f => setTimeout(f, ms)); if (!key) { console.log(`::error::${M.secret} does not reach this repository.`); process.exit(1); } let made = 0, asked = 0, spent = 0, shut = '';
for (const [c, name, ways] of T) for (const [way, text] of Object.entries(ways)) {
  if (way === 'loose' && shut) { console.log('passed over', c, name, way, shut); continue; } const who = VOICES[c][way === 'other' ? 1 : 0], id = `${c}-${name}-${way}`; let no = '', cost = '', s = null; asked++;
  const call = async (p, init) => { const a = await fetch(/^https?:/.test(p) ? p : at + p, { ...init, signal: AbortSignal.timeout(30e3) }); if (!a.ok) no = `HTTP ${a.status} ` + (await a.clone().text()).replaceAll(key, '…').slice(0, 250); else if (/json/.test(a.headers.get('content-type') || '')) { const j = await a.clone().json(), d = j.data?.data?.status ? j.data.data : j.data || {}; for (const [k, y] of Object.entries(d)) if (/cost|credit/i.test(k) && Number.isFinite(+y)) cost = +y; } return a; };
  try {
    // the newer way needs the right "Create" on Realtime, which the key may not have: one refusal and it is not asked again
    const a = way === 'loose' ? await call('/v3/realtime/tts', { method: 'POST', headers: { 'content-type': 'application/json', authorization: `Token ${key}` }, body: JSON.stringify({ text, speaker: who, dialect: c, languageId: 'ar', sampleRate: '16k', casual: true, autoEmotion: false }) }) : await M.make({ maker: 'hamsa', model: 'jobs', voice: who, land: c }, text, key, call);
    if (way === 'loose' && [401, 403, 404, 422].includes(a.status)) shut = `HTTP ${a.status}`; const b = a.ok && new Uint8Array(await a.arrayBuffer()); s = b && sound(b, a.headers?.get('content-type') || ''); if (b && !s) no = `an answer of ${b.length} bytes that holds no word`;
  } catch (e) { no = e.name; }
  spent += +cost || 0; console.log(s ? 'made  ' : 'failed', id, text, `by ${who};`, s ? `${s.seconds.toFixed(2)} s, cost ${cost}; ${JSON.stringify(measure(s.audio))}` : no); await wait(900); if (!s) continue; made++;
  const t = Buffer.from(s.audio).toString('base64'), k = Math.ceil(t.length / 16000); for (let i = 0; i < k; i++) console.log(`SOUND ${id} ${i + 1}/${k} ${t.slice(i * 16000, (i + 1) * 16000)}`);
}
console.log(`ANSWER: ${made} of ${asked} sounds made, ${spent.toFixed(3)} credits by Hamsa's own answers${shut && `; its looser way is shut to this key (${shut})`}`);
