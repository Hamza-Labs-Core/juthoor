// May the site's Cloudflare key use R2 and D1, and is there room? It only looks, makes nothing, and prints yes or no with Cloudflare's own reason: no names, no ids and no amounts.
import { ask } from './ask.mjs';
const say = (name, a, more = '') => console.log(`${name}: ${a.ok ? 'yes' : 'no'} (HTTP ${a.status}${a.why ? `: ${a.why}` : ''})${more}`);
const all = async (path, of) => { const l = []; for (let page = 1; page < 20; page++) { const a = await ask(`${path}${path.includes('?') ? '&' : '?'}page=${page}&per_page=100`); if (!a.ok) return { a, l }; const x = of(a.result) || []; l.push(...x); if (x.length < 100) return { a, l }; } return { a: { ok: true, status: 200 }, l }; };
const dbs = await all('/d1/database', r => r), GB = 2 ** 30; say('D1', dbs.a);
const sizes = await Promise.all(dbs.l.map(d => ask(`/d1/database/${d.uuid}`))), d1 = sizes.reduce((n, a) => n + (a.result?.file_size || 0), 0);
console.log(`D1: sizes read for all: ${sizes.every(a => a.result?.file_size >= 0) ? 'yes' : 'no'}; room for 1 GB more within 5 GB: ${d1 < 4 * GB ? 'yes' : 'no'}; more than 10 databases already: ${dbs.l.length > 10 ? 'yes' : 'no'}; one of them over 500 MB: ${sizes.some(a => a.result?.file_size > 5e8) ? 'yes' : 'no'}`);
const bs = await ask('/r2/buckets?per_page=1000'); say('R2', bs);
const use = await Promise.all((bs.result?.buckets || []).map(b => ask(`/r2/buckets/${b.name}/usage`))), r2 = use.reduce((n, a) => n + +(a.result?.payloadSize || 0) + +(a.result?.metadataSize || 0), 0);
console.log(`R2: sizes read for all: ${use.every(a => a.ok) ? 'yes' : 'no'}; more than 5 GB of 10 GB free: ${r2 < 5 * GB ? 'yes' : 'no'}; already over 10 GB: ${r2 > 10 * GB ? 'yes' : 'no'}`);
const s = await ask('/workers/account-settings'); say('Workers settings', s, ` plan ${s.result?.default_usage_model ?? 'not said'}`);
const p = await ask('/subscriptions'); say('Plan', p, p.ok ? ` Workers paid: ${(p.result || []).some(x => /workers/i.test(x.rate_plan?.id + x.rate_plan?.public_name) && x.price > 0) ? 'yes' : 'no'}` : '');
if (process.argv.includes('--room') && !(d1 < 4 * GB && sizes.every(a => a.result?.file_size >= 0))) { console.log('There is not enough room for it within what the plan includes. Nothing was loaded.'); process.exitCode = 1; }
