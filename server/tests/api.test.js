import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { createApp } from '../index.js';

let server;
let baseUrl;
let dbInstance;

class CookieJar {
  constructor() {
    this.cookies = new Map();
  }

  capture(res) {
    const setCookies = res.headers.getSetCookie?.() || [];
    for (const raw of setCookies) {
      const [pair] = raw.split(';');
      const eqIdx = pair.indexOf('=');
      if (eqIdx === -1) continue;
      const name = pair.slice(0, eqIdx).trim();
      const value = pair.slice(eqIdx + 1).trim();
      if (!value) {
        this.cookies.delete(name);
      } else {
        this.cookies.set(name, value);
      }
    }
  }

  headerValue() {
    return Array.from(this.cookies.entries())
      .map(([k, v]) => `${k}=${v}`)
      .join('; ');
  }
}

async function apiFetch(path, options = {}, jar = null) {
  const headers = new Headers(options.headers || {});
  if (jar) {
    const cookieStr = jar.headerValue();
    if (cookieStr) headers.set('Cookie', cookieStr);
  }
  const res = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers,
  });
  if (jar) jar.capture(res);
  const contentType = res.headers.get('content-type') || '';
  const body = contentType.includes('application/json') ? await res.json() : await res.text();
  return { res, body };
}

before(async () => {
  const { app, db } = createApp({ dbPath: ':memory:' });
  dbInstance = db;
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  dbInstance?.close();
});

