/**
 * SMS delivery for OTP codes.
 *
 * Providers:
 *   SMS_PROVIDER=console  (default) — prints the code to the server log.
 *   SMS_PROVIDER=twilio   — needs TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_FROM
 *   SMS_PROVIDER=webhook  — POSTs { to, message } as JSON to SMS_WEBHOOK_URL
 *
 * The console provider means OTP login works end-to-end in development (and on
 * Render, the code appears in the service logs) before you have an SMS account.
 */
const PROVIDER = (process.env.SMS_PROVIDER || 'console').toLowerCase();

export const smsMode = PROVIDER;

export async function sendSms({ to, message }) {
  try {
    if (PROVIDER === 'twilio') {
      const sid = process.env.TWILIO_ACCOUNT_SID;
      const token = process.env.TWILIO_AUTH_TOKEN;
      const from = process.env.TWILIO_FROM;
      if (!sid || !token || !from) {
        throw new Error('Twilio is selected but TWILIO_ACCOUNT_SID / TWILIO_AUTH_TOKEN / TWILIO_FROM are not all set');
      }
      const auth = Buffer.from(`${sid}:${token}`).toString('base64');
      const body = new URLSearchParams({ To: to, From: from, Body: message });
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
        {
          method: 'POST',
          headers: {
            Authorization: `Basic ${auth}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body,
        }
      );
      if (!res.ok) {
        throw new Error(`Twilio responded ${res.status}: ${await res.text()}`);
      }
      return { status: 'sent' };
    }

    if (PROVIDER === 'webhook') {
      const url = process.env.SMS_WEBHOOK_URL;
      if (!url) throw new Error('SMS_PROVIDER=webhook but SMS_WEBHOOK_URL is not set');
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to, message }),
      });
      if (!res.ok) throw new Error(`SMS webhook responded ${res.status}`);
      return { status: 'sent' };
    }

    // console (default)
    console.log(
      `\n──────── [sms:console] ────────\nTo:   ${to}\nText: ${message}\n───────────────────────────────\n`
    );
    return { status: 'logged' };
  } catch (err) {
    console.error('SMS send failed:', err.message);
    return { status: 'failed', error: err.message };
  }
}

/** Normalise an Indian mobile number to +91XXXXXXXXXX form. */
export function normalizePhone(input) {
  if (!input) return null;
  const digits = String(input).replace(/\D/g, '');
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `+91${digits.slice(1)}`;
  if (digits.length >= 8 && digits.length <= 15) return `+${digits}`;
  return null;
}
