import React, { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { useClub } from '../context/ClubContext';
import { getMatchOutcome } from '../utils/clubEngine';

export const HeadToHeadSection: React.FC = () => {
  const { headToHead } = useClub();
  const [expandedOpponent, setExpandedOpponent] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          Head-to-Head Records
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Historical Dragons FC performance against every external club and opponent team faced.
        </p>
      </div>

      {headToHead.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
          <p className="text-sm text-[var(--text-muted)]">
            No matches against external teams logged yet.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {headToHead.map((record) => {
            const expanded = expandedOpponent === record.opponent;
            const gd = record.goalsFor - record.goalsAgainst;
            return (
              <div
                key={record.opponent}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() =>
                    setExpandedOpponent(expanded ? null : record.opponent)
                  }
                  className="w-full p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-left hover:bg-[var(--bg-surface-2)]/50 transition-colors"
                >
                  <div>
                    <div className="text-base font-bold text-[var(--text-primary)]">
                      DRAGONS 🍁 vs {record.opponent}
                    </div>
                    <div className="text-xs text-[var(--text-muted)] mt-0.5">
                      {record.played} Matches Played · {record.winRate}% Win Rate
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="flex items-center gap-4 text-xs font-mono-num">
                      <div>
                        <span className="text-[var(--text-muted)]">W </span>
                        <span className="font-bold text-emerald-400">{record.wins}</span>
                      </div>
                      <div>
                        <span className="text-[var(--text-muted)]">D </span>
                        <span className="font-bold text-amber-400">{record.draws}</span>
                      </div>
                      <div>
                        <span className="text-[var(--text-muted)]">L </span>
                        <span className="font-bold text-red-400">{record.losses}</span>
                      </div>
                      <div>
                        <span className="text-[var(--text-muted)]">GF/GA </span>
                        <span className="font-bold text-[var(--text-primary)]">
                          {record.goalsFor}/{record.goalsAgainst}
                        </span>
                      </div>
                      <div>
                        <span className="text-[var(--text-muted)]">GD </span>
                        <span className="font-bold text-[var(--text-primary)]">
                          {gd > 0 ? `+${gd}` : gd}
                        </span>
                      </div>
                    </div>

                    {expanded ? (
                      <ChevronUp className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[var(--text-muted)] shrink-0" />
                    )}
                  </div>
                </button>

                {expanded && (
                  <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface-2)]/40 px-5 py-4 divide-y divide-[var(--border-subtle)]">
                    {record.matches.map((m) => {
                      const outcome = getMatchOutcome(m);
                      return (
                        <div
                          key={m.id}
                          className="py-2.5 flex items-center justify-between gap-4 text-xs"
                        >
                          <div>
                            <span className="font-mono-num font-semibold text-[var(--text-primary)]">
                              Game #{m.gameNumber}
                            </span>
                            <span className="text-[var(--text-muted)] mx-2">·</span>
                            <span className="text-[var(--text-muted)]">{m.date}</span>
                            {m.tournamentName && (
                              <>
                                <span className="text-[var(--text-muted)] mx-2">·</span>
                                <span className="text-[var(--accent)]">{m.tournamentName}</span>
                              </>
                            )}
                          </div>
                          <div className="flex items-center gap-3">
                            <span className="font-mono-num text-sm font-bold text-[var(--text-primary)]">
                              {m.homeScore} - {m.awayScore}
                            </span>
                            <span
                              className={`font-bold uppercase ${
                                outcome === 'won'
                                  ? 'text-emerald-400'
                                  : outcome === 'loss'
                                  ? 'text-red-400'
                                  : 'text-amber-400'
                              }`}
                            >
                              {outcome}
                              {m.decidedByPenalties ? ' (P)' : ''}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
