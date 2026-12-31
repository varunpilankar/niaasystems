const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const MAX_BODY = 32768;
const EMAIL_RE = /^\S+@\S+\.\S+$/;

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    const handler = { '/api/subscribe': handleSubscribe, '/api/contact': handleContact }[pathname];
    if (!handler) return env.ASSETS.fetch(request);
    if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);
    try {
      return await handler(request, env);
    } catch (err) {
      console.error(pathname, err && err.message);
      return json({ error: 'Something went wrong. Please try again.' }, 500);
    }
  },
};

function json(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

async function readBody(request) {
  if (!(request.headers.get('Content-Type') || '').startsWith('application/json')) return null;
  const raw = await request.text();
  if (raw.length > MAX_BODY) return null;
  try {
    const body = JSON.parse(raw);
    return body && typeof body === 'object' ? body : null;
  } catch {
    return null;
  }
}

// Returns the trimmed string, or null if missing, not a string, or too long.
function text(value, max) {
  if (typeof value !== 'string') return null;
  const v = value.trim();
  return v && v.length <= max ? v : null;
}

function email(value) {
  const v = text(value, 254);
  return v && EMAIL_RE.test(v) ? v.toLowerCase() : null;
}

// Entries starting with "." match any subdomain.
function hostAllowed(hostname, list) {
  return list.split(',').some((entry) => {
    const e = entry.trim();
    return e && (e.startsWith('.') ? String(hostname).endsWith(e) : hostname === e);
  });
}

async function verifyTurnstile(token, action, request, env) {
  if (!env.TURNSTILE_SECRET_KEY || !env.TURNSTILE_HOSTNAMES) {
    console.error('Turnstile is not configured');
    return json({ error: 'Something went wrong. Please try again.' }, 500);
  }
  if (!text(token, 2048)) return json({ error: 'Security check missing.' }, 400);

  const payload = { secret: env.TURNSTILE_SECRET_KEY, response: token };
  const ip = request.headers.get('CF-Connecting-IP');
  if (ip) payload.remoteip = ip;

  const res = await fetch(SITEVERIFY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error('Siteverify HTTP ' + res.status);
  const data = await res.json();

  if (data.success !== true || data.action !== action || !hostAllowed(data.hostname, env.TURNSTILE_HOSTNAMES)) {
    return json({ error: 'Bot verification failed. Please try again.' }, 403);
  }
  return null;
}

async function handleSubscribe(request, env) {
  const body = await readBody(request);
  if (!body) return json({ error: 'Invalid request.' }, 400);
  if (body.hp) return json({ ok: true }); // honeypot

  const failed = await verifyTurnstile(body.token, 'newsletter', request, env);
  if (failed) return failed;

  if (body.agreed !== true) return json({ error: 'Please agree to the Privacy Policy.' }, 400);
  const address = email(body.email);
  if (!address) return json({ error: 'Please enter a valid email.' }, 400);

  try {
    await env.DB.prepare('INSERT INTO subscribers (email, agreed_privacy) VALUES (?, ?)')
      .bind(address, 1)
      .run();
  } catch (err) {
    if (String(err.message).includes('UNIQUE constraint failed')) {
      return json({ ok: true, alreadySubscribed: true });
    }
    throw err;
  }
  return json({ ok: true });
}

async function handleContact(request, env) {
  const body = await readBody(request);
  if (!body) return json({ error: 'Invalid request.' }, 400);
  if (body.hp) return json({ ok: true }); // honeypot

  const { source } = body;
  if (source !== 'contact' && source !== 'partners') return json({ error: 'Invalid request.' }, 400);

  const failed = await verifyTurnstile(body.token, source, request, env);
  if (failed) return failed;

  if (body.agreed !== true) return json({ error: 'Please agree to the Privacy Policy.' }, 400);
  const name = text(body.name, 100);
  const company = text(body.company, 150);
  const type = text(body.type, 80);
  const message = text(body.message, 5000);
  if (!name || !company || !type || !message) {
    return json({ error: 'Please complete all required fields.' }, 400);
  }
  const address = email(body.email);
  if (!address) return json({ error: 'Please enter a valid email.' }, 400);
  const pageUrl = text(body.page_url, 200) || '/' + source;

  await env.CONTACT_DB.prepare(
    'INSERT INTO contact_submissions (source, page_url, name, email, company, inquiry_type, message, agreed_privacy) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
  )
    .bind(source, pageUrl, name, address, company, type, message, 1)
    .run();
  return json({ ok: true });
}
