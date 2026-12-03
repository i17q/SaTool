// One place that sends email through Brevo. It is on only when BREVO_API_KEY and MAIL_FROM exist.
export function makeMailer(env = process.env, fetchImpl = globalThis.fetch) {
  const on = Boolean(env.BREVO_API_KEY && env.MAIL_FROM);
  async function send({ to, subject, html }) {
    if (!on) return false;
    try {
      const r = await fetchImpl('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        headers: { 'api-key': env.BREVO_API_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ sender: { email: env.MAIL_FROM, name: 'SaTool' }, to: [{ email: to }], subject, htmlContent: html }),
      });
      if (!r.ok) { console.error('brevo send failed', r.status); return false; }
      return true;
    } catch (e) { console.error('brevo send error', e.message); return false; }
  }
  return { on, send };
}

// throwaway-inbox domains: an address there proves nothing
export const DISPOSABLE = new Set(['mailinator.com', 'yopmail.com', 'guerrillamail.com', 'guerrillamail.net', '10minutemail.com', 'tempmail.com', 'temp-mail.org', 'throwawaymail.com', 'trashmail.com', 'sharklasers.com', 'getnada.com', 'maildrop.cc', 'dispostable.com', 'fakeinbox.com', 'mintemail.com', 'tempail.com']);
