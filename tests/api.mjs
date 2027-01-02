// The agent API and MCP server, run directly in Node on the page's files. Checks that they answer as the page does.
import fs from 'node:fs';
import worker, { callerOf } from '../worker/index.js';
import { morph } from './node.mjs'; import { keysOf } from '../page/lookup.js'; import { look as search } from '../page/lib/placed.js';
const root = new URL('../', import.meta.url), read = f => fs.readFileSync(new URL(f, root), 'utf8'), index = JSON.parse(read('page/data/s/index.json')), at = Object.assign(new Map(index.r.map(r => [r[0], r])), { old: index.old });
let bad = 0; const ok = (n, c, x = '') => { if (!c) bad++; console.log(c ? 'ok  ' : 'FAIL', n, x); };
let left = Infinity; const env = { ASSETS: { fetch: async u => { const f = 'page' + decodeURIComponent(new URL(u).pathname); return new Response(f.endsWith('.bin') ? fs.readFileSync(new URL(f, root)) : read(f)); } }, CALLER: { limit: async () => ({ success: left-- > 0 }) }, READER: { limit: async () => ({ success: true }) } };
const call = (p, o) => worker.fetch(new Request('https://x.test' + p, o), env), get = async p => (await call(p)).json(), look = (q, more = '') => get(`/api/lookup?q=${encodeURIComponent(q)}${more}`);

const { cases } = JSON.parse(read('tests/cases.json')); let same = 0;
for (const [w] of cases) {
  const { list: a } = await search(morph, at, w, async f => JSON.parse(read('page/' + f))), r = await look(w, '&chars=50000'), want = [];
  for (const k of a[0] ? keysOf(a[0]) : []) if (at.has(k)) for (const e of JSON.parse(read(`page/data/s/e-${String(at.get(k)[1]).padStart(3, '0')}.json`))) if (e[0] === k) want.push(index.books[e[1]].id + e[2] + e[4] + e[6].join('\n').slice(0, 40));
  const got = r.entries.map(e => e.book.id + e.heading + e.page + e.text.slice(0, 40));
  if (r.readings.map(x => x.word).join() === a.map(x => x.asRoot ? undefined : x.diac).join() && got.join() === want.join()) same++; else console.log('    differs:', w);
}
ok('same readings and entries as the page', same === cases.length, `${same} of ${cases.length}`);
const s = await look('فأسقيناكموه', '&book=lisan&chars=200');
ok('book, volume and page', s.entries.length === 1 && s.entries[0].volume === 14 && s.entries[0].page === 390 && s.entries[0].truncated && s.entries[0].text.length <= 202 && !!s.entries[0].book.edition);
ok('credits in every answer', /Camel Morph/.test(s.credits.analysis.credit) && s.credits.text.credit.length > 20 && !('page' in s.credits.text));
ok('every book names its edition', (await get('/api/books')).books.every(b => b.edition && b.author));
const c1 = await get('/api/check?q=' + encodeURIComponent('كتاب أصتاذ المدرسه ليش ترامب')), [k, o1, m1, l1, t1] = c1.words;
ok('word check', k.verdict === 'word' && o1.write[0] === 'أستاذ' && m1.write[0] === 'المدرسة' && l1.spoken_in.length > 0 && t1.verdict === 'word' && /not proven wrong/.test(c1.note) && /ammiya-licences/.test(c1.spoken_credit), c1.words.map(w => w.what).join(', '));
{ const W = 'انطفاء ترامب قنقرظث أصتاذ تائفة'.split(' '), { words } = await get('/api/check?q=' + encodeURIComponent(W.join(' '))), say = { word: 'right', mistake: 'mistake', unknown: 'not known', spelling: 'not known' }, one = await Promise.all(W.map(w => get('/api/check?spelling=' + encodeURIComponent(w)))); ok('the page, the API and the MCP tool say the same of a word', words.every((x, i) => say[x.verdict] === one[i].answer) && one.map(x => x.answer).join() === 'right,right,not known,not known,not known', words.map(x => x.verdict).join()); ok('one spelling at a time, and Arabic', (await call('/api/check?spelling=hello')).status === 400 && (await call('/api/check?spelling=' + encodeURIComponent('كتاب كتاب'))).status === 400); }
ok('word check refuses', (await call('/api/check?q=hello')).status === 400 && (await call('/api/check?q=' + encodeURIComponent('كلمة '.repeat(6)))).status === 400);
ok('عدلي is the word itself, "my عدل" comes after', (await look('عدلي')).readings[0].base_word === (await look('عدليّ')).readings[0].base_word && (await look('عدلي')).readings[0].type !== (await look('عدلي')).readings[1].type);
ok('a word that no book has says so', (await look('عدلي')).readings[0].in_these_books === false && !('in_these_books' in (await look('كتاب')).readings[0]));
ok('editor notes', (await look('عدل', '&chars=50000')).entries.some(e => e.editor_notes?.length));
{ const m = async w => (await look(w)).perhaps_meant?.[0]; ok('a likely slip is named, and a word of the books is none', await m('التمم') === 'التيمم' && await m('النئي') === 'النأي' && !await m('كتاب') && !await m('اقتسر') && !await m('الأقفال'), [await m('التمم'), await m('النئي'), await m('كتاب'), await m('اقتسر'), await m('الأقفال')].join()); }
ok('root search', (await look('س ق ي')).entries.length >= 13);
ok('another reading', (await look('يدعون', '&reading=0')).entries[0].heading !== (await look('يدعون', '&reading=' + (await look('يدعون')).readings.findIndex(r => r.root === 'ودع'))).entries[0].heading);
for (const [n, p] of [['no q', '/api/lookup'], ['not Arabic', '/api/lookup?q=hello'], ['too long', '/api/lookup?q=' + encodeURIComponent('ا'.repeat(61))], ['unknown book', '/api/lookup?q=%D8%B1%D8%AF&book=nope'], ['bad chars', '/api/lookup?q=%D8%B1%D8%AF&chars=0'], ['bad reading', '/api/lookup?q=%D8%B1%D8%AF&reading=99']]) { const r = await call(p); ok('400 for ' + n, r.status === 400, (await r.json()).error.message.slice(0, 70)); }
ok('404 and 405', (await call('/api/x')).status === 404 && (await call('/api/books', { method: 'DELETE' })).status === 405);

