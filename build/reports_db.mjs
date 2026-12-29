// Makes the private database of readers' reports if it is not there, and puts its id in wrangler.jsonc for this publish. Prints how many reports there are, never what they say: the logs are public.
// If the database can't be made or reached, it takes the binding out and says why. The site is then published as usual, and the reports wait in the Worker's small store (worker/reports.js).
import fs from 'node:fs';
const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API: at = 'https://api.cloudflare.com/client/v4' } = process.env, NAME = 'juthoor-reports', file = 'wrangler.jsonc', LINE = /^ *"d1_databases": .*\n/m, wait = ms => new Promise(r => setTimeout(r, ms));
async function ask(path, body) {
  for (let i = 1; ; i++) {
    let r, o; try { r = await fetch(`${at}/accounts/${account}/d1/database${path}`, { method: body ? 'POST' : 'GET', headers: { authorization: 'Bearer ' + token, 'content-type': 'application/json' }, body: body && JSON.stringify(body), signal: AbortSignal.timeout(20e3) }); o = await r.json(); } catch (e) { o = { errors: [{ message: e.message }] }; }
    if (r?.ok && o.success) return o.result;
    const why = o.errors?.map(e => `${e.code ?? ''} ${e.message}`.trim()).join('; ') || 'no answer'; if (r?.status === 401 || r?.status === 403 || i === 4) throw Object.assign(new Error(why), { status: r?.status, doing: body?.name ? 'making the database' : body ? 'writing to the database' : 'looking for the database' }); await wait(i * 3000 * +(process.env.PACE ?? 1));
  }
}
const config = fs.readFileSync(file, 'utf8'); if (!LINE.test(config)) throw new Error('no d1_databases line in ' + file);
try {
  const find = async () => (await ask(`?name=${NAME}&per_page=100`)).find(d => d.name === NAME), db = await find() || await ask('', { name: NAME }), sql = s => ask(`/${db.uuid}/query`, { sql: s });
  await sql(fs.readFileSync(new URL('./reports.sql', import.meta.url), 'utf8').replace(/ *--.*/g, ''));
  const [{ results }] = await sql('SELECT state, count(*) n FROM reports GROUP BY state'); fs.writeFileSync(file, config.replace(/("database_name": "juthoor-reports", "database_id": ")[^"]*/, '$1' + db.uuid));
  console.log(`The database ${NAME} is ready. Reports: ${results.map(r => `${r.n} ${r.state}`).join(', ') || 'none yet'}`);
} catch (e) {
  fs.writeFileSync(file, config.replace(LINE, ''));
  const need = e.status === 401 || e.status === 403 ? ' CLOUDFLARE_API_TOKEN needs one more permission: Account, D1, Edit.' : '';
  console.log(`::warning title=No database for the reports::It failed while ${e.doing || 'preparing'} (HTTP ${e.status ?? 'none'}: ${e.message}).${need} The site is published without it, and the reports wait in the small store.`);
}
