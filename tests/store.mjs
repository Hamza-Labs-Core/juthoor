// Every piece of the books that the Worker reads from the store is, letter for letter, the file that it was made from. usage: node tests/store.mjs PAGE STORE_DIR
import fs from 'node:fs'; import path from 'node:path'; import zlib from 'node:zlib'; import { placeOf, serve, text } from '../worker/store.js'; import { createHash } from 'node:crypto';
const [, , PAGE = 'page', DIR = '.store'] = process.argv, fd = new Map(); let n = 0, bad = 0, asked = 0;
const env = { STORE: { async get(key, o) { asked++; const f = path.join(DIR, key); if (!fs.existsSync(f)) return null; const h = fd.get(f) ?? fd.set(f, fs.openSync(f)).get(f), { offset, length } = o.range, b = Buffer.alloc(length); fs.readSync(h, b, 0, length, offset); return { arrayBuffer: async () => new Uint8Array(b).buffer }; } } };
const ok = (what, x) => { n++; if (!x) { bad++; if (bad < 20) console.log('NOT ' + what); } };
for (const d of ['s', 'said', 'lib'].filter(d => fs.existsSync(`${PAGE}/data/${d}`))) for (const f of fs.readdirSync(`${PAGE}/data/${d}`)) if (/^[a-z]+-\d+\.json$/.test(f)) {
  const p = `data/${d}/${f}`, b = fs.readFileSync(`${PAGE}/${p}`), r = await serve(new Request('https://x/' + p), env, p); if (!r) { ok(p + ' is known', false); continue; }
  ok(p, zlib.gunzipSync(Buffer.from(await r.arrayBuffer())).equals(b) && r.headers.get('etag') === `"${createHash('sha256').update(b).digest('base64url').slice(0, 8)}"`); if (n % 40 === 0) ok(p + ' for the Worker', await text(env, placeOf(p)) === b.toString('utf8'));
}
for (const p of ['data/s/e-99999.json', 'data/s/e-0001.json', 'data/s/index.json', 'data/said/m-1.json', 'data/w/001.json', 'data/lib/man.json', 'packs/x.bin', 'data/s/../said/m-0001.json']) ok(p + ' is none of ours', !placeOf(p));
{ const p = 'data/s/e-001.json', a = await serve(new Request('https://x/' + p), env, p), was = asked, r = await serve(new Request('https://x/' + p, { headers: { 'if-none-match': 'W/' + a.headers.get('etag') } }), env, p); ok('a piece that the reader has is not sent again', r.status === 304 && asked === was); }
console.log(`${n} checks, ${bad} failed`); process.exit(bad ? 1 : 0);
