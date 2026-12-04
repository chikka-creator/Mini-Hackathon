import express from 'express';
import {
  SESSION_TTL_MS,
  ensurePreAuthCsrfCookie,
  generateRandomToken,
  getCookieOptions,
  getPreCsrfCookieName,
  getSessionCookieName,
  hashPassword,
  hashToken,
  requireAuth,
  requireCsrf,
  validatePasswordStrength,
  verifyPassword,
} from '../security.js';

const USERNAME_RE = /^[a-zA-Z0-9_-]{3,24}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function createAuthRouter(db, authLimiter) {
  const router = express.Router();

  const findUserByEmailStmt = db.prepare('SELECT id, username, email, password_hash FROM users WHERE email = ?');
  const findUserByUsernameStmt = db.prepare('SELECT id FROM users WHERE username = ?');
  const insertUserStmt = db.prepare(
    'INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)'
  );
  const insertSessionStmt = db.prepare(
    'INSERT INTO sessions (id, user_id, csrf_token, expires_at, created_at) VALUES (?, ?, ?, ?, ?)'
  );
  const deleteSessionStmt = db.prepare('DELETE FROM sessions WHERE id = ?');

  function createSessionForUser(res, userId) {
    const rawSessionToken = generateRandomToken(32);
    const sessionHash = hashToken(rawSessionToken);
    const csrfToken = generateRandomToken(32);
    const now = Date.now();
    const expiresAt = now + SESSION_TTL_MS;

    insertSessionStmt.run(sessionHash, userId, csrfToken, expiresAt, now);
    res.cookie(getSessionCookieName(), rawSessionToken, getCookieOptions(SESSION_TTL_MS));
    res.clearCookie(getPreCsrfCookieName(), getCookieOptions());
    return csrfToken;
  }

  router.get('/me', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    if (req.user && req.session) {
      return res.json({
        user: { id: req.user.id, username: req.user.username },
        csrfToken: req.session.csrfToken,
      });
    }
    const csrfToken = ensurePreAuthCsrfCookie(req, res);
    return res.json({
      user: null,
      csrfToken,
    });
  });

  router.post('/register', authLimiter, requireCsrf, async (req, res) => {
    try {
      const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!USERNAME_RE.test(username)) {
        return res.status(400).json({
          error: 'Username harus 3-24 karakter dan hanya boleh huruf, angka, "_" atau "-".',
        });
      }
      if (!EMAIL_RE.test(email) || email.length > 120) {
        return res.status(400).json({ error: 'Format email tidak valid.' });
      }
      const pwCheck = validatePasswordStrength(password);
      if (!pwCheck.valid) {
        return res.status(400).json({ error: pwCheck.message });
      }

      if (findUserByUsernameStmt.get(username)) {
        return res.status(409).json({ error: 'Username sudah dipakai peserta lain.' });
      }
      if (findUserByEmailStmt.get(email)) {
        return res.status(409).json({ error: 'Email sudah terdaftar. Silakan masuk.' });
      }

      const passwordHash = await hashPassword(password);
      const result = insertUserStmt.run(username, email, passwordHash);
      const userId = Number(result.lastInsertRowid);
      const csrfToken = createSessionForUser(res, userId);

      return res.status(201).json({
        user: { id: userId, username },
        csrfToken,
      });
    } catch (err) {
      console.error('[auth/register] Failed to register user:', err.code || 'INTERNAL_ERROR');
      return res.status(500).json({ error: 'Gagal mendaftarkan akun. Silakan coba lagi.' });
    }
  });

  router.post('/login', authLimiter, requireCsrf, async (req, res) => {
    try {
      const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!EMAIL_RE.test(email) || typeof password !== 'string' || password.length === 0 || password.length > 128) {
        return res.status(400).json({ error: 'Email atau password tidak valid.' });
      }

      const user = findUserByEmailStmt.get(email);
      if (!user) {
        return res.status(401).json({ error: 'Email atau password salah.' });
      }

      const valid = await verifyPassword(password, user.password_hash);
      if (!valid) {
        return res.status(401).json({ error: 'Email atau password salah.' });
      }

      const csrfToken = createSessionForUser(res, user.id);
      return res.json({
        user: { id: user.id, username: user.username },
        csrfToken,
      });
    } catch (err) {
      console.error('[auth/login] Login error:', err.code || 'INTERNAL_ERROR');
      return res.status(500).json({ error: 'Gagal masuk. Silakan coba lagi.' });
    }
  });

  router.post('/logout', requireAuth, requireCsrf, (req, res) => {
    deleteSessionStmt.run(req.session.id);
    res.clearCookie(getSessionCookieName(), getCookieOptions());
    const nextCsrfToken = ensurePreAuthCsrfCookie(req, res);
    res.setHeader('Cache-Control', 'no-store');
    return res.json({ ok: true, csrfToken: nextCsrfToken });
  });

  return router;
}
