// The files to find a word by its sound: every common word with its vowelled spelling, filed under the first two sounds of its key.
// usage: node build/sounds.mjs REPO OUT      needs OUT/w, OUT/spoken-sounds.txt
import { readFileSync as R, writeFileSync as W, mkdirSync, readdirSync } from 'fs'; import { say, key, fromIPA } from '../../page/sound.js'; import { dediac } from '../../page/morph.js';
const [repo, out] = process.argv.slice(2), seen = new Map();
const add = (word, k, src) => { const p = src === 's' ? null : say(word).p; const id = dediac(word).replace(/ٱ/g, 'ا') + '|' + (src === 's' ? word : p.join('')); const o = seen.get(id); if (o) { o.k = Math.max(o.k, k); return; } seen.set(id, { word, k, p }); };
// 1. words of the 14 books met five times or more in two books or more
for (const f of readdirSync(`${out}/w`)) if (f.endsWith('.txt')) for (const l of R(`${out}/w/${f}`, 'utf8').split('\n')) { const [w, n, b, d] = l.split('\t'); if (+n >= 5 && +b >= 2 && d && !/^(وال|فال|بال|كال|لل|ولل|ال)/.test(w)) { if (say(d).sure) add(d.replace(/[\u064b-\u0650\u0652]+$/, ''), Math.min(1, Math.log10(+n) / 4.2)); } }
// 2. today's words: the lexicon's base forms, by how common each is
const d = `${repo}/page/data/morph/`; for (const f of readdirSync(d)) if (f.startsWith('s-')) for (const [lex, root, gloss, pos, lp] of JSON.parse(R(d + f, 'utf8')).l) { const k = Math.max(0.05, (Math.max(lp, -17.5) + 18) / 14 - (pos === 'noun_prop' ? 0.2 : 0)); add(lex.replace(/ٱ/g, 'ا').replace(/[\u064b-\u0650\u0652]+$/, ''), k); if (pos === 'noun' || pos === 'adj') { if (!/[ةاىءي]\u0651?$/.test(lex) && lp > -13) add(lex.replace(/[\u064b-\u0650\u0652]+$/, '') + '\u064eة', k - 0.15); } }
// 3. spoken words, by the sound they are listed with
const sp = []; for (const l of R(`${out}/spoken-sounds.txt`, 'utf8').split('\n')) { const [w, at, ipa] = l.split('\t'); if (w && ipa) sp.push({ word: w, k: 0.35, ipa, at }); }
const files = {}; const put = (k2, line) => (files[k2] ||= []).push(line);
for (const { word, k, p } of seen.values()) { const c = key(p); if (c.length) put(c.slice(0, 2).padEnd(2, '_'), `${word}\t${k.toFixed(2)}`); }
for (const s of sp) { const c = key(fromIPA(s.ipa)); if (c.length) put(c.slice(0, 2).padEnd(2, '_'), `${s.word}\t${s.k}\t${s.ipa}\t${s.at}`); }
mkdirSync(`${out}/s`, { recursive: true }); const ix = {}; for (const k in files) { W(`${out}/s/${k}.txt`, files[k].sort().join('\n')); ix[k] = files[k].length; }
W(`${out}/s/index.json`, JSON.stringify(ix)); console.log(seen.size, 'sounds,', sp.length, 'spoken,', Object.keys(files).length, 'files, largest', Math.max(...Object.values(ix)));
