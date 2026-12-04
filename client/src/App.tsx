import { useCallback, useEffect, useState } from 'react';
import {
  fetchChallengeDetail,
  fetchChallenges,
  fetchLeaderboard,
  fetchSession,
  logoutUser,
} from './api/client';
import { AuthModal } from './components/AuthModal';
import { ChallengeList } from './components/ChallengeList';
import { ChallengeWorkspace } from './components/ChallengeWorkspace';
import { Leaderboard } from './components/Leaderboard';
import { Navbar } from './components/Navbar';
import type {
  ChallengeDetail,
  ChallengeSummary,
  LeaderboardEntry,
  User,
  UserStats,
} from './types';

export function App() {
  const [view, setView] = useState<'challenges' | 'workspace' | 'leaderboard'>('challenges');
  const [user, setUser] = useState<User | null>(null);
  const [challenges, setChallenges] = useState<ChallengeSummary[]>([]);
  const [userStats, setUserStats] = useState<UserStats>({
    totalScore: 0,
    solvedCount: 0,
    totalChallenges: 0,
  });
  const [selectedChallenge, setSelectedChallenge] = useState<ChallengeDetail | null>(null);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingLeaderboard, setLoadingLeaderboard] = useState(false);
  const [errorBanner, setErrorBanner] = useState('');
  const [authModalOpen, setAuthModalOpen] = useState(false);

  const loadChallenges = useCallback(async () => {
    const data = await fetchChallenges();
    setChallenges(data.challenges);
    setUserStats(data.userStats);
  }, []);

  const loadLeaderboard = useCallback(async () => {
    setLoadingLeaderboard(true);
    try {
      const data = await fetchLeaderboard();
      setLeaderboard(data.entries);
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal memuat leaderboard.');
    } finally {
      setLoadingLeaderboard(false);
    }
  }, []);

  useEffect(() => {
    async function bootstrap() {
      try {
        const session = await fetchSession();
        setUser(session.user);
        await loadChallenges();
      } catch (err) {
        setErrorBanner(err instanceof Error ? err.message : 'Gagal memuat aplikasi.');
      } finally {
        setLoading(false);
      }
    }
    void bootstrap();
  }, [loadChallenges]);

  async function handleSelectChallenge(challengeId: string) {
    setErrorBanner('');
    try {
      const data = await fetchChallengeDetail(challengeId);
      setSelectedChallenge(data.challenge);
      setView('workspace');
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Gagal membuka soal.');
    }
  }

  async function handleAuthSuccess(loggedInUser: User) {
    setUser(loggedInUser);
    await loadChallenges();
    if (view === 'workspace' && selectedChallenge) {
      const detail = await fetchChallengeDetail(selectedChallenge.id);
      setSelectedChallenge(detail.challenge);
    }
  }

  async function handleLogout() {
    try {
      await logoutUser();
    } finally {
      setUser(null);
      setSelectedChallenge(null);
      setUserStats((prev) => ({ ...prev, totalScore: 0, solvedCount: 0 }));
      window.location.href = '/';
    }
  }

  function handleNavigate(target: 'challenges' | 'leaderboard') {
    setErrorBanner('');
    setView(target);
    if (target === 'leaderboard') {
      void loadLeaderboard();
    } else {
      void loadChallenges();
    }
  }

  return (
    <div className="app-shell">
      <Navbar
        activeView={view}
        onNavigate={handleNavigate}
        user={user}
        userStats={userStats}
        onOpenAuth={() => setAuthModalOpen(true)}
        onLogout={() => void handleLogout()}
      />

      <main className="main-content">
        {errorBanner && (
          <div className="banner-alert error" role="alert">
            <span>{errorBanner}</span>
            <button type="button" className="btn btn-ghost" onClick={() => setErrorBanner('')}>
              Tutup
            </button>
          </div>
        )}

        {loading ? (
          <p style={{ color: 'var(--text-secondary)' }}>Memuat soal hackathon...</p>
        ) : (
          <>
            {view === 'challenges' && (
              <ChallengeList
                challenges={challenges}
                userStats={userStats}
                user={user}
                onSelectChallenge={(id) => void handleSelectChallenge(id)}
                onOpenAuth={() => setAuthModalOpen(true)}
              />
            )}

            {view === 'workspace' && selectedChallenge && (
              <ChallengeWorkspace
                challenge={selectedChallenge}
                user={user}
                onBack={() => handleNavigate('challenges')}
                onOpenAuth={() => setAuthModalOpen(true)}
                onSubmitted={() => void loadChallenges()}
                onGoLeaderboard={() => handleNavigate('leaderboard')}
              />
            )}

            {view === 'leaderboard' && (
              <Leaderboard
                entries={leaderboard}
                currentUser={user}
                loading={loadingLeaderboard}
                onRefresh={() => void loadLeaderboard()}
              />
            )}
          </>
        )}
      </main>

      <AuthModal
        isOpen={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={(u) => void handleAuthSuccess(u)}
      />
    </div>
  );
}
