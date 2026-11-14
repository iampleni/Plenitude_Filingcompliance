import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { query, withTransaction } from '../db.js';
import crypto from 'node:crypto';
import { sendMail,sendPasswordResetEmail } from '../mailer.js';
import { signToken, asyncHandler, authRequired } from '../utils.js';

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Registration OTP controls are intentionally per-process. For multi-instance
// production deployments, move these counters to Redis or a database-backed limiter.
const registrationRequests = new Map();
const registrationVerifyAttempts = new Map();
function registrationRateLimit(map, windowMs, max, keyFn, message) {
  return (req, res, next) => {
    const key = keyFn(req);
    const now = Date.now();
    const entry = map.get(key) || { count: 0, start: now };
    if (now - entry.start >= windowMs) { entry.count = 0; entry.start = now; }
    entry.count += 1;
    map.set(key, entry);
    if (entry.count > max) return res.status(429).json({ error: message });
    return next();
  };
}
const limitRegistrationRequest = registrationRateLimit(
  registrationRequests, 60_000, 1,
  (req) => `${req.ip}:${String(req.body?.email || '').toLowerCase().trim()}`,
  'Please wait 60 seconds before requesting another OTP.'
);
const limitRegistrationVerify = registrationRateLimit(
  registrationVerifyAttempts, 10 * 60_000, 10,
  (req) => `${req.ip}:${String(req.body?.email || '').toLowerCase().trim()}`,
  'Too many verification attempts. Please try again later.'
);

/** POST /api/auth/register — validate details and email a registration OTP. */
router.post('/register', limitRegistrationRequest, asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body || {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'Name, email and password are required.' });
  }
  const normalized = String(email).toLowerCase().trim();
  if (!EMAIL_RE.test(normalized) || normalized.length > 254) {
    return res.status(400).json({ error: 'Please enter a valid email address.' });
  }
  if (String(name).trim().length < 2 || String(name).trim().length > 120) {
    return res.status(400).json({ error: 'Name must be between 2 and 120 characters.' });
  }
  if (String(password).length < 8 || String(password).length > 128) {
    return res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });
  }
  const existing = await query('SELECT id FROM users WHERE email = $1', [normalized]);
  if (existing.rowCount) return res.status(409).json({ error: 'An account with this email already exists. Please log in.' });

  const otp = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  const otpHash = crypto.createHash('sha256').update(`${normalized}:${otp}`).digest('hex');
  const passwordHash = await bcrypt.hash(String(password), 12);
  await query(
    `INSERT INTO pending_registrations (name, email, phone, password_hash, otp_hash, expires_at, attempts)
     VALUES ($1, $2, $3, $4, $5, NOW() + INTERVAL '10 minutes', 0)
     ON CONFLICT (email) DO UPDATE SET
       name = EXCLUDED.name, phone = EXCLUDED.phone,
       password_hash = EXCLUDED.password_hash, otp_hash = EXCLUDED.otp_hash,
       expires_at = EXCLUDED.expires_at, attempts = 0, created_at = NOW()`,
    [String(name).trim(), normalized, phone ? String(phone).trim().slice(0, 30) : null, passwordHash, otpHash]
  );

  const safeName = String(name).trim().replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const mail = await sendMail({
    to: normalized,
    subject: 'Verify your email – Plenitude Filingcompliance',
    text: `Hello ${String(name).trim()},\n\nYour email verification code is ${otp}. It expires in 10 minutes. If you did not start this registration, you can ignore this email.\n\nPlenitude Filingcompliance`,
    html: `<p>Hello ${safeName},</p><p>Your email verification code is:</p><p style="font-size:28px;font-weight:bold;letter-spacing:6px">${otp}</p><p>This code expires in <strong>10 minutes</strong>. Do not share it with anyone.</p><p>If you did not start this registration, you can ignore this email.</p><p>Plenitude Filingcompliance</p>`,
    logBody: false
  });
  if (mail.status === 'failed') {
    await query('DELETE FROM pending_registrations WHERE email = $1', [normalized]);
    console.error('Registration OTP email failed:', mail.error);
    return res.status(503).json({ error: 'We could not send the verification email. Please try again shortly.' });
  }
  return res.json({ message: 'A six-digit verification code has been sent to your email address.', email: normalized, expiresInSeconds: 600, resendAfterSeconds: 60 });
}));

