export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // 1. Handle Newsletter Subscription API
    if (url.pathname === '/api/subscribe' && request.method === 'POST') {
      return handleSubscribe(request, env);
    }

    // 2. Serve static files from ./dist for all other requests
    return env.ASSETS.fetch(request);
  },
};

async function handleSubscribe(request, env) {
  try {
    const { email, agreed, hp, token } = await request.json();

    // 1. Honeypot spam trap check
    if (hp && hp.trim() !== '') {
      return new Response(JSON.stringify({ ok: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 2. Turnstile CAPTCHA verification
    if (!token) {
      return new Response(JSON.stringify({ error: 'Security check missing.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!env.TURNSTILE_SECRET_KEY) {
      return new Response(JSON.stringify({ error: 'Server config error: TURNSTILE_SECRET_KEY missing.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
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
        secret: env.TURNSTILE_SECRET_KEY,
        response: token,
        remoteip: ip,
      }),
    });

    const verifyData = await verifyRes.json();
    if (!verifyData.success) {
      return new Response(JSON.stringify({ error: 'Bot verification failed. Please try again.' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 3. Validate user inputs
    if (!agreed) {
      return new Response(JSON.stringify({ error: 'Please agree to the Privacy Policy.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (!email || !email.includes('@')) {
      return new Response(JSON.stringify({ error: 'Please enter a valid email.' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    // 4. Save subscriber to Cloudflare D1
    if (!env.DB) {
      return new Response(JSON.stringify({ error: 'Server config error: DB binding missing.' }), {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    await env.DB.prepare(
      'INSERT INTO subscribers (email, agreed_privacy) VALUES (?, ?)'
    )
      .bind(email.trim().toLowerCase(), 1)
      .run();

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  } catch (err) {
    if (err.message && err.message.includes('UNIQUE constraint failed')) {
      return new Response(JSON.stringify({ ok: true, alreadySubscribed: true }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    return new Response(
      JSON.stringify({ error: 'Server error: ' + (err.message || 'Unknown error') }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
