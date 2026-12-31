// One question to Cloudflare's API, for the scripts in this folder. It never prints a key, an id or an answer: the logs are public.
const { CLOUDFLARE_API_TOKEN: token, CLOUDFLARE_ACCOUNT_ID: account, CLOUDFLARE_API: at = 'https://api.cloudflare.com/client/v4' } = process.env;
// A connection that was left open and has gone in the meantime is not a failure: the question is put once more
export async function ask(path, { method = 'GET', body, raw, type } = {}, again = true) {
  let r, o; try {
    r = await fetch(`${at}/accounts/${account}${path}`, { method, headers: { authorization: 'Bearer ' + token, ...(body && { 'content-type': type || 'application/json' }) }, body: body && !type ? JSON.stringify(body) : body, signal: AbortSignal.timeout(120e3) });
    if (raw && r.ok) return { ok: true, status: r.status, raw: r }; o = await r.json();
  } catch (e) { if (again && /SOCKET|ECONNRESET|EPIPE/.test(e.cause?.code)) return ask(path, { method, body, raw, type }, false); o = { errors: [{ message: e.name }] }; }
  return { ok: !!(r?.ok && o.success !== false), status: r?.status ?? 0, result: o.result, info: o.result_info, why: (o.errors || []).map(e => `${e.code ?? ''} ${e.message}`.trim()).join('; ') };
}
