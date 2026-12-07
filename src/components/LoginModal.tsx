import React, { useState } from 'react';
import { X, Shield, LogIn } from 'lucide-react';
import { useClub } from '../context/ClubContext';

export const LoginModal: React.FC = () => {
  const { loginModalOpen, setLoginModalOpen, loginWithGoogle, db } = useClub();
  const [submitting, setSubmitting] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!loginModalOpen) return null;

  const handleGoogleSignIn = async () => {
    setErr(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      const session = await loginWithGoogle();
      if (session.isOwner) {
        setSuccessMsg('Signed in as DRAGON. Club Settings & Access Control unlocked.');
      } else if (session.isAdmin) {
        setSuccessMsg('Authorized club email verified. Admin sections unlocked.');
      } else {
        setSuccessMsg('Signed in with Google for DRAGONS 🍁 DISCORD.');
      }
      setTimeout(() => {
        setLoginModalOpen(false);
        setSuccessMsg(null);
      }, 900);
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Google sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Club Member Sign In
            </h2>
            <p className="text-sm text-[var(--text-muted)] mt-1">
              Sign in with Google to post in DRAGONS 🍁 DISCORD or unlock DRAGON-authorized club tools.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setLoginModalOpen(false)}
            aria-label="Close sign in dialog"
            className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-4">
          {err && (
            <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
              {err}
            </p>
          )}
          {successMsg && (
            <p className="text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-3 py-2">
              {successMsg}
            </p>
          )}

          <button
            type="button"
            onClick={handleGoogleSignIn}
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2.5 px-4 py-3 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-sm font-semibold transition-colors disabled:opacity-50"
          >
            <LogIn className="w-4 h-4" />
            <span>{submitting ? 'Signing In...' : 'Continue with Google'}</span>
          </button>

          <div className="flex items-center justify-center gap-1.5 text-xs text-[var(--text-muted)] pt-1">
            <Shield className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
            <span>{db?.settings.name || 'DRAGONS FC'} · Firebase Authentication</span>
          </div>
        </div>
      </div>
    </div>
  );
};
