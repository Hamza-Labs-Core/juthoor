// Is it a word, how is it said. Loaded on the first search only. The checking itself is juthoor-check's check.js and sound.js.
export * from './say.js';
import { get, lexicon, ready, bare, first } from './dictionary.js';
let checker; const dir = 'data/check/', memo = new Map();
const checks = async () => { await ready(); const { Checker } = await import('../check.js');
  // the same search for near words, but asking for all the small files it needs at once and not one after another
  class Fast extends Checker { async near(w, max = 5, wide = true) { const warm = async all => { const c = new Map(); this.edits(w, c, all); await Promise.all([...c.keys()].map(x => this.weight(x))); }; await warm(false); const first = await super.near(w, max, false); if (!wide || !this.far || first[0]?.score < .95) return first; await warm(true); return super.near(w, max, true); } }
  if (!checker) { checker = new Fast(lexicon(), n => get(dir + n).then(x => typeof x === 'string' ? x : JSON.stringify(x))); checker.first = first; checker.judge = async w => { const r = await fetch('/api/check?spelling=' + encodeURIComponent(w), { signal: AbortSignal.timeout?.(4000) }); if (!r.ok) throw r; return r.json(); }; } return checker; };
// suggest 0: only whether it is known, which needs two small files. The nearest words are asked for apart, because they need more.
// far: also words two slips away, which can bring up to 2 MB, so only when a reader asks
export const check = (w, suggest = 0, far = false) => { const k = w + suggest + far; if (!memo.has(k)) memo.set(k, checks().then(c => { c.far = far; return c.check(w, { suggest }); }).catch(e => { memo.delete(k); throw e; })); return memo.get(k); };
