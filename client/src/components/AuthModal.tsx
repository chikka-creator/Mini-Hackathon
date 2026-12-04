import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { loginUser, registerUser } from '../api/client';
import type { User } from '../types';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (user: User) => void;
}

export function AuthModal({ isOpen, onClose, onSuccess }: AuthModalProps) {
  const [mode, setMode] = useState<'login' | 'register'>('register');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError('');

    if (password.length < 8) {
      setError('Password minimal 8 karakter.');
      return;
    }

    setLoading(true);
    try {
      const result =
        mode === 'register'
          ? await registerUser({ username, email, password })
          : await loginUser({ email, password });

      setPassword('');
      onSuccess(result.user);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Autentikasi gagal.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="auth-modal-title">
      <div className="modal-card">
        <div className="modal-header">
          <h2 id="auth-modal-title" style={{ margin: 0, fontSize: '1.2rem' }}>
            {mode === 'register' ? 'Daftar Peserta Hackathon' : 'Masuk ke Akun Peserta'}
          </h2>
          <button
            type="button"
            className="btn btn-ghost"
            onClick={onClose}
            aria-label="Tutup modal"
            style={{ padding: '0.35rem' }}
          >
            <X size={18} />
          </button>
        </div>

        <div className="tab-list" style={{ marginBottom: '1rem' }}>
          <button
            type="button"
            className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Daftar Baru
          </button>
          <button
            type="button"
            className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Sudah Punya Akun
          </button>
        </div>

        {error && (
          <div className="banner-alert error" role="alert">
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <div className="form-group">
              <label htmlFor="auth-username">Username Peserta</label>
              <input
                id="auth-username"
                className="form-input"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="misal: dika_dev"
                minLength={3}
                maxLength={24}
                required
              />
            </div>
          )}

          <div className="form-group">
            <label htmlFor="auth-email">Email</label>
            <input
              id="auth-email"
              className="form-input"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@contoh.id"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="auth-password">Password (minimal 8 karakter)</label>
            <input
              id="auth-password"
              className="form-input"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              minLength={8}
              maxLength={128}
              required
            />
          </div>

          <button
            type="submit"
            className="btn btn-primary"
            style={{ width: '100%', marginTop: '0.5rem' }}
            disabled={loading}
          >
            {loading
              ? 'Memproses...'
              : mode === 'register'
                ? 'Daftar & Mulai Hackathon'
                : 'Masuk'}
          </button>
        </form>
      </div>
    </div>
  );
}
