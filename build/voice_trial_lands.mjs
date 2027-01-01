// What do the countries' words sound like? Two words each from the countries whose voices nobody has judged by ear, and from those that another voice reads, asked as the site asks (readers in worker/voice.js). About a fifth of one credit at Hamsa and 120 characters at Silma. It puts nothing on the site. Each sound is in the log in lines of base64; build/voice_trial_listen.mjs makes a file of them for each country.
// The trials before it: nine words of Egypt, Palestine and the Emirates, which showed that the key may use such voices (docs/VOICE.md). Run by .github/workflows/voice-trial-lands.yml. It never prints a key. Change this line to run it again: trial 3
import fs from 'node:fs'; import { landText } from '../page/voice-text.js'; import { readers } from '../worker/voice.js'; import { MAKERS, sound } from '../worker/voice-makers.js';
const WORDS = { syr: ['مْبَارِح', 'كْتِير'], leb: ['مَلْيَان', 'مْنِيح'], irq: ['مْرَايَه', 'گَاع'], oma: ['بَنْدَر', 'سَمَكَه'], egy: ['گَمَل'], pls: ['گَرْسون'], ksa: ['شَاكُوش', 'گَال'], tun: ['شْوَيَّا', 'عْلَاش'], mor: ['مْشَا', 'زْگَا'], sud: ['رَاجِل', 'دَيِّگ'], yem: ['نَاهِي', 'وِگِف'] };
const V = JSON.parse(fs.readFileSync(new URL('../site.json', import.meta.url), 'utf8')).voice, v = { say: {}, leave: [], ...V }, wait = ms => new Promise(f => setTimeout(f, ms)), sum = {}; let bad = 0;
for (const [c, l] of Object.entries(WORDS)) for (const [n, w] of l.entries()) {
  // like the site: the first who sends a word is taken
  for (const x of readers(v, c, landText(c, w))) {
    const m = MAKERS[x.v.maker], key = process.env[m.secret], give = x.say + (m.ends?.[0] || ''), who = `${x.v.maker} ${x.v.model} ${x.v.voice}`; if (!key) { console.log(`::error::${m.secret} does not reach this repository.`); process.exit(1); } let cost = '', no = '';
    const call = async (p, init) => { const a = await fetch(/^https?:/.test(p) ? p : (process.env.VOICE_AT || m.at) + p, init); if (!a.ok) no = `HTTP ${a.status} ` + (await a.clone().text()).replaceAll(key, '…').slice(0, 200); else if (/json/.test(a.headers.get('content-type') || '')) { const j = await a.clone().json(), d = j.data?.data?.status ? j.data.data : j.data || {}; for (const [k, y] of Object.entries(d)) if (/cost|credit/i.test(k)) cost = +y; } else if (a.headers.has('x-billed-characters')) cost = +a.headers.get('x-billed-characters'); return a; };
    let s = null; try { const a = await m.make(x.v, give, key, call), b = a.ok && new Uint8Array(await a.arrayBuffer()); s = b && sound(b, a.headers?.get('content-type') || ''); if (b && !s) no = `an answer of ${b.length} bytes that holds no word`; } catch (e) { no = e.name; } sum[x.v.maker] = (sum[x.v.maker] || 0) + (+cost || 0); await wait(900);
    console.log(s ? 'made  ' : 'failed', c, n + 1, give, `by ${who};`, s ? `${s.seconds.toFixed(2)} s, cost ${cost}` : no); if (!s) continue;
    const t = Buffer.from(s.audio).toString('base64'), k = Math.ceil(t.length / 16000); for (let i = 0; i < k; i++) console.log(`SOUND ${c}-${x.v.maker}-${n + 1} ${i + 1}/${k} ${t.slice(i * 16000, (i + 1) * 16000)}`); w === l[n] && (l[n] = 0); break;
  }
  if (l[n]) bad++;
}
console.log(`ANSWER: ${Object.values(WORDS).flat().length - bad} of ${Object.values(WORDS).flat().length} words made; ${JSON.stringify(sum)} (Hamsa: credits, Silma: characters)`);
