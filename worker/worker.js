// Health Tracker mailbox Worker (Cloudflare).
// Bindings: KV namespace bound as HT.  Secret: TOKEN.
// The Shortcut (or Health Auto Export) POSTs Health data to /in; the app collects it with GET /in and deletes it with /ack.
// The app POSTs things to write into Apple Health to /out; the Shortcut collects them with GET /out (deleted on read).
// Items expire after 14 days, so Cloudflare never keeps an archive of your health data.

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Authorization,Content-Type',
};
const TTL = 60 * 60 * 24 * 14;
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', ...CORS } });
const id = (p) => `${p}:${Date.now()}:${Math.random().toString(36).slice(2, 8)}`;

async function list(env, prefix) {
  const out = [];
  let cursor;
  do {
    const r = await env.HT.list({ prefix, cursor, limit: 100 });
    for (const k of r.keys) out.push({ key: k.name, body: await env.HT.get(k.name) });
    cursor = r.list_complete ? undefined : r.cursor;
  } while (cursor && out.length < 300);
  return out;
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    const auth = req.headers.get('Authorization') || '';
    const url = new URL(req.url);
    const token = auth.replace(/^Bearer\s+/i, '') || url.searchParams.get('token') || '';
    if (!env.TOKEN || token !== env.TOKEN) return json({ error: 'unauthorized' }, 401);
    const path = url.pathname.replace(/\/+$/, '') || '/';

    if (path === '/in' && req.method === 'POST') {
      const body = await req.text();
      if (body.length > 2_000_000) return json({ error: 'too large' }, 413);
      await env.HT.put(id('in'), body, { expirationTtl: TTL });
      return json({ ok: true });
    }
    if (path === '/in' && req.method === 'GET') return json({ items: await list(env, 'in:') });
    if (path === '/ack' && req.method === 'POST') {
      const { keys = [] } = await req.json();
      await Promise.all(keys.filter((k) => k.startsWith('in:')).map((k) => env.HT.delete(k)));
      return json({ ok: true, deleted: keys.length });
    }
    if (path === '/out' && req.method === 'POST') {
      const { items = [] } = await req.json();
      for (const it of items) await env.HT.put(id('out'), JSON.stringify(it), { expirationTtl: TTL });
      return json({ ok: true, queued: items.length });
    }
    if (path === '/out' && req.method === 'GET') {
      const raw = await list(env, 'out:');
      await Promise.all(raw.map((r) => env.HT.delete(r.key)));
      const items = raw.map((r) => { try { return JSON.parse(r.body); } catch { return null; } }).filter(Boolean);
      return json({ items, count: items.length });
    }
    if (path === '/' ) return json({ ok: true, app: 'health-tracker' });
    return json({ error: 'not found' }, 404);
  },
};
