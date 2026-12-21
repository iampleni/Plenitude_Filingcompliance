import { Router } from 'express';
import { query } from '../db.js';
import { signToken, asyncHandler } from '../utils.js';

const router = Router();

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID;
const FB_APP_ID = process.env.FACEBOOK_APP_ID;
const FB_APP_SECRET = process.env.FACEBOOK_APP_SECRET;

const publicUser = (u) => {
  if (!u) return null;
  const { password_hash, ...rest } = u;
  return rest;
};

/**
 * Find or create a user for a social identity.
 * - match on the provider id first,
 * - then link to an existing account with the same email,
 * - otherwise create a new account.
 */
async function upsertSocialUser({ email, name, googleId, facebookId }) {
  const idColumn = googleId ? 'google_id' : 'facebook_id';
  const idValue = googleId || facebookId;

  if (idValue) {
    const found = await query(`SELECT * FROM users WHERE ${idColumn} = $1`, [idValue]);
    if (found.rows[0]) return found.rows[0];
  }

  if (email) {
    const byEmail = await query('SELECT * FROM users WHERE email = $1', [email]);
    if (byEmail.rows[0]) {
      const existing = byEmail.rows[0];
      await query(
        `UPDATE users SET ${idColumn} = COALESCE(${idColumn}, $1) WHERE id = $2`,
        [idValue, existing.id]
      );
      return { ...existing, [idColumn]: idValue };
    }
  }

  const inserted = await query(
    `INSERT INTO users (name, email, ${idColumn}) VALUES ($1, $2, $3) RETURNING *`,
    [name || 'Client', email || null, idValue || null]
  );
  return inserted.rows[0];
}

/** GET /api/auth/oauth/config — which providers are enabled. */
router.get('/config', (req, res) => {
  res.json({
    google: Boolean(GOOGLE_CLIENT_ID),
    facebook: Boolean(FB_APP_ID && FB_APP_SECRET),
    google_client_id: GOOGLE_CLIENT_ID || null,
    facebook_app_id: FB_APP_ID || null,
  });
});

/** POST /api/auth/oauth/google  { credential } — credential is a Google ID token. */
router.post(
  '/google',
  asyncHandler(async (req, res) => {
    if (!GOOGLE_CLIENT_ID) {
      return res.status(400).json({ error: 'Google login is not configured on this server' });
    }
    const { credential } = req.body || {};
    if (!credential) {
      return res.status(400).json({ error: 'credential is required' });
    }

    const verifyRes = await fetch(
      `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
    );
    if (!verifyRes.ok) {
      return res.status(401).json({ error: 'Invalid Google token' });
    }
    const info = await verifyRes.json();

    if (info.aud !== GOOGLE_CLIENT_ID) {
      return res.status(401).json({ error: 'Google token was not issued for this application' });
    }
    if (info.email_verified !== 'true' && info.email_verified !== true) {
      return res.status(401).json({ error: 'Your Google email is not verified' });
    }

    const user = await upsertSocialUser({
      email: info.email ? String(info.email).toLowerCase() : null,
      name: info.name,
      googleId: info.sub,
    });
    return res.json({ token: signToken(user), user: publicUser(user) });
  })
);

/** POST /api/auth/oauth/facebook  { access_token } — a Facebook user access token. */
router.post(
  '/facebook',
  asyncHandler(async (req, res) => {
    if (!FB_APP_ID || !FB_APP_SECRET) {
      return res.status(400).json({ error: 'Facebook login is not configured on this server' });
    }
    const { access_token } = req.body || {};
    if (!access_token) {
      return res.status(400).json({ error: 'access_token is required' });
    }

    // Confirm the token is valid AND was issued to our app.
    const debugRes = await fetch(
      `https://graph.facebook.com/debug_token?input_token=${encodeURIComponent(access_token)}` +
        `&access_token=${encodeURIComponent(`${FB_APP_ID}|${FB_APP_SECRET}`)}`
    );
    const debug = await debugRes.json();
    if (!debug?.data?.is_valid || String(debug.data.app_id) !== String(FB_APP_ID)) {
      return res.status(401).json({ error: 'Invalid Facebook token' });
    }

    const meRes = await fetch(
      `https://graph.facebook.com/me?fields=id,name,email&access_token=${encodeURIComponent(access_token)}`
    );
    const me = await meRes.json();
    if (!me?.id) {
      return res.status(401).json({ error: 'Could not read your Facebook profile' });
    }

    const user = await upsertSocialUser({
      email: me.email ? String(me.email).toLowerCase() : null,
      name: me.name,
      facebookId: me.id,
    });
    return res.json({ token: signToken(user), user: publicUser(user) });
  })
);

export default router;