const V = '2026-07-28', P = 'io.modelcontextprotocol/', rpc = async (method, params = {}, { v = V, h = {}, id = 1 } = {}) => {
  const r = await call('/mcp', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...(v && { 'mcp-protocol-version': v }), ...(v === V && { 'mcp-method': method, ...(params.name && { 'mcp-name': params.name }) }), ...h },
    body: JSON.stringify({ jsonrpc: '2.0', ...(id !== null && { id }), method, params: v === V ? { ...params, _meta: { [P + 'protocolVersion']: v, [P + 'clientCapabilities']: {} } } : params }) });
  return { status: r.status, body: r.status === 202 || r.status === 405 ? null : await r.json() }; };
const d = await rpc('server/discover'), tl = await rpc('tools/list'), tc = await rpc('tools/call', { name: 'look_up', arguments: { q: 'استقاموا', book: 'taj' } });
ok('MCP discover and list', d.body.result.supportedVersions[0] === V && tl.body.result.tools.length === 3 && tl.body.result.resultType === 'complete');
ok('MCP look_up', tc.body.result.structuredContent.readings[0].root === 'قوم' && tc.body.result.structuredContent.entries[0].book.id === 'taj' && JSON.parse(tc.body.result.content[0].text).query === 'استقاموا');
{ const of = async q => (await rpc('tools/call', { name: 'look_up', arguments: { q } })).body.result.structuredContent.readings[0], d = await of('درويش'), j = await of('جرندق'), m = await of('عدلي'); ok('a root comes with the books that give it, or without one', d.root === 'درش' && d.root_from.books.join() === 'taj' && (j.roots?.length > 1 && j.roots.every(r => r.books.length) && j.roots.some(r => r.root === 'جرندق' && r.books.includes('lisan'))) && m.root_from.source === 'modern word list', JSON.stringify([d.root_from, j.roots, m.root_from])); }
{ const check = async a => (await rpc('tools/call', { name: 'check_words', arguments: a })).body.result, l = await check({ words: ['انطفاء', 'أصتاذ', 'كاينش'] }), o = await check({ q: 'انطفاء أصتاذ كاينش' }), e = await check({}); ok('MCP check_words, a list or as it was asked before', l.structuredContent.right === 1 && l.structuredContent.not_right[0].nearest[0] === 'أستاذ' && JSON.stringify(o.structuredContent) === JSON.stringify(l.structuredContent) && e.isError === true && /words must be a list/.test(e.content[0].text), e.content[0].text); }
ok('MCP mistakes the model can fix', (await rpc('tools/call', { name: 'look_up', arguments: { q: 'hello' } })).body.result.isError === true);
const e1 = await rpc('nope'), e2 = await rpc('tools/list', {}, { h: { 'mcp-method': 'x' } }), e3 = await rpc('tools/call', { name: 'nope' }), e4 = await rpc('tools/list', {}, { h: { origin: 'null' } });
ok('MCP errors', e1.status === 404 && e1.body.error.code === -32601 && e2.status === 400 && e2.body.error.code === -32020 && e3.body.error.code === -32602 && e4.status === 403);
const i = await rpc('initialize', { protocolVersion: '2025-06-18' }, { v: '' }), n = await rpc('notifications/initialized', {}, { v: '2025-06-18', id: null }), o = await rpc('tools/call', { name: 'look_up', arguments: { q: 'رد' } }, { v: '2025-06-18' });
ok('MCP older clients', i.body.result.protocolVersion === '2025-06-18' && n.status === 202 && o.body.result.structuredContent.entries.length > 0 && !('resultType' in o.body.result) && (await call('/mcp')).status === 405);

left = 0; const no = await call('/api/books'); ok('429 past the limit', no.status === 429 && no.headers.get('retry-after') === '60' && (await no.json()).error.code === 'too_many_requests'); { const own = { headers: { 'sec-fetch-site': 'same-origin' } }, ask = '/api/check?spelling=' + encodeURIComponent('كتاب'), s = async (p, o) => (await call(p, o)).status; ok('the page\'s own word check is not counted with the programs, and nothing else of the page is let through', await s(ask, own) === 200 && await s(ask) === 429 && await s('/api/books', own) === 429 && await s(ask, { headers: { 'sec-fetch-site': 'cross-site' } }) === 429); } left = Infinity;
ok('one caller per IPv6 /64', callerOf('2001:db8:1:2:3:4:5:6') === callerOf('2001:db8:1:2::9') && callerOf('2001:db8::1') === '2001:db8:0:0::/64' && callerOf('192.0.2.7') === '192.0.2.7');
const limit = JSON.parse(read('wrangler.jsonc').replace(/^\s*\/\/.*$/gm, '')).ratelimits[0].simple.limit, page = read('page/main.js'), WORD = { 20: 'عشرين' }[limit];
ok('the limit is stated as set', read('page/llms.txt').includes(`${limit} requests per minute`) && page.includes(`بحد ${WORD} طلبا في الدقيقة`), limit);

console.log(bad ? bad + ' failed' : 'all API checks pass'); process.exit(bad ? 1 : 0);
