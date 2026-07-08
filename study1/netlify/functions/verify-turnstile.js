// Server-side verification for the Cloudflare Turnstile widget on the
// welcome page. Never trust a client-reported "I passed the captcha" —
// the token has to be checked against Cloudflare's siteverify endpoint
// using the secret key, which never reaches the browser.
export async function handler(event) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method not allowed' }) };
  }

  let body;
  try {
    body = JSON.parse(event.body || '{}');
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid JSON body' }) };
  }

  const token = body.token;
  if (!token) {
    return { statusCode: 400, body: JSON.stringify({ error: 'token is required' }) };
  }

  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    return { statusCode: 500, body: JSON.stringify({ error: 'TURNSTILE_SECRET_KEY is not set' }) };
  }

  try {
    const params = new URLSearchParams({ secret, response: token });
    const remoteIp = event.headers?.['x-forwarded-for']?.split(',')[0]?.trim();
    if (remoteIp) params.set('remoteip', remoteIp);

    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: params
    });

    const data = await res.json();

    return {
      statusCode: 200,
      body: JSON.stringify({ success: !!data.success })
    };
  } catch (err) {
    return { statusCode: 500, body: JSON.stringify({ error: err.message }) };
  }
}
