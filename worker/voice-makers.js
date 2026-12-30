// The companies that can make the voice. Each is a plug: the secret it needs, and how one text becomes one sound. To add one, add it here and name it in site.json.
// Keys are Worker secrets and are never written in a file. call(path, init) asks the company; it answers with a Response, or a bare status when it said no.
const json = (headers, body) => ({ method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) }), rest = ms => new Promise(r => setTimeout(r, ms));
const ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i, ids = new Map();        // ids: a voice's name -> its ID at Hamsa, asked for once and kept while the program runs
// the language that Hamsa's list writes beside a country's voice
export const TONGUE = { pls: 'ar-PS', egy: 'ar-EG', syr: 'ar-SY', irq: 'ar-IQ', jor: 'ar-JO', leb: 'ar-LB', ksa: 'ar-SA', uae: 'ar-AE', bah: 'ar-BH', qat: 'ar-QA', kuw: 'ar-KW', oma: 'ar-OM' };
export const MAKERS = {
  // Hamsa. v.land: the country whose voice is asked for, or nothing for formal Arabic. model "realtime": voice is a name, Salem or Tamim for formal Arabic, and the sound comes in the answer. 3 credits a minute.
  // model "jobs": every other voice. voice is its ID, or its name, whose ID is looked up in Hamsa's list among the voices of that country, or of formal Arabic. The answer is a link that is ready at once or a few seconds later. 2 credits a minute.
  hamsa: { secret: 'HAMSA_API_KEY', at: 'https://api.tryhamsa.com', async make(v, text, key, call) {
    const headers = { authorization: `Token ${key}` };
    if (v.model === 'realtime') return call('/v1/realtime/tts', json(headers, { text, speaker: v.voice, dialect: v.land || 'msa', languageId: 'ar', sampleRate: '16k' }));
    const tongue = v.land ? TONGUE[v.land] : 'ar', who = `${tongue} ${v.voice}`; let voiceId = ID.test(v.voice) ? v.voice : ids.get(who);
    if (!voiceId) {
      const l = await call('/v2/tts/voices/catalog?language=' + tongue, { headers }); if (!l.ok) return l;
      const same = ((await l.json()).voices || []).filter(x => x.language === tongue && x.name?.trim().toLowerCase() === v.voice.toLowerCase()); if (same.length !== 1 || !ID.test(same[0].id)) { console.error('voice: the name fits', same.length, 'voices'); return { ok: false, status: 404 }; }       // none, or more than one: never a guess
      ids.set(who, voiceId = same[0].id);
    }
    let r = await call('/v1/jobs/text-to-speech', json(headers, { voiceId, text })); if (!r.ok) return r; let d = (await r.json()).data; const id = d?.id;
    for (let i = 0; d && d.status === 'PENDING' && i < 9; i++) { await rest(400 + i * 300); r = await call('/v1/jobs?jobId=' + encodeURIComponent(id), { headers }); if (!r.ok) return r; d = (await r.json()).data; d = d?.data?.status ? d.data : d; }
    const link = d?.status === 'COMPLETED' && (d.mediaUrl || d.jobResponse?.ttsMediaFile); return /^https?:/.test(link || '') ? call(link, {}) : { ok: false, status: 0 };       // the link is signed: it gets no key
  } },
  // Silma. model silma-tts-v2-msa for formal Arabic, silma-tts-v2-ksa for Saudi; voice is a name. The sound comes in the answer, a plain wave of 24,000 samples a second. take: the same seed gives the same sound, so a word that is asked for again gets another. With a comma after it a word is seldom cut: one of 26, and two of 26 with Silma's own pause in its place, but never the same words, so the second take has the pause (trial 6). The pause isn't read aloud or charged for. gap: ms between two askings, for the $10 plan takes two a second and 2,000 a day
  silma: { secret: 'SILMA_API_KEY', ends: ['،', '<break time="500ms"/>', '،'], gap: 550, at: 'https://api.silma.ai', make: (v, text, key, call, take = 0) => call('/tts/v2/generate', json({ apiKey: key }, { model_id: v.model, voice_id: v.voice, text, response_format: 'wav', seed: 1 + take })) },
  munsit: { secret: 'MUNSIT_API_KEY', at: 'https://api.munsit.com', make: (v, text, key, call) => call(`/api/v1/text-to-speech/${v.model}`, json({ 'x-api-key': key }, { voice_id: v.voice, text, stability: 1, dialect: 'fusha', sample_rate: 24000 })) },
  own: null,                                      // sounds made on one's own computer and brought in with build/voice_ahead.mjs --from. Nobody is ever asked
};

const LONGEST = 7, EDGE = .05;                    // seconds: the longest a word can be, and the quiet kept at each end
function wave(pcm, rate) { const b = new Uint8Array(44 + pcm.length * 2), d = new DataView(b.buffer), s = (at, t) => { for (let i = 0; i < 4; i++) b[at + i] = t.charCodeAt(i); }; s(0, 'RIFF'); d.setUint32(4, 36 + pcm.length * 2, true); s(8, 'WAVE'); s(12, 'fmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true); d.setUint32(24, rate, true); d.setUint32(28, rate * 2, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); s(36, 'data'); d.setUint32(40, pcm.length * 2, true); b.set(new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.length * 2), 44); return b; }
// What came back must be a sound, and no longer than one word can be: a voice sometimes runs on, or answers with a line of text. A plain wave loses the silence at its ends, which is a good part of a short word.
// answers { type, audio, seconds } or null. kind: the content type it came with
export function sound(b, kind = '') {
  const size = b.length, s = String.fromCharCode(...b.subarray(0, 12)), d = new DataView(b.buffer, b.byteOffset, size); if (size < 900) return null;
  if (s.startsWith('ID3') || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) { const seconds = size / 16000; return seconds <= LONGEST ? { type: 'audio/mpeg', audio: b, seconds } : null; }     // 128 kbit a second
  let rate = 16000, from = 0, to = size;
  if (s.startsWith('RIFF') && s.slice(8) === 'WAVE') {
    let at = 12, plain = false, data = 0; while (at + 8 <= size) { const id = String.fromCharCode(...b.subarray(at, at + 4)), n = d.getUint32(at + 4, true); if (id === 'fmt ') { rate = d.getUint32(at + 12, true); plain = d.getUint16(at + 8, true) === 1 && d.getUint16(at + 10, true) === 1 && d.getUint16(at + 22, true) === 16; } if (id === 'data') { data = at + 8; to = Math.min(size, data + n); break; } at += 8 + n + (n & 1); }
    if (!data || !plain || rate < 8000 || rate > 48000) return null; from = data;
  } else if (!/^audio\/|octet-stream/.test(kind) || /mpeg|ogg|webm|mp4/.test(kind)) return null;       // Hamsa has been seen to send the samples alone, with no header
  const pcm = new Int16Array(b.slice(from, to - ((to - from) & 1)).buffer), seconds = pcm.length / rate; if (seconds > LONGEST) return null;
  let top = 0; for (const x of pcm) { const y = x < 0 ? -x : x; if (y > top) top = y; } if (top < 300) return null;                      // silence is not a word
  const low = Math.max(120, top * .012), loud = x => x > low || x < -low; let a = 0, z = pcm.length - 1; while (a < z && !loud(pcm[a])) a++; while (z > a && !loud(pcm[z])) z--; const pad = Math.round(rate * EDGE); a = Math.max(0, a - pad); z = Math.min(pcm.length, z + 1 + pad * 2);
  return (z - a) / rate < .08 ? null : { type: 'audio/wav', audio: wave(pcm.subarray(a, z), rate), seconds };
}
