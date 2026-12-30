// A speaker's recording at the loudness of the site's own voice. It is read here, in the reader's browser, made louder or quieter and played. When that can't be done it plays as it is.
import { raise, wave } from './lib/loud.js';
export const HUSH = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQQAAACAgICA';       // a moment of silence: a phone plays later only what a touch has started
const Ctx = globalThis.OfflineAudioContext, kept = new Map();
export const evened = u => { if (!kept.has(u)) kept.set(u, make(u).catch(() => u)); return kept.get(u); };
evened.can = !!Ctx;
async function make(u) {
  const r = await fetch(u, { signal: AbortSignal.timeout?.(3500) }); if (!r.ok) return u; const a = await new Ctx(1, 1, 44100).decodeAudioData(await r.arrayBuffer()); if (a.duration > 12) return u;
  const n = a.length, x = new Float32Array(n), C = a.numberOfChannels; for (let c = 0; c < C; c++) { const d = a.getChannelData(c); for (let i = 0; i < n; i++) x[i] += d[i] / C; } return URL.createObjectURL(new Blob([wave(raise(x, a.sampleRate), a.sampleRate)], { type: 'audio/wav' }));
}
