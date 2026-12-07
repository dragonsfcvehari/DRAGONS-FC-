import React from 'react';
import { Trophy, Award, Flame } from 'lucide-react';
import { useClub } from '../context/ClubContext';
import { PlayerAvatar } from './AvatarOrCrest';

export const MilestonesSection: React.FC = () => {
  const { clubMilestones, playerMilestones } = useClub();

  if (!clubMilestones) return null;

  return (
    <div className="space-y-12">
      {/* CLUB MILESTONES */}
      <section className="space-y-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            Club Milestones
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Official Dragons FC club record against external opponents, trophies, and recent five-match form.
          </p>
        </div>

        {/* Core Club Totals */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="text-xs text-[var(--text-muted)]">Games Played</div>
            <div className="font-mono-num text-2xl font-bold text-[var(--text-primary)] mt-1">
              {clubMilestones.totalGames}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="text-xs text-[var(--text-muted)]">Total Wins</div>
            <div className="font-mono-num text-2xl font-bold text-emerald-400 mt-1">
              {clubMilestones.wins}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="text-xs text-[var(--text-muted)]">Total Draws</div>
            <div className="font-mono-num text-2xl font-bold text-amber-400 mt-1">
              {clubMilestones.draws}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="text-xs text-[var(--text-muted)]">Total Losses</div>
            <div className="font-mono-num text-2xl font-bold text-red-400 mt-1">
              {clubMilestones.losses}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="text-xs text-[var(--text-muted)]">Goals Scored</div>
            <div className="font-mono-num text-2xl font-bold text-[var(--text-primary)] mt-1">
              {clubMilestones.goalsScored}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="text-xs text-[var(--text-muted)]">Goals Conceded</div>
            <div className="font-mono-num text-2xl font-bold text-[var(--text-primary)] mt-1">
              {clubMilestones.goalsConceded}
            </div>
          </div>
          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="text-xs text-[var(--text-muted)]">Clean Sheets</div>
            <div className="font-mono-num text-2xl font-bold text-emerald-400 mt-1">
              {clubMilestones.cleanSheets}
            </div>
          </div>
        </div>

        {/* Trophies + Biggest Win / Loss */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Trophies Breakdown */}
          <div className="p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-[var(--text-primary)] flex items-center gap-2">
                <Trophy className="w-4 h-4 text-[var(--accent)]" />
                <span>Total Trophies</span>
              </h3>
              <span className="font-mono-num text-2xl font-bold text-[var(--accent)]">
                {clubMilestones.trophies.total}
              </span>
            </div>
            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-[var(--border-subtle)]">
              <div>
                <div className="text-xs text-[var(--text-muted)]">1st Position</div>
                <div className="font-mono-num text-xl font-bold text-amber-400 mt-0.5">
                  {clubMilestones.trophies.first}
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-muted)]">2nd Position</div>
                <div className="font-mono-num text-xl font-bold text-slate-300 mt-0.5">
                  {clubMilestones.trophies.second}
                </div>
              </div>
              <div>
                <div className="text-xs text-[var(--text-muted)]">3rd Position</div>
                <div className="font-mono-num text-xl font-bold text-amber-600 mt-0.5">
                  {clubMilestones.trophies.third}
                </div>
              </div>
            </div>
          </div>

          {/* Biggest Win */}
          <div className="p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Biggest Win
            </div>
            {clubMilestones.biggestWin ? (
              <div className="mt-3">
                <div className="font-mono-num text-3xl font-bold text-[var(--text-primary)]">
                  {clubMilestones.biggestWin.scoreline}
                </div>
                <div className="text-sm font-semibold text-[var(--text-primary)] mt-1">
                  vs {clubMilestones.biggestWin.opponent}
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-1">
                  Game #{clubMilestones.biggestWin.gameNumber} · {clubMilestones.biggestWin.date} · +{clubMilestones.biggestWin.margin} GD
                </div>
              </div>
            ) : (
              <p className="text-sm text-[var(--text-muted)] mt-3">No wins recorded yet.</p>
            )}
          </div>

          {/* Biggest Loss */}
          <div className="p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <div className="text-xs font-semibold uppercase tracking-wider text-red-400">
              Biggest Loss
            </div>
            {clubMilestones.biggestLoss ? (
              <div className="mt-3">
                <div className="font-mono-num text-3xl font-bold text-[var(--text-primary)]">
                  {clubMilestones.biggestLoss.scoreline}
                </div>
                <div className="text-sm font-semibold text-[var(--text-primary)] mt-1">
                  vs {clubMilestones.biggestLoss.opponent}
                </div>
                <div className="text-xs text-[var(--text-muted)] mt-1">
                  Game #{clubMilestones.biggestLoss.gameNumber} · {clubMilestones.biggestLoss.date} · -{clubMilestones.biggestLoss.margin} GD
                </div>
              </div>
            ) : (
              <p className="text-sm text-[var(--text-muted)] mt-3">Unbeaten against other clubs.</p>
            )}
          </div>
        </div>

        {/* Last Five Matches (Other Clubs Only) */}
        <div className="p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4">
            <h3 className="text-base font-bold text-[var(--text-primary)]">
              Last Five Matches Result (Other Clubs / Teams Only)
            </h3>
            <span className="text-xs text-[var(--text-muted)]">
              Excludes inter-club training fixtures
            </span>
          </div>

          {clubMilestones.lastFiveExternal.length === 0 ? (
            <p className="text-sm text-[var(--text-muted)]">
              No external club matches logged yet.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {clubMilestones.lastFiveExternal.map((item) => (
                <div
                  key={item.id}
                  className="p-4 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] flex flex-col justify-between gap-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono-num text-[var(--text-muted)]">
                      Game #{item.gameNumber}
                    </span>
                    <span
                      className={`text-xs font-bold uppercase ${
                        item.outcome === 'won'
                          ? 'text-emerald-400'
                          : item.outcome === 'loss'
                          ? 'text-red-400'
                          : 'text-amber-400'
                      }`}
                    >
                      {item.outcome === 'won' ? 'W' : item.outcome === 'loss' ? 'L' : 'D'}
                      {item.decidedByPenalties ? ' (P)' : ''}
                    </span>
                  </div>
                  <div className="font-mono-num text-xl font-bold text-[var(--text-primary)]">
                    {item.scoreline}
                  </div>
                  <div className="text-xs font-medium text-[var(--text-primary)] truncate">
                    vs {item.opponent}
                  </div>
                  <div className="text-[11px] text-[var(--text-muted)]">{item.date}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* PLAYERS MILESTONES */}
      <section className="space-y-6 pt-4 border-t border-[var(--border-subtle)]">
        <div>
          <h2 className="font-display text-3xl font-bold text-[var(--text-primary)] flex items-center gap-2.5">
            <Award className="w-6 h-6 text-[var(--accent)]" />
            <span>Players Milestones</span>
          </h2>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            All-time individual Dragons FC club records automatically tracked from match logs.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {playerMilestones.map((record) => {
            const lead = record.holders[0];
            return (
              <div
                key={record.key}
                className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-xs font-semibold text-[var(--text-muted)]">
                    {record.label}
                  </div>
                  <Flame className="w-4 h-4 text-[var(--accent)] shrink-0" />
                </div>

                <div className="font-mono-num text-3xl font-bold text-[var(--text-primary)]">
                  {record.value}
                  <span className="text-xs font-sans font-normal text-[var(--text-muted)] ml-1.5">
                    {record.unit}
                  </span>
                </div>

                {lead ? (
                  <div className="pt-3 border-t border-[var(--border-subtle)] flex items-center gap-3">
                    <PlayerAvatar
                      name={lead.name}
                      jerseyNumber={lead.jerseyNumber}
                      photoUrl={lead.photoUrl}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-[var(--text-primary)] truncate">
                        {record.holders.map((h) => h.name).join(' & ')}
                      </div>
                      <div className="text-xs text-[var(--text-muted)]">
                        {lead.positions.join('/')}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="pt-3 border-t border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                    No record set yet
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
