#!/usr/bin/env node
// juthoor: reads any kind of data from this computer, checks it, and sends it to the site's private storage. docs/SEND.md
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { createHash } from 'node:crypto'; import { createInterface } from 'node:readline/promises'; import { fileURLToPath } from 'node:url';
import { look, Bad, KINDS, junk, n } from './kinds.mjs'; import * as cloud from './cloud.mjs';
const { Stop, stop, SITE, DATA } = cloud, HELP = `juthoor: sends data to Juthoor's private storage at Cloudflare

  juthoor login                    sign in to Cloudflare in the browser, once on each computer (this is: wrangler login)
  juthoor whoami                   who is signed in, and whether that account can send
  juthoor logout                   sign out on this computer

  juthoor check PATH...            say what each file is, and whether it is whole. Nothing is sent
  juthoor send PATH...             check, show what will be sent and what it costs, ask, and send
        --into NAME                the folder it goes into there (else the name of your folder, or the kind of the file)
        --yes                      don't ask
        --replace                  write over files that are there and differ. Without it they are left as they are
        --skip-bad                 send the good files of a folder though some are broken
        --as-is                    send files of a kind nobody here knows, unchecked
  juthoor list [NAME]              what is there
  juthoor get NAME [PATH]          bring a file back, or a folder (a name that ends in /)
  juthoor log                      who sent what, and when

PATH is a file or a folder: Shamela books and exports, tables (csv, tsv, xlsx), JSON, SQLite databases, page pictures, PDFs, sound, film, documents, text, archives.
Sending puts nothing on the site. If it breaks off, run the same command again: it goes on from there.`;
const MOST = 300e6, PIECE = 100e6;      // Cloudflare takes files of up to 300 MB this way. A larger one goes in pieces, and \`get\` puts it together again
const SOURCE = /^juthoor-[a-z0-9]+(?:-[a-z0-9]+)*-\d+\.(tar\.xz|db\.xz|jsonl\.xz|tar)$/;      // the files that the site is made from
const say = (s = '') => console.log(s), size = x => x < 1e3 ? n(x, 'byte') : x < 1e6 ? `${Math.round(x / 1e3)} KB` : x < 1e9 ? `${(x / 1e6).toFixed(1)} MB` : `${(x / 1e9).toFixed(2)} GB`, sum = (l, f) => l.reduce((a, x) => a + f(x), 0);
const tty = process.stdout.isTTY, live = s => { if (tty) process.stdout.write(`\r${s.slice(0, (process.stdout.columns || 80) - 1).padEnd((process.stdout.columns || 80) - 1)}`); }, still = () => { if (tty) process.stdout.write('\r' + ' '.repeat((process.stdout.columns || 80) - 1) + '\r'); };

