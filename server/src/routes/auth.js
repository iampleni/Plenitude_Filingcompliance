import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { query } from '../db.js';
import { signToken, asyncHandler, authRequired } from '../utils.js';
import { sendMail, passwordResetEmail } from '../mailer.js';

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** POST /api/auth/register — create a client account. */
router.post(
  '/register',
  asyncHandler(async (req, res) => {
    const { name, email, password, phone } = req.body || {};

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ error: 'name, email and password are required' });
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ error: 'Please enter a valid email address' });
    }
    if (String(password).length < 6) {
      return res
        .status(400)
        .json({ error: 'Password must be at least 6 characters' });
    }

    const normalized = email.toLowerCase().trim();
    const existing = await query('SELECT id FROM users WHERE email = $1', [
      normalized,
    ]);
    if (existing.rowCount) {
      return res
        .status(409)
        .json({ error: 'An account with this email already exists' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const { rows } = await query(
      `INSERT INTO users (name, email, phone, password_hash)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, phone, role, created_at`,
      [name.trim(), normalized, phone ? String(phone).trim() : null, passwordHash]
    );

    const user = rows[0];
    return res.status(201).json({ token: signToken(user), user });
  })
);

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

    // Accounts created via Google/Facebook/OTP have no password set.
    if (!user.password_hash) {
      return res.status(400).json({
        error:
          'This account signs in with Google, Facebook or a mobile OTP. Use that option, or set a password via "Forgot password".',
      });
    }

    const ok = await bcrypt.compare(String(password), user.password_hash);
    if (!ok) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    delete user.password_hash;
    return res.json({ token: signToken(user), user });
  })
);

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

/**
 * POST /api/auth/forgot-password  { email }
 * Always responds the same way so it can't be used to discover accounts.
 */
router.post(
  '/forgot-password',
  asyncHandler(async (req, res) => {
    const email = String(req.body?.email || '').toLowerCase().trim();
    if (!email) return res.status(400).json({ error: 'email is required' });

    const { rows } = await query(
      'SELECT id, name, email FROM users WHERE email = $1',
      [email]
    );
    const user = rows[0];

    if (user) {
      const token = crypto.randomBytes(32).toString('hex');
      const tokenHash = crypto.createHash('sha256').update(token).digest('hex');

      await query(
        `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at)
         VALUES ($1, $2, now() + interval '1 hour')`,
        [user.id, tokenHash]
      );

      const base = process.env.CLIENT_URL || 'http://localhost:5173';
      const link = `${base.replace(/\/$/, '')}/reset-password?token=${token}`;
      await sendMail(passwordResetEmail({ user, link }));
    }

    return res.json({
      ok: true,
      message: 'If that email is registered, a password reset link has been sent.',
    });
  })
);

/**
 * POST /api/auth/reset-password  { token, password }
 */
router.post(
  '/reset-password',
  asyncHandler(async (req, res) => {
    const { token, password } = req.body || {};
    if (!token || !password) {
      return res.status(400).json({ error: 'token and password are required' });
    }
    if (String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters' });
    }

    const tokenHash = crypto.createHash('sha256').update(String(token)).digest('hex');
    const { rows } = await query(
      `SELECT * FROM password_reset_tokens
       WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()`,
      [tokenHash]
    );
    const record = rows[0];
    if (!record) {
      return res
        .status(400)
        .json({ error: 'This reset link is invalid or has expired. Please request a new one.' });
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [
      passwordHash,
      record.user_id,
    ]);
    // Single-use: burn this token and any other outstanding ones.
    await query(
      `UPDATE password_reset_tokens SET used_at = now()
       WHERE user_id = $1 AND used_at IS NULL`,
      [record.user_id]
    );

    return res.json({ ok: true, message: 'Your password has been updated. You can now log in.' });
  })
);

export default router;
