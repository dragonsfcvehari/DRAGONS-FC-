import React, { useState } from 'react';
import { ShieldCheck, UserPlus, Trash2 } from 'lucide-react';
import { useClub } from '../context/ClubContext';

export const AccessControlSection: React.FC = () => {
  const { db, session, grantAccessEmail, revokeAccessEmail } = useClub();
  const [emailInput, setEmailInput] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (!session.isAdmin || !db) {
    return null;
  }

  const { ownerEmail, authorizedEmails } = db.accessControl;

  const handleGrant = async (e: React.FormEvent) => {
    e.preventDefault();
    setErr(null);
    setSaving(true);
    try {
      await grantAccessEmail(emailInput.trim());
      setEmailInput('');
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Unable to grant access.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          Admin Access Control
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Only DRAGON and emails granted access here can see and use Club Settings, Access Control, and Club Management tools.
        </p>
      </div>

      {/* Add Email Form */}
      <form
        onSubmit={handleGrant}
        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4"
      >
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          Grant Admin Access to an Email ID
        </h2>
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="email"
            required
            value={emailInput}
            onChange={(e) => setEmailInput(e.target.value)}
            placeholder="teammate@example.com"
            className="flex-1 px-3.5 py-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <UserPlus className="w-4 h-4" />
            <span>{saving ? 'Granting...' : 'Grant Access'}</span>
          </button>
        </div>
        {err && <p className="text-xs text-red-400">{err}</p>}
      </form>

      {/* Authorized Accounts List */}
      <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden">
        <div className="px-6 py-4 border-b border-[var(--border-subtle)]">
          <h2 className="text-sm font-bold text-[var(--text-primary)]">
            Authorized Accounts
          </h2>
        </div>

        <div className="divide-y divide-[var(--border-subtle)]">
          {/* Primary DRAGON Account */}
          <div className="px-6 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <ShieldCheck className="w-5 h-5 text-[var(--accent)] shrink-0" />
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                  {ownerEmail}
                </div>
                <div className="text-xs text-[var(--accent)] font-medium">
                  DRAGON · Primary Club Owner
                </div>
              </div>
            </div>
            <span className="text-xs text-[var(--text-muted)] shrink-0">Permanent</span>
          </div>

          {authorizedEmails.length === 0 ? (
            <div className="px-6 py-5 text-xs text-[var(--text-muted)]">
              No additional emails granted access yet.
            </div>
          ) : (
            authorizedEmails.map((email) => (
              <div
                key={email}
                className="px-6 py-4 flex items-center justify-between gap-4"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                    {email}
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">
                    Granted Club Settings & Access Control permissions
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => revokeAccessEmail(email)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] text-xs font-medium text-red-400 hover:bg-red-500/10 whitespace-nowrap shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Revoke</span>
                </button>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
