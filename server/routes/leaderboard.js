import express from 'express';

export function createLeaderboardRouter(db) {
  const router = express.Router();

  const leaderboardStmt = db.prepare(`
    SELECT
      u.username,
      COUNT(CASE WHEN s.status = 'solved' THEN 1 END) AS solved_count,
      COALESCE(SUM(CASE WHEN s.status = 'solved' THEN s.score ELSE 0 END), 0) AS total_score,
      MAX(s.solved_at) AS last_solved_at
    FROM users u
    LEFT JOIN submissions s ON s.user_id = u.id
    GROUP BY u.id
    ORDER BY total_score DESC, solved_count DESC, last_solved_at ASC, u.id ASC
    LIMIT 50
  `);

  router.get('/', (_req, res) => {
    const rows = leaderboardStmt.all();
    const entries = rows.map((row, index) => ({
      rank: index + 1,
      username: row.username,
      solvedCount: Number(row.solved_count ?? 0),
      totalScore: Number(row.total_score ?? 0),
      lastSolvedAt: row.last_solved_at ?? null,
    }));

    return res.json({ entries });
  });

  return router;
}
