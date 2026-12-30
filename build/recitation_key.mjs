// Do the keys work? Asks Quran.com's API for five verses of the reciter in site.json, and says yes or no. It prints no key, no pass, no address and no times. Five seconds.
// usage: QURAN_CLIENT_ID=... QURAN_CLIENT_SECRET=... node build/recitation_key.mjs [reciter]
import fs from 'node:fs'; import { ask, addressOf } from '../worker/recite.js';
const J = f => JSON.parse(fs.readFileSync(new URL(f, import.meta.url), 'utf8')), all = J('../texts/reciters.json'), name = process.argv[2] || J('../site.json').recitation.reciter, who = all[name], env = process.env, stop = t => { console.log('NO: ' + t); process.exit(1); };
if (!env.QURAN_CLIENT_ID?.trim() || !env.QURAN_CLIENT_SECRET?.trim()) stop('QURAN_CLIENT_ID or QURAN_CLIENT_SECRET does not reach this run. Look for them under the repository\'s Settings, Secrets and variables, Actions.');
if (env.QURAN_CLIENT_ID !== env.QURAN_CLIENT_ID.trim() || env.QURAN_CLIENT_SECRET !== env.QURAN_CLIENT_SECRET.trim()) stop('a key was saved with a space or a new line at its end. Save it again without it.');
if (env.QURAN_CLIENT_ID === env.QURAN_CLIENT_SECRET) stop('both secrets hold the same text. One is the Client ID, the other the Client Secret.');
// Refused: which of the usual mistakes is it? The same pair is tried at their own server for trials, and with the two names changed round
async function why(status) {
  const signs = (host, id, secret) => fetch(`https://${host}.quran.foundation/oauth2/token`, { method: 'POST', headers: { 'user-agent': 'Juthoor/1.0', 'content-type': 'application/x-www-form-urlencoded', authorization: 'Basic ' + Buffer.from(`${id}:${secret}`).toString('base64') }, body: new URLSearchParams({ grant_type: 'client_credentials', scope: 'content.audio.read' }), signal: AbortSignal.timeout(8000) }).then(async r => { const e = r.ok ? '' : (await r.json().catch(() => ({}))).error; return r.ok || e === 'invalid_scope' || e === 'unauthorized_client' ? { known: true, e } : { known: false, e }; }, () => ({ known: false, e: 'no answer' }));
  const { QURAN_CLIENT_ID: a, QURAN_CLIENT_SECRET: b } = env, [live, trial, swap, swapTrial] = await Promise.all([signs('oauth2', a, b), signs('prelive-oauth2', a, b), signs('oauth2', b, a), signs('prelive-oauth2', b, a)]);
  if (live.known) return `the keys are the Production pair, but the app may not use them this way (${live.e || status}): the Client Credentials grant is off in the app.`; if (trial.known) return 'these are the Pre-live keys. In the app, open Credentials, choose Production, and save that pair instead.'; if (swap.known) return 'the two are the wrong way round: the Client ID was saved as the secret, and the secret as the ID.'; if (swapTrial.known) return 'these are the Pre-live keys, and the wrong way round.';
  return `neither Production nor Pre-live knows this pair (${live.e || status}). The secret may have been changed after it was saved, or a part of it was left out. Rotate it under Credentials, Production, and save both again.`;
}
// how many words each has in the text on the site; four are past the second sura, which the pre-live keys don't have
// 37:130 has إل ياسين, which their timings may count as one word: the page then recites the verse without lighting its words (page/recite.js), so one verse that differs is no fault of the keys
const WORDS = { '2:21': 11, '20:94': 18, '37:130': 4, '72:16': 7, '112:1': 4 }; let fit = 0, first = '';
for (const [v, n] of Object.entries(WORDS)) {
  let r; try { r = await ask(env, `/recitations/${who.id}/by_ayah/${v}?fields=segments`); } catch (e) { stop(e.status === 400 || e.status === 401 || e.status === 403 ? await why(e.status) : `no answer from the sign-in server (${e.status || e.name}). Try again.`); }
  if (r.status === 403) stop('the keys work, but they may not read recitations: the app needs the permission content.audio.read.'); if (!r.ok) stop(`the API answered ${r.status} for ${v}.`);
  const f = (await r.json().catch(() => null))?.audio_files?.[0], url = f?.verse_key === v && addressOf(f.url), t = (f?.segments || []).map(x => x.map(Number)); if (!url) stop(`no recording came for ${v}.`); first ||= url;
  const ok = t.length && Math.max(...t.map(x => x[1])) === n; console.log(`${ok ? 'ok  ' : 'odd '} ${v}: a recording, and times for ${t.length ? Math.max(...t.map(x => x[1])) : 0} of its ${n} words`); if (ok) fit++;
}
const s = await fetch(first, { headers: { range: 'bytes=0-999', 'user-agent': 'Juthoor/1.0' }, signal: AbortSignal.timeout(10000) }).catch(() => null), plays = !!s?.ok && /audio|octet/.test(s.headers.get('content-type') || ''); await s?.body?.cancel(); console.log(`${plays ? 'ok  ' : 'odd '} the recording itself ${plays ? 'comes' : 'did not come'} (${s?.status || 'no answer'})`);
if (fit < 4 || !plays) stop('the keys work, but not everything came as it should. See the lines above.'); console.log(`YES: the keys are the Production pair, and ${name} (${who.id}) comes with word times.`);