describe('WebHack Pemula API & Security Tests', () => {
  test('serves 6 beginner challenges and sets security headers', async () => {
    const { res, body } = await apiFetch('/api/challenges');
    assert.equal(res.status, 200);
    assert.equal(body.challenges.length, 6);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-frame-options'), 'DENY');
    assert.ok(res.headers.get('permissions-policy')?.includes('camera=()'));
    const csp = res.headers.get('content-security-policy') || '';
    assert.ok(csp.includes("script-src 'self'"));
    assert.ok(!csp.includes('unsafe-eval'));
  });

  test('serves sandbox.html with isolated sandbox CSP', async () => {
    const { res } = await apiFetch('/sandbox.html');
    assert.equal(res.status, 200);
    const csp = res.headers.get('content-security-policy') || '';
    assert.ok(csp.includes("connect-src 'none'"));
    assert.ok(csp.includes("frame-ancestors 'self'"));
  });

  test('rejects disallowed HTTP methods and unlisted CORS origins', async () => {
    const putRes = await apiFetch('/api/challenges', { method: 'PUT' });
    assert.equal(putRes.res.status, 405);

    const corsRes = await apiFetch('/api/challenges', {
      headers: { Origin: 'https://evil.example' },
    });
    assert.equal(corsRes.res.status, 403);
  });

  test('enforces CSRF token on register and auth on draft/submit', async () => {
    const noCsrf = await apiFetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'attacker',
        email: 'attacker@example.com',
        password: 'Password123!',
      }),
    });
    assert.equal(noCsrf.res.status, 403);

    const unauthDraft = await apiFetch('/api/challenges/html-kartu-profil/draft', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ htmlCode: '', cssCode: '', jsCode: '' }),
    });
    assert.equal(unauthDraft.res.status, 401);
  });

  test('registers user, isolates drafts, validates submission, updates leaderboard, and logs out', async () => {
    const jarA = new CookieJar();
    const me0 = await apiFetch('/api/auth/me', {}, jarA);
    assert.equal(me0.res.status, 200);
    assert.equal(me0.body.user, null);
    assert.ok(me0.body.csrfToken);

    // Weak password rejected
    const weakRes = await apiFetch(
      '/api/auth/register',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': me0.body.csrfToken,
        },
        body: JSON.stringify({
          username: 'peserta_a',
          email: 'peserta_a@example.id',
          password: '123',
        }),
      },
      jarA
    );
    assert.equal(weakRes.res.status, 400);

    // Valid registration
    const regRes = await apiFetch(
      '/api/auth/register',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': me0.body.csrfToken,
        },
        body: JSON.stringify({
          username: 'peserta_a',
          email: 'peserta_a@example.id',
          password: 'PasswordKuat123!',
        }),
      },
      jarA
    );
    assert.equal(regRes.res.status, 201);
    assert.equal(regRes.body.user.username, 'peserta_a');
    assert.equal(regRes.body.user.email, undefined);
    const csrfA = regRes.body.csrfToken;

    // Save draft
    const draftRes = await apiFetch(
      '/api/challenges/html-kartu-profil/draft',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfA,
        },
        body: JSON.stringify({
          htmlCode: '<main class="card"><h1>Draft</h1></main>',
          cssCode: '',
          jsCode: '',
        }),
      },
      jarA
    );
    assert.equal(draftRes.res.status, 200);

    // Register User B and verify User B does NOT see User A's draft
    const jarB = new CookieJar();
    const meB = await apiFetch('/api/auth/me', {}, jarB);
    const regB = await apiFetch(
      '/api/auth/register',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': meB.body.csrfToken,
        },
        body: JSON.stringify({
          username: 'peserta_b',
          email: 'peserta_b@example.id',
          password: 'PasswordB456!',
        }),
      },
      jarB
    );
    assert.equal(regB.res.status, 201);

    const detailB = await apiFetch('/api/challenges/html-kartu-profil', {}, jarB);
    assert.equal(detailB.body.challenge.submission, null);

    // Check endpoint returns structured failure for invalid code and success for valid code
    const badCheck = await apiFetch(
      '/api/challenges/html-kartu-profil/check',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfA,
        },
        body: JSON.stringify({
          htmlCode: '<main class="card">kosong</main>',
          cssCode: '',
          jsCode: '',
          testResults: [
            { id: 'has-main-card', passed: true },
            { id: 'has-h1', passed: false },
          ],
        }),
      },
      jarA
    );
    assert.equal(badCheck.res.status, 200);
    assert.equal(badCheck.body.ok, false);
    assert.ok(badCheck.body.structureError);

    // User A submits invalid structure even with spoofed passed=true
    const badSubmit = await apiFetch(
      '/api/challenges/html-kartu-profil/submit',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfA,
        },
        body: JSON.stringify({
          htmlCode: '<main class="card">kosong</main>',
          cssCode: '',
          jsCode: '',
          testResults: [
            { id: 'has-main-card', passed: true },
            { id: 'has-h1', passed: true },
            { id: 'has-bio', passed: true },
            { id: 'has-skills-list', passed: true },
            { id: 'has-valid-link', passed: true },
          ],
        }),
      },
      jarA
    );
    assert.equal(badSubmit.res.status, 400);

    // User A submits valid solution
    const validHtml = `
      <main class="card">
        <h1>Peserta A</h1>
        <p>Saya belajar membuat website dari nol.</p>
        <ul class="skills"><li>HTML</li><li>CSS</li><li>JS</li></ul>
        <a href="https://github.com/peserta-a" target="_blank">GitHub</a>
      </main>
    `;
    const okSubmit = await apiFetch(
      '/api/challenges/html-kartu-profil/submit',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfA,
        },
        body: JSON.stringify({
          htmlCode: validHtml,
          cssCode: '',
          jsCode: '',
          testResults: [
            { id: 'has-main-card', passed: true },
            { id: 'has-h1', passed: true },
            { id: 'has-bio', passed: true },
            { id: 'has-skills-list', passed: true },
            { id: 'has-valid-link', passed: true },
          ],
        }),
      },
      jarA
    );
    assert.equal(okSubmit.res.status, 200);
    assert.equal(okSubmit.body.pointsAwarded, 100);
    assert.equal(okSubmit.body.totalScore, 100);

    // Idempotent re-submit does not double points
    const repeatSubmit = await apiFetch(
      '/api/challenges/html-kartu-profil/submit',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfA,
        },
        body: JSON.stringify({
          htmlCode: validHtml,
          cssCode: '',
          jsCode: '',
          testResults: [
            { id: 'has-main-card', passed: true },
            { id: 'has-h1', passed: true },
            { id: 'has-bio', passed: true },
            { id: 'has-skills-list', passed: true },
            { id: 'has-valid-link', passed: true },
          ],
        }),
      },
      jarA
    );
    assert.equal(repeatSubmit.res.status, 200);
    assert.equal(repeatSubmit.body.pointsAwarded, 0);
    assert.equal(repeatSubmit.body.totalScore, 100);

    // Leaderboard exposes username & score, never email
    const lb = await apiFetch('/api/leaderboard');
    assert.equal(lb.res.status, 200);
    assert.equal(lb.body.entries[0].username, 'peserta_a');
    assert.equal(lb.body.entries[0].totalScore, 100);
    assert.equal(lb.body.entries[0].email, undefined);

    // Logout invalidates session
    const logoutRes = await apiFetch(
      '/api/auth/logout',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfA,
        },
        body: JSON.stringify({}),
      },
      jarA
    );
    assert.equal(logoutRes.res.status, 200);

    const meAfterLogout = await apiFetch('/api/auth/me', {}, jarA);
    assert.equal(meAfterLogout.body.user, null);
  });
});
