import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cookieParser from 'cookie-parser';
import express from 'express';
import { createDatabase } from './db.js';
import { createAuthRouter } from './routes/auth.js';
import { createChallengesRouter } from './routes/challenges.js';
import { createLeaderboardRouter } from './routes/leaderboard.js';
import {
  createAllowedMethodsMiddleware,
  createAttachSessionMiddleware,
  createRateLimiters,
  createSecurityHeadersMiddleware,
  createStrictCorsMiddleware,
} from './security.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp(options = {}) {
  const db = options.db ?? createDatabase(options.dbPath);
  const app = express();

  app.disable('x-powered-by');
  app.use(createSecurityHeadersMiddleware());
  app.use(createAllowedMethodsMiddleware());
  app.use(createStrictCorsMiddleware());
  app.use(express.json({ limit: '256kb' }));
  app.use(cookieParser());

  const { authLimiter, apiLimiter } = createRateLimiters();
  app.use('/api', apiLimiter);
  app.use(createAttachSessionMiddleware(db));

  // Dedicated isolated sandbox iframe assets (must be embedded with sandbox="allow-scripts" without allow-same-origin)
  const sandboxRuntimePath = path.join(__dirname, 'public', 'sandbox-runtime.js');
  const sandboxRuntimeCode = fs.readFileSync(sandboxRuntimePath, 'utf-8');

  app.get('/sandbox.html', (_req, res) => {
    const nonce = crypto.randomBytes(16).toString('base64');
    // TODO(security): 'unsafe-eval' is strictly isolated to this opaque-origin sandbox iframe
    // (connect-src 'none', no allow-same-origin) so beginner JS challenges and assertions can run safely.
    res.setHeader(
      'Content-Security-Policy',
      `default-src 'none'; script-src 'nonce-${nonce}' 'unsafe-eval'; style-src 'unsafe-inline'; img-src data: https:; connect-src 'none'; frame-ancestors 'self';`
    );
    res.setHeader('X-Frame-Options', 'SAMEORIGIN');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    res.setHeader('Cache-Control', 'no-store');
    res.type('html');
    return res.send(`<!DOCTYPE html>
<html lang="id">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>WebHack Sandbox Preview</title>
    <script nonce="${nonce}">${sandboxRuntimeCode}</script>
  </head>
  <body></body>
</html>`);
  });

  app.get('/sandbox-runtime.js', (_req, res) => {
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Cache-Control', 'no-store');
    return res.sendFile(sandboxRuntimePath);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(db, authLimiter));
  app.use('/api/challenges', createChallengesRouter(db));
  app.use('/api/leaderboard', createLeaderboardRouter(db));

  const clientDistDir = path.join(__dirname, '..', 'client', 'dist');
  if (fs.existsSync(clientDistDir)) {
    app.use(express.static(clientDistDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api')) {
        return next();
      }
      return res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  }

  app.use('/api/*', (_req, res) => {
    res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
  });

  app.use((err, _req, res, _next) => {
    console.error('[server] Unhandled error:', err?.type || err?.code || 'INTERNAL_ERROR');
    if (err?.type === 'entity.too.large') {
      return res.status(413).json({ error: 'Ukuran payload terlalu besar.' });
    }
    if (err?.type === 'entity.parse.failed') {
      return res.status(400).json({ error: 'Format JSON tidak valid.' });
    }
    return res.status(500).json({ error: 'Terjadi kesalahan internal pada server.' });
  });

  return { app, db };
}

const isMainModule =
  process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);

if (isMainModule) {
  const PORT = Number(process.env.PORT || 3100);
  const HOST = process.env.HOST || '127.0.0.1';
  const { app } = createApp();
  app.listen(PORT, HOST, () => {
    console.log(`WebHack Pemula server berjalan di http://${HOST}:${PORT}`);
  });
}
