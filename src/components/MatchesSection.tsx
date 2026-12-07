import React, { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Star } from 'lucide-react';
import { useClub } from '../context/ClubContext';
import { MatchRecord } from '../types';
import { formatTeamDisplay, getMatchOutcome } from '../utils/clubEngine';
import { MatchFormModal } from './MatchFormModal';

export const MatchesSection: React.FC = () => {
  const { db, session, deleteMatch } = useClub();
  const [filter, setFilter] = useState<'all' | 'external' | 'interclub' | 'tournament'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingMatch, setEditingMatch] = useState<MatchRecord | null>(null);

  const matches = db?.matches || [];

  const filteredMatches = useMemo(() => {
    return [...matches]
      .filter((m) => {
        if (filter === 'external') return m.matchScope === 'external';
        if (filter === 'interclub') return m.matchScope === 'interclub';
        if (filter === 'tournament') return Boolean(m.tournamentId);
        return true;
      })
      .sort((a, b) => b.gameNumber - a.gameNumber);
  }, [matches, filter]);

  const openCreate = () => {
    setEditingMatch(null);
    setModalOpen(true);
  };

  const openEdit = (m: MatchRecord) => {
    setEditingMatch(m);
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            Match Results
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            All Dragons FC games — external fixtures, inter-club matches, and synced tournament matches.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center p-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-x-auto">
            {(
              [
                ['all', 'All Games'],
                ['external', 'vs Other Teams'],
                ['interclub', 'Inter-Club'],
                ['tournament', 'Tournament Games'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  filter === key
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {session.isAdmin && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Log Match</span>
            </button>
          )}
        </div>
      </div>

      {filteredMatches.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
          <p className="text-sm text-[var(--text-muted)]">No matches logged in this category yet.</p>
        </div>
      ) : (
        <div className="space-y-5">
          {filteredMatches.map((m) => {
            const teamA = formatTeamDisplay(m.teamAName, m.matchScope);
            const teamB = formatTeamDisplay(m.teamBName, m.matchScope);
            const outcome = getMatchOutcome(m);
            const homeGoals = m.goals.filter((g) => g.teamSide === 'home');
            const awayGoals = m.goals.filter((g) => g.teamSide === 'away');
            const homePens = m.penaltyShootout.filter((k) => k.teamSide === 'home');
            const awayPens = m.penaltyShootout.filter((k) => k.teamSide === 'away');

            let outcomeLabel = 'Draw';
            let outcomeColor = 'text-amber-400';
            if (m.matchScope === 'interclub') {
              if (outcome === 'won') {
                outcomeLabel = `${teamA} Won`;
                outcomeColor = 'text-emerald-400';
              } else if (outcome === 'loss') {
                outcomeLabel = `${teamB} Won`;
                outcomeColor = 'text-emerald-400';
              }
            } else {
              if (outcome === 'won') {
                outcomeLabel = 'Won';
                outcomeColor = 'text-emerald-400';
              } else if (outcome === 'loss') {
                outcomeLabel = 'Loss';
                outcomeColor = 'text-red-400';
              }
            }

            return (
              <article
                key={m.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-5"
              >
                {/* Top Metadata + Actions */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[var(--text-muted)]">
                    <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                      Game #{m.gameNumber}
                    </span>
                    <span className="mx-2">·</span>
                    <span>{m.date}</span>
                    <span className="mx-2">·</span>
                    <span>
                      {m.matchScope === 'interclub' ? 'Inter-Club Match' : 'External Club Match'}
                    </span>
                    {m.tournamentName && (
                      <>
                        <span className="mx-2">·</span>
                        <span className="text-[var(--accent)] font-medium">
                          {m.tournamentName}
                          {m.stageLabel ? ` (${m.stageLabel})` : ''}
                        </span>
                      </>
                    )}
                    {!m.tournamentName && m.stageLabel && (
                      <>
                        <span className="mx-2">·</span>
                        <span>{m.stageLabel}</span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-bold uppercase ${outcomeColor}`}>
                      {outcomeLabel}
                      {m.decidedByPenalties ? ' (Penalties)' : ''}
                    </span>

                    {session.isAdmin && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(m)}
                          aria-label={`Edit match ${m.gameNumber}`}
                          className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)]"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteMatch(m.id)}
                          aria-label={`Delete match ${m.gameNumber}`}
                          className="p-1.5 rounded text-[var(--text-muted)] hover:text-red-400 hover:bg-[var(--bg-surface-2)]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Scoreline */}
                <div className="grid grid-cols-11 items-center gap-2 py-3 px-4 rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)]">
                  <div className="col-span-4 text-right font-display text-base sm:text-xl font-bold text-[var(--text-primary)] truncate">
                    {teamA}
                  </div>
                  <div className="col-span-3 text-center font-mono-num text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)]">
                    {m.homeScore} - {m.awayScore}
                  </div>
                  <div className="col-span-4 text-left font-display text-base sm:text-xl font-bold text-[var(--text-primary)] truncate">
                    {teamB}
                  </div>
                </div>

                {/* Goal Scorers & Assists */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <div className="text-xs font-semibold text-[var(--text-muted)] mb-2">
                      {teamA} Goals
                    </div>
                    {homeGoals.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)]">No goals</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {homeGoals.map((g) => (
                          <li key={g.id} className="text-xs sm:text-sm text-[var(--text-primary)]">
                            <span className="font-semibold">{g.playerName}</span>
                            {g.isPenalty ? (
                              <span className="text-[var(--accent)] font-semibold ml-1">(pen)</span>
                            ) : (
                              g.assistPlayerName && (
                                <span className="text-[var(--text-muted)] ml-1.5">
                                  · Assist: {g.assistPlayerName}
                                </span>
                              )
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  <div>
                    <div className="text-xs font-semibold text-[var(--text-muted)] mb-2">
                      {teamB} Goals
                    </div>
                    {awayGoals.length === 0 ? (
                      <p className="text-xs text-[var(--text-muted)]">No goals</p>
                    ) : (
                      <ul className="space-y-1.5">
                        {awayGoals.map((g) => (
                          <li key={g.id} className="text-xs sm:text-sm text-[var(--text-primary)]">
                            <span className="font-semibold">{g.playerName}</span>
                            {g.isPenalty ? (
                              <span className="text-[var(--accent)] font-semibold ml-1">(pen)</span>
                            ) : (
                              g.assistPlayerName && (
                                <span className="text-[var(--text-muted)] ml-1.5">
                                  · Assist: {g.assistPlayerName}
                                </span>
                              )
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>

                {/* Penalty Shootout Takers with Green/Red Dots */}
                {m.decidedByPenalties && m.penaltyShootout.length > 0 && (
                  <div className="pt-4 border-t border-[var(--border-subtle)] space-y-3">
                    <div className="text-xs font-semibold text-[var(--text-muted)]">
                      Penalty Shootout Takers (Green = Scored · Red = Missed)
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <div className="text-xs font-semibold text-[var(--text-primary)]">{teamA}</div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                          {homePens.map((k) => (
                            <span
                              key={k.id}
                              className="inline-flex items-center gap-1.5 text-xs text-[var(--text-primary)]"
                            >
                              <span>{k.playerName}</span>
                              <span
                                title={k.scored ? 'Scored' : 'Missed'}
                                aria-label={k.scored ? 'Scored' : 'Missed'}
                                className={`inline-block w-2.5 h-2.5 rounded-full ${
                                  k.scored ? 'bg-emerald-500' : 'bg-red-500'
                                }`}
                              />
                            </span>
                          ))}
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="text-xs font-semibold text-[var(--text-primary)]">{teamB}</div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1.5">
                          {awayPens.map((k) => (
                            <span
                              key={k.id}
                              className="inline-flex items-center gap-1.5 text-xs text-[var(--text-primary)]"
                            >
                              <span>{k.playerName}</span>
                              <span
                                title={k.scored ? 'Scored' : 'Missed'}
                                aria-label={k.scored ? 'Scored' : 'Missed'}
                                className={`inline-block w-2.5 h-2.5 rounded-full ${
                                  k.scored ? 'bg-emerald-500' : 'bg-red-500'
                                }`}
                              />
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Man of the Match */}
                {m.motmPlayerName && (
                  <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center gap-2 text-xs">
                    <Star className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    <span className="text-[var(--text-muted)]">Man of the Match:</span>
                    <span className="font-semibold text-[var(--text-primary)]">
                      {m.motmPlayerName}
                    </span>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <MatchFormModal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          editingMatch={editingMatch}
        />
      )}
    </div>
  );
};