// ---- what is on this computer
// a name there has / between folders on every system, and the same letters whether a Mac or Windows wrote it
export const keyOf = (rel, sep = path.sep) => rel.split(sep).map(s => s.normalize('NFC').replace(/[\\/\u0000-\u001f\u007f]/g, '_').trim()).filter(Boolean).join('/');
function gather(args) {
  const files = [], left = { junk: 0, link: 0 }; for (const a of args) {
    const p = path.resolve(a.replace(/"$/, '')), s = fs.lstatSync(p, { throwIfNoEntry: false }); if (!s) stop(`${a}: there is no such file or folder`);      // "C:\\books\\" in Windows' own window leaves its last quotation mark behind
    if (fs.statSync(p, { throwIfNoEntry: false })?.isFile()) { files.push({ file: p, rel: path.basename(p), group: '' }); continue; } const top = path.basename(p) || 'files';
    const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((x, y) => x.name < y.name ? -1 : 1)) { const q = path.join(d, e.name); if (junk(e.name) || /^(node_modules|\$RECYCLE\.BIN|System Volume Information|__MACOSX)$/.test(e.name)) left.junk++; else if (e.isDirectory()) walk(q); else if (e.isFile()) files.push({ file: q, rel: path.relative(p, q), group: top }); else left.link++; } }; walk(p);
  } if (!files.length) stop('There is no file to read there'); return { files, left };
}
function sums(f, bytes) { const sha = createHash('sha256'), d = fs.openSync(f, 'r'), b = Buffer.allocUnsafe(1 << 22), pieces = []; try { const step = bytes > MOST ? PIECE : Infinity; let at = 0; do { const to = Math.min(bytes, at + step), h = createHash('md5'); for (let p = at; p < to;) { const k = fs.readSync(d, b, 0, Math.min(b.length, to - p), p); if (!k) stop(`${f} changed while it was read`); h.update(b.subarray(0, k)); sha.update(b.subarray(0, k)); p += k; } pieces.push({ from: at, to, md5: h.digest('hex') }); at = to; } while (at < bytes); return { sha: sha.digest('hex'), pieces }; } finally { fs.closeSync(d); } }
// pages that are not among the pictures of a folder, when their names number them
function gaps(files) { const by = new Map(); for (const f of files) if (f.kind === 'picture') { const d = path.dirname(f.file); by.set(d, [...by.get(d) || [], f]); } const out = []; for (const [d, l] of by) { const p = l.map(f => f.details.page); if (l.length < 5 || p.some(x => x === undefined)) continue; const has = new Set(p), lo = Math.min(...p), hi = Math.max(...p); if (hi - lo > l.length * 2) continue; const no = []; for (let i = lo; i <= hi; i++) if (!has.has(i)) no.push(i); out.push(`${path.basename(d)}: pages ${lo} to ${hi}${no.length ? `. NOT THERE: ${no.slice(0, 20).join(', ')}${no.length > 20 ? ` and ${no.length - 20} more` : ''}` : ', none missing'}`); } return out; }
const named = (() => { try { return new Map([...fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'build', 'store', 'source.sha256'), 'utf8').matchAll(/^(\w{64})\s+(\S+)$/gm)].map(m => [m[2], m[1]])); } catch { return new Map(); } })();
async function read(args, flags) {
  const { files, left } = gather(args), good = [], broken = []; let i = 0; for (const f of files) {
    live(`reading ${++i} of ${files.length}: ${f.rel}`); f.size = fs.statSync(f.file).size; f.name = path.basename(f.file); try { Object.assign(f, await look(f.file)); good.push(f); }
    catch (e) { if (!(e instanceof Bad)) { if (!/^E[A-Z]+$/.test(e.code || '')) throw e; e = new Bad(`it can't be read (${e.code})`); } if (e.unknown && flags['as-is'] && f.size) { Object.assign(f, { kind: 'other', type: 'application/octet-stream', what: 'not checked', details: { checked: false }, notes: [] }); good.push(f); } else broken.push([f, e]); } } still();
  for (const f of good.slice(0, good.length > 12 ? 0 : 12)) say(`${f.rel}: ${f.what}, ${size(f.size)}`); if (good.length > 12) for (const [k, name] of Object.entries(KINDS)) { const l = good.filter(f => f.kind === k); if (l.length) say(`${n(l.length, name, name === 'JSON file' ? 'JSON files' : name === 'other file' ? 'other files' : name + 's')}, ${size(sum(l, f => f.size))}`); }
  const notes = [...good.flatMap(f => f.notes.map(x => `${f.rel}: ${x}`))]; for (const s of [...gaps(good), ...notes.slice(0, 15)]) say('  ' + s); if (notes.length > 15) say(`  and ${notes.length - 15} more remarks`); if (left.junk) say(`  left out: ${n(left.junk, 'hidden or temporary file')}`); if (left.link) say(`  left out: ${n(left.link, 'link')} to other places`);
  if (broken.length) { say(); say(`${n(broken.length, 'file')} can't be sent:`); for (const [f, e] of broken.slice(0, 40)) say(`  ${f.rel}: ${e.message}`); if (broken.length > 40) say(`  and ${broken.length - 40} more`); if (broken.some(([, e]) => e.unknown)) say('  To send a kind that nobody here knows, unchecked, add --as-is'); } return { good, broken };
}

