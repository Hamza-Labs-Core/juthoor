// A small MCP server over HTTP. It keeps no state, so it needs no sessions, storage or streams.
// Speaks 2026-07-28 (every request describes itself) and the older versions that open with "initialize".
import { checkWords, MAX_WORDS } from './check.js';
import { lookup, listBooks, lexicon, BadRequest, DEFAULT_CHARS, MAX_CHARS } from './api.js';

const NOW = '2026-07-28', OLD = ['2025-11-25', '2025-06-18', '2025-03-26'], P = 'io.modelcontextprotocol/';
const SERVER = { name: 'juthoor', title: 'Juthoor', version: '1.0.0' };
const HELP = 'Classical Arabic dictionaries by root. Quote entries with their book, volume and page, and keep the credits. ⟦14:391⟧ in a text means that volume 14, page 391 starts there.';
const READ = { readOnlyHint: true, openWorldHint: false };
const TOOLS = [
  { name: 'look_up', title: 'Look up an Arabic word', annotations: READ,
    description: 'Splits an Arabic word into its pieces, finds its root, and quotes what the classical dictionaries say under that root, with volume and page. A word can have several readings; entries are for the one chosen.',
    inputSchema: { type: 'object', required: ['q'], additionalProperties: false, properties: {
      q: { type: 'string', description: 'One Arabic word, with or without vowel marks (استقاموا), or a root with spaces between its letters (س ق ي).' },
      reading: { type: 'integer', minimum: 0, description: 'Which of the readings to open, from 0. Default 0, the most common.' },
      book: { type: 'string', description: 'Only these books: ids from list_books, separated by commas, such as lisan,taj.' },
      chars: { type: 'integer', minimum: 1, maximum: MAX_CHARS, description: `Longest text per entry, in characters. Default ${DEFAULT_CHARS}. Raise it together with book to read one entry in full.` } } } },
  { name: 'check_words', title: 'Check the spelling of Arabic words', annotations: READ,
    description: 'Says of each word whether it is found in the dictionaries, the lexicon or the lists of spoken Arabic, gives the full spelling of a loosely spelled word, and the nearest words when it is not found. It checks words, not sentences, and a word that is not found is not proven wrong.',
    inputSchema: { type: 'object', required: ['q'], additionalProperties: false, properties: { q: { type: 'string', description: `Up to ${MAX_WORDS} Arabic words with spaces between them.` } } } },
  { name: 'list_books', title: 'List the dictionaries', annotations: READ, description: 'The dictionaries, oldest first, with their ids, authors and editions.', inputSchema: { type: 'object', additionalProperties: false } },
];
const decode = v => { const m = v?.match(/^=\?base64\?(.*)\?=$/); if (!m) return v; try { return new TextDecoder().decode(Uint8Array.from(atob(m[1]), c => c.charCodeAt(0))); } catch { return null; } };

export async function mcp(request, env) {
  const send = (body, status = 200) => Response.json(body, { status });
  if (request.method !== 'POST') return new Response(null, { status: 405, headers: { allow: 'POST' } });
  const origin = request.headers.get('origin');     // public and read-only, so any website may call it, but not a malformed or opaque one
  if (origin && !/^https:\/\/[^/]+$|^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) return send({ jsonrpc: '2.0', error: { code: -32600, message: 'This Origin is not allowed.' } }, 403);
  let m; try { m = await request.json(); } catch { return send({ jsonrpc: '2.0', error: { code: -32700, message: 'The body is not JSON.' } }, 400); }
  if (!m || Array.isArray(m) || m.jsonrpc !== '2.0' || typeof m.method !== 'string') return send({ jsonrpc: '2.0', error: { code: -32600, message: 'Send one JSON-RPC 2.0 request.' } }, 400);
  if (m.id === undefined) return new Response(null, { status: 202 });

  const h = n => request.headers.get(n), meta = m.params?._meta ?? {}, asked = meta[P + 'protocolVersion'], modern = asked !== undefined || h('mcp-protocol-version') === NOW;
  const fail = (code, message, status = 400, data) => send({ jsonrpc: '2.0', id: m.id, error: { code, message, ...(data && { data }) } }, status);
  const done = (result, cache) => send({ jsonrpc: '2.0', id: m.id, result: modern ? { resultType: 'complete', ...result, ...(cache && { ttlMs: 3_600_000, cacheScope: 'public' }), _meta: { [P + 'serverInfo']: SERVER } } : result });
  if (modern) {
    if (asked === undefined || !meta[P + 'clientCapabilities']) return fail(-32602, `params._meta needs ${P}protocolVersion and ${P}clientCapabilities.`);
    if (h('mcp-protocol-version') !== asked) return fail(-32020, 'Header mismatch: MCP-Protocol-Version is missing or differs from the body.');
    if (asked !== NOW) return fail(-32022, `Unsupported protocol version: ${asked}`, 400, { supported: [NOW, ...OLD], requested: asked });
    if (h('mcp-method') !== m.method) return fail(-32020, 'Header mismatch: Mcp-Method is missing or differs from the body.');
    if (m.method === 'tools/call' && decode(h('mcp-name')) !== m.params.name) return fail(-32020, 'Header mismatch: Mcp-Name is missing or differs from the body.');
  }
  switch (m.method) {
    case 'server/discover': return done({ supportedVersions: [NOW, ...OLD], capabilities: { tools: {} }, instructions: HELP }, true);
    case 'initialize': return done({ protocolVersion: OLD.includes(m.params?.protocolVersion) ? m.params.protocolVersion : OLD[0], capabilities: { tools: {} }, serverInfo: SERVER, instructions: HELP });
    case 'ping': return done({});
    case 'tools/list': return done({ tools: TOOLS }, true);
    case 'tools/call': {
      const { name, arguments: args = {} } = m.params ?? {};
      if (!TOOLS.some(t => t.name === name)) return fail(-32602, `Unknown tool: ${name}`, modern ? 400 : 200);
      try {
        const r = name === 'list_books' ? listBooks() : name === 'check_words' ? (lexicon(env), await checkWords(args?.q)) : await lookup(env, args ?? {});
        return done({ content: [{ type: 'text', text: JSON.stringify(r) }], structuredContent: r });
      } catch (e) { if (!(e instanceof BadRequest)) throw e; return done({ content: [{ type: 'text', text: e.message }], isError: true }); }
    }
    default: return fail(-32601, 'Method not found', modern ? 404 : 200);
  }
}
