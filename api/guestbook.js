// api/guestbook.js — virtual visitors' book (Vercel serverless function, Node 18+)
// Storage: Upstash Redis (free tier), added from Vercel > Storage. Vercel injects the
// connection variables automatically; both naming schemes are supported:
//   KV_REST_API_URL / KV_REST_API_TOKEN   or   UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN

const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const KEY = 'guestbook:entries';
const MAX_KEEP = 1000;

async function redis(...command) {
  const r = await fetch(URL_, {
    method: 'POST',
    headers: { authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify(command),
    signal: AbortSignal.timeout(8000),
  });
  if (!r.ok) throw new Error(`redis ${r.status}`);
  return (await r.json()).result;
}

const clean = (v, max) => String(v || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);

export default async function handler(req, res) {
  const configured = !!(URL_ && TOKEN);

  if (req.method === 'GET') {
    if (!configured) return res.status(200).json({ configured: false, entries: [] });
    try {
      const raw = (await redis('LRANGE', KEY, 0, 99)) || [];
      const entries = raw.map((s) => { try { return JSON.parse(s); } catch { return null; } }).filter(Boolean);
      const total = await redis('LLEN', KEY);
      res.setHeader('Cache-Control', 'public, s-maxage=20, stale-while-revalidate=60');
      return res.status(200).json({ configured: true, total, entries });
    } catch (e) {
      console.error('[guestbook] read failed', e);
      return res.status(502).json({ error: 'storage unavailable', entries: [] });
    }
  }

  if (req.method === 'POST') {
    if (!configured) return res.status(503).json({ error: 'not-configured' });
    const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    if (b.website) return res.status(200).json({ ok: true }); // honeypot: bots fill hidden fields

    const entry = {
      name: clean(b.name, 40),
      country: clean(b.country, 40),
      robot: clean(b.robot, 40),
      message: clean(b.message, 500),
      lang: b.lang === 'es' ? 'es' : 'en',
      date: new Date().toISOString(),
    };
    if (entry.name.length < 2 || entry.message.length < 3) return res.status(400).json({ error: 'missing' });
    if (/(https?:\/\/|www\.|\.com\b|\.ru\b)/i.test(entry.message + entry.name)) return res.status(400).json({ error: 'links' });

    try {
      // 1 signature per minute per IP
      const ip = String(req.headers['x-forwarded-for'] || 'x').split(',')[0].trim();
      const ok = await redis('SET', `guestbook:rl:${ip}`, '1', 'NX', 'EX', 60);
      if (ok !== 'OK') return res.status(429).json({ error: 'slow-down' });
      await redis('LPUSH', KEY, JSON.stringify(entry));
      await redis('LTRIM', KEY, 0, MAX_KEEP - 1);
      return res.status(200).json({ ok: true, entry });
    } catch (e) {
      console.error('[guestbook] write failed', e);
      return res.status(502).json({ error: 'storage unavailable' });
    }
  }

  res.setHeader('Allow', 'GET, POST');
  return res.status(405).json({ error: 'method' });
}
