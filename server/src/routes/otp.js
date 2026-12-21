import { Router } from 'express';
import crypto from 'node:crypto';
import { query } from '../db.js';
import { signToken, asyncHandler } from '../utils.js';
import { sendSms, normalizePhone, smsMode } from '../sms.js';

const router = Router();

const OTP_TTL_MINUTES = Number(process.env.OTP_TTL_MINUTES) || 5;
const MAX_PER_WINDOW = Number(process.env.OTP_MAX_PER_WINDOW) || 5;
const MAX_ATTEMPTS = Number(process.env.OTP_MAX_ATTEMPTS) || 5;
const DEBUG = String(process.env.OTP_DEBUG) === 'true';

const hashCode = (phone, code) =>
  crypto.createHash('sha256').update(`${phone}:${code}`).digest('hex');

const publicUser = (u) => {
  if (!u) return null;
  const { password_hash, ...rest } = u;
  return rest;
};

/** POST /api/auth/otp/request  { phone } */
router.post(
  '/request',
  asyncHandler(async (req, res) => {
    const phone = normalizePhone(req.body?.phone);
    if (!phone) {
      return res
        .status(400)
        .json({ error: 'Enter a valid mobile number (10 digits, or with country code)' });
    }

    // Simple rate limit: no more than N codes per phone in the last 10 minutes.
    const recent = await query(
      `SELECT COUNT(*)::int AS n FROM otp_codes
       WHERE phone = $1 AND created_at > now() - interval '10 minutes'`,
      [phone]
    );
    if (recent.rows[0].n >= MAX_PER_WINDOW) {
      return res
        .status(429)
        .json({ error: 'Too many codes requested for this number. Please try again later.' });
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));

    // Retire any outstanding codes for this phone, then issue a fresh one.
    await query(
      `UPDATE otp_codes SET consumed_at = now()
       WHERE phone = $1 AND consumed_at IS NULL`,
      [phone]
    );
    await query(
      `INSERT INTO otp_codes (phone, code_hash, expires_at)
       VALUES ($1, $2, now() + ($3 || ' minutes')::interval)`,
      [phone, hashCode(phone, code), String(OTP_TTL_MINUTES)]
    );

    const sms = await sendSms({
      to: phone,
      message: `Your TaxDesk verification code is ${code}. It expires in ${OTP_TTL_MINUTES} minutes. Do not share it with anyone.`,
    });

    return res.json({
      ok: true,
      phone,
      expires_in_minutes: OTP_TTL_MINUTES,
      sms_status: sms.status,
      // Only when OTP_DEBUG=true (development). Never enable in production.
      ...(DEBUG ? { debug_code: code } : {}),
      ...(smsMode === 'console' ? { note: 'SMS provider not configured — the code is printed in the server logs.' } : {}),
    });
  })
);

/** POST /api/auth/otp/verify  { phone, code, name? } */
router.post(
  '/verify',
  asyncHandler(async (req, res) => {
    const phone = normalizePhone(req.body?.phone);
    const code = String(req.body?.code || '').trim();
    if (!phone) return res.status(400).json({ error: 'Enter a valid mobile number' });
    if (!/^\d{6}$/.test(code)) {
      return res.status(400).json({ error: 'Enter the 6-digit code' });
    }

    const { rows } = await query(
      `SELECT * FROM otp_codes
       WHERE phone = $1 AND consumed_at IS NULL AND expires_at > now()
       ORDER BY id DESC LIMIT 1`,
      [phone]
    );
    const record = rows[0];
    if (!record) {
      return res.status(400).json({ error: 'That code is invalid or has expired. Request a new one.' });
    }
    if (record.attempts >= MAX_ATTEMPTS) {
      await query('UPDATE otp_codes SET consumed_at = now() WHERE id = $1', [record.id]);
      return res.status(400).json({ error: 'Too many incorrect attempts. Request a new code.' });
    }

    if (record.code_hash !== hashCode(phone, code)) {
      await query('UPDATE otp_codes SET attempts = attempts + 1 WHERE id = $1', [record.id]);
      return res.status(400).json({ error: 'Incorrect code. Please try again.' });
    }

    await query('UPDATE otp_codes SET consumed_at = now() WHERE id = $1', [record.id]);

    // Find the account by phone, or create a phone-only account.
    let userRow = (
      await query('SELECT * FROM users WHERE phone = $1 ORDER BY id LIMIT 1', [phone])
    ).rows[0];

    if (!userRow) {
      const name = (req.body?.name || '').trim() || `Client ${phone.slice(-4)}`;
      userRow = (
        await query(
          `INSERT INTO users (name, phone, phone_verified)
           VALUES ($1, $2, true) RETURNING *`,
          [name, phone]
        )
      ).rows[0];
    } else if (!userRow.phone_verified) {
      await query('UPDATE users SET phone_verified = true WHERE id = $1', [userRow.id]);
      userRow.phone_verified = true;
    }

    return res.json({ token: signToken(userRow), user: publicUser(userRow) });
  })
);

export default router;
