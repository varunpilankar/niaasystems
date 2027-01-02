export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // 1. Handle Newsletter Subscription API
    if (url.pathname === '/api/subscribe' && request.method === 'POST') {
      return handleSubscribe(request, env);
    }

    // 2. Handle Contact & Partnership Form API
    if (url.pathname === '/api/contact' && request.method === 'POST') {
      return handleContact(request, env);
    }

    // 3. Serve Markdown overview when AI agents negotiate Accept: text/markdown
    const accept = request.headers.get('Accept') || '';
    if (request.method === 'GET' && accept.includes('text/markdown') && !accept.includes('text/html')) {
      const mdRes = await env.ASSETS.fetch(new Request(new URL('/llms.txt', url.origin)));
      if (mdRes.ok) {
        return new Response(await mdRes.text(), {
          status: 200,
          headers: {
            'Content-Type': 'text/markdown; charset=utf-8',
            'Vary': 'Accept',
            'Cache-Control': 'public, max-age=3600',
          },
        });
      }
    }

    // 4. Serve static files from ./dist for all other requests
    return env.ASSETS.fetch(request);
  },
};

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

async function verifyTurnstile(token, request, env) {
  if (!token) {
    return { ok: false, status: 400, error: 'Security check missing.' };
  }

  const isLocal = ['localhost', '127.0.0.1'].includes(new URL(request.url).hostname);
  const secretKey = env.TURNSTILE_SECRET_KEY || (isLocal ? '1x0000000000000000000000000000000AA' : '');
  if (!secretKey) {
    return { ok: false, status: 500, error: 'Server config error: TURNSTILE_SECRET_KEY missing.' };
  }

  const TURNSTILE_VERIFY_URL = [
    'https://challenges',
    'cloudflare',
    'com/turnstile/v0/siteverify',
  ].join('.');

  const ip = request.headers.get('CF-Connecting-IP');
  const verifyRes = await fetch(TURNSTILE_VERIFY_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      secret: secretKey,
      response: token,
      remoteip: ip,
    }),
  });

  const verifyData = await verifyRes.json();
  if (!verifyData.success) {
    return { ok: false, status: 403, error: 'Bot verification failed. Please try again.' };
  }

  return { ok: true };
}

async function handleSubscribe(request, env) {
  try {
    const { email, agreed, hp, token } = await request.json();

    // 1. Honeypot spam trap check
    if (hp && hp.trim() !== '') {
      return jsonResponse({ ok: true }, 200);
    }

    // 2. Turnstile CAPTCHA verification
    const check = await verifyTurnstile(token, request, env);
    if (!check.ok) {
      return jsonResponse({ error: check.error }, check.status);
    }

    // 3. Validate user inputs
    if (!agreed) {
      return jsonResponse({ error: 'Please agree to the Privacy Policy.' }, 400);
    }

    if (!email || !email.includes('@')) {
      return jsonResponse({ error: 'Please enter a valid email.' }, 400);
    }

    // 4. Save subscriber to Cloudflare D1
    if (!env.DB) {
      return jsonResponse({ error: 'Server config error: DB binding missing.' }, 500);
    }

    await env.DB.prepare(
      'INSERT INTO subscribers (email, agreed_privacy) VALUES (?, ?)'
    )
      .bind(email.trim().toLowerCase(), 1)
      .run();

    return jsonResponse({ ok: true }, 200);

  } catch (err) {
    if (err.message && err.message.includes('UNIQUE constraint failed')) {
      return jsonResponse({ ok: true, alreadySubscribed: true }, 200);
    }

    return jsonResponse({ error: 'Server error: ' + (err.message || 'Unknown error') }, 500);
  }
}

async function handleContact(request, env) {
  try {
    const { source, page_url, name, email, company, type, message, agreed, hp, token } = await request.json();

    // 1. Honeypot spam trap check
    if (hp && hp.trim() !== '') {
      return jsonResponse({ ok: true }, 200);
    }

    // 2. Turnstile CAPTCHA verification
    const check = await verifyTurnstile(token, request, env);
    if (!check.ok) {
      return jsonResponse({ error: check.error }, check.status);
    }

    // 3. Validate user inputs
    if (!agreed) {
      return jsonResponse({ error: 'Please agree to the Privacy Policy.' }, 400);
    }

    if (!name || !name.trim() || !company || !company.trim() || !type || !type.trim() || !message || !message.trim()) {
      return jsonResponse({ error: 'Please complete all required fields.' }, 400);
    }

    if (!email || !email.includes('@')) {
      return jsonResponse({ error: 'Please enter a valid email.' }, 400);
    }

    // 4. Save submission to Cloudflare D1 (uses CONTACT_DB if bound, otherwise DB)
    const targetDb = env.CONTACT_DB || env.DB;
    if (!targetDb) {
      return jsonResponse({ error: 'Server config error: D1 binding missing.' }, 500);
    }

    const normalizedSource = source === 'partners' ? 'partners' : 'contact';
    const cleanPageUrl = typeof page_url === 'string' ? page_url.trim().slice(0, 200) : '/' + normalizedSource;

    await targetDb.prepare(
      'INSERT INTO contact_submissions (source, page_url, name, email, company, inquiry_type, message, agreed_privacy) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
      .bind(
        normalizedSource,
        cleanPageUrl,
        name.trim(),
        email.trim().toLowerCase(),
        company.trim(),
        type.trim(),
        message.trim(),
        1
      )
      .run();

    return jsonResponse({ ok: true }, 200);

  } catch (err) {
    return jsonResponse({ error: 'Server error: ' + (err.message || 'Unknown error') }, 500);
  }
}
