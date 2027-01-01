// What a file is, and whether it is whole. It goes by what is in the file first and by its name second, and reads it through: a file cut short on its way, a page saved under another name, or a table with a broken line is found here and not months later.
// look(FILE) answers { kind, type, what, details, notes } or throws Bad with the reason. Nothing of a file's words goes into an answer: names, sizes and counts only
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import zlib from 'node:zlib'; import { execFileSync } from 'node:child_process';
export class Bad extends Error {} const bad = s => { throw new Bad(s); };
export const n = (x, one, many = one + 's') => `${x.toLocaleString('en')} ${x === 1 ? one : many}`;
const LARGE = 300e6, cut = () => bad('it is cut short: the end is missing');

const open = f => { const d = fs.openSync(f, 'r'), size = fs.fstatSync(d).size; return { size, at: (p, len) => { const b = Buffer.alloc(Math.max(0, Math.min(len, size - p))); if (b.length) fs.readSync(d, b, 0, b.length, p); return b; }, close: () => fs.closeSync(d) }; };
// the pieces of a file, in order
function* chunks(f, step = 1 << 22) { const d = fs.openSync(f, 'r'); try { for (;;) { const b = Buffer.allocUnsafe(step), k = fs.readSync(d, b); if (!k) return; yield b.subarray(0, k); } } finally { fs.closeSync(d); } }
// its text, in order. A file in another encoding would be read wrong later, so it stops here
function* text(f) { const t = new TextDecoder(/^(fffe|feff)/.test(open2(f)) ? (open2(f) === 'fffe' ? 'utf-16le' : 'utf-16be') : 'utf-8', { fatal: true }); try { for (const b of chunks(f)) yield t.decode(b, { stream: true }); yield t.decode(); } catch (e) { if (e.code === 'ERR_ENCODING_INVALID_ENCODED_DATA') bad('its letters are not in UTF-8, so they would be read wrong. Save it again as UTF-8'); throw e; } }
const open2 = f => { const o = open(f), h = o.at(0, 2).toString('hex'); o.close(); return h; };
function* lines(f) { let rest = ''; for (const s of text(f)) { const l = (rest + s).split('\n'); rest = l.pop(); yield* l; } if (rest) yield rest; }

