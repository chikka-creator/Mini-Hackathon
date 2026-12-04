import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import CodeMirror from '@uiw/react-codemirror';
import { oneDark } from '@codemirror/theme-one-dark';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  Keyboard,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
  Save,
  Send,
  ShieldCheck,
  Terminal,
  X,
  XCircle,
} from 'lucide-react';
import { checkChallenge, saveDraft, submitChallenge } from '../api/client';
import { getEditorExtensions, HTML_SHORTCUTS, type CodeTab } from '../editor/extensions';
import type {
  ChallengeDetail,
  SandboxLog,
  SandboxTestResult,
  User,
} from '../types';
import { SandboxPreview } from './SandboxPreview';

interface ChallengeWorkspaceProps {
  challenge: ChallengeDetail;
  user: User | null;
  onBack: () => void;
  onOpenAuth: () => void;
  onSubmitted: () => void;
  onGoLeaderboard: () => void;
}

type LeftTab = 'guide' | 'hints';
type OutputTab = 'preview' | 'console';

interface CheckerSummary {
  state: 'idle' | 'checking' | 'pass' | 'fail';
  message: string;
}

export function ChallengeWorkspace({
  challenge,
  user,
  onBack,
  onOpenAuth,
  onSubmitted,
  onGoLeaderboard,
}: ChallengeWorkspaceProps) {
  const [htmlCode, setHtmlCode] = useState(
    challenge.submission?.htmlCode ?? challenge.starterCode.html
  );
  const [cssCode, setCssCode] = useState(
    challenge.submission?.cssCode ?? challenge.starterCode.css
  );
  const [jsCode, setJsCode] = useState(
    challenge.submission?.jsCode ?? challenge.starterCode.js
  );

  const [activeCodeTab, setActiveCodeTab] = useState<CodeTab>('html');
  const [activeLeftTab, setActiveLeftTab] = useState<LeftTab>('guide');
  const [activeOutputTab, setActiveOutputTab] = useState<OutputTab>('preview');
  const [revealedHints, setRevealedHints] = useState<number>(0);
  const [confirmReset, setConfirmReset] = useState(false);

  const [runId, setRunId] = useState(1);
  const [shouldRunTests, setShouldRunTests] = useState(false);
  const [testResults, setTestResults] = useState<SandboxTestResult[]>([]);
  const [logs, setLogs] = useState<SandboxLog[]>([]);
  const [isChecking, setIsChecking] = useState(false);
  const [checkerSummary, setCheckerSummary] = useState<CheckerSummary>({
    state: 'idle',
    message: 'Klik "Jalankan Tes & Cek" untuk mengecek apakah codingan kamu sudah benar.',
  });

  const [statusMessage, setStatusMessage] = useState<{
    type: 'info' | 'error' | 'success';
    text: string;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successModalText, setSuccessModalText] = useState<string | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);

  const loadedChallengeIdRef = useRef<string | null>(null);
  const debounceTimerRef = useRef<number | null>(null);
  const checkWatchdogRef = useRef<number | null>(null);
  const latestCodeRef = useRef({ htmlCode, cssCode, jsCode });
  latestCodeRef.current = { htmlCode, cssCode, jsCode };

  const clearWatchdog = useCallback(() => {
    if (checkWatchdogRef.current !== null) {
      window.clearTimeout(checkWatchdogRef.current);
      checkWatchdogRef.current = null;
    }
  }, []);

  // Sync state when opening a different challenge (or when a saved server submission arrives)
  useEffect(() => {
    const isNewChallenge = loadedChallengeIdRef.current !== challenge.id;
    if (!isNewChallenge && !challenge.submission) {
      return;
    }
    loadedChallengeIdRef.current = challenge.id;

    clearWatchdog();
    setHtmlCode(challenge.submission?.htmlCode ?? challenge.starterCode.html);
    setCssCode(challenge.submission?.cssCode ?? challenge.starterCode.css);
    setJsCode(challenge.submission?.jsCode ?? challenge.starterCode.js);
    setTestResults([]);
    setLogs([]);
    setIsChecking(false);
    setCheckerSummary({
      state: 'idle',
      message: 'Klik "Jalankan Tes & Cek" untuk mengecek apakah codingan kamu sudah benar.',
    });
    setRevealedHints(0);
    setConfirmReset(false);
    setStatusMessage(null);
    setSuccessModalText(null);
    setShouldRunTests(false);
    setRunId((n) => n + 1);
  }, [challenge, clearWatchdog]);

  useEffect(() => {
    return () => {
      clearWatchdog();
    };
  }, [clearWatchdog]);

  // Debounced live preview refresh while typing
  useEffect(() => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
    }
    debounceTimerRef.current = window.setTimeout(() => {
      debounceTimerRef.current = null;
      setShouldRunTests(false);
      setRunId((n) => n + 1);
    }, 450);
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        debounceTimerRef.current = null;
      }
    };
  }, [htmlCode, cssCode, jsCode]);

  const handleSandboxResult = useCallback(
    async (payload: { runId: number; testResults: SandboxTestResult[]; logs: SandboxLog[] }) => {
      setLogs(payload.logs);
      if (payload.testResults.length === 0) {
        return;
      }

      clearWatchdog();
      setTestResults(payload.testResults);

      const passedCount = payload.testResults.filter((t) => t.passed).length;
      const total = challenge.tests.length;
      const sandboxAllPassed = passedCount === total;

      if (!sandboxAllPassed) {
        setIsChecking(false);
        setCheckerSummary({
          state: 'fail',
          message: `Belum semua benar (${passedCount}/${total} kriteria lulus). Perbaiki bagian yang bertanda merah di bawah.`,
        });
        return;
      }

      if (user) {
        try {
          const code = latestCodeRef.current;
          const serverRes = await checkChallenge(challenge.id, {
            htmlCode: code.htmlCode,
            cssCode: code.cssCode,
            jsCode: code.jsCode,
            testResults: payload.testResults,
          });
          setIsChecking(false);
          setCheckerSummary({
            state: serverRes.ok ? 'pass' : 'fail',
            message: serverRes.message,
          });
          return;
        } catch {
          // Fallback cleanly to sandbox result if server check call fails transiently
        }
      }

      setIsChecking(false);
      setCheckerSummary({
        state: 'pass',
        message: user
          ? `Semua kriteria benar (${passedCount}/${total} lulus)! Codingan kamu siap disubmit.`
          : `Semua kriteria benar (${passedCount}/${total} lulus)! Masuk / Daftar untuk mengirim solusi dan klaim poin.`,
      });
    },
    [challenge.id, challenge.tests.length, clearWatchdog, user]
  );

  function handleRunTests() {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    clearWatchdog();
    setActiveLeftTab('guide');
    setStatusMessage(null);
    setIsChecking(true);
    setCheckerSummary({
      state: 'checking',
      message: 'Sedang memeriksa HTML, CSS, dan JavaScript kamu...',
    });
    setShouldRunTests(true);
    setRunId((n) => n + 1);

    checkWatchdogRef.current = window.setTimeout(() => {
      checkWatchdogRef.current = null;
      setIsChecking(false);
      setCheckerSummary({
        state: 'fail',
        message: 'Checker sandbox tidak merespons tepat waktu. Coba klik "Jalankan Tes & Cek" lagi atau muat ulang halaman.',
      });
    }, 4500);
  }

  async function handleSaveDraft() {
    if (!user) {
      onOpenAuth();
      return;
    }
    setIsSaving(true);
    setStatusMessage(null);
    try {
      const res = await saveDraft(challenge.id, { htmlCode, cssCode, jsCode });
      setStatusMessage({ type: 'info', text: res.message });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal menyimpan draft.',
      });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleSubmitSolution() {
    if (!user) {
      onOpenAuth();
      return;
    }
    if (testResults.length !== challenge.tests.length) {
      setStatusMessage({
        type: 'error',
        text: 'Klik "Jalankan Tes & Cek" terlebih dahulu untuk memeriksa kode kamu.',
      });
      return;
    }
    const allPassed = testResults.every((t) => t.passed);
    if (!allPassed) {
      setStatusMessage({
        type: 'error',
        text: 'Masih ada kriteria tes yang belum lulus. Cek daftar kriteria di panel kiri.',
      });
      return;
    }

    setIsSubmitting(true);
    setStatusMessage(null);
    try {
      const res = await submitChallenge(challenge.id, {
        htmlCode,
        cssCode,
        jsCode,
        testResults,
      });
      setSuccessModalText(res.message);
      onSubmitted();
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Gagal mengirim solusi.',
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleConfirmReset() {
    clearWatchdog();
    setHtmlCode(challenge.starterCode.html);
    setCssCode(challenge.starterCode.css);
    setJsCode(challenge.starterCode.js);
    setTestResults([]);
    setIsChecking(false);
    setCheckerSummary({
      state: 'idle',
      message: 'Kode dikembalikan ke template awal. Klik "Jalankan Tes & Cek" untuk mengecek.',
    });
    setConfirmReset(false);
    setStatusMessage({ type: 'info', text: 'Kode dikembalikan ke template awal.' });
  }

  const allTestsPassed =
    testResults.length === challenge.tests.length &&
    testResults.every((t) => t.passed) &&
    checkerSummary.state === 'pass';

  const currentCode =
    activeCodeTab === 'html' ? htmlCode : activeCodeTab === 'css' ? cssCode : jsCode;

  const currentExtensions = useMemo(
    () => getEditorExtensions(activeCodeTab),
    [activeCodeTab]
  );

  function handleCodeChange(val: string) {
    clearWatchdog();
    setIsChecking(false);
    setTestResults([]);
    setCheckerSummary({
      state: 'idle',
      message: 'Kode berubah — klik "Jalankan Tes & Cek" untuk memeriksa ulang.',
    });
    if (activeCodeTab === 'html') setHtmlCode(val);
    else if (activeCodeTab === 'css') setCssCode(val);
    else setJsCode(val);
  }

  return (
    <section>
      <div className="workspace-header">
        <div className="workspace-title-group">
          <button type="button" className="btn btn-ghost" onClick={onBack}>
            <ArrowLeft size={16} />
            Kembali ke Daftar Soal
          </button>
          <span className="badge badge-level">{challenge.category}</span>
          <h1 style={{ margin: 0, fontSize: '1.25rem' }}>
            #{challenge.order} {challenge.title}
          </h1>
          <span className="points-tag">+{challenge.points} Poin</span>
        </div>

        <div className="workspace-actions">
          {confirmReset ? (
            <>
              <button type="button" className="btn btn-secondary" onClick={handleConfirmReset}>
                Ya, Reset Kode
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setConfirmReset(false)}
              >
                Batal
              </button>
            </>
          ) : (
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setConfirmReset(true)}
            >
              <RotateCcw size={15} />
              Reset Kode
            </button>
          )}

          <button
            type="button"
            className="btn btn-secondary"
            onClick={handleSaveDraft}
            disabled={isSaving}
          >
            <Save size={15} />
            {isSaving ? 'Menyimpan...' : 'Simpan Draft'}
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={handleRunTests}
            disabled={isChecking}
          >
            {isChecking ? <Loader2 size={15} /> : <Play size={15} />}
            {isChecking ? 'Memeriksa...' : 'Jalankan Tes & Cek'}
          </button>

          <button
            type="button"
            className="btn btn-success"
            onClick={handleSubmitSolution}
            disabled={isSubmitting || !allTestsPassed}
            title={
              allTestsPassed
                ? 'Kirim solusi untuk klaim poin'
                : 'Jalankan tes dan pastikan semua kriteria lulus'
            }
          >
            <Send size={15} />
            {isSubmitting ? 'Mengirim...' : 'Kirim Solusi'}
          </button>
        </div>
      </div>

      {statusMessage && (
        <div className={`banner-alert ${statusMessage.type}`} role="status">
          <span>{statusMessage.text}</span>
        </div>
      )}

      <div className="workspace-grid">
        {/* Panel Kiri: Checker, Kriteria Tes, Instruksi, Hint */}
        <div className="panel">
          <div className="panel-tabs">
            <div className="tab-list">
              <button
                type="button"
                className={`tab-btn ${activeLeftTab === 'guide' ? 'active' : ''}`}
                onClick={() => setActiveLeftTab('guide')}
              >
                Panduan & Checker
              </button>
              <button
                type="button"
                className={`tab-btn ${activeLeftTab === 'hints' ? 'active' : ''}`}
                onClick={() => setActiveLeftTab('hints')}
              >
                <Lightbulb size={14} />
                Hint Pemula ({challenge.hints.length})
              </button>
            </div>
          </div>

          <div className="panel-body">
            {activeLeftTab === 'guide' ? (
              <>
                <div className={`checker-card ${checkerSummary.state}`} role="status" aria-live="polite">
                  <div className="checker-card-title">
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      <ShieldCheck size={17} />
                      Checker Kode Peserta
                    </span>
                    <span style={{ fontSize: '0.82rem' }}>
                      {testResults.filter((t) => t.passed).length}/{challenge.tests.length} Lulus
                    </span>
                  </div>
                  <div style={{ fontSize: '0.86rem', color: 'var(--text-primary)' }}>
                    {checkerSummary.message}
                  </div>
                </div>

                <h2 style={{ fontSize: '0.96rem', marginTop: 0, marginBottom: '0.6rem' }}>
                  Kriteria Penilaian
                </h2>
                <div className="test-list" style={{ marginBottom: '1.25rem' }}>
                  {challenge.tests.map((test) => {
                    const res = testResults.find((r) => r.id === test.id);
                    const stateClass = res ? (res.passed ? 'pass' : 'fail') : '';
                    return (
                      <div key={test.id} className={`test-item ${stateClass}`}>
                        {res ? (
                          res.passed ? (
                            <CheckCircle2 size={17} color="#10b981" style={{ flexShrink: 0 }} />
                          ) : (
                            <XCircle size={17} color="#f43f5e" style={{ flexShrink: 0 }} />
                          )
                        ) : (
                          <span
                            style={{
                              width: 17,
                              height: 17,
                              borderRadius: '50%',
                              border: '2px solid var(--border-strong)',
                              flexShrink: 0,
                              marginTop: 2,
                            }}
                          />
                        )}
                        <div>
                          <div>{test.label}</div>
                          {res?.error && (
                            <div style={{ fontSize: '0.78rem', color: '#fda4af', marginTop: 3 }}>
                              {res.error}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <h2 style={{ fontSize: '0.96rem', marginBottom: '0.4rem' }}>Langkah Pengerjaan</h2>
                <p style={{ marginTop: 0, color: 'var(--text-secondary)', fontSize: '0.88rem' }}>
                  {challenge.summary}
                </p>
                <ol className="instruction-list">
                  {challenge.instructions.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              </>
            ) : (
              <div>
                <p style={{ marginTop: 0, color: 'var(--text-secondary)' }}>
                  Butuh petunjuk? Buka hint satu per satu jika kamu merasa kesulitan.
                </p>
                {challenge.hints.slice(0, revealedHints).map((hint, idx) => (
                  <div key={idx} className="hint-box">
                    <strong>Hint #{idx + 1}:</strong> {hint}
                  </div>
                ))}
                {revealedHints < challenge.hints.length ? (
                  <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={() => setRevealedHints((c) => c + 1)}
                  >
                    <Lightbulb size={15} />
                    Tampilkan Hint #{revealedHints + 1}
                  </button>
                ) : (
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    Semua hint untuk soal ini sudah ditampilkan.
                  </p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Kolom Kanan: Editor Kode + Live Preview */}
        <div className="right-column">
          <div className="panel">
            <div className="panel-tabs">
              <div className="tab-list">
                <button
                  type="button"
                  className={`tab-btn ${activeCodeTab === 'html' ? 'active' : ''}`}
                  onClick={() => setActiveCodeTab('html')}
                >
                  index.html
                </button>
                <button
                  type="button"
                  className={`tab-btn ${activeCodeTab === 'css' ? 'active' : ''}`}
                  onClick={() => setActiveCodeTab('css')}
                >
                  style.css
                </button>
                <button
                  type="button"
                  className={`tab-btn ${activeCodeTab === 'js' ? 'active' : ''}`}
                  onClick={() => setActiveCodeTab('js')}
                >
                  script.js
                </button>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <button
                  type="button"
                  className="tab-btn"
                  onClick={() => setShowShortcuts(true)}
                  title="Lihat semua shortcut HTML & Emmet"
                  style={{ border: '1px solid var(--border-subtle)', fontSize: '0.76rem' }}
                >
                  <Keyboard size={14} />
                  Shortcut HTML (Emmet)
                </button>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                  Tab / Enter = Expand Emmet
                </span>
              </div>
            </div>

            <div className="editor-wrapper">
              <CodeMirror
                value={currentCode}
                height="360px"
                theme={oneDark}
                extensions={currentExtensions}
                indentWithTab={false}
                onChange={handleCodeChange}
                basicSetup={{
                  lineNumbers: true,
                  foldGutter: false,
                  highlightActiveLine: true,
                  autocompletion: false,
                  closeBrackets: true,
                }}
              />
            </div>
          </div>

          <div className="panel" style={{ position: 'relative' }}>
            <div className="panel-tabs">
              <div className="tab-list">
                <button
                  type="button"
                  className={`tab-btn ${activeOutputTab === 'preview' ? 'active' : ''}`}
                  onClick={() => setActiveOutputTab('preview')}
                >
                  <Eye size={14} />
                  Live Preview
                </button>
                <button
                  type="button"
                  className={`tab-btn ${activeOutputTab === 'console' ? 'active' : ''}`}
                  onClick={() => setActiveOutputTab('console')}
                >
                  <Terminal size={14} />
                  Console ({logs.length})
                </button>
              </div>
              <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                Sandbox Terisolasi
              </span>
            </div>

            <div className={`preview-container ${activeOutputTab === 'preview' ? '' : 'offscreen'}`}>
              <SandboxPreview
                htmlCode={htmlCode}
                cssCode={cssCode}
                jsCode={jsCode}
                tests={challenge.tests}
                runId={runId}
                shouldRunTests={shouldRunTests}
                onResult={(p) => void handleSandboxResult(p)}
              />
            </div>

            {activeOutputTab === 'console' && (
              <div className="console-box">
                {logs.length === 0 ? (
                  <span style={{ color: 'var(--text-muted)' }}>
                    Belum ada output console. Gunakan console.log() di script.js untuk debug.
                  </span>
                ) : (
                  logs.map((entry, idx) => (
                    <div key={idx} className={`console-line ${entry.level}`}>
                      [{entry.level}] {entry.text}
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {showShortcuts && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="shortcuts-title">
          <div className="modal-card" style={{ maxWidth: 640, maxHeight: '85vh', overflowY: 'auto' }}>
            <div className="modal-header">
              <h2 id="shortcuts-title" style={{ margin: 0, fontSize: '1.15rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Keyboard size={18} color="#22d3ee" />
                Semua Shortcut HTML, Emmet & Editor
              </h2>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setShowShortcuts(false)}
                aria-label="Tutup panduan shortcut"
                style={{ padding: '0.35rem' }}
              >
                <X size={18} />
              </button>
            </div>
            <p style={{ marginTop: 0, color: 'var(--text-secondary)', fontSize: '0.86rem' }}>
              Ketik singkatan di editor lalu tekan <strong>Tab</strong> (atau <strong>Ctrl+E</strong>) untuk mengembangkan tag HTML & CSS secara otomatis.
            </p>
            <div className="shortcut-list">
              {HTML_SHORTCUTS.map((item) => (
                <div key={item.keys} className="shortcut-row">
                  <code className="shortcut-key">{item.keys}</code>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.86rem' }}>{item.desc}</div>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>{item.example}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {successModalText && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-card" style={{ textAlign: 'center' }}>
            <CheckCircle2 size={48} color="#10b981" style={{ marginBottom: '0.75rem' }} />
            <h2 style={{ margin: '0 0 0.5rem' }}>Solusi Diterima!</h2>
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1.25rem' }}>
              {successModalText}
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
              <button type="button" className="btn btn-secondary" onClick={onBack}>
                Pilih Soal Lain
              </button>
              <button type="button" className="btn btn-primary" onClick={onGoLeaderboard}>
                Lihat Leaderboard
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
