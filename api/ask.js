// api/ask.js — Mecha Oracle (Vercel serverless function, Node 18+)
// Uses the Groq free tier. The key is read from the GROQ_API_KEY environment
// variable set in Vercel — it is never sent to the browser or stored in the repo.

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODELS = [process.env.GROQ_MODEL || 'openai/gpt-oss-120b', 'openai/gpt-oss-20b'];
const UA = { 'User-Agent': 'MazingerGeneration/1.0 (fan tribute site)' };

// best-effort per-instance rate limit: 8 questions / minute / IP
const hits = new Map();
function limited(ip) {
  const now = Date.now();
  const list = (hits.get(ip) || []).filter((t) => now - t < 60_000);
  list.push(now);
  hits.set(ip, list);
  if (hits.size > 5000) hits.clear();
  return list.length > 8;
}

const SYSTEM = (lang) => `You are the "Mecha Oracle" of a fan tribute website about Japanese super robot anime of the 1970s and 1980s
(Mazinger Z, Great Mazinger, UFO Robot Grendizer, Getter Robo, Kotetsu/Steel Jeeg, Gaiking, Magne Robo Gakeen, Starzinger,
UFO Warrior Dai Apolon, Go Nagai and his works, Toei Animation robot shows) and how they were broadcast in Venezuela,
Latin America, Spain, Italy, France and elsewhere (Spanish titles such as "El Vengador", "El Gladiador", "Supermagnetrón",
"El Galáctico" and the "Festival de los Robots" block). You may also cover related toys (Chogokin, Jumbo Machinder, Shogun Warriors),
later remakes and the wider mecha genre.

Rules:
- Answer ONLY about these topics. If the question is unrelated, say kindly in one sentence that you only talk about robots and invite a mecha question.
- Be accurate. Prefer the reference text when it is given. If you are not sure, say so instead of guessing. Never invent episode numbers, dates or names.
- Do not reproduce song lyrics; you may name the song and its performer.
- Keep answers under 170 words, friendly and nostalgic, no markdown tables, no headings.
- Write in ${lang === 'es' ? 'Spanish (Latin American, a warm Venezuelan touch is welcome: "chamo", "comiquita")' : 'English'}.`;

async function wikiContext(question, lang) {
  // Look up the most relevant Wikipedia article and return its intro as reference text.
  const host = lang === 'es' ? 'es.wikipedia.org' : 'en.wikipedia.org';
  try {
    const q = encodeURIComponent(`${question} anime robot`);
    const s = await fetch(`https://${host}/w/api.php?action=query&list=search&srlimit=1&srprop=&format=json&srsearch=${q}`,
      { headers: UA, signal: AbortSignal.timeout(5000) }).then((r) => r.json());
    const title = s?.query?.search?.[0]?.title;
    if (!title) return '';
    const e = await fetch(`https://${host}/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&exchars=1800&redirects=1&format=json&formatversion=2&titles=${encodeURIComponent(title)}`,
      { headers: UA, signal: AbortSignal.timeout(5000) }).then((r) => r.json());
    const text = e?.query?.pages?.[0]?.extract || '';
    return text ? `Wikipedia — ${title}:\n${text.replace(/\s+/g, ' ').trim()}` : '';
  } catch {
    return '';
  }
}

async function callGroq(model, messages) {
  const body = {
    model, messages, max_tokens: 900, temperature: 0.4,
    ...(model.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {}),
  };
  let res = await fetch(GROQ_URL, {
    method: 'POST',
    headers: { authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(25_000),
  });
  if (res.status === 429) {
    // free-tier per-minute limit: wait the few seconds Groq asks for, once
    const wait = parseFloat(res.headers.get('retry-after') || '');
    if (Number.isFinite(wait) && wait <= 10) {
      await new Promise((r) => setTimeout(r, wait * 1000 + 250));
      res = await fetch(GROQ_URL, {
        method: 'POST',
        headers: { authorization: `Bearer ${process.env.GROQ_API_KEY}`, 'content-type': 'application/json' },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(25_000),
      });
    }
  }
  if (!res.ok) {
    console.error(`[ask] ${model} HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
    return { ok: false, status: res.status };
  }
  const json = await res.json();
  const text = json.choices?.[0]?.message?.content?.trim();
  return { ok: !!text, text };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'POST only' });
  }
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const lang = body.lang === 'es' ? 'es' : 'en';
  const question = String(body.question || '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 400);
  if (question.length < 3) return res.status(400).json({ error: lang === 'es' ? 'Escribe una pregunta.' : 'Please type a question.' });

  if (!process.env.GROQ_API_KEY) {
    return res.status(503).json({ error: lang === 'es' ? 'El Oráculo aún no tiene su clave API (GROQ_API_KEY en Vercel).' : 'The Oracle has no API key yet (GROQ_API_KEY in Vercel).' });
  }
  const ip = String(req.headers['x-forwarded-for'] || 'x').split(',')[0].trim();
  if (limited(ip)) {
    return res.status(429).json({ error: lang === 'es' ? 'Demasiadas preguntas seguidas. Espera un minuto, piloto.' : 'Too many questions in a row. Give it a minute, pilot.' });
  }

  // short, sanitized history from the browser
  const history = (Array.isArray(body.history) ? body.history : [])
    .filter((m) => m && (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .slice(-6)
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1200) }));

  const reference = await wikiContext(question, lang);
  const messages = [
    { role: 'system', content: SYSTEM(lang) },
    ...history,
    { role: 'user', content: reference ? `${question}\n\n[Reference text, may help]\n${reference}` : question },
  ];

  for (const model of MODELS) {
    try {
      const r = await callGroq(model, messages);
      if (r.ok) return res.status(200).json({ answer: r.text });
      if (r.status === 401 || r.status === 403) break; // bad key: other models won't help
    } catch (e) {
      console.error(`[ask] ${model} failed:`, e?.message || e);
    }
  }
  return res.status(502).json({ error: lang === 'es' ? 'El Oráculo está recargando energía fotónica. Inténtalo de nuevo en un momento.' : 'The Oracle is recharging its photon energy. Please try again shortly.' });
}
