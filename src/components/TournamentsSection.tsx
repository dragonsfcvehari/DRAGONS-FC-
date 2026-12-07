import React, { useState } from 'react';
import { Plus, Trophy, Award, Trash2, X } from 'lucide-react';
import { useClub } from '../context/ClubContext';
import { MatchScope, Tournament, TournamentFormat } from '../types';
import {
  computeTournamentAutoLeaders,
  computeTournamentStandings,
  formatTeamDisplay,
  getMatchOutcome,
} from '../utils/clubEngine';
import { MatchFormModal } from './MatchFormModal';

const FORMAT_LABELS: Record<TournamentFormat, string> = {
  single_series: 'Single-Team Series',
  tri_series: 'Tri-Series',
  league: 'League Tournament',
  knockout: 'Knockout Cup',
  group_knockout: 'Group + Knockout',
};

export const TournamentsSection: React.FC = () => {
  const {
    db,
    session,
    createTournament,
    updateTournament,
    deleteTournament,
  } = useClub();

  const [createOpen, setCreateOpen] = useState(false);
  const [matchModalTournament, setMatchModalTournament] = useState<Tournament | null>(null);
  const [otherFixtureTournament, setOtherFixtureTournament] = useState<Tournament | null>(null);
  const [awardsTournament, setAwardsTournament] = useState<Tournament | null>(null);

  // Create tournament state
  const [tName, setTName] = useState('');
  const [tFormat, setTFormat] = useState<TournamentFormat>('tri_series');
  const [tScope, setTScope] = useState<MatchScope>('external');
  const [tStartDate, setTStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [tTeamsInput, setTTeamsInput] = useState('Multan Eagles, Burewala Royals');
  const [saving, setSaving] = useState(false);

  // Non-Dragons fixture state
  const [fxTeamA, setFxTeamA] = useState('');
  const [fxTeamB, setFxTeamB] = useState('');
  const [fxScoreA, setFxScoreA] = useState('0');
  const [fxScoreB, setFxScoreB] = useState('0');
  const [fxStage, setFxStage] = useState('Group Stage');
  const [fxDate, setFxDate] = useState(new Date().toISOString().slice(0, 10));

  // Awards state
  const [statusVal, setStatusVal] = useState<'ongoing' | 'completed'>('completed');
  const [placementVal, setPlacementVal] = useState<'1st' | '2nd' | '3rd' | 'participated'>('1st');
  const [motsId, setMotsId] = useState('');
  const [mostGoalsId, setMostGoalsId] = useState('');
  const [mostAssistsId, setMostAssistsId] = useState('');
  const [bestKeeperId, setBestKeeperId] = useState('');
  const [bestDefenderId, setBestDefenderId] = useState('');

  if (!db) return null;

  const players = db.players;
  const tournaments = [...db.tournaments].sort((a, b) =>
    b.startDate.localeCompare(a.startDate)
  );

  const handleCreateTournament = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!tName.trim()) return;
    setSaving(true);
    try {
      const extraTeams = tTeamsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const teams =
        tScope === 'external'
          ? ['DRAGONS 🍁', ...extraTeams.filter((x) => !/dragons/i.test(x))]
          : extraTeams.length >= 2
          ? extraTeams
          : ['RED', 'BLACK'];
      await createTournament({
        name: tName.trim(),
        format: tFormat,
        scope: tScope,
        teams,
        status: 'ongoing',
        startDate: tStartDate,
        otherFixtures: [],
        awards: {},
      });
      setCreateOpen(false);
      setTName('');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveOtherFixture = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otherFixtureTournament || !fxTeamA.trim() || !fxTeamB.trim()) return;
    const newFx = {
      id: `of_${Date.now()}`,
      date: fxDate,
      stageLabel: fxStage.trim() || 'Match',
      teamAName: fxTeamA.trim(),
      teamBName: fxTeamB.trim(),
      scoreA: Math.max(0, Number(fxScoreA) || 0),
      scoreB: Math.max(0, Number(fxScoreB) || 0),
    };
    await updateTournament(otherFixtureTournament.id, {
      otherFixtures: [...(otherFixtureTournament.otherFixtures || []), newFx],
    });
    setOtherFixtureTournament(null);
  };

  const openAwardsModal = (t: Tournament) => {
    const auto = computeTournamentAutoLeaders(t.id, db.matches);
    setAwardsTournament(t);
    setStatusVal(t.status);
    setPlacementVal(t.clubPlacement || '1st');
    setMotsId(t.awards.motsPlayerId || '');
    setMostGoalsId(t.awards.mostGoalsPlayerId || auto.topScorer?.id || '');
    setMostAssistsId(t.awards.mostAssistsPlayerId || auto.topAssister?.id || '');
    setBestKeeperId(t.awards.bestKeeperPlayerId || '');
    setBestDefenderId(t.awards.bestDefenderPlayerId || '');
  };

  const handleSaveAwards = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!awardsTournament) return;
    const findName = (id: string) => players.find((p) => p.id === id)?.name;
    await updateTournament(awardsTournament.id, {
      status: statusVal,
      clubPlacement: statusVal === 'completed' ? placementVal : undefined,
      awards: {
        motsPlayerId: motsId || undefined,
        motsPlayerName: findName(motsId),
        mostGoalsPlayerId: mostGoalsId || undefined,
        mostGoalsPlayerName: findName(mostGoalsId),
        mostAssistsPlayerId: mostAssistsId || undefined,
        mostAssistsPlayerName: findName(mostAssistsId),
        bestKeeperPlayerId: bestKeeperId || undefined,
        bestKeeperPlayerName: findName(bestKeeperId),
        bestDefenderPlayerId: bestDefenderId || undefined,
        bestDefenderPlayerName: findName(bestDefenderId),
      },
    });
    setAwardsTournament(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            Tournaments & Series
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            Single-team series, tri-series, leagues, and knockout cups (inter-club or vs external clubs). Dragons FC matches sync automatically to Match Results & Player Stats.
          </p>
        </div>

        {session.isAdmin && (
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>New Tournament / Series</span>
          </button>
        )}
      </div>

      {tournaments.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
          <p className="text-sm text-[var(--text-muted)]">No tournaments or series created yet.</p>
        </div>
      ) : (
        <div className="space-y-8">
          {tournaments.map((t) => {
            const standings = computeTournamentStandings(t, db.matches);
            const tMatches = db.matches
              .filter((m) => m.tournamentId === t.id)
              .sort((a, b) => b.gameNumber - a.gameNumber);
            const auto = computeTournamentAutoLeaders(t.id, db.matches);

            const mostGoalsDisplay = t.awards.mostGoalsPlayerName || auto.topScorer?.name;
            const mostAssistsDisplay = t.awards.mostAssistsPlayerName || auto.topAssister?.name;

            return (
              <section
                key={t.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 sm:p-6 space-y-6"
              >
                {/* Tournament Header */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
                  <div>
                    <div className="text-xs text-[var(--text-muted)]">
                      {FORMAT_LABELS[t.format]} ·{' '}
                      {t.scope === 'interclub' ? 'Inter-Club Series' : 'External Clubs'} · Started{' '}
                      {t.startDate}
                      {t.clubPlacement && t.clubPlacement !== 'participated'
                        ? ` · Finished ${t.clubPlacement}`
                        : ''}
                    </div>
                    <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] mt-1 flex items-center gap-2.5">
                      <Trophy className="w-5 h-5 text-[var(--accent)] shrink-0" />
                      <span>{t.name}</span>
                    </h2>
                  </div>

                  {session.isAdmin && (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setMatchModalTournament(t)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold whitespace-nowrap"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Log Dragons Match</span>
                      </button>

                      {t.format !== 'single_series' && (
                        <button
                          type="button"
                          onClick={() => {
                            setOtherFixtureTournament(t);
                            setFxTeamA(t.teams[1] || '');
                            setFxTeamB(t.teams[2] || t.teams[0] || '');
                          }}
                          className="px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] whitespace-nowrap"
                        >
                          Log Other Fixture
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() => openAwardsModal(t)}
                        className="px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] whitespace-nowrap"
                      >
                        Awards & Placement
                      </button>

                      <button
                        type="button"
                        onClick={() => deleteTournament(t.id)}
                        aria-label={`Delete ${t.name}`}
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Standings Table */}
                {standings.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse min-w-[560px]">
                      <thead>
                        <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                          <th className="py-2.5 pr-4 font-semibold">#</th>
                          <th className="py-2.5 pr-4 font-semibold">Team</th>
                          <th className="py-2.5 px-2.5 text-right font-semibold">P</th>
                          <th className="py-2.5 px-2.5 text-right font-semibold">W</th>
                          <th className="py-2.5 px-2.5 text-right font-semibold">D</th>
                          <th className="py-2.5 px-2.5 text-right font-semibold">L</th>
                          <th className="py-2.5 px-2.5 text-right font-semibold">GF</th>
                          <th className="py-2.5 px-2.5 text-right font-semibold">GA</th>
                          <th className="py-2.5 px-2.5 text-right font-semibold">GD</th>
                          <th className="py-2.5 pl-2.5 text-right font-semibold">Pts</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                        {standings.map((row, idx) => (
                          <tr key={row.team} className="hover:bg-[var(--bg-surface-2)]/50">
                            <td className="py-2.5 pr-4 font-mono-num text-xs text-[var(--text-muted)]">
                              {idx + 1}
                            </td>
                            <td className="py-2.5 pr-4 font-semibold text-[var(--text-primary)]">
                              {row.team}
                            </td>
                            <td className="py-2.5 px-2.5 text-right font-mono-num">{row.played}</td>
                            <td className="py-2.5 px-2.5 text-right font-mono-num text-emerald-400">
                              {row.won}
                            </td>
                            <td className="py-2.5 px-2.5 text-right font-mono-num text-amber-400">
                              {row.drawn}
                            </td>
                            <td className="py-2.5 px-2.5 text-right font-mono-num text-red-400">
                              {row.lost}
                            </td>
                            <td className="py-2.5 px-2.5 text-right font-mono-num">{row.gf}</td>
                            <td className="py-2.5 px-2.5 text-right font-mono-num">{row.ga}</td>
                            <td className="py-2.5 px-2.5 text-right font-mono-num">
                              {row.gd > 0 ? `+${row.gd}` : row.gd}
                            </td>
                            <td className="py-2.5 pl-2.5 text-right font-mono-num font-bold text-[var(--text-primary)]">
                              {row.points}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Fixtures in this Tournament */}
                <div className="space-y-2.5">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                    Tournament Fixtures ({tMatches.length + (t.otherFixtures?.length || 0)})
                  </h3>

                  {tMatches.length === 0 && (t.otherFixtures?.length || 0) === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">No fixtures logged yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {tMatches.map((m) => {
                        const teamA = formatTeamDisplay(m.teamAName, m.matchScope);
                        const teamB = formatTeamDisplay(m.teamBName, m.matchScope);
                        const outcome = getMatchOutcome(m);
                        return (
                          <div
                            key={m.id}
                            className="p-3.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] flex items-center justify-between gap-3"
                          >
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                                {teamA} vs {teamB}
                              </div>
                              <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                                {m.stageLabel || `Game #${m.gameNumber}`} · {m.date} · Synced to Match Results
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              <div className="font-mono-num text-sm font-bold text-[var(--text-primary)]">
                                {m.homeScore} - {m.awayScore}
                              </div>
                              <div
                                className={`text-[11px] font-semibold uppercase ${
                                  outcome === 'won'
                                    ? 'text-emerald-400'
                                    : outcome === 'loss'
                                    ? 'text-red-400'
                                    : 'text-amber-400'
                                }`}
                              >
                                {outcome}
                                {m.decidedByPenalties ? ' (P)' : ''}
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      {(t.otherFixtures || []).map((fx) => (
                        <div
                          key={fx.id}
                          className="p-3.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                              {formatTeamDisplay(fx.teamAName, t.scope)} vs{' '}
                              {formatTeamDisplay(fx.teamBName, t.scope)}
                            </div>
                            <div className="text-[11px] text-[var(--text-muted)] mt-0.5">
                              {fx.stageLabel} · {fx.date}
                            </div>
                          </div>
                          <div className="font-mono-num text-sm font-bold text-[var(--text-primary)] shrink-0">
                            {fx.scoreA} - {fx.scoreB}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* End of Tournament Awards */}
                <div className="pt-4 border-t border-[var(--border-subtle)]">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--accent)] mb-3">
                    <Award className="w-4 h-4" />
                    <span>End of Tournament Awards</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    <div className="p-3 rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-subtle)]">
                      <div className="text-[11px] text-[var(--text-muted)]">MOTS</div>
                      <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)] mt-1 truncate">
                        {t.awards.motsPlayerName || 'Pending'}
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-subtle)]">
                      <div className="text-[11px] text-[var(--text-muted)]">Most Goals</div>
                      <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)] mt-1 truncate">
                        {mostGoalsDisplay || 'Pending'}
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-subtle)]">
                      <div className="text-[11px] text-[var(--text-muted)]">Most Assists</div>
                      <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)] mt-1 truncate">
                        {mostAssistsDisplay || 'Pending'}
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-subtle)]">
                      <div className="text-[11px] text-[var(--text-muted)]">Best Keeper</div>
                      <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)] mt-1 truncate">
                        {t.awards.bestKeeperPlayerName || 'Pending'}
                      </div>
                    </div>
                    <div className="p-3 rounded-lg bg-[var(--bg-surface-2)] border border-[var(--border-subtle)]">
                      <div className="text-[11px] text-[var(--text-muted)]">Best Defender</div>
                      <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)] mt-1 truncate">
                        {t.awards.bestDefenderPlayerName || 'Pending'}
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Create Tournament Modal */}
      {createOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                Create Tournament / Series
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateTournament} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                  Tournament / Series Name
                </label>
                <input
                  type="text"
                  required
                  value={tName}
                  onChange={(e) => setTName(e.target.value)}
                  placeholder="e.g. Vehari Premier League 2026"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                    Competition Format
                  </label>
                  <select
                    value={tFormat}
                    onChange={(e) => setTFormat(e.target.value as TournamentFormat)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                  >
                    <option value="single_series">Single-Team Series</option>
                    <option value="tri_series">Tri-Series</option>
                    <option value="league">League Tournament</option>
                    <option value="knockout">Knockout Cup</option>
                    <option value="group_knockout">Group + Knockout</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                    Scope
                  </label>
                  <select
                    value={tScope}
                    onChange={(e) => {
                      const sc = e.target.value as MatchScope;
                      setTScope(sc);
                      setTTeamsInput(
                        sc === 'interclub'
                          ? 'RED, BLACK, GOLD'
                          : 'Multan Eagles, Burewala Royals'
                      );
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                  >
                    <option value="external">With Other Club(s)</option>
                    <option value="interclub">Inter-Club (Dragons Sub-Teams)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                    Start Date
                  </label>
                  <input
                    type="date"
                    value={tStartDate}
                    onChange={(e) => setTStartDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                    {tScope === 'interclub'
                      ? 'Sub-Team Names (comma separated)'
                      : 'Opponent Clubs (comma separated)'}
                  </label>
                  <input
                    type="text"
                    required
                    value={tTeamsInput}
                    onChange={(e) => setTTeamsInput(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-muted)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold"
                >
                  {saving ? 'Creating...' : 'Create Tournament'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Non-Dragons Fixture Modal */}
      {otherFixtureTournament && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4">
          <div className="w-full max-w-md rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Log Other Teams Fixture
              </h2>
              <button
                type="button"
                onClick={() => setOtherFixtureTournament(null)}
                className="p-2 rounded-lg text-[var(--text-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveOtherFixture} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">Team A</label>
                  <input
                    type="text"
                    required
                    value={fxTeamA}
                    onChange={(e) => setFxTeamA(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">Team B</label>
                  <input
                    type="text"
                    required
                    value={fxTeamB}
                    onChange={(e) => setFxTeamB(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">Score A</label>
                  <input
                    type="number"
                    min={0}
                    value={fxScoreA}
                    onChange={(e) => setFxScoreA(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">Score B</label>
                  <input
                    type="number"
                    min={0}
                    value={fxScoreB}
                    onChange={(e) => setFxScoreB(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">Stage</label>
                  <input
                    type="text"
                    value={fxStage}
                    onChange={(e) => setFxStage(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">Date</label>
                  <input
                    type="date"
                    value={fxDate}
                    onChange={(e) => setFxDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setOtherFixtureTournament(null)}
                  className="px-4 py-2 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-muted)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold"
                >
                  Save Fixture
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Tournament Awards & Placement Modal */}
      {awardsTournament && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Tournament Awards & Final Placement
              </h2>
              <button
                type="button"
                onClick={() => setAwardsTournament(null)}
                className="p-2 rounded-lg text-[var(--text-muted)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveAwards} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">Status</label>
                  <select
                    value={statusVal}
                    onChange={(e) => setStatusVal(e.target.value as 'ongoing' | 'completed')}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                  >
                    <option value="ongoing">Ongoing</option>
                    <option value="completed">Completed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">
                    Club Placement (Updates Trophies)
                  </label>
                  <select
                    value={placementVal}
                    onChange={(e) =>
                      setPlacementVal(e.target.value as '1st' | '2nd' | '3rd' | 'participated')
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                  >
                    <option value="1st">1st Position (Champions)</option>
                    <option value="2nd">2nd Position (Runners-Up)</option>
                    <option value="3rd">3rd Position</option>
                    <option value="participated">Participated</option>
                  </select>
                </div>
              </div>

              {(
                [
                  ['Man of the Tournament / Series (MOTS)', motsId, setMotsId],
                  ['Most Goals', mostGoalsId, setMostGoalsId],
                  ['Most Assists', mostAssistsId, setMostAssistsId],
                  ['Best Keeper', bestKeeperId, setBestKeeperId],
                  ['Best Defender', bestDefenderId, setBestDefenderId],
                ] as const
              ).map(([label, val, setter]) => (
                <div key={label}>
                  <label className="block text-xs text-[var(--text-muted)] mb-1">{label}</label>
                  <select
                    value={val}
                    onChange={(e) => setter(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                  >
                    <option value="">Select Player</option>
                    {players.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({p.positions.join('/')})
                      </option>
                    ))}
                  </select>
                </div>
              ))}

              <div className="flex justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setAwardsTournament(null)}
                  className="px-4 py-2 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-muted)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold"
                >
                  Save Awards
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Synced Dragons Match Logger Modal */}
      {matchModalTournament && (
        <MatchFormModal
          open={Boolean(matchModalTournament)}
          onClose={() => setMatchModalTournament(null)}
          presetTournament={{
            id: matchModalTournament.id,
            name: matchModalTournament.name,
            scope: matchModalTournament.scope,
            teams: matchModalTournament.teams,
          }}
        />
      )}
    </div>
  );
};
