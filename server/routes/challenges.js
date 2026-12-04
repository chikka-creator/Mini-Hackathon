import express from 'express';
import {
  CHALLENGES,
  getChallengeById,
  serializeChallengeDetail,
  serializeChallengeSummary,
} from '../data/challenges.js';
import { requireAuth, requireCsrf } from '../security.js';

const MAX_CODE_BYTES = 50_000;

function validateCodePayload(body) {
  const htmlCode = typeof body?.htmlCode === 'string' ? body.htmlCode : null;
  const cssCode = typeof body?.cssCode === 'string' ? body.cssCode : null;
  const jsCode = typeof body?.jsCode === 'string' ? body.jsCode : null;

  if (htmlCode === null || cssCode === null || jsCode === null) {
    return { error: 'Kode HTML, CSS, dan JS wajib dikirim sebagai teks.' };
  }
  if (
    Buffer.byteLength(htmlCode, 'utf-8') > MAX_CODE_BYTES ||
    Buffer.byteLength(cssCode, 'utf-8') > MAX_CODE_BYTES ||
    Buffer.byteLength(jsCode, 'utf-8') > MAX_CODE_BYTES
  ) {
    return { error: 'Ukuran kode melebihi batas maksimum 50KB per tab.' };
  }
  return { htmlCode, cssCode, jsCode };
}