// ---- pictures
function jpeg(o) {
  const tail = o.at(Math.max(0, o.size - 65536), 65536); if (tail.lastIndexOf(Buffer.from([0xff, 0xd9])) < 0) cut();
  for (let p = 2; p < o.size - 9;) { const h = o.at(p, 9); if (h[0] !== 0xff) break; const m = h[1]; if (m === 0xff) { p++; continue; } if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return [h.readUInt16BE(7), h.readUInt16BE(5)]; if (m === 0xda) break; p += 2 + h.readUInt16BE(2); } bad('it is no picture that can be read');
}
function png(o) { const h = o.at(0, 24), tail = o.at(Math.max(0, o.size - 4096), 4096); if (h.toString('latin1', 12, 16) !== 'IHDR') bad('it is no picture that can be read'); if (tail.lastIndexOf('IEND', undefined, 'latin1') < 0) cut(); return [h.readUInt32BE(16), h.readUInt32BE(20)]; }
function webp(o) { const h = o.at(0, 30); if (h.readUInt32LE(4) + 8 > o.size) cut(); const c = h.toString('latin1', 12, 16); return c === 'VP8X' ? [h.readUIntLE(24, 3) + 1, h.readUIntLE(27, 3) + 1] : c === 'VP8 ' ? [h.readUInt16LE(26) & 0x3fff, h.readUInt16LE(28) & 0x3fff] : [(h.readUInt32LE(21) & 0x3fff) + 1, (h.readUInt32LE(21) >>> 14 & 0x3fff) + 1]; }
function tiff(o) {
  const le = o.at(0, 2).toString() === 'II', u = (p, k) => { const b = o.at(p, k); if (b.length < k) cut(); return k === 2 ? (le ? b.readUInt16LE() : b.readUInt16BE()) : le ? b.readUInt32LE() : b.readUInt32BE(); }; if (u(2, 2) !== 42) return null; const at = u(4, 4), many = u(at, 2), got = {};
  for (let i = 0; i < many; i++) { const e = at + 2 + i * 12; got[u(e, 2)] = [u(e + 2, 2), u(e + 4, 4), e + 8]; } const one = k => got[k] && (got[k][0] === 3 ? u(got[k][2], 2) : u(got[k][2], 4)), all = k => { const [t, c, p] = got[k] || [0, 0, 0], w = t === 3 ? 2 : 4; if (c * w <= 4) return Array.from({ length: c }, (_, i) => u(p + i * w, w)); const s = u(p, 4); return Array.from({ length: c }, (_, i) => u(s + i * w, w)); };
  const where = all(273), len = all(279); if (where.some((s, i) => s + (len[i] || 0) > o.size)) cut(); return [one(256), one(257)];
}
// ---- sound and film
// the boxes of an MP4, M4A, HEIC or AVIF: each says how long it is
function boxes(o) { const seen = []; for (let p = 0; p < o.size;) { const h = o.at(p, 16); if (h.length < 8) cut(); let len = h.readUInt32BE(0); if (len === 1) len = Number(h.readBigUInt64BE(8)); if (len === 0) len = o.size - p; if (len < 8 || p + len > o.size) cut(); seen.push(h.toString('latin1', 4, 8)); p += len; } return seen; }
function mp3(f, o) {
  const b = o.size <= LARGE ? fs.readFileSync(f) : o.at(0, 1 << 24), V = [2.5, 0, 2, 1], R = { 1: [44100, 48000, 32000], 2: [22050, 24000, 16000], 2.5: [11025, 12000, 8000] }, K1 = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], K2 = [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160];
  let p = b.toString('latin1', 0, 3) === 'ID3' ? 10 + ((b[6] & 127) << 21 | (b[7] & 127) << 14 | (b[8] & 127) << 7 | b[9] & 127) : 0, frames = 0, secs = 0, short = false; for (let i = 0; i < 65536 && b[p] === 0; i++) p++;
  for (; p + 4 <= b.length;) { if (b[p] !== 0xff || (b[p + 1] & 0xe6) !== 0xe2) break; const v = V[b[p + 1] >> 3 & 3], k = (v === 1 ? K1 : K2)[b[p + 2] >> 4], r = R[v]?.[b[p + 2] >> 2 & 3]; if (!k || !r) break; const len = Math.floor((v === 1 ? 144 : 72) * k * 1000 / r) + (b[p + 2] >> 1 & 1); frames++; secs += (v === 1 ? 1152 : 576) / r; if (p + len > b.length) { short = b.length === o.size; break; } p += len; }
  if (frames < 2) bad('no sound can be read in it'); if (short) cut(); return b.length === o.size ? secs : secs * o.size / b.length;
}
// ---- a database: every page of it is read by SQLite itself
export async function database(f) {
  const o = open(f), h = o.at(0, 100); o.close(); const page = h.readUInt16BE(16) === 1 ? 65536 : h.readUInt16BE(16), pages = h.readUInt32BE(28); if (!page) bad('it is no whole database'); if (pages && h.readUInt32BE(24) === h.readUInt32BE(92) && o.size < page * pages) cut();
  if (fs.existsSync(f + '-wal') && fs.statSync(f + '-wal').size) bad('a program still has it open, and part of it is in the file beside it (-wal). Close that program first');
  const was = process.emitWarning; process.emitWarning = () => {}; let S; try { S = await import('node:sqlite'); } catch { return { tables: null, rows: null }; } finally { process.emitWarning = was; }
  // a copy that says it is in WAL form would leave files beside it, so it is opened as a file that nobody changes
  const d = new S.DatabaseSync(process.platform === 'win32' ? 'file:///' + encodeURI(path.resolve(f).replaceAll('\\', '/')).replace(/[?#]/g, encodeURIComponent) + '?immutable=1' : 'file:' + encodeURI(path.resolve(f)).replace(/[?#]/g, encodeURIComponent) + '?immutable=1', { readOnly: true });
  try { const q = d.prepare('PRAGMA quick_check(1)').get(); if (Object.values(q)[0] !== 'ok') bad('the database is damaged'); const t = d.prepare("SELECT name, sql FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all(); let rows = 0; for (const { name, sql } of t) if (!/^CREATE VIRTUAL/i.test(sql)) rows += d.prepare(`SELECT count(*) c FROM "${name.replaceAll('"', '""')}"`).get().c; return { tables: t.length, rows }; }
  catch (e) { if (e instanceof Bad) throw e; bad('the database can\'t be read'); } finally { d.close(); }
}
// ---- tables and text
function jsonl(f, row) { let k = 0, i = 0; for (const l of lines(f)) { i++; const s = i === 1 ? l.replace(/^\ufeff/, '') : l; if (!s.trim()) continue; let v; try { v = JSON.parse(s); } catch { bad(`line ${i} can't be read as JSON`); } row?.(v, i); k++; } if (!k) bad('no line is in it'); return k; }
function table(f, tab) {
  let quoted = false, cells = 1, some = false, wide = 0, rows = 0, odd = 0, sep = tab ? '\t' : '', last = '', fresh = true; const end = () => { if (some || cells > 1) { rows++; if (!wide) wide = cells; else if (cells !== wide) odd++; } cells = 1; some = false; fresh = true; };
  for (let s of text(f)) { if (!sep) { s = s.replace(/^\ufeff/, ''); const first = s.split('\n', 1)[0].replace(/"[^"]*"/g, ''); sep = [',', ';', '\t', '|'].map(c => [first.split(c).length, c]).sort((a, b) => b[0] - a[0])[0][1]; } for (const c of s) { if (!tab && c === '"') { if (quoted) quoted = false; else if (fresh || last === '"') quoted = true; some = true; fresh = false; } else if (quoted) ; else if (c === sep) { cells++; fresh = true; } else if (c === '\n') end(); else if (c !== '\r') { some = true; fresh = false; } last = c; } }
  if (quoted) bad('a quotation mark in it is never closed, so it may be cut short'); end(); if (!rows) bad('no row is in it'); return { rows, columns: wide, odd };
}
// ---- archives
const WAY_OUT = /^([/\\]|[a-z]:)|(^|[/\\])\.\.([/\\]|$)/i;
const TAR = process.platform === 'win32' ? path.join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'tar.exe') : 'tar';      // Windows' own: the one that comes with Git takes C: for another computer
const run = (c, a) => execFileSync(c, a, { encoding: 'utf8', maxBuffer: 1 << 29, stdio: ['ignore', 'pipe', 'ignore'] }).replaceAll('\r\n', '\n'), has = (c, re) => { try { const v = run(c, ['--version']); return re ? re.test(v) : true; } catch { return false; } };
const xzHere = () => has(TAR, /liblzma/) || (process.platform !== 'win32' && has('xz'));
const temp = fn => { const d = fs.mkdtempSync(path.join(os.tmpdir(), 'juthoor-')), gone = () => fs.rmSync(d, { recursive: true, force: true }); return (async () => { try { return await fn(d); } finally { gone(); } })(); };
// every file in an unpacked folder. A kind nobody knows is counted, and a known one that is broken stops it
async function within(dir) { const kinds = {}, wrong = []; let files = 0, rows = 0; for (const e of fs.readdirSync(dir, { recursive: true }).sort()) { const p = path.join(dir, e), s = fs.lstatSync(p); if (s.isDirectory()) continue; if (!s.isFile()) bad(`${e} in it is no plain file`); files++; if (junk(path.basename(e))) continue; let r; try { r = await look(p, { deep: false }); } catch (x) { if (!(x instanceof Bad)) throw x; if (x.unknown) r = { kind: 'other', details: {} }; else { wrong.push([e.split(path.sep).join('/'), x.message]); continue; } } kinds[r.kind] = (kinds[r.kind] || 0) + 1; rows += r.details.rows || 0; } if (wrong.length) bad(`${wrong[0][0]} in it: ${wrong[0][1]}${wrong.length > 1 ? `. ${n(wrong.length - 1, 'other file')} in it can't be read either: ${wrong.slice(1, 6).map(w => w[0]).join(', ')}${wrong.length > 6 ? ' and more' : ''}` : ''}`); if (!files) bad('nothing is in it'); return { files, rows, kinds }; }
const told = ({ files, rows }) => n(files, 'file') + (rows ? `, ${n(rows, 'row')}` : '');
async function tar(f, packed, o) {
  if (packed === 'xz' && !xzHere()) return null; let list; try { list = run(TAR, ['-tf', path.resolve(f)]).split('\n').filter(Boolean); } catch { bad('it can\'t be unpacked: it is cut short or damaged'); }
  if (!list.length) bad('nothing is in it'); if (list.some(x => WAY_OUT.test(x))) bad('a path in it leads out of its folder'); if (/^[^-d]/m.test(run(TAR, ['-tvf', path.resolve(f)]))) bad('something in it is no plain file');
  if (o.size > LARGE) return { files: list.filter(x => !/[/\\]$/.test(x)).length, rows: 0 }; return temp(d => { try { run(TAR, ['-xf', path.resolve(f), '-C', d]); } catch { bad('it can\'t be unpacked: it is cut short or damaged'); } return within(d); });
}
// a zip has its list at its end. Every file in it is unpacked and its checksum compared
function zip(f, o, names) {
  const t = o.at(Math.max(0, o.size - 65557), 65557), e = t.lastIndexOf(Buffer.from('PK\x05\x06', 'latin1')); if (e < 0) cut(); const many = t.readUInt16LE(e + 10), size = t.readUInt32LE(e + 12), at = t.readUInt32LE(e + 16); if (many === 0xffff || at === 0xffffffff) return { files: null, list: [] }; if (at + size > o.size) cut();
  const c = o.at(at, size), list = []; let files = 0, all = 0; for (let p = 0, i = 0; i < many; i++) { if (c.readUInt32LE(p) !== 0x02014b50) bad('its list is damaged'); const [how, crc, len, full, a, b, k, pos] = [c.readUInt16LE(p + 10), c.readUInt32LE(p + 16), c.readUInt32LE(p + 20), c.readUInt32LE(p + 24), c.readUInt16LE(p + 28), c.readUInt16LE(p + 30), c.readUInt16LE(p + 32), c.readUInt32LE(p + 42)], name = c.toString('utf8', p + 46, p + 46 + a), mode = c.readUInt32LE(p + 38) >>> 28; p += 46 + a + b + k; list.push(name);
    if (WAY_OUT.test(name)) bad('a path in it leads out of its folder'); if (mode === 10) bad('something in it is no plain file'); if (/\/$/.test(name)) continue; files++; if (names || (all += full) > LARGE || c.readUInt16LE(p - 46 - a - b - k + 8) & 1) continue;
    const h = o.at(pos, 30); if (h.length < 30 || h.readUInt32LE(0) !== 0x04034b50) bad('a file in it is damaged'); const raw = o.at(pos + 30 + h.readUInt16LE(26) + h.readUInt16LE(28), len); let d; try { d = how === 8 ? zlib.inflateRawSync(raw) : how === 0 ? raw : null; } catch { bad('a file in it is damaged'); } if (d && zlib.crc32 && zlib.crc32(d) !== crc) bad('a file in it is damaged'); } if (!files) bad('nothing is in it'); return { files, rows: 0, list };
}

// ---- which is which
const H = (hex, at = 0) => b => b.subarray(at, at + hex.length / 2).toString('hex') === hex, L = (s, at = 0) => b => b.toString('latin1', at, at + s.length) === s;
const brand = b => L('ftyp', 4)(b) ? b.toString('latin1', 8, 12).trim().toLowerCase() : '';
// name, what the file begins with, its usual endings, its kind, its type on the web
const SORTS = [
  ['JPEG picture', H('ffd8ff'), 'jpg jpeg jpe', 'picture', 'image/jpeg'], ['PNG picture', H('89504e470d0a1a0a'), 'png', 'picture', 'image/png'], ['WebP picture', b => L('RIFF')(b) && L('WEBP', 8)(b), 'webp', 'picture', 'image/webp'], ['TIFF picture', b => H('49492a00')(b) || H('4d4d002a')(b) || H('49492b00')(b), 'tif tiff', 'picture', 'image/tiff'],
  ['JPEG 2000 picture', b => H('0000000c6a502020')(b) || H('ff4fff51')(b), 'jp2 j2k jpx', 'picture', 'image/jp2'], ['HEIC picture', b => /^(heic|heix|mif1|msf1|heif)$/.test(brand(b)), 'heic heif', 'picture', 'image/heic'], ['AVIF picture', b => /^avi[fs]$/.test(brand(b)), 'avif', 'picture', 'image/avif'], ['GIF picture', L('GIF8'), 'gif', 'picture', 'image/gif'],
  ['PDF', b => b.subarray(0, 1024).includes('%PDF-'), 'pdf', 'pdf', 'application/pdf'], ['DjVu book', L('AT&TFORM'), 'djvu djv', 'pdf', 'image/vnd.djvu'],
  ['WAV sound', b => L('RIFF')(b) && L('WAVE', 8)(b), 'wav', 'sound', 'audio/wav'], ['FLAC sound', L('fLaC'), 'flac', 'sound', 'audio/flac'], ['Ogg sound', L('OggS'), 'ogg oga opus', 'sound', 'audio/ogg'], ['M4A sound', b => /^m4[ab]$/.test(brand(b)), 'm4a m4b', 'sound', 'audio/mp4'], ['MP3 sound', b => L('ID3')(b) || (b[0] === 0xff && (b[1] & 0xe6) === 0xe2), 'mp3', 'sound', 'audio/mpeg'],
  ['MP4 film', b => !!brand(b), 'mp4 m4v mov', 'film', 'video/mp4'], ['WebM film', H('1a45dfa3'), 'webm mkv', 'film', 'video/webm'],
  ['SQLite database', L('SQLite format 3\0'), 'db sqlite sqlite3 db3', 'database', 'application/vnd.sqlite3'], ['Shamela 3 book', b => L('Standard Jet DB', 4)(b) || L('Standard ACE DB', 4)(b), 'bok mdb accdb', 'shamela', 'application/x-msaccess'],
  ['xz archive', H('fd377a585a00'), 'xz txz', 'archive', 'application/x-xz'], ['gzip archive', H('1f8b'), 'gz tgz', 'archive', 'application/gzip'], ['tar archive', L('ustar', 257), 'tar', 'archive', 'application/x-tar'], ['7z archive', H('377abcaf271c'), '7z', 'archive', 'application/x-7z-compressed'], ['RAR archive', L('Rar!'), 'rar', 'archive', 'application/vnd.rar'], ['zip archive', b => L('PK\x03\x04')(b) || L('PK\x05\x06')(b), 'zip xlsx docx pptx epub odt ods', 'archive', 'application/zip'],
].map(([name, is, ends, kind, type]) => ({ name, is, ends: ends.split(' '), kind, type }));
const WORDS = { jsonl: 'application/x-ndjson', ndjson: 'application/x-ndjson', json: 'application/json', geojson: 'application/json', csv: 'text/csv', tsv: 'text/tab-separated-values', tab: 'text/tab-separated-values', txt: 'text/plain', md: 'text/markdown', xml: 'application/xml', svg: 'image/svg+xml', tei: 'application/xml', html: 'text/html', htm: 'text/html', yml: 'text/yaml', yaml: 'text/yaml', sql: 'text/plain', srt: 'text/plain', vtt: 'text/vtt' };
const OFFICE = { xlsx: ['table', 'xl/workbook.xml', 'an Excel table'], ods: ['table', 'content.xml', 'a table'], docx: ['document', 'word/document.xml', 'a Word document'], odt: ['document', 'content.xml', 'a document'], pptx: ['document', 'ppt/presentation.xml', 'slides'], epub: ['document', 'META-INF/container.xml', 'an e-book'] };
export const KINDS = { shamela: 'Shamela file', table: 'table', json: 'JSON file', database: 'database', picture: 'picture', pdf: 'PDF', sound: 'sound file', film: 'film', document: 'document', text: 'text', archive: 'archive', other: 'other file' };
// what an operating system or a program leaves about, and what must never be sent
export const junk = name => /^(\.|~\$|thumbs\.db$|desktop\.ini$|icon\r$)|\.(tmp|part|crdownload)$|-(wal|shm|journal)$/i.test(name);
// the page a picture or a file shows, when its name says so: page-012.jpg, 0012.tif, MS_7_012.jpg
const pageOf = base => { const m = base.match(/(\d{1,5})(?:[ _-]?([rvab]))?$/i); return m ? { page: +m[1], ...(m[2] && { side: m[2].toLowerCase() }) } : {}; };
const long = s => s >= 3600 ? `${(s / 3600).toFixed(1)} hours` : s >= 90 ? `${Math.round(s / 60)} minutes` : n(Math.round(s), 'second');

export async function look(f, { deep = true } = {}) {
  const name = path.basename(f), ext = (name.match(/\.([a-z0-9]+)$/i)?.[1] || '').toLowerCase(), base = name.slice(0, ext ? -ext.length - 1 : undefined), o = open(f), notes = [], done = (kind, type, what, details = {}) => ({ kind, type, what, details, notes });
  try {
    if (!o.size) bad('it is empty'); const head = o.at(0, 1100), s = SORTS.find(x => x.is(head)), due = SORTS.find(x => x.ends.includes(ext)), book = base.match(/^(\d{1,7})(?:\.(page|title))?$/);
    if (due && !s) bad(/^\s*(\ufeff)?<(!doctype|html)/i.test(head.toString('utf8')) ? `it is a web page saved under this name, and no ${due.name}` : `it is no ${due.name}`);
    if (s && !WORDS[ext]) {
      if (due && due !== s) { if (due.kind !== s.kind) bad(`its name says ${due.name}, and it is a ${s.name}`); notes.push(`its name says ${due.name}, and it is a ${s.name}`); }
      if (s.kind === 'picture') { const d = { JPEG: jpeg, PNG: png, WebP: webp, TIFF: tiff }[s.name.split(' ')[0]]?.(o); if (/HEIC|AVIF/.test(s.name)) boxes(o); return done('picture', s.type, s.name + (d?.[0] ? `, ${d[0]} by ${d[1]}` : ''), { ...pageOf(base), ...(d?.[0] && { width: d[0], height: d[1] }) }); }
      if (s.name === 'PDF') { if (!o.at(Math.max(0, o.size - 4096), 4096).includes('%%EOF')) cut(); let pages = 0, rest = ''; for (const b of chunks(f)) { const t = rest + b.toString('latin1'); pages += (t.match(/\/Type\s*\/Page(?![a-zA-Z])/g) || []).length; rest = t.slice(-24).replace(/\/Type\s*\/Page(?![a-zA-Z])/g, ''); } return done('pdf', s.type, 'PDF' + (pages ? `, ${n(pages, 'page')}` : ''), pages ? { pages } : {}); }
      if (s.kind === 'pdf') { const len = o.at(8, 4).readUInt32BE(0); if (len + 12 > o.size) cut(); return done('pdf', s.type, s.name); }
      if (s.kind === 'sound') { let secs; if (/MP3/.test(s.name)) secs = mp3(f, o); else if (/WAV/.test(s.name)) { if (head.readUInt32LE(4) + 8 > o.size) cut(); const p = head.indexOf('fmt ', 'latin1'); secs = p > 0 ? o.size / head.readUInt32LE(p + 16) : 0; } else if (/M4A/.test(s.name)) { if (!boxes(o).includes('moov')) cut(); } else if (/Ogg/.test(s.name)) { const t = o.at(Math.max(0, o.size - 131072), 131072), p = t.lastIndexOf('OggS', undefined, 'latin1'); if (p < 0 || !(t[p + 5] & 4)) notes.push('its last piece is not marked as the end'); } return done('sound', s.type, s.name + (secs ? `, ${long(secs)}` : ''), secs ? { seconds: Math.round(secs) } : {}); }
      if (s.kind === 'film') { if (/MP4/.test(s.name) && !boxes(o).includes('moov')) cut(); return done('film', s.type, s.name); }
      if (s.kind === 'database') { const { tables, rows } = await database(f), is = book && !book[2]; if (tables === null) notes.push('this Node is too old to read inside a database'); return done(is ? 'shamela' : 'database', s.type, (is ? `Shamela book ${book[1]}, its database` : 'database') + (tables === null ? '' : `, ${n(tables, 'table')}, ${n(rows, 'row')}`), { ...(is && { book: +book[1] }), tables, rows }); }
      if (s.kind === 'shamela') return done('shamela', s.type, s.name, book ? { book: +book[1] } : {});
      if (s.name === 'zip archive') { const i = OFFICE[ext], z = zip(f, o, !deep); if (i && !z.list.includes(i[1])) bad(`it is not ${i[2]}`); if (z.files === null) notes.push('too large to look inside'); return i ? done(i[0], s.type, i[2]) : done('archive', s.type, `zip archive${z.files ? `, ${n(z.files, 'file')}` : ''}`, { files: z.files }); }
      if (/^(xz|gzip|tar)/.test(s.name)) { const isTar = s.name === 'tar archive' || /\.(tar\.\w+|tgz|txz)$/i.test(name);
        if (s.name === 'xz archive' && o.at(o.size - 2, 2).toString('latin1') !== 'YZ') cut(); if (s.name === 'tar archive' && (o.size % 512 || o.at(o.size - 1024, 1024).some(x => x))) cut(); if (!deep) return done('archive', s.type, s.name);
        let r; if (isTar) r = await tar(f, s.name.split(' ')[0], o); else if (s.name === 'xz archive' && !(process.platform !== 'win32' && has('xz'))) r = null; else r = await temp(async d => { const out = path.join(d, base || 'file'); if (s.name === 'xz archive') { const w = fs.openSync(out, 'w'); try { execFileSync('xz', ['-dc', path.resolve(f)], { stdio: ['ignore', w, 'ignore'] }); } catch { bad('it can\'t be unpacked: it is cut short or damaged'); } finally { fs.closeSync(w); } } else { const { pipeline } = await import('node:stream/promises'); try { await pipeline(fs.createReadStream(f), zlib.createGunzip(), fs.createWriteStream(out)); } catch { bad('it can\'t be unpacked: it is cut short or damaged'); } } return within(d); });
        if (!r) notes.push('this computer can\'t unpack it, so nobody looked inside'); return done('archive', s.type, s.name + (r ? `, ${told(r)}` : ''), r || {}); }
      if (o.at(0, 8).length < 8) cut(); notes.push('nobody looked inside: only how it begins is known'); return done('archive', s.type, s.name);
    }
    if (WORDS[ext]) { const t = WORDS[ext];
      if (/^(jsonl|ndjson)$/.test(ext)) { if (book?.[2]) { let low = 0; const words = x => typeof x === 'string' && x.trim() !== '', fits = x => x === null || x === undefined || typeof x === 'string';
        // Shamela keeps some pages in the editor's notes alone: their body is empty, and foot holds the text
        const rows = jsonl(f, (v, i) => { if (!Number.isInteger(v?.id) || !fits(v.body) || !fits(v.foot)) bad(`line ${i} is no line of a Shamela book`); if (!words(v.body)) { if (!words(v.foot)) bad(`line ${i} has no text, neither on its page nor in its notes`); low++; } });
        return done('shamela', t, `Shamela book ${book[1]}, ${book[2] === 'page' ? n(rows, 'page') : n(rows, 'heading')}${low ? `, ${low.toLocaleString('en')} of them in the notes alone` : ''}`, { book: +book[1], part: book[2], rows, ...(low && { notes_only: low }) }); } const rows = jsonl(f); return done('json', t, `JSON, ${n(rows, 'line')}`, { rows }); }
      if (/json$/.test(ext)) { if (o.size > LARGE) { for (const _ of text(f)); notes.push('too large to read as one: only its letters were checked'); return done('json', t, 'JSON'); } let v; try { v = JSON.parse([...text(f)].join('').replace(/^\ufeff/, '')); } catch (e) { if (e instanceof Bad) throw e; bad('it can\'t be read as JSON'); } const rows = Array.isArray(v) ? v.length : undefined; return done('json', t, 'JSON' + (rows !== undefined ? `, ${n(rows, 'item')}` : ''), { rows }); }
      if (/^(csv|tsv|tab)$/.test(ext)) { const { rows, columns, odd } = table(f, ext !== 'csv'); if (odd) notes.push(`${n(odd, 'row has', 'rows have')} more or fewer columns than the first`); return done('table', t, `table, ${n(rows, 'row')} of ${n(columns, 'column')}`, { rows, columns }); }
      let rows = 0; for (const s of text(f)) { if (s.includes('\0')) bad('it is no text'); rows += s.split('\n').length - 1; } return done('text', t, `text, ${n(rows || 1, 'line')}`, { rows: rows || 1 }); }
    const e = new Bad(ext ? `nobody here knows files ending in .${ext}` : 'nothing says what kind of file it is'); e.unknown = true; throw e;
  } catch (e) { if (e instanceof RangeError) bad('it is cut short or damaged'); throw e; } finally { o.close(); }
}
