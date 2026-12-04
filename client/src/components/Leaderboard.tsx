import { RefreshCw, Trophy } from 'lucide-react';
import type { LeaderboardEntry, User } from '../types';

interface LeaderboardProps {
  entries: LeaderboardEntry[];
  currentUser: User | null;
  loading: boolean;
  onRefresh: () => void;
}

export function Leaderboard({
  entries,
  currentUser,
  loading,
  onRefresh,
}: LeaderboardProps) {
  return (
    <section>
      <div className="workspace-header">
        <div className="workspace-title-group">
          <Trophy size={24} color="#f59e0b" />
          <h1 style={{ margin: 0, fontSize: '1.45rem' }}>Leaderboard Mini Hackathon</h1>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={onRefresh}
          disabled={loading}
        >
          <RefreshCw size={15} />
          {loading ? 'Memuat...' : 'Segarkan Peringkat'}
        </button>
      </div>

      <div className="leaderboard-card">
        <table className="leaderboard-table">
          <thead>
            <tr>
              <th>Peringkat</th>
              <th>Peserta</th>
              <th>Soal Selesai</th>
              <th>Total Poin</th>
              <th>Submit Terakhir</th>
            </tr>
          </thead>
          <tbody>
            {entries.length === 0 ? (
              <tr>
                <td colSpan={5} style={{ textAlign: 'center', color: 'var(--text-secondary)' }}>
                  Belum ada peserta terdaftar. Jadilah yang pertama meraih poin!
                </td>
              </tr>
            ) : (
              entries.map((entry) => {
                const isSelf = currentUser && entry.username === currentUser.username;
                const rankClass = entry.rank <= 3 ? `rank-badge rank-${entry.rank}` : 'rank-badge';
                return (
                  <tr
                    key={entry.username}
                    style={
                      isSelf
                        ? { background: 'rgba(34, 211, 238, 0.08)' }
                        : undefined
                    }
                  >
                    <td>
                      <span className={rankClass}>{entry.rank}</span>
                    </td>
                    <td style={{ fontWeight: 700 }}>
                      {entry.username}
                      {isSelf && (
                        <span
                          className="badge badge-css"
                          style={{ marginLeft: '0.5rem' }}
                        >
                          Kamu
                        </span>
                      )}
                    </td>
                    <td>{entry.solvedCount} Soal</td>
                    <td style={{ color: 'var(--accent-emerald)', fontWeight: 700 }}>
                      {entry.totalScore} Poin
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
                      {entry.lastSolvedAt ? `${entry.lastSolvedAt} UTC` : '-'}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
