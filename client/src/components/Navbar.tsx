import { Code2, LogIn, LogOut, Trophy, Zap } from 'lucide-react';
import type { User, UserStats } from '../types';

interface NavbarProps {
  activeView: 'challenges' | 'workspace' | 'leaderboard';
  onNavigate: (view: 'challenges' | 'leaderboard') => void;
  user: User | null;
  userStats: UserStats;
  onOpenAuth: () => void;
  onLogout: () => void;
}

export function Navbar({
  activeView,
  onNavigate,
  user,
  userStats,
  onOpenAuth,
  onLogout,
}: NavbarProps) {
  return (
    <header className="navbar">
      <div className="navbar-inner">
        <button
          type="button"
          className="brand-btn"
          onClick={() => onNavigate('challenges')}
        >
          <span className="brand-badge">
            <Zap size={18} />
          </span>
          <span className="brand-text">
            <span className="brand-title">WebHack Pemula</span>
            <span className="brand-sub">Mini Hackathon Web • Edisi Pemula</span>
          </span>
        </button>

        <nav className="nav-tabs" aria-label="Navigasi Utama">
          <button
            type="button"
            className={`nav-tab ${activeView === 'challenges' || activeView === 'workspace' ? 'active' : ''}`}
            onClick={() => onNavigate('challenges')}
          >
            <Code2 size={16} />
            Daftar Soal
          </button>
          <button
            type="button"
            className={`nav-tab ${activeView === 'leaderboard' ? 'active' : ''}`}
            onClick={() => onNavigate('leaderboard')}
          >
            <Trophy size={16} />
            Leaderboard
          </button>
        </nav>

        <div className="nav-user">
          {user ? (
            <>
              <span className="score-pill" title="Total Poin Kamu">
                <Trophy size={14} />
                {userStats.totalScore} Poin
              </span>
              <span className="user-chip">{user.username}</span>
              <button type="button" className="btn btn-ghost" onClick={onLogout}>
                <LogOut size={15} />
                Keluar
              </button>
            </>
          ) : (
            <button type="button" className="btn btn-primary" onClick={onOpenAuth}>
              <LogIn size={15} />
              Masuk / Daftar
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
