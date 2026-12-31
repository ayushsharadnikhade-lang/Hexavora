import { useEffect, useState } from 'react';
import { Eye, EyeOff, FlaskConical, KeyRound, Lock, ShieldCheck, ShieldAlert } from 'lucide-react';
import { useAccess } from '../ui/AccessContext';

export function AccessGate() {
  const { ready, configured, unlock, setupKeys } = useAccess();

  const [keyInput, setKeyInput] = useState('');
  const [devKeySetup, setDevKeySetup] = useState('');
  const [testerKeySetup, setTesterKeySetup] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lockoutSec, setLockoutSec] = useState(0);

  useEffect(() => {
    if (lockoutSec <= 0) return;
    const id = window.setInterval(() => {
      setLockoutSec((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [lockoutSec]);

  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || lockoutSec > 0) return;
    const trimmed = keyInput.trim();
    if (!trimmed) {
      setError('Enter your access key to continue.');
      return;
    }
    setSubmitting(true);
    setError(null);
    const result = await unlock(trimmed);
    setSubmitting(false);
    if (result.ok) {
      setKeyInput('');
      return;
    }
    setError(result.error || 'Access denied.');
    if (result.retryAfterSec && result.retryAfterSec > 0) {
      setLockoutSec(result.retryAfterSec);
      setKeyInput('');
    }
  };

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || lockoutSec > 0) return;
    const d = devKeySetup.trim();
    const t = testerKeySetup.trim();
    if (d.length < 6 || t.length < 6) {
      setError('Both access keys must be at least 6 characters.');
      return;
    }
    if (d.toLowerCase() === t.toLowerCase()) {
      setError('Developer key and Tester key must be different.');
      return;
    }
    setSubmitting(true);
    setError(null);
    const result = await setupKeys(d, t);
    setSubmitting(false);
    if (result.ok) {
      setDevKeySetup('');
      setTesterKeySetup('');
      return;
    }
    setError(result.error || 'Could not configure access keys.');
    if (result.retryAfterSec && result.retryAfterSec > 0) {
      setLockoutSec(result.retryAfterSec);
    }
  };

  if (!ready) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 bg-[#0B0F13]">
        <div className="flex items-center gap-2.5 text-sm text-[#8C9FB0]">
          <Lock className="w-4 h-4 text-[#A855F7] animate-pulse" aria-hidden="true" />
          <span>Verifying protection wall...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex items-center justify-center p-4 sm:p-8 bg-[#0B0F13] relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_60%_45%_at_50%_30%,rgba(168,85,247,0.12),rgba(11,15,19,0)_70%)]"
      />
      <div className="relative w-full max-w-md rounded-2xl border border-[#2B3744] bg-[#12181E]/95 p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex flex-col items-center text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl border border-[#A855F7]/45 bg-[#A855F7]/12 flex items-center justify-center shadow-[0_0_24px_rgba(168,85,247,0.22)]">
            {configured ? (
              <ShieldCheck className="w-7 h-7 text-[#C084FC]" aria-hidden="true" />
            ) : (
              <KeyRound className="w-7 h-7 text-[#E59A38]" aria-hidden="true" />
            )}
          </div>
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.14em] text-[#C084FC]">
              <FlaskConical className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Under Development · Protected</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-[#F1F5F8] tracking-tight">
              {configured ? 'Access Key Required' : 'Initial Key Setup'}
            </h1>
            <p className="text-xs sm:text-sm text-[#94A3B8] leading-relaxed">
              {configured
                ? 'The 7 Chakras Mythic add-on is currently in private development. Enter your authorized Developer or Tester access key to unlock this workspace.'
                : 'Set your Developer key (full admin + testing) and Tester key (testing only). Both keys are securely hashed on the server and locked immediately.'}
            </p>
          </div>
        </div>

        {configured ? (
          <form onSubmit={(e) => void handleUnlock(e)} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="hexavora-access-key"
                className="block text-xs font-medium text-[#CBD5E1]"
              >
                Access key
              </label>
              <div className="relative">
                <input
                  id="hexavora-access-key"
                  type={showKey ? 'text' : 'password'}
                  value={keyInput}
                  onChange={(e) => {
                    setKeyInput(e.target.value);
                    if (error) setError(null);
                  }}
                  autoComplete="off"
                  spellCheck={false}
                  disabled={submitting || lockoutSec > 0}
                  placeholder="Enter access key"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-xl bg-[#0B0F13] border border-[#2B3744] text-sm text-[#F1F5F8] placeholder:text-[#64748B] focus:outline-none focus:border-[#A855F7] focus:ring-2 focus:ring-[#A855F7]/25 disabled:opacity-50"
                />
                <button
                  type="button"
                  onClick={() => setShowKey((v) => !v)}
                  aria-label={showKey ? 'Hide access key' : 'Show access key'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#8C9FB0] hover:text-[#F1F5F8] cursor-pointer"
                >
                  {showKey ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
              >
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" aria-hidden="true" />
                <span>{lockoutSec > 0 ? `Too many attempts. Locked for ${lockoutSec}s.` : error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || lockoutSec > 0}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#A855F7] text-[#FAF5FF] text-sm font-semibold hover:bg-[#9333EA] transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Lock className="w-4 h-4" aria-hidden="true" />
              <span>
                {lockoutSec > 0
                  ? `Locked (${lockoutSec}s)`
                  : submitting
                    ? 'Verifying...'
                    : 'Unlock Development Section'}
              </span>
            </button>

            <div className="pt-3 border-t border-[#232E38] grid grid-cols-2 gap-2.5 text-[11px] text-[#8C9FB0]">
              <div className="rounded-lg bg-[#0B0F13]/80 border border-[#1F2933] px-3 py-2">
                <span className="block font-semibold text-[#E59A38]">Developer Key</span>
                <span className="block mt-0.5">Full testing + Admin UI/UX</span>
              </div>
              <div className="rounded-lg bg-[#0B0F13]/80 border border-[#1F2933] px-3 py-2">
                <span className="block font-semibold text-[#C084FC]">Tester Key</span>
                <span className="block mt-0.5">7 Chakras testing only</span>
              </div>
            </div>
          </form>
        ) : (
          <form onSubmit={(e) => void handleSetup(e)} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="setup-dev-key"
                className="block text-xs font-medium text-[#E59A38]"
              >
                Developer Access Key (Admin + Testing)
              </label>
              <input
                id="setup-dev-key"
                type={showKey ? 'text' : 'password'}
                value={devKeySetup}
                onChange={(e) => {
                  setDevKeySetup(e.target.value);
                  if (error) setError(null);
                }}
                autoComplete="new-password"
                spellCheck={false}
                placeholder="Minimum 6 characters"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0F13] border border-[#2B3744] text-sm text-[#F1F5F8] placeholder:text-[#64748B] focus:outline-none focus:border-[#E59A38]"
              />
            </div>
            <div className="space-y-1.5">
              <label
                htmlFor="setup-tester-key"
                className="block text-xs font-medium text-[#C084FC]"
              >
                Tester Access Key (Testing Only)
              </label>
              <input
                id="setup-tester-key"
                type={showKey ? 'text' : 'password'}
                value={testerKeySetup}
                onChange={(e) => {
                  setTesterKeySetup(e.target.value);
                  if (error) setError(null);
                }}
                autoComplete="new-password"
                spellCheck={false}
                placeholder="Minimum 6 characters"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0F13] border border-[#2B3744] text-sm text-[#F1F5F8] placeholder:text-[#64748B] focus:outline-none focus:border-[#A855F7]"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-[#94A3B8] cursor-pointer">
              <input
                type="checkbox"
                checked={showKey}
                onChange={(e) => setShowKey(e.target.checked)}
                className="accent-[#A855F7]"
              />
              <span>Show keys while typing</span>
            </label>

            {error && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-500/35 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-200"
              >
                <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-300" aria-hidden="true" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#E59A38] text-[#141008] text-sm font-semibold hover:bg-[#F2AD4E] transition-colors disabled:opacity-50 cursor-pointer"
            >
              <KeyRound className="w-4 h-4" aria-hidden="true" />
              <span>{submitting ? 'Securing keys...' : 'Save & Lock Protection Wall'}</span>
            </button>
            <p className="text-[11px] text-[#64748B] text-center leading-relaxed">
              Tip: You can also set <span className="font-mono text-[#94A3B8]">DEVELOPER_ACCESS_KEY</span> and{' '}
              <span className="font-mono text-[#94A3B8]">TESTER_ACCESS_KEY</span> in Settings &rarr; Secrets for permanent persistence across restarts.
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
