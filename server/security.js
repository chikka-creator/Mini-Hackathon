import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

function isProductionSecure() {
  return process.env.NODE_ENV === 'production' || process.env.COOKIE_SECURE === 'true';
}

export function getSessionCookieName() {
  // TODO(security): __Host- and Secure flags require HTTPS. In local HTTP testing on 127.0.0.1,
  // fallback to wh_sid unless NODE_ENV=production or COOKIE_SECURE=true.
  return isProductionSecure() ? '__Host-wh_sid' : 'wh_sid';
}

export function getPreCsrfCookieName() {
  return isProductionSecure() ? '__Host-wh_csrf_nonce' : 'wh_csrf_nonce';
}

export function getCookieOptions(maxAgeMs) {
  const secure = isProductionSecure();
  return {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    secure,
    ...(typeof maxAgeMs === 'number' ? { maxAge: maxAgeMs } : {}),
  };
}

function resolveCsrfSecret() {
  if (process.env.CSRF_HMAC_SECRET && process.env.CSRF_HMAC_SECRET.length >= 32) {
    return process.env.CSRF_HMAC_SECRET;
  }
  const localSecretFile = path.join(__dirname, '.csrf_secret');
  if (process.env.NODE_ENV !== 'production' && fs.existsSync(localSecretFile)) {
    const content = fs.readFileSync(localSecretFile, 'utf-8').trim();
    if (content.length >= 32) return content;
  }
  console.warn('[security] Generating ephemeral CSRF HMAC secret (instance-isolated).');
  return crypto.randomBytes(32).toString('hex');
}

const CSRF_HMAC_SECRET = resolveCsrfSecret();

export function signPreAuthCsrfToken(nonce) {
  return crypto.createHmac('sha256', CSRF_HMAC_SECRET).update(nonce).digest('hex');
}

export function safeEqualHex(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string') return false;
  if (a.length === 0 || a.length !== b.length) return false;
  const bufA = Buffer.from(a, 'utf-8');
  const bufB = Buffer.from(b, 'utf-8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateRandomToken(bytes = 32) {
  return crypto.randomBytes(bytes).toString('hex');
}

export function validatePasswordStrength(password) {
  if (typeof password !== 'string') {
    return { valid: false, message: 'Password harus berupa teks.' };
  }
  if (password.length < 8) {
    return { valid: false, message: 'Password minimal 8 karakter.' };
  }
  if (password.length > 128) {
    return { valid: false, message: 'Password maksimal 128 karakter.' };
  }
  return { valid: true };
}

export function hashPassword(password) {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString('hex');
    crypto.scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (err, derivedKey) => {
      if (err) return reject(err);
      resolve(`${salt}:${derivedKey.toString('hex')}`);
    });
  });
}

export function verifyPassword(password, storedHash) {
  return new Promise((resolve) => {
    if (typeof password !== 'string' || typeof storedHash !== 'string') {
      return resolve(false);
    }
    const parts = storedHash.split(':');
    if (parts.length !== 2) return resolve(false);
    const [salt, keyHex] = parts;
    if (!salt || !keyHex) return resolve(false);

    crypto.scrypt(password, salt, 64, { N: 16384, r: 8, p: 1 }, (err, derivedKey) => {
      if (err) return resolve(false);
      try {
        const storedBuf = Buffer.from(keyHex, 'hex');
        if (storedBuf.length !== derivedKey.length) return resolve(false);
        resolve(crypto.timingSafeEqual(storedBuf, derivedKey));
      } catch {
        resolve(false);
      }
    });
  });
}

export function createSecurityHeadersMiddleware() {
  const helmetMiddleware = helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        // CodeMirror 6 injects dynamic style tags via style-mod; unsafe-eval remains strictly forbidden.
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:'],
        fontSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        frameSrc: ["'self'", 'blob:'],
        objectSrc: ["'none'"],
        frameAncestors: ["'self'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
      },
    },
    frameguard: { action: 'deny' },
    noSniff: true,
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  });

  return (req, res, next) => {
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    helmetMiddleware(req, res, next);
  };
}