// ---- sending
const place = (f, into) => !into && SOURCE.test(f.name) ? { bucket: SITE, key: 'source/' + f.name } : { bucket: DATA, key: `${into || keyOf(f.group) || f.kind}/${keyOf(f.rel)}` };
const index = f => JSON.stringify({ file: f.name, size: f.size, sha256: f.sha, type: f.type, pieces: f.pieces.map(p => ({ key: p.key, size: p.to - p.from, md5: p.md5 })) });
async function send(args, flags) {
  let into = ''; if (flags.into !== undefined) { into = keyOf(String(flags.into).replaceAll('\\', '/'), '/'); if (!into || into.split('/').some(s => /^\.+$/.test(s))) stop('--into needs a name, such as --into manuscripts/princeton'); }
  cloud.wrangler(['--version']); const { good, broken } = await read(args, flags); if (broken.length && !flags['skip-bad']) stop('\nNothing was sent. To send the others, add --skip-bad'); if (!good.length) stop('\nNothing was sent');
  const keys = new Map(); let i = 0; for (const f of good) {
    live(`checksum ${++i} of ${good.length}`); Object.assign(f, place(f, into)); const k = f.bucket + '/' + f.key; if (keys.has(k)) { still(); stop(`\n${keys.get(k).file} and ${f.file} would have the same name there (${f.key}). Nothing was sent`); } keys.set(k, f); if (Buffer.byteLength(f.key) > 900) { still(); stop(`\n${f.key}: its name is too long`); } const s = sums(f.file, f.size); f.sha = s.sha; f.pieces = s.pieces; f.md5 = f.pieces.length > 1 ? '' : f.pieces[0].md5;
    if (f.bucket === SITE) { if (f.size > MOST) { still(); stop(`\n${f.name}: a file that the site is made from can have ${size(MOST)} at most`); } if (named.has(f.name) && named.get(f.name) !== f.sha) { still(); stop(`\n${f.name}: it is not the file that Juthoor's code expects under this name (build/store/source.sha256). A new file needs the next number. Nothing was sent`); } }
    f.pieces.forEach((p, j) => { p.key = f.pieces.length > 1 ? `${f.key}.parts/${f.sha.slice(0, 16)}/${String(j + 1).padStart(3, '0')}` : f.key; }); } still();
  await cloud.enter(); const me = await cloud.who(), buckets = [...new Set(good.map(f => f.bucket))], fresh = []; const there = new Map();
  for (const b of buckets) { const is = await cloud.bucket(b); if (!is) fresh.push(b); const heads = [...new Set(good.filter(f => f.bucket === b).map(f => f.key.split('/')[0] + '/'))]; there.set(b, new Map()); if (is) for (const h of heads) for (const [k, v] of await cloud.list(b, h)) there.get(b).set(k, v); }
  const md5 = s => createHash('md5').update(s).digest('hex'), same = (b, k, len, sum) => { const o = there.get(b).get(k); return !!o && o.size === len && o.md5 === sum; };
  for (const f of good) { const m = there.get(f.bucket), large = f.pieces.length > 1, end = `${f.key}.parts/index.json`; for (const p of f.pieces) p.there = same(f.bucket, p.key, p.to - p.from, p.md5); if (large) f.index = index(f); const whole = f.pieces.every(p => p.there) && (!large || same(f.bucket, end, Buffer.byteLength(f.index), md5(f.index))); f.state = whole ? 'there' : m.has(f.key) || m.has(end) ? 'differs' : 'new'; }
  const kept = good.filter(f => f.state === 'there'), differs = good.filter(f => f.state === 'differs'), locked = differs.filter(f => f.bucket === SITE); if (locked.length) stop(`\n${locked[0].name}: another file stands there under this name, and it can't be replaced: the site's own files never change. Give it the next number. Nothing was sent`);
  const go = good.filter(f => f.state === 'new' || (f.state === 'differs' && flags.replace)), jobs = go.flatMap(f => f.pieces.filter(p => !p.there).map(p => [f, p])), bytes = sum(jobs, ([, p]) => p.to - p.from);
  say(); if (kept.length) say(`There already, and the same: ${n(kept.length, 'file')}`); if (differs.length) { say(`There already, and different: ${n(differs.length, 'file')}. ${flags.replace ? 'They will be written over' : 'They stay as they are there. To write over them, add --replace'}`); for (const f of differs.slice(0, 10)) say('  ' + f.key); }
  if (go.length) {
    const cents = bytes / 1e9 * 1.85, tops = [...new Set(go.map(f => `${f.bucket}/${f.key.split('/').slice(0, into ? into.split('/').length : 1).join('/')}/`))]; say(`To send: ${n(go.length, 'file')}, ${size(bytes)}, into ${tops.slice(0, 5).join(' and ')}${tops.length > 5 ? ' and others' : ''}`); say(`Cost: ${cents < 0.5 ? 'less than a cent' : cents < 1.5 ? 'about a cent' : cents < 100 ? `about ${Math.round(cents)} cents` : `about $${(cents / 100).toFixed(2)}`} a month for as long as it is kept`); say(`As: ${me}`); if (fresh.length) say(`The private place ${fresh.join(' and ')} isn't there yet, and will be made`); if (jobs.length > 1000) say(`Cloudflare takes about 200 files a minute, so this needs about ${Math.ceil(jobs.length / 200)} minutes`);
    if (!flags.yes) { if (!process.stdin.isTTY) stop('\nNothing was sent yet. To send it, run the same command with --yes'); const r = createInterface({ input: process.stdin, output: process.stdout }), a = await r.question('\nSend it? (yes or no) '); r.close(); if (!/^y(es)?$/i.test(a.trim())) stop('Nothing was sent'); }
  }
  for (const b of buckets) await cloud.bucket(b, true); await cloud.record(true); const at = new Date().toISOString(), row = (f, act) => [at, me, act, f.bucket, f.key, f.kind, f.size, f.md5, f.sha, JSON.stringify({ name: f.name, type: f.type, ...f.details, ...(f.pieces.length > 1 && { pieces: f.pieces.length }) })];
  // files that are there and that the record lacks: a break came between the two
  const lack = []; for (const b of buckets) { const l = kept.filter(f => f.bucket === b); if (!l.length) continue; for (const h of new Set(l.map(f => f.key.split('/')[0] + '/'))) { const w = await cloud.written(b, h); lack.push(...l.filter(f => f.key.startsWith(h) && w.get(f.key) !== f.sha).map(f => row(f, 'found'))); } } for (let k = 0; k < lack.length; k += 100) await cloud.write(lack.slice(k, k + 100));
  let halt = false, failed = null, done = 0, sent = 0, told = Date.now(); const rows = []; let writing = Promise.resolve(); const flush = all => { if (rows.length >= (all ? 1 : 100)) { const l = rows.splice(0); writing = writing.then(() => cloud.write(l)); } return writing; };
  const off = () => { if (halt) process.exit(130); halt = true; still(); say('Stopping after the files that are on their way. Press Ctrl+C again to stop at once'); }; process.on('SIGINT', off); const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'juthoor-')), open = new Map(go.map(f => [f, f.pieces.filter(p => !p.there).length]));
  const close = async f => { if (f.pieces.length > 1) await cloud.putText(f.bucket, `${f.key}.parts/index.json`, f.index, path.join(tmp, f.sha)); done++; rows.push(row(f, f.state === 'differs' ? 'replaced' : 'sent')); await flush(); };
  for (const f of go) if (!open.get(f)) await close(f);
  const queue = jobs.slice(), worker = async () => { while (queue.length && !halt && !failed) { const [f, p] = queue.shift(); try { await cloud.put(f.bucket, p.key, { file: f.file, from: p.from, to: p.to, type: f.type, md5: p.md5 }); sent += p.to - p.from; open.set(f, open.get(f) - 1); if (!open.get(f)) await close(f); } catch (e) { failed ??= e; } const s = `${done.toLocaleString('en')} of ${n(go.length, 'file')}, ${size(sent)} of ${size(bytes)}`; live(s); if (!tty && Date.now() - told > 15e3) { told = Date.now(); say(s); } } };
  await Promise.all(Array.from({ length: 6 }, worker)); still(); process.off('SIGINT', off); fs.rmSync(tmp, { recursive: true, force: true }); try { await flush(true); } catch (e) { failed ??= e; }
  if (failed || halt) { say(`Sent so far: ${done} of ${n(go.length, 'file')}`); if (failed) throw failed; stop('Stopped. Run the same command again, and it goes on from there'); }
  say(); say(go.length ? `Sent, and there as they are here: ${n(go.length, 'file')}, ${size(bytes)}.` : 'Nothing new to send.'); const src = good.filter(f => f.bucket === SITE); for (const f of src) say(`${f.name} can now be used for the site. SHA-256 ${f.sha}`); if (go.length) say('Nothing of it is on the site: that takes a change in Juthoor\'s code.');
  if (differs.length && !flags.replace) process.exitCode = 2;
}