export function createChallengesRouter(db) {
  const router = express.Router();

  const listUserSubsStmt = db.prepare(`
    SELECT challenge_id, status, passed_tests, total_tests, score
    FROM submissions
    WHERE user_id = ?
  `);

  const getOneSubStmt = db.prepare(`
    SELECT challenge_id, html_code, css_code, js_code, status, passed_tests, total_tests, score, updated_at, solved_at
    FROM submissions
    WHERE user_id = ? AND challenge_id = ?
  `);

  const upsertDraftStmt = db.prepare(`
    INSERT INTO submissions (user_id, challenge_id, html_code, css_code, js_code, status, total_tests, updated_at)
    VALUES (?, ?, ?, ?, ?, 'draft', ?, datetime('now'))
    ON CONFLICT(user_id, challenge_id) DO UPDATE SET
      html_code = excluded.html_code,
      css_code = excluded.css_code,
      js_code = excluded.js_code,
      updated_at = datetime('now')
  `);

  const upsertSolvedStmt = db.prepare(`
    INSERT INTO submissions (user_id, challenge_id, html_code, css_code, js_code, status, passed_tests, total_tests, score, updated_at, solved_at)
    VALUES (?, ?, ?, ?, ?, 'solved', ?, ?, ?, datetime('now'), datetime('now'))
    ON CONFLICT(user_id, challenge_id) DO UPDATE SET
      html_code = excluded.html_code,
      css_code = excluded.css_code,
      js_code = excluded.js_code,
      status = 'solved',
      passed_tests = excluded.passed_tests,
      total_tests = excluded.total_tests,
      score = excluded.score,
      updated_at = datetime('now'),
      solved_at = COALESCE(submissions.solved_at, datetime('now'))
  `);

  const getUserTotalScoreStmt = db.prepare(`
    SELECT COALESCE(SUM(score), 0) AS totalScore, COUNT(*) AS solvedCount
    FROM submissions
    WHERE user_id = ? AND status = 'solved'
  `);

  router.get('/', (req, res) => {
    const subsMap = new Map();
    if (req.user) {
      const rows = listUserSubsStmt.all(req.user.id);
      for (const row of rows) {
        subsMap.set(row.challenge_id, row);
      }
    }

    const items = CHALLENGES.map((challenge) =>
      serializeChallengeSummary(challenge, subsMap.get(challenge.id))
    );

    const stats = req.user
      ? getUserTotalScoreStmt.get(req.user.id)
      : { totalScore: 0, solvedCount: 0 };

    return res.json({
      challenges: items,
      userStats: {
        totalScore: Number(stats?.totalScore ?? 0),
        solvedCount: Number(stats?.solvedCount ?? 0),
        totalChallenges: CHALLENGES.length,
      },
    });
  });

  router.get('/:id', (req, res) => {
    const challenge = getChallengeById(req.params.id);
    if (!challenge) {
      return res.status(404).json({ error: 'Soal tidak ditemukan.' });
    }

    const submission = req.user ? getOneSubStmt.get(req.user.id, challenge.id) : null;
    return res.json({
      challenge: serializeChallengeDetail(challenge, submission),
    });
  });

  router.post('/:id/draft', requireAuth, requireCsrf, (req, res) => {
    const challenge = getChallengeById(req.params.id);
    if (!challenge) {
      return res.status(404).json({ error: 'Soal tidak ditemukan.' });
    }

    const parsed = validateCodePayload(req.body);
    if (parsed.error) {
      return res.status(400).json({ error: parsed.error });
    }

    upsertDraftStmt.run(
      req.user.id,
      challenge.id,
      parsed.htmlCode,
      parsed.cssCode,
      parsed.jsCode,
      challenge.tests.length
    );

    return res.json({
      ok: true,
      message: 'Draft kode berhasil disimpan.',
    });
  });

  router.post('/:id/check', requireAuth, requireCsrf, (req, res) => {
    const challenge = getChallengeById(req.params.id);
    if (!challenge) {
      return res.status(404).json({ error: 'Soal tidak ditemukan.' });
    }

    const parsed = validateCodePayload(req.body);
    if (parsed.error) {
      return res.status(400).json({ error: parsed.error });
    }

    const structureError = challenge.validateServerStructure(
      parsed.htmlCode,
      parsed.cssCode,
      parsed.jsCode
    );

    const testResults = Array.isArray(req.body?.testResults) ? req.body.testResults : [];
    const passedCount = testResults.filter((item) => item && item.passed === true).length;
    const allPassed =
      testResults.length === challenge.tests.length &&
      passedCount === challenge.tests.length &&
      !structureError;

    return res.json({
      ok: allPassed,
      structureError,
      passedCount,
      totalTests: challenge.tests.length,
      message: allPassed
        ? `Checker: Semua kriteria benar (${passedCount}/${challenge.tests.length} lulus)! Codingan kamu siap disubmit.`
        : structureError ||
          `Checker: ${passedCount}/${challenge.tests.length} kriteria lulus. Periksa detail yang masih merah.`,
    });
  });

  router.post('/:id/submit', requireAuth, requireCsrf, (req, res) => {
    const challenge = getChallengeById(req.params.id);
    if (!challenge) {
      return res.status(404).json({ error: 'Soal tidak ditemukan.' });
    }

    const parsed = validateCodePayload(req.body);
    if (parsed.error) {
      return res.status(400).json({ error: parsed.error });
    }

    const testResults = Array.isArray(req.body?.testResults) ? req.body.testResults : null;
    if (!testResults || testResults.length !== challenge.tests.length) {
      return res.status(400).json({
        error: 'Jalankan semua tes di sandbox terlebih dahulu sebelum mengirim solusi.',
      });
    }

    const resultById = new Map();
    for (const item of testResults) {
      if (item && typeof item.id === 'string' && typeof item.passed === 'boolean') {
        resultById.set(item.id, item.passed);
      }
    }

    const allClientTestsPassed = challenge.tests.every((t) => resultById.get(t.id) === true);
    if (!allClientTestsPassed) {
      return res.status(400).json({
        error: 'Belum semua kriteria tes lulus. Periksa kembali kode kamu.',
      });
    }

    const structureError = challenge.validateServerStructure(
      parsed.htmlCode,
      parsed.cssCode,
      parsed.jsCode
    );
    if (structureError) {
      return res.status(400).json({ error: structureError });
    }

    const existing = getOneSubStmt.get(req.user.id, challenge.id);
    const alreadySolved = existing?.status === 'solved';

    upsertSolvedStmt.run(
      req.user.id,
      challenge.id,
      parsed.htmlCode,
      parsed.cssCode,
      parsed.jsCode,
      challenge.tests.length,
      challenge.tests.length,
      challenge.points
    );

    const stats = getUserTotalScoreStmt.get(req.user.id);

    return res.json({
      ok: true,
      alreadySolved,
      pointsAwarded: alreadySolved ? 0 : challenge.points,
      totalScore: Number(stats?.totalScore ?? 0),
      solvedCount: Number(stats?.solvedCount ?? 0),
      message: alreadySolved
        ? 'Solusi berhasil diperbarui! Poin soal ini sudah pernah diklaim sebelumnya.'
        : `Selamat! Kamu memperoleh +${challenge.points} poin.`,
    });
  });

  return router;
}
