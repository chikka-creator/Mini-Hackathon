import { useMemo, useState } from 'react';
import { ArrowRight, CheckCircle2, Clock, FileEdit, Sparkles } from 'lucide-react';
import type { ChallengeCategory, ChallengeSummary, User, UserStats } from '../types';

interface ChallengeListProps {
  challenges: ChallengeSummary[];
  userStats: UserStats;
  user: User | null;
  onSelectChallenge: (challengeId: string) => void;
  onOpenAuth: () => void;
}

const CATEGORIES: Array<'Semua' | ChallengeCategory> = [
  'Semua',
  'HTML',
  'CSS',
  'JavaScript',
  'Mini Project',
];

function getCategoryBadgeClass(category: ChallengeCategory): string {
  switch (category) {
    case 'HTML':
      return 'badge badge-html';
    case 'CSS':
      return 'badge badge-css';
    case 'JavaScript':
      return 'badge badge-js';
    case 'Mini Project':
      return 'badge badge-project';
  }
}

export function ChallengeList({
  challenges,
  userStats,
  user,
  onSelectChallenge,
  onOpenAuth,
}: ChallengeListProps) {
  const [selectedCategory, setSelectedCategory] = useState<'Semua' | ChallengeCategory>('Semua');
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return challenges.filter((c) => {
      const catOk = selectedCategory === 'Semua' || c.category === selectedCategory;
      const searchOk =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.summary.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [challenges, selectedCategory, searchQuery]);

  const progressPct =
    userStats.totalChallenges > 0
      ? Math.round((userStats.solvedCount / userStats.totalChallenges) * 100)
      : 0;

  return (
    <section>
      <div className="hero-banner">
        <div>
          <span className="hero-kicker">
            <Sparkles size={14} />
            Tema: Website untuk Pemula
          </span>
          <h1 className="hero-title">Pilih Tantangan & Bangun Web Pertamamu</h1>
          <p className="hero-desc">
            Klik salah satu soal di bawah untuk membuka editor kode HTML, CSS, dan JavaScript
            lengkap dengan preview langsung, hint pemula, dan pengecekan otomatis.
          </p>
          {!user && (
            <div style={{ marginTop: '1rem' }}>
              <button type="button" className="btn btn-primary" onClick={onOpenAuth}>
                Daftar / Masuk untuk Simpan Progres & Raih Poin
              </button>
            </div>
          )}
        </div>

        <div className="hero-progress-box">
          <div className="progress-header">
            <span>Progres Hackathon</span>
            <span>
              {userStats.solvedCount} / {userStats.totalChallenges} Soal
            </span>
          </div>
          <div className="progress-track">
            <div className="progress-fill" style={{ width: `${progressPct}%` }} />
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
            Total Skor Saat Ini:{' '}
            <strong style={{ color: 'var(--accent-emerald)' }}>{userStats.totalScore} Poin</strong>
          </div>
        </div>
      </div>

      <div className="filter-bar">
        <div className="filter-chips" role="group" aria-label="Filter kategori soal">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              className={`filter-chip ${selectedCategory === cat ? 'active' : ''}`}
              onClick={() => setSelectedCategory(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <input
          type="search"
          className="search-input"
          placeholder="Cari judul soal..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          aria-label="Cari soal"
        />
      </div>

      <div className="challenge-grid">
        {filtered.map((challenge) => (
          <button
            key={challenge.id}
            type="button"
            className={`challenge-card ${challenge.status === 'solved' ? 'solved' : ''}`}
            onClick={() => onSelectChallenge(challenge.id)}
          >
            <div className="card-top">
              <div className="badge-group">
                <span className={getCategoryBadgeClass(challenge.category)}>
                  {challenge.category}
                </span>
                <span className="badge badge-level">{challenge.difficulty}</span>
              </div>
              <span className="points-tag">+{challenge.points} Poin</span>
            </div>

            <h2 className="card-title">
              #{challenge.order} {challenge.title}
            </h2>
            <p className="card-summary">{challenge.summary}</p>

            <div className="card-footer">
              <span className={`status-pill ${challenge.status}`}>
                {challenge.status === 'solved' && (
                  <>
                    <CheckCircle2 size={15} /> Selesai
                  </>
                )}
                {challenge.status === 'draft' && (
                  <>
                    <FileEdit size={15} /> Draft Tersimpan
                  </>
                )}
                {challenge.status === 'unstarted' && (
                  <>
                    <Clock size={15} /> ~{challenge.estimatedMinutes} menit
                  </>
                )}
              </span>

              <span style={{ color: 'var(--accent-cyan)', fontWeight: 600, display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                Kerjakan Soal <ArrowRight size={14} />
              </span>
            </div>
          </button>
        ))}
      </div>

      {filtered.length === 0 && (
        <div className="banner-alert info" style={{ marginTop: '1rem' }}>
          <span>Tidak ada soal yang cocok dengan filter pencarian kamu.</span>
        </div>
      )}
    </section>
  );
}