// ---- looking, and bringing back
const spot = name => { const k = keyOf(name.replace(new RegExp(`^(${SITE}|${DATA})/`), ''), '/') + (/\/$/.test(name) ? '/' : ''); return [name.startsWith(SITE + '/source/') || /^source\//.test(name) ? SITE : DATA, k === '/' ? '' : k]; };
// a large file shows as one
function fold(m) { const out = new Map(); for (const [k, v] of m) { const p = k.match(/^(.*)\.parts\/(?:index\.json|[0-9a-f]{16}\/\d+)$/); if (!p) out.set(k, v); else { const o = out.get(p[1]) || { size: 0, pieces: 0, at: v.at }; if (k.endsWith('index.json')) o.whole = true; else { o.size += v.size; o.pieces++; } out.set(p[1], o); } } return out; }
async function list(name) {
  await cloud.enter(); if (name) { const [b, k] = spot(name), m = fold(await cloud.list(b, k)); if (!m.size) stop(`Nothing is there under ${name}`); for (const [key, v] of [...m].slice(0, 500)) say(`${key}  ${size(v.size)}${v.pieces ? (v.whole ? ` in ${v.pieces} pieces` : ', NOT WHOLE YET: send it again') : ''}`); if (m.size > 500) say(`and ${m.size - 500} more`); return say(`${n(m.size, 'file')}, ${size(sum([...m.values()], v => v.size))}`); }
  for (const [b, head] of [[DATA, ''], [SITE, 'source/']]) { const m = fold(await cloud.list(b, head)), by = new Map(); for (const [k, v] of m) { const g = k.split('/')[0] + '/', o = by.get(g) || [0, 0]; by.set(g, [o[0] + 1, o[1] + v.size]); } for (const [g, [c, s]] of by) say(`${g}  ${n(c, 'file')}, ${size(s)}${b === SITE ? ', what the site is made from' : ''}`); if (!by.size) say(b === DATA ? 'Nothing was sent to the storage for data yet' : 'The site has no file of its own there'); }
}
async function get(name, to, flags) {
  if (!name) stop('Which file? Look with:  juthoor list'); await cloud.enter(); const [b, k] = spot(name), dir = k.endsWith('/'), m = fold(await cloud.list(b, k)), all = [...m].filter(([key]) => dir || key === k); if (!all.length) stop(`${name} is not there. Look with:  juthoor list`);
  for (const [key, v] of all) {
    const rel = dir ? key.slice(k.length).split('/').map(s => /^\.*$/.test(s) ? '_' : s.replace(/[<>:"\\|?*]/g, '_')) : [], file = dir ? path.join(to || k.split('/').at(-2), ...rel) : to && fs.statSync(to, { throwIfNoEntry: false })?.isDirectory() ? path.join(to, path.basename(key)) : to || path.basename(key), tmp = file + '.part';
    if (fs.existsSync(file) && !flags.replace) stop(`${file} is on this computer already. To write over it, add --replace`); fs.mkdirSync(path.dirname(path.resolve(file)), { recursive: true });
    if (!v.pieces) { if (!await cloud.take(b, key, tmp)) stop(`${key} is not there any more`); const got = sums(tmp, Math.min(fs.statSync(tmp).size, MOST)).pieces[0].md5; if (fs.statSync(tmp).size !== v.size || (/^[0-9a-f]{32}$/.test(v.md5) && got !== v.md5)) stop(`${key} did not arrive whole. Try again`); }
    else { if (!v.whole) stop(`${key} was never sent to its end`); const i = tmp + '.json'; await cloud.take(b, `${key}.parts/index.json`, i); const o = JSON.parse(fs.readFileSync(i, 'utf8')); fs.rmSync(i); fs.writeFileSync(tmp, ''); for (const p of o.pieces) { if (!await cloud.take(b, p.key, tmp, 'a')) stop(`a piece of ${key} is not there`); live(`${path.basename(key)}: ${size(fs.statSync(tmp).size)} of ${size(o.size)}`); } still(); if (fs.statSync(tmp).size !== o.size || sums(tmp, o.size).sha !== o.sha256) stop(`${key} did not arrive whole. Try again`); }
    fs.renameSync(tmp, file); say(`${file}: ${size(fs.statSync(file).size)}, whole`);
  }
}
async function log() { await cloud.enter(); if (!await cloud.record()) return say('Nothing was sent yet'); const l = await cloud.sends(); if (!l.length) return say('Nothing was sent yet'); for (const r of l) say(`${r.at.replace('T', ' ')} UTC  ${r.who}  ${{ sent: 'sent', replaced: 'wrote over', found: 'found there' }[r.act] || r.act} ${n(r.files, 'file')}, ${size(r.bytes)} (${r.kinds.replaceAll(',', ', ')}): ${r.first}${r.files > 1 ? ' and on' : ''}`); }

async function main([cmd, ...rest]) {
  const flags = {}, args = [], KNOWN = { send: ['into', 'yes', 'replace', 'skip-bad', 'as-is'], check: ['as-is'], get: ['replace'] }[cmd] || []; for (let i = 0; i < rest.length; i++) { const a = rest[i]; if (!/^--?[a-z]/.test(a)) { args.push(a); continue; } const [, k, v] = a.match(/^--?([a-z-]+)(?:=(.*))?$/) || []; const key = k === 'y' ? 'yes' : k; if (!KNOWN.includes(key)) stop(`${a}: there is no such choice${cmd in { send: 1, check: 1, get: 1 } ? ' here' : ''}. See:  juthoor help`); flags[key] = key === 'into' ? v ?? rest[++i] ?? '' : true; }
  if (cmd === 'login') { if (cloud.wrangler(['login'], true).status) stop('The sign-in did not end well. Try it again'); await cloud.enter(); say(`Signed in as ${await cloud.who()}. This account can send`); }
  else if (cmd === 'logout') { cloud.wrangler(['logout'], true); } else if (cmd === 'whoami') { await cloud.enter(); say(`${await cloud.who()}. This account can send`); }
  else if (cmd === 'check' && args.length) { const { broken } = await read(args, flags); if (broken.length) process.exitCode = 1; else say('All of it is whole'); }
  else if (cmd === 'send' && args.length) await send(args, flags); else if (cmd === 'list') await list(args[0]); else if (cmd === 'get') await get(args[0], args[1], flags); else if (cmd === 'log') await log();
  else { if (['check', 'send'].includes(cmd)) say(`Which file or folder? For example:  juthoor ${cmd} ${process.platform === 'win32' ? 'C:\\books' : '~/books'}\n`); say(HELP); if (cmd && !/^(-{0,2}help|-h)$/.test(cmd)) process.exitCode = 1; }
}
if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) main(process.argv.slice(2)).catch(e => { if (!(e instanceof Stop)) throw e; console.error(e.message); process.exitCode = 1; });