/** POST /api/auth/verify-registration-otp — create account only after OTP verification. */
router.post('/verify-registration-otp', limitRegistrationVerify, asyncHandler(async (req, res) => {
  const email = String(req.body?.email || '').toLowerCase().trim();
  const otp = String(req.body?.otp || '').trim();
  if (!EMAIL_RE.test(email) || !/^\d{6}$/.test(otp)) {
    return res.status(400).json({ error: 'Enter the registered email address and its six-digit OTP.' });
  }
  const otpHash = crypto.createHash('sha256').update(`${email}:${otp}`).digest('hex');
  const user = await withTransaction(async (client) => {
    const pending = await client.query(
      `SELECT name, email, phone, password_hash, otp_hash, expires_at, attempts
       FROM pending_registrations WHERE email = $1 FOR UPDATE`, [email]
    );
    if (!pending.rowCount) return { error: 'No pending registration was found. Please register again.' };
    const row = pending.rows[0];
    const alreadyRegistered = await client.query('SELECT id FROM users WHERE email = $1', [email]);
    if (alreadyRegistered.rowCount) {
      await client.query('DELETE FROM pending_registrations WHERE email = $1', [email]);
      return { error: 'An account with this email already exists. Please log in.' };
    }
    if (new Date(row.expires_at).getTime() <= Date.now()) {
      await client.query('DELETE FROM pending_registrations WHERE email = $1', [email]);
      return { error: 'Your OTP has expired. Please register again to receive a new code.' };
    }
    if (row.attempts >= 5) {
      await client.query('DELETE FROM pending_registrations WHERE email = $1', [email]);
      return { error: 'Too many incorrect OTP attempts. Please register again.' };
    }
    if (row.otp_hash !== otpHash) {
      await client.query('UPDATE pending_registrations SET attempts = attempts + 1 WHERE email = $1', [email]);
      return { error: 'Incorrect OTP. Please check the code and try again.' };
    }
    const created = await client.query(
      `INSERT INTO users (name, email, phone, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, phone, role, created_at`,
      [row.name, row.email, row.phone, row.password_hash]
    );
    await client.query('DELETE FROM pending_registrations WHERE email = $1', [email]);
    return { user: created.rows[0] };
  });
  if (user.error) return res.status(400).json({ error: user.error });
  return res.status(201).json({ token: signToken(user.user), user: user.user, message: 'Email verified and account created successfully.' });
}));

/** POST /api/auth/login */
router.post(
  '/login',
  asyncHandler(async (req, res) => {
    const { email, password } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'email and password are required' });
    }

    const { rows } = await query(
      `SELECT id, name, email, phone, role, password_hash, created_at
       FROM users WHERE email = $1`,
      [email.toLowerCase().trim()]
    );
    const user = rows[0];
    if (!user) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const ok = await bcrypt.compare(String(password), user.password_hash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    delete user.password_hash;
    return res.json({ token: signToken(user), user });
  })
);



// Basic per-process rate limit for password recovery endpoints.
const resetAttempts = new Map();
function limitPasswordReset(req, res, next) {
  const key = `${req.ip}:${String(req.body?.email || '').toLowerCase().trim()}`;
  const now = Date.now();
  const entry = resetAttempts.get(key) || { count: 0, start: now };
  if (now - entry.start > 15 * 60 * 1000) { entry.count = 0; entry.start = now; }
  entry.count += 1;
  resetAttempts.set(key, entry);
  if (entry.count > 5) return res.status(429).json({ error: 'Too many requests. Please try again later.' });
  return next();
}

/** POST /api/auth/forgot-password — always returns the same public response. */
router.post('/forgot-password', limitPasswordReset, asyncHandler(async (req, res) => {
  const email = String(req.body?.email || '').toLowerCase().trim();
  const generic = { message: 'If an account exists for that email, a password reset link has been sent.' };
  if (!EMAIL_RE.test(email)) return res.json(generic);

  const { rows } = await query('SELECT id, name, email FROM users WHERE email = $1', [email]);
  const user = rows[0];
  if (!user) return res.json(generic);

  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  await query('DELETE FROM password_resets WHERE user_id = $1', [user.id]);
  await query(
    `INSERT INTO password_resets (user_id, token_hash, expires_at)
     VALUES ($1, $2, NOW() + INTERVAL '15 minutes')`,
    [user.id, tokenHash]
  );

  const baseUrl = (process.env.FRONTEND_URL || process.env.CLIENT_ORIGIN || 'http://localhost:5173').split(',')[0].trim().replace(/\/$/, '');
  const resetUrl = `${baseUrl}/reset-password/${rawToken}`;
  const result = await sendPasswordResetEmail({ to: user.email, name: user.name, resetUrl });
  if (result.status === 'failed') console.error('Password reset email failed:', result.error);
  return res.json(generic);
}));

/** POST /api/auth/reset-password — validate single-use token and update password. */
router.post('/reset-password', limitPasswordReset, asyncHandler(async (req, res) => {
  const token = String(req.body?.token || '');
  const password = String(req.body?.password || '');
  if (!/^[a-f0-9]{64}$/i.test(token)) return res.status(400).json({ error: 'This reset link is invalid or has expired.' });
  if (password.length < 8 || password.length > 128) return res.status(400).json({ error: 'Password must be between 8 and 128 characters.' });

  const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
  const passwordHash = await bcrypt.hash(password, 12);
  const updated = await withTransaction(async (client) => {
    const found = await client.query(
      `SELECT id, user_id FROM password_resets
       WHERE token_hash = $1 AND expires_at > NOW()
       FOR UPDATE`, [tokenHash]
    );
    if (!found.rowCount) return false;
    const userId = found.rows[0].user_id;
    await client.query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, userId]);
    await client.query('DELETE FROM password_resets WHERE user_id = $1', [userId]);
    return true;
  });
  if (!updated) return res.status(400).json({ error: 'This reset link is invalid or has expired.' });
  return res.json({ message: 'Your password has been reset. You can now log in.' });
}));

/** GET /api/auth/me — current user. */
router.get(
  '/me',
  authRequired,
  asyncHandler(async (req, res) => {
    const { rows } = await query(
      'SELECT id, name, email, phone, role, created_at FROM users WHERE id = $1',
      [req.user.id]
    );
    if (!rows[0]) {
      return res.status(404).json({ error: 'User not found' });
    }
    return res.json({ user: rows[0] });
  })
);

export default router;
