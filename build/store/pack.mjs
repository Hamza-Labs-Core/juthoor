// Packs the books' pieces for the store (R2). usage: node build/store/pack.mjs PAGE OUT      or, once they are in the store, node build/store/pack.mjs --take PAGE
// Every piece is gzipped by itself, and the pieces of one kind stand one after another in packs. A pack is named by what is in it, so it never changes: a kind that stayed the same is not sent again, and two versions of the site never mix.
// OUT/packs/NAME.bin goes to the store. worker/store.json is the list the Worker finds a piece by; it holds places and short hashes, and no words. --take: the pieces leave PAGE, so they are not published as files too. The list stays.
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { createHash } from 'node:crypto';
const take = process.argv[2] === '--take', [PAGE, OUT] = process.argv.slice(take ? 3 : 2), LIST = new URL('../../worker/store.json', import.meta.url), CAP = 64e6, hash = b => createHash('sha256').update(b).digest('base64url');
export const KINDS = { s: /^[ehn]-\d+\.json$/, said: /^[a-z]+-\d+\.json$/ };                 // the folders under data/ that hold text of the books. The words, the roots and the analysis stay files
if (take) { let n = 0; for (const [dir, is] of Object.entries(KINDS)) for (const f of fs.readdirSync(`${PAGE}/data/${dir}`)) if (is.test(f)) { fs.unlinkSync(`${PAGE}/data/${dir}/${f}`); n++; } console.log(n, 'pieces are read from the store now, and are no files of the site any more'); process.exit(0); }
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT + '/packs', { recursive: true });
const kinds = {}, packs = []; let n = 0, plain = 0, small = 0;
for (const [dir, is] of Object.entries(KINDS)) for (const f of fs.readdirSync(`${PAGE}/data/${dir}`).filter(f => is.test(f)).sort()) { const [, k, num] = f.match(/^([a-z]+)-(\d+)/), kind = kinds[`${dir}/${k}-`] ??= { w: 9, f: [] }; kind.w = Math.min(kind.w, num.length); kind.f.push([+num, f]); }
for (const [kind, { w, f: found }] of Object.entries(kinds)) {
  const f = []; for (const [i, x] of found) f[i] = x;
  // a number with no file (a piece that has no notes) keeps its place, with the length 0
  const runs = []; let parts = [], size = 0, sizes = [], tags = '', from = 0; const close = () => { if (!parts.length) return; const b = Buffer.concat(parts), name = hash(b).slice(0, 24); fs.writeFileSync(`${OUT}/packs/${name}.bin`, b); packs.push(name); runs.push([name, from, sizes, tags]); from += sizes.length; parts = []; size = 0; sizes = []; tags = ''; };
  for (const x of f) { if (!x) { sizes.push(0); tags += '-'.repeat(8); continue; } const file = `${PAGE}/data/${kind.split('/')[0]}/${x}`, b = fs.readFileSync(file), z = zlib.gzipSync(b, { level: 9 }); if (size && size + z.length > CAP) close(); parts.push(z); size += z.length; sizes.push(z.length); tags += hash(b).slice(0, 8); n++; plain += b.length; small += z.length; }
  close(); kinds[kind] = [w, runs];
}
fs.writeFileSync(LIST, JSON.stringify({ kinds })); fs.writeFileSync(`${OUT}/packs.json`, JSON.stringify(packs));
console.log(`${n} pieces in ${packs.length} packs, ${(plain / 1e6).toFixed()} MB, ${(small / 1e6).toFixed()} MB packed; the list is ${(fs.statSync(LIST).size / 1e3).toFixed()} kB`);
