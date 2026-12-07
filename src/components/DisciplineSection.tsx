import React, { useState } from 'react';
import { Plus, Check, RotateCcw, Trash2, X } from 'lucide-react';
import { useClub } from '../context/ClubContext';

export const DisciplineSection: React.FC = () => {
  const { db, fines, session, createManualFine, toggleFinePaid, deleteManualFine } = useClub();
  const [tab, setTab] = useState<'pending' | 'paid'>('pending');
  const [modalOpen, setModalOpen] = useState(false);

  const players = db?.players || [];
  const [playerId, setPlayerId] = useState(players[0]?.id || '');
  const [reason, setReason] = useState<'inappropriate_behavior' | 'no_show'>('no_show');
  const [opponentTeam, setOpponentTeam] = useState('');
  const [gameNumber, setGameNumber] = useState('1');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [saving, setSaving] = useState(false);

  const pendingFines = fines.filter((f) => f.status === 'pending');
  const paidFines = fines.filter((f) => f.status === 'paid');

  const pendingTotal = pendingFines.reduce((sum, f) => sum + f.amount, 0);
  const paidTotal = paidFines.reduce((sum, f) => sum + f.amount, 0);

  const handleOpenAdd = () => {
    setPlayerId(players[0]?.id || '');
    setReason('no_show');
    setOpponentTeam('');
    setGameNumber(String((db?.matches.length || 0) + 1));
    setDate(new Date().toISOString().slice(0, 10));
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!playerId) return;
    setSaving(true);
    try {
      await createManualFine({
        playerId,
        reason,
        opponentTeam: opponentTeam.trim() || 'Matchday Squad',
        gameNumber: Math.max(1, Number(gameNumber) || 1),
        date,
      });
      setModalOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            Club Discipline & Fines
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Yellow Card = 50 Rs · Red Card = 100 Rs · Inappropriate Behavior with Teammates = 100 Rs · Confirmed Yes & Absent = 200 Rs
          </p>
        </div>

        {session.isAdmin && (
          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Add Behavior / Absence Fine</span>
          </button>
        )}
      </div>

      {/* Summary & Tabs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between">
          <div>
            <div className="text-xs text-[var(--text-muted)]">Pending Club Fines</div>
            <div className="font-mono-num text-2xl font-bold text-red-400 mt-1">
              {pendingTotal} Rs
            </div>
          </div>
          <div className="text-xs text-[var(--text-muted)] font-mono-num">
            {pendingFines.length} Cases
          </div>
        </div>

        <div className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center justify-between">
          <div>
            <div className="text-xs text-[var(--text-muted)]">Total Fines Paid</div>
            <div className="font-mono-num text-2xl font-bold text-emerald-400 mt-1">
              {paidTotal} Rs
            </div>
          </div>
          <div className="text-xs text-[var(--text-muted)] font-mono-num">
            {paidFines.length} Paid
          </div>
        </div>
      </div>

      {/* Segmented Switch */}
      <div className="inline-flex items-center p-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <button
          type="button"
          onClick={() => setTab('pending')}
          className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'pending'
              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          Pending Fines ({pendingFines.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('paid')}
          className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
            tab === 'paid'
              ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
              : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
          }`}
        >
          Paid Fines ({paidFines.length})
        </button>
      </div>

      {/* Pending Fines Table: Name, Amount, Reason, Team Fined Against, Game Number */}
      {tab === 'pending' ? (
        pendingFines.length === 0 ? (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
            <p className="text-sm text-[var(--text-muted)]">No pending fines. Clean discipline sheet.</p>
          </div>
        ) : (
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[680px]">
              <thead>
                <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                  <th className="py-3 px-4 font-semibold">Player Name</th>
                  <th className="py-3 px-4 font-semibold">Reason</th>
                  <th className="py-3 px-4 font-semibold">Team Fined Against</th>
                  <th className="py-3 px-4 font-semibold text-right">Game #</th>
                  <th className="py-3 px-4 font-semibold text-right">Pending Amount</th>
                  {session.isAdmin && <th className="py-3 px-4 font-semibold text-right">Action</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                {pendingFines.map((fine) => (
                  <tr key={fine.id} className="hover:bg-[var(--bg-surface-2)]/50">
                    <td className="py-3.5 px-4 font-semibold text-[var(--text-primary)]">
                      {fine.playerName}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[var(--text-muted)]">
                      {fine.reasonLabel}
                    </td>
                    <td className="py-3.5 px-4 text-xs text-[var(--text-primary)]">
                      {fine.opponentTeam}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num text-xs text-[var(--text-primary)]">
                      Game #{fine.gameNumber}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono-num font-bold text-red-400">
                      {fine.amount} Rs
                    </td>
                    {session.isAdmin && (
                      <td className="py-3.5 px-4 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => toggleFinePaid(fine.id)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap"
                          >
                            <Check className="w-3 h-3" />
                            <span>Mark Paid</span>
                          </button>
                          {!fine.isAutoLinked && (
                            <button
                              type="button"
                              onClick={() => deleteManualFine(fine.id)}
                              className="p-1.5 rounded text-[var(--text-muted)] hover:text-red-400"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )
      ) : /* Paid Fines Table: ONLY shows Name of person and Amount he paid */
      paidFines.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
          <p className="text-sm text-[var(--text-muted)]">No paid fines recorded yet.</p>
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-x-auto max-w-2xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                <th className="py-3 px-4 font-semibold">Player Name</th>
                <th className="py-3 px-4 font-semibold text-right">Amount Paid</th>
                {session.isAdmin && <th className="py-3 px-4 font-semibold text-right">Action</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
              {paidFines.map((fine) => (
                <tr key={fine.id} className="hover:bg-[var(--bg-surface-2)]/50">
                  <td className="py-3.5 px-4 font-semibold text-[var(--text-primary)]">
                    {fine.playerName}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono-num font-bold text-emerald-400">
                    {fine.amount} Rs
                  </td>
                  {session.isAdmin && (
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => toggleFinePaid(fine.id)}
                        title="Move back to Pending"
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[var(--border-subtle)] text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)] whitespace-nowrap"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Undo</span>
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Manual Fine Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Log Discipline Fine
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-lg text-[var(--text-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">Player</label>
                <select
                  value={playerId}
                  required
                  onChange={(e) => setPlayerId(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                >
                  {players.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">Violation</label>
                <select
                  value={reason}
                  onChange={(e) =>
                    setReason(e.target.value as 'inappropriate_behavior' | 'no_show')
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                >
                  <option value="no_show">Confirmed Yes & Absent (200 Rs)</option>
                  <option value="inappropriate_behavior">
                    Inappropriate Behavior with Teammates (100 Rs)
                  </option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">
                    Against Team / Match
                  </label>
                  <input
                    type="text"
                    required
                    value={opponentTeam}
                    onChange={(e) => setOpponentTeam(e.target.value)}
                    placeholder="e.g. Multan Eagles"
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">
                    Game Number
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={gameNumber}
                    onChange={(e) => setGameNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[var(--text-muted)] mb-1">Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-muted)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold"
                >
                  {saving ? 'Saving...' : 'Save Fine'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
