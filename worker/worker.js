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

// Craving nudges: Web Push with no payload. The VAPID key pair is created on first use and kept in KV.
// Needs a Cron Trigger of */15 * * * * on this Worker.
const b64u = (buf) => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function vapid(env) {
  let v = await env.HT.get('vapid', { type: 'json' });
  if (!v) {
    const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    v = { priv: await crypto.subtle.exportKey('jwk', kp.privateKey), pub: b64u(await crypto.subtle.exportKey('raw', kp.publicKey)) };
    await env.HT.put('vapid', JSON.stringify(v));
  }
  return v;
}
async function sendPush(env, sub) {
  const v = await vapid(env);
  const enc = (o) => b64u(new TextEncoder().encode(JSON.stringify(o)));
  const unsigned = enc({ typ: 'JWT', alg: 'ES256' }) + '.' + enc({ aud: new URL(sub.endpoint).origin, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://sahilgp6.github.io' });
  const key = await crypto.subtle.importKey('jwk', v.priv, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = b64u(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(unsigned)));
  return fetch(sub.endpoint, { method: 'POST', headers: { TTL: '1800', Urgency: 'high', Authorization: `vapid t=${unsigned}.${sig}, k=${v.pub}`, 'Content-Length': '0' } });
}
async function nudge(env) {
  const p = await env.HT.get('push', { type: 'json' });
  if (!p || !p.sub || !p.mins || !p.mins.length) return;
  const d = new Date(), m = d.getUTCHours() * 60 + d.getUTCMinutes();
  if (!p.mins.some((t) => (m - t + 1440) % 1440 < 15)) return;
  const r = await sendPush(env, p.sub);
  if (r.status === 404 || r.status === 410) await env.HT.delete('push');
}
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
    if (path === '/push/key') return json({ key: (await vapid(env)).pub });
    if (path === '/push/sub' && req.method === 'POST') {
      const b = await req.json();
      if (!b.sub) await env.HT.delete('push'); else await env.HT.put('push', JSON.stringify({ sub: b.sub, mins: (b.mins || []).slice(0, 6) }));
      return json({ ok: true });
    }
    if (path === '/push/test' && req.method === 'POST') {
      const p = await env.HT.get('push', { type: 'json' });
      if (!p || !p.sub) return json({ error: 'no subscription' }, 400);
      const r = await sendPush(env, p.sub);
      return json({ ok: r.ok, status: r.status }, r.ok ? 200 : 502);
    }
    if (path === '/' ) return json({ ok: true, app: 'health-tracker' });
    return json({ error: 'not found' }, 404);
  },
  async scheduled(event, env, ctx) {
    ctx.waitUntil(nudge(env));
  },
};
