import React, { useState } from 'react';
import { X, Plus, Trash2 } from 'lucide-react';
import { useClub } from '../context/ClubContext';
import {
  DEFENSIVE_POSITIONS,
  MatchCardEvent,
  MatchGoal,
  MatchRecord,
  MatchScope,
  PenaltyShootoutKick,
} from '../types';

interface MatchFormModalProps {
  open: boolean;
  onClose: () => void;
  editingMatch?: MatchRecord | null;
  presetTournament?: {
    id: string;
    name: string;
    scope: MatchScope;
    teams: string[];
  };
}

export const MatchFormModal: React.FC<MatchFormModalProps> = ({
  open,
  onClose,
  editingMatch,
  presetTournament,
}) => {
  const { db, createMatch, updateMatch } = useClub();
  const players = db?.players || [];

  const [matchScope, setMatchScope] = useState<MatchScope>(
    editingMatch?.matchScope || presetTournament?.scope || 'external'
  );
  const [date, setDate] = useState(
    editingMatch?.date || new Date().toISOString().slice(0, 10)
  );
  const [teamAName, setTeamAName] = useState(
    editingMatch?.teamAName ||
      (presetTournament?.scope === 'interclub'
        ? presetTournament.teams[0] || 'RED'
        : 'DRAGONS 🍁')
  );
  const [teamBName, setTeamBName] = useState(
    editingMatch?.teamBName ||
      (presetTournament?.scope === 'interclub'
        ? presetTournament.teams[1] || 'BLACK'
        : presetTournament?.teams.find((t) => !/dragons/i.test(t)) || '')
  );
  const [stageLabel, setStageLabel] = useState(editingMatch?.stageLabel || '');
  const [homeScore, setHomeScore] = useState(String(editingMatch?.homeScore ?? 0));
  const [awayScore, setAwayScore] = useState(String(editingMatch?.awayScore ?? 0));
  const [decidedByPenalties, setDecidedByPenalties] = useState(
    editingMatch?.decidedByPenalties || false
  );
  const [penaltyWinnerSide, setPenaltyWinnerSide] = useState<'home' | 'away'>(
    editingMatch?.penaltyWinnerSide || 'home'
  );
  const [penaltyShootout, setPenaltyShootout] = useState<PenaltyShootoutKick[]>(
    editingMatch?.penaltyShootout || []
  );
  const [goals, setGoals] = useState<MatchGoal[]>(editingMatch?.goals || []);
  const [cards, setCards] = useState<MatchCardEvent[]>(editingMatch?.cards || []);
  const [lineupPlayerIds, setLineupPlayerIds] = useState<string[]>(
    editingMatch?.lineupPlayerIds || players.map((p) => p.id)
  );
  const [cleanSheetPlayerIds, setCleanSheetPlayerIds] = useState<string[]>(
    editingMatch?.cleanSheetPlayerIds || []
  );
  const [motmPlayerId, setMotmPlayerId] = useState(editingMatch?.motmPlayerId || '');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  if (!open) return null;

  const toggleLineup = (pid: string) => {
    setLineupPlayerIds((prev) =>
      prev.includes(pid) ? prev.filter((id) => id !== pid) : [...prev, pid]
    );
  };

  const toggleCleanSheet = (pid: string) => {
    setCleanSheetPlayerIds((prev) =>
      prev.includes(pid) ? prev.filter((id) => id !== pid) : [...prev, pid]
    );
  };

  const addGoalRow = () => {
    const defaultPlayer = players[0];
    setGoals((prev) => [
      ...prev,
      {
        id: `g_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        teamSide: 'home',
        playerId: defaultPlayer?.id || 'opponent',
        playerName: defaultPlayer?.name || 'Opponent',
        isPenalty: false,
        assistPlayerId: '',
        assistPlayerName: '',
      },
    ]);
  };

  const addShootoutRow = () => {
    const defaultPlayer = players[0];
    setPenaltyShootout((prev) => [
      ...prev,
      {
        id: `ps_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        teamSide: 'home',
        playerId: defaultPlayer?.id,
        playerName: defaultPlayer?.name || 'Player',
        scored: true,
      },
    ]);
  };

  const addCardRow = () => {
    const defaultPlayer = players[0];
    if (!defaultPlayer) return;
    setCards((prev) => [
      ...prev,
      {
        id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        playerId: defaultPlayer.id,
        playerName: defaultPlayer.name,
        cardType: 'yellow',
      },
    ]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!teamBName.trim()) {
      setErr(
        matchScope === 'interclub'
          ? 'Please enter Sub-Team B name.'
          : 'Please enter opponent team name.'
      );
      return;
    }
    setSaving(true);
    setErr(null);
    try {
      const hScore = Math.max(0, Number(homeScore) || 0);
      const aScore = Math.max(0, Number(awayScore) || 0);

      // Auto-populate clean sheets for GK & defenders if external & awayScore === 0 and user didn't uncheck all
      let finalCleanSheets = cleanSheetPlayerIds;
      if (matchScope === 'external' && aScore === 0 && finalCleanSheets.length === 0) {
        finalCleanSheets = lineupPlayerIds.filter((pid) => {
          const pl = players.find((p) => p.id === pid);
          return pl && pl.positions.some((pos) => DEFENSIVE_POSITIONS.includes(pos));
        });
      }

      const motmPlayer = players.find((p) => p.id === motmPlayerId);

      const payload = {
        date,
        matchScope,
        teamAName: matchScope === 'external' ? 'DRAGONS 🍁' : teamAName.trim() || 'RED',
        teamBName: teamBName.trim(),
        tournamentId: editingMatch?.tournamentId || presetTournament?.id,
        tournamentName: editingMatch?.tournamentName || presetTournament?.name,
        stageLabel: stageLabel.trim() || undefined,
        homeScore: hScore,
        awayScore: aScore,
        decidedByPenalties,
        penaltyWinnerSide: decidedByPenalties ? penaltyWinnerSide : undefined,
        penaltyShootout: decidedByPenalties ? penaltyShootout : [],
        goals: goals.map((g) => ({
          ...g,
          assistPlayerId: g.isPenalty ? undefined : g.assistPlayerId || undefined,
          assistPlayerName: g.isPenalty ? undefined : g.assistPlayerName || undefined,
        })),
        cards,
        lineupPlayerIds,
        cleanSheetPlayerIds: finalCleanSheets,
        motmPlayerId: motmPlayer?.id,
        motmPlayerName: motmPlayer?.name,
      };

      if (editingMatch) {
        await updateMatch(editingMatch.id, payload);
      } else {
        await createMatch(payload);
      }
      onClose();
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Failed to save match.');
    } finally {
      setSaving(false);
    }
  };

  const defensivePlayers = players.filter((p) =>
    p.positions.some((pos) => DEFENSIVE_POSITIONS.includes(pos))
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-xs p-4 overflow-y-auto">
      <div className="w-full max-w-3xl rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl my-6 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--border-subtle)]">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              {editingMatch
                ? `Edit Match #${editingMatch.gameNumber}`
                : presetTournament
                ? `Log Match — ${presetTournament.name}`
                : 'Log New Match Result'}
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Saving automatically updates Player Stats, Club Milestones, Head-to-Head, and Discipline Fines.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6 pt-5">
          {/* Match Scope & Date */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                Match Type
              </label>
              <select
                value={matchScope}
                disabled={Boolean(presetTournament)}
                onChange={(e) => setMatchScope(e.target.value as MatchScope)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
              >
                <option value="external">DRAGONS 🍁 vs Other Club</option>
                <option value="interclub">Inter-Club (Dragons vs Dragons)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                Match Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                Stage / Label (Optional)
              </label>
              <input
                type="text"
                value={stageLabel}
                onChange={(e) => setStageLabel(e.target.value)}
                placeholder="e.g. Friendly, Final, Match 1"
                className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          {/* Teams & Scoreline */}
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)]">
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                {matchScope === 'interclub' ? 'Sub-Team A Name' : 'Home Club'}
              </label>
              {matchScope === 'interclub' ? (
                <input
                  type="text"
                  required
                  value={teamAName}
                  onChange={(e) => setTeamAName(e.target.value)}
                  placeholder="e.g. RED"
                  className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
                />
              ) : (
                <div className="px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm font-semibold text-[var(--text-primary)]">
                  DRAGONS 🍁
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                Team A Goals
              </label>
              <input
                type="number"
                min={0}
                required
                value={homeScore}
                onChange={(e) => setHomeScore(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm font-mono-num font-bold text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                Team B Goals
              </label>
              <input
                type="number"
                min={0}
                required
                value={awayScore}
                onChange={(e) => setAwayScore(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm font-mono-num font-bold text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                {matchScope === 'interclub' ? 'Sub-Team B Name' : 'Opponent Club Name'}
              </label>
              <input
                type="text"
                required
                value={teamBName}
                onChange={(e) => setTeamBName(e.target.value)}
                placeholder={matchScope === 'interclub' ? 'e.g. BLACK' : 'e.g. Vehari Strikers'}
                className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>

          {/* Goals & Assists */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-[var(--text-primary)]">
                Goals, Penalties & Assists
              </h3>
              <button
                type="button"
                onClick={addGoalRow}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Goal</span>
              </button>
            </div>

            {goals.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No individual goals logged yet.</p>
            ) : (
              <div className="space-y-2">
                {goals.map((g, idx) => (
                  <div
                    key={g.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
                  >
                    <select
                      value={g.teamSide}
                      onChange={(e) => {
                        const side = e.target.value as 'home' | 'away';
                        setGoals((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, teamSide: side } : row))
                        );
                      }}
                      className="sm:col-span-2 px-2 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
                    >
                      <option value="home">
                        {matchScope === 'interclub' ? teamAName || 'Team A' : 'DRAGONS'}
                      </option>
                      <option value="away">
                        {matchScope === 'interclub' ? teamBName || 'Team B' : 'Opponent'}
                      </option>
                    </select>

                    <select
                      value={g.playerId}
                      onChange={(e) => {
                        const pid = e.target.value;
                        const pl = players.find((p) => p.id === pid);
                        setGoals((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? {
                                  ...row,
                                  playerId: pid,
                                  playerName: pl ? pl.name : 'Opponent',
                                }
                              : row
                          )
                        );
                      }}
                      className="sm:col-span-3 px-2 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
                    >
                      {players.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                      <option value="opponent">Opponent Player</option>
                    </select>

                    <label className="sm:col-span-2 inline-flex items-center gap-1.5 text-xs text-[var(--text-primary)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={g.isPenalty}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setGoals((prev) =>
                            prev.map((row, i) =>
                              i === idx
                                ? {
                                    ...row,
                                    isPenalty: checked,
                                    assistPlayerId: checked ? undefined : row.assistPlayerId,
                                    assistPlayerName: checked ? undefined : row.assistPlayerName,
                                  }
                                : row
                            )
                          );
                        }}
                      />
                      <span>Penalty (pen)</span>
                    </label>

                    <select
                      disabled={g.isPenalty}
                      value={g.assistPlayerId || ''}
                      onChange={(e) => {
                        const aid = e.target.value;
                        const ap = players.find((p) => p.id === aid);
                        setGoals((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? {
                                  ...row,
                                  assistPlayerId: aid || undefined,
                                  assistPlayerName: ap?.name || undefined,
                                }
                              : row
                          )
                        );
                      }}
                      className="sm:col-span-4 px-2 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)] disabled:opacity-40"
                    >
                      <option value="">
                        {g.isPenalty ? 'No Assist (Penalty)' : 'Assist by (Optional)'}
                      </option>
                      {players
                        .filter((p) => p.id !== g.playerId)
                        .map((p) => (
                          <option key={p.id} value={p.id}>
                            Assist: {p.name}
                          </option>
                        ))}
                    </select>

                    <button
                      type="button"
                      onClick={() => setGoals((prev) => prev.filter((_, i) => i !== idx))}
                      className="sm:col-span-1 p-1.5 text-[var(--text-muted)] hover:text-red-400 justify-self-end"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Penalty Shootout */}
          <div className="space-y-3 p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface-2)]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={decidedByPenalties}
                  onChange={(e) => setDecidedByPenalties(e.target.checked)}
                />
                <span>Match Decided by Penalty Shootout</span>
              </label>

              {decidedByPenalties && (
                <div className="flex items-center gap-2">
                  <span className="text-xs text-[var(--text-muted)]">Shootout Winner:</span>
                  <select
                    value={penaltyWinnerSide}
                    onChange={(e) => setPenaltyWinnerSide(e.target.value as 'home' | 'away')}
                    className="px-2.5 py-1 rounded border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs text-[var(--text-primary)]"
                  >
                    <option value="home">
                      {matchScope === 'interclub' ? `(${teamAName}) DRAGONS 🍁` : 'DRAGONS 🍁'}
                    </option>
                    <option value="away">
                      {matchScope === 'interclub' ? `(${teamBName}) DRAGONS 🍁` : teamBName || 'Opponent'}
                    </option>
                  </select>
                  <button
                    type="button"
                    onClick={addShootoutRow}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Add Kick</span>
                  </button>
                </div>
              )}
            </div>

            {decidedByPenalties && penaltyShootout.length > 0 && (
              <div className="space-y-2 pt-2">
                {penaltyShootout.map((kick, idx) => (
                  <div
                    key={kick.id}
                    className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-subtle)]"
                  >
                    <select
                      value={kick.teamSide}
                      onChange={(e) => {
                        const side = e.target.value as 'home' | 'away';
                        setPenaltyShootout((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, teamSide: side } : row))
                        );
                      }}
                      className="sm:col-span-3 px-2 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
                    >
                      <option value="home">
                        {matchScope === 'interclub' ? teamAName || 'Team A' : 'DRAGONS'}
                      </option>
                      <option value="away">
                        {matchScope === 'interclub' ? teamBName || 'Team B' : 'Opponent'}
                      </option>
                    </select>

                    <input
                      type="text"
                      list={`kick-players-${idx}`}
                      value={kick.playerName}
                      onChange={(e) => {
                        const val = e.target.value;
                        const matched = players.find((p) => p.name === val);
                        setPenaltyShootout((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, playerName: val, playerId: matched?.id }
                              : row
                          )
                        );
                      }}
                      placeholder="Penalty taker name"
                      className="sm:col-span-5 px-2 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
                    />
                    <datalist id={`kick-players-${idx}`}>
                      {players.map((p) => (
                        <option key={p.id} value={p.name} />
                      ))}
                    </datalist>

                    <select
                      value={kick.scored ? 'scored' : 'missed'}
                      onChange={(e) => {
                        const scored = e.target.value === 'scored';
                        setPenaltyShootout((prev) =>
                          prev.map((row, i) => (i === idx ? { ...row, scored } : row))
                        );
                      }}
                      className="sm:col-span-3 px-2 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
                    >
                      <option value="scored">Scored (Green Dot)</option>
                      <option value="missed">Missed (Red Dot)</option>
                    </select>

                    <button
                      type="button"
                      onClick={() =>
                        setPenaltyShootout((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="sm:col-span-1 p-1 text-[var(--text-muted)] hover:text-red-400 justify-self-end"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cards (Auto-linked to Discipline Fines) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-[var(--text-primary)]">
                  Discipline Cards (Auto-generates Fines)
                </h3>
                <p className="text-xs text-[var(--text-muted)]">
                  Yellow Card = 50 Rs · Red Card = 100 Rs
                </p>
              </div>
              <button
                type="button"
                onClick={addCardRow}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Card</span>
              </button>
            </div>

            {cards.map((c, idx) => (
              <div
                key={c.id}
                className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center p-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]"
              >
                <select
                  value={c.playerId}
                  onChange={(e) => {
                    const pl = players.find((p) => p.id === e.target.value);
                    if (!pl) return;
                    setCards((prev) =>
                      prev.map((row, i) =>
                        i === idx ? { ...row, playerId: pl.id, playerName: pl.name } : row
                      )
                    );
                  }}
                  className="sm:col-span-7 px-2.5 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
                >
                  {players.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>

                <select
                  value={c.cardType}
                  onChange={(e) => {
                    const cardType = e.target.value as 'yellow' | 'red';
                    setCards((prev) =>
                      prev.map((row, i) => (i === idx ? { ...row, cardType } : row))
                    );
                  }}
                  className="sm:col-span-4 px-2.5 py-1.5 rounded border border-[var(--border-subtle)] bg-[var(--bg-surface)] text-xs text-[var(--text-primary)]"
                >
                  <option value="yellow">Yellow Card (50 Rs)</option>
                  <option value="red">Red Card (100 Rs)</option>
                </select>

                <button
                  type="button"
                  onClick={() => setCards((prev) => prev.filter((_, i) => i !== idx))}
                  className="sm:col-span-1 p-1.5 text-[var(--text-muted)] hover:text-red-400 justify-self-end"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          {/* MOTM & Lineup & Clean Sheets */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
                Man of the Match (MOTM)
              </label>
              <select
                value={motmPlayerId}
                onChange={(e) => setMotmPlayerId(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
              >
                <option value="">None selected</option>
                {players.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.positions.join('/')})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1.5">
                Clean Sheet GK / Defenders
              </label>
              <div className="flex flex-wrap gap-1.5 p-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] max-h-24 overflow-y-auto">
                {defensivePlayers.map((p) => {
                  const active = cleanSheetPlayerIds.includes(p.id);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => toggleCleanSheet(p.id)}
                      className={`px-2 py-1 rounded text-[11px] font-medium transition-colors ${
                        active
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[var(--bg-surface-2)] text-[var(--text-muted)]'
                      }`}
                    >
                      {p.name}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-[var(--text-muted)]">
                Match Squad Lineup (Increments Games Played)
              </label>
              <button
                type="button"
                onClick={() =>
                  setLineupPlayerIds(
                    lineupPlayerIds.length === players.length ? [] : players.map((p) => p.id)
                  )
                }
                className="text-xs text-[var(--accent)] hover:underline"
              >
                {lineupPlayerIds.length === players.length ? 'Clear All' : 'Select All'}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5 p-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)]">
              {players.map((p) => {
                const selected = lineupPlayerIds.includes(p.id);
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => toggleLineup(p.id)}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                      selected
                        ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                        : 'bg-[var(--bg-surface-2)] text-[var(--text-muted)]'
                    }`}
                  >
                    {p.name}
                  </button>
                );
              })}
            </div>
          </div>

          {err && (
            <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
              {err}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold disabled:opacity-50"
            >
              {saving ? 'Saving...' : editingMatch ? 'Update Match' : 'Save Match Result'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