export function createAllowedMethodsMiddleware() {
  const allowed = new Set(['GET', 'POST', 'HEAD', 'OPTIONS']);
  return (req, res, next) => {
    if (!allowed.has(req.method)) {
      return res.status(405).json({ error: 'Metode HTTP tidak diizinkan.' });
    }
    next();
  };
}

export function createStrictCorsMiddleware() {
  const allowedOrigins = new Set([
    'http://127.0.0.1:5175',
    'http://localhost:5175',
    'http://127.0.0.1:3100',
    'http://localhost:3100',
  ]);

  if (process.env.ALLOWED_ORIGIN) {
    allowedOrigins.add(process.env.ALLOWED_ORIGIN);
  }

  return (req, res, next) => {
    const origin = req.headers.origin;
    if (origin) {
      const host = req.get('host');
      const isSameOrigin = host && (origin === `http://${host}` || origin === `https://${host}`);
      if (!isSameOrigin && !allowedOrigins.has(origin)) {
        return res.status(403).json({ error: 'Origin tidak diizinkan.' });
      }
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Vary', 'Origin');
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-CSRF-Token');
    }
    if (req.method === 'OPTIONS') {
      return res.status(204).end();
    }
    next();
  };
}

export function createRateLimiters() {
  const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Terlalu banyak percobaan autentikasi. Silakan coba lagi nanti.' },
  });

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 240,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Terlalu banyak permintaan ke server. Harap tunggu sebentar.' },
  });

  return { authLimiter, apiLimiter };
}

export function createAttachSessionMiddleware(db) {
  const selectStmt = db.prepare(`
    SELECT s.id AS session_id, s.csrf_token, s.expires_at, u.id AS user_id, u.username
    FROM sessions s
    JOIN users u ON u.id = s.user_id
    WHERE s.id = ? AND s.expires_at > ?
  `);
  const deleteExpiredStmt = db.prepare('DELETE FROM sessions WHERE expires_at <= ?');

  return (req, res, next) => {
    req.user = null;
    req.session = null;

    const cookieName = getSessionCookieName();
    const rawToken = req.cookies?.[cookieName];
    if (typeof rawToken !== 'string' || rawToken.length < 32) {
      return next();
    }

    const now = Date.now();
    const sessionHash = hashToken(rawToken);
    const row = selectStmt.get(sessionHash, now);

    if (!row) {
      deleteExpiredStmt.run(now);
      res.clearCookie(cookieName, getCookieOptions());
      return next();
    }

    req.user = {
      id: row.user_id,
      username: row.username,
    };
    req.session = {
      id: row.session_id,
      csrfToken: row.csrf_token,
    };
    next();
  };
}

export function requireAuth(req, res, next) {
  if (!req.user || !req.session) {
    return res.status(401).json({ error: 'Silakan masuk terlebih dahulu untuk mengakses fitur ini.' });
  }
  next();
}

export function ensurePreAuthCsrfCookie(req, res) {
  const cookieName = getPreCsrfCookieName();
  let nonce = req.cookies?.[cookieName];
  if (typeof nonce !== 'string' || nonce.length < 32) {
    nonce = generateRandomToken(24);
    res.cookie(cookieName, nonce, getCookieOptions(SESSION_TTL_MS));
  }
  return signPreAuthCsrfToken(nonce);
}

export function requireCsrf(req, res, next) {
  const provided = req.get('X-CSRF-Token');
  if (typeof provided !== 'string' || provided.length === 0) {
    return res.status(403).json({ error: 'Token keamanan (CSRF) tidak ditemukan.' });
  }

  if (req.session) {
    if (!safeEqualHex(provided, req.session.csrfToken)) {
      return res.status(403).json({ error: 'Token keamanan (CSRF) tidak valid.' });
    }
    return next();
  }

  const nonce = req.cookies?.[getPreCsrfCookieName()];
  if (typeof nonce !== 'string' || nonce.length < 32) {
    return res.status(403).json({ error: 'Sesi CSRF belum terinisialisasi. Muat ulang halaman.' });
  }
  const expected = signPreAuthCsrfToken(nonce);
  if (!safeEqualHex(provided, expected)) {
    return res.status(403).json({ error: 'Token keamanan (CSRF) tidak valid.' });
  }
  next();
}
