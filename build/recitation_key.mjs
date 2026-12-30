// Do the keys work? Asks Quran.com's API for five verses of the reciter in site.json, and says yes or no. It prints no key, no pass, no address and no times. Five seconds.
// usage: QURAN_CLIENT_ID=... QURAN_CLIENT_SECRET=... node build/recitation_key.mjs [reciter]
import fs from 'node:fs'; import { ask, addressOf } from '../worker/recite.js';
const J = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8')), all = J('../texts/reciters.json'), name = process.argv[2] || J('../site.json').recitation.reciter, who = all[name], env = process.env, stop = t => { console.log('NO: ' + t); process.exit(1); };
if (!env.QURAN_CLIENT_ID?.trim() || !env.QURAN_CLIENT_SECRET?.trim()) stop('QURAN_CLIENT_ID or QURAN_CLIENT_SECRET does not reach this run. Look for them under the repository\'s Settings, Secrets and variables, Actions.');
if (env.QURAN_CLIENT_ID !== env.QURAN_CLIENT_ID.trim() || env.QURAN_CLIENT_SECRET !== env.QURAN_CLIENT_SECRET.trim()) stop('a key was saved with a space or a new line at its end. Save it again without it.');
// how many words each has in the text on the site; four are past the second sura, which the pre-live keys don't have
const WORDS = { '2:21': 11, '20:94': 18, '37:130': 4, '72:16': 7, '112:1': 4 }; let fit = 0, first = '';
for (const [v, n] of Object.entries(WORDS)) {
  let r; try { r = await ask(env, `/recitations/${who.id}/by_ayah/${v}?fields=segments`); } catch (e) { stop(e.status === 400 || e.status === 401 || e.status === 403 ? `the sign-in server at Production refused the keys (${e.status}). They may be the pre-live pair, mixed up, or without the Client Credentials grant.` : `no answer from the sign-in server (${e.status || e.name}). Try again.`); }
  if (r.status === 403) stop('the keys work, but they may not read recitations: the app needs the permission content.audio.read.'); if (!r.ok) stop(`the API answered ${r.status} for ${v}.`);
  const f = (await r.json().catch(() => null))?.audio_files?.[0], url = f?.verse_key === v && addressOf(f.url), t = (f?.segments || []).map(x => x.map(Number)); if (!url) stop(`no recording came for ${v}.`); first ||= url;
  const ok = t.length && Math.max(...t.map(x => x[1])) === n; console.log(`${ok ? 'ok  ' : 'odd '} ${v}: a recording, and times for ${t.length ? Math.max(...t.map(x => x[1])) : 0} of its ${n} words`); if (ok) fit++;
}
const s = await fetch(first, { headers: { range: 'bytes=0-999', 'user-agent': 'Juthoor/1.0' }, signal: AbortSignal.timeout(10000) }).catch(() => null), plays = !!s?.ok && /audio|octet/.test(s.headers.get('content-type') || ''); await s?.body?.cancel(); console.log(`${plays ? 'ok  ' : 'odd '} the recording itself ${plays ? 'comes' : 'did not come'} (${s?.status || 'no answer'})`);
if (fit < 5 || !plays) stop('the keys work, but not everything came as it should. See the lines above.'); console.log(`YES: the keys are the Production pair, and ${name} (${who.id}) comes with word times.`);
