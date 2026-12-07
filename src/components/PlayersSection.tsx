import React, { useMemo, useState } from 'react';
import { Plus, Search, Pencil, Trash2, X, Upload } from 'lucide-react';
import { useClub } from '../context/ClubContext';
import { DEFENSIVE_POSITIONS, LeadershipRole, POSITIONS, Position, PlayerWithStats } from '../types';
import { PlayerAvatar } from './AvatarOrCrest';

export const PlayersSection: React.FC = () => {
  const {
    playersWithStats,
    session,
    createPlayer,
    updatePlayer,
    deletePlayer,
    uploadImageFile,
  } = useClub();

  const [posFilter, setPosFilter] = useState<'ALL' | Position>('ALL');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPlayer, setEditingPlayer] = useState<PlayerWithStats | null>(null);

  // Form states
  const [name, setName] = useState('');
  const [age, setAge] = useState('21');
  const [jerseyNumber, setJerseyNumber] = useState('10');
  const [leadershipRole, setLeadershipRole] = useState<LeadershipRole>('none');
  const [positions, setPositions] = useState<Position[]>(['CM']);
  const [photoUrl, setPhotoUrl] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formErr, setFormErr] = useState<string | null>(null);

  const captain = playersWithStats.find((p) => p.leadershipRole === 'captain');
  const viceCaptain = playersWithStats.find((p) => p.leadershipRole === 'vice_captain');

  const filtered = useMemo(() => {
    const roleRank = (r?: LeadershipRole) =>
      r === 'captain' ? 0 : r === 'vice_captain' ? 1 : 2;
    return playersWithStats
      .filter((p) => {
        if (posFilter !== 'ALL' && !p.positions.includes(posFilter)) return false;
        if (search.trim() && !p.name.toLowerCase().includes(search.toLowerCase())) return false;
        return true;
      })
      .sort(
        (a, b) =>
          roleRank(a.leadershipRole) - roleRank(b.leadershipRole) ||
          b.stats.goals - a.stats.goals ||
          b.stats.gamesPlayed - a.stats.gamesPlayed
      );
  }, [playersWithStats, posFilter, search]);

  const openCreate = () => {
    setEditingPlayer(null);
    setName('');
    setAge('21');
    setJerseyNumber('10');
    setLeadershipRole('none');
    setPositions(['CM']);
    setPhotoUrl('');
    setFormErr(null);
    setModalOpen(true);
  };

  const openEdit = (player: PlayerWithStats) => {
    setEditingPlayer(player);
    setName(player.name);
    setAge(String(player.age));
    setJerseyNumber(String(player.jerseyNumber));
    setLeadershipRole(player.leadershipRole || 'none');
    setPositions(player.positions);
    setPhotoUrl(player.photoUrl || '');
    setFormErr(null);
    setModalOpen(true);
  };

  const togglePosition = (pos: Position) => {
    setPositions((prev) => {
      if (prev.includes(pos)) {
        return prev.length > 1 ? prev.filter((p) => p !== pos) : prev;
      }
      return [...prev, pos];
    });
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    setUploadingPhoto(true);
    setFormErr(null);
    try {
      const url = await uploadImageFile(file);
      setPhotoUrl(url);
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Photo upload failed.');
    } finally {
      setUploadingPhoto(false);
      input.value = '';
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormErr('Player name is required.');
      return;
    }
    setSaving(true);
    setFormErr(null);
    try {
      const payload = {
        name: name.trim(),
        age: Math.max(10, Number(age) || 20),
        jerseyNumber: Math.max(1, Number(jerseyNumber) || 10),
        leadershipRole,
        positions,
        photoUrl: photoUrl.trim() || undefined,
        baseStats: editingPlayer?.baseStats || {
          goals: 0,
          assists: 0,
          gamesPlayed: 0,
          hatTricks: 0,
          motm: 0,
          penaltiesScored: 0,
          yellowCards: 0,
          redCards: 0,
          cleanSheets: 0,
        },
      };
      if (editingPlayer) {
        await updatePlayer(editingPlayer.id, payload);
      } else {
        await createPlayer(payload);
      }
      setModalOpen(false);
    } catch (err) {
      setFormErr(err instanceof Error ? err.message : 'Failed to save player.');
    } finally {
      setSaving(false);
    }
  };

  const isDefensivePlayer = (p: PlayerWithStats) =>
    p.positions.some((pos) => DEFENSIVE_POSITIONS.includes(pos));

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            Squad & Player Statistics
          </h1>
          <p className="text-sm text-[var(--text-muted)] mt-1">
            All career stats update automatically when Match Results or Tournament matches are logged.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center p-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'cards'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Cards
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                viewMode === 'table'
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              Stats Table
            </button>
          </div>

          {session.isAdmin && (
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Add Player</span>
            </button>
          )}
        </div>
      </div>

      {/* Captain & Vice Captain Strip */}
      {(captain || viceCaptain) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center gap-3.5">
            {captain ? (
              <>
                <PlayerAvatar
                  name={captain.name}
                  jerseyNumber={captain.jerseyNumber}
                  photoUrl={captain.photoUrl}
                  size="md"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--accent)]">
                    Club Captain (C)
                  </div>
                  <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                    {captain.name}
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">
                    #{captain.jerseyNumber} · {captain.positions.join(' / ')}
                  </div>
                </div>
              </>
            ) : (
              <div className="text-xs text-[var(--text-muted)]">Club Captain: Not assigned</div>
            )}
          </div>

          <div className="p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] flex items-center gap-3.5">
            {viceCaptain ? (
              <>
                <PlayerAvatar
                  name={viceCaptain.name}
                  jerseyNumber={viceCaptain.jerseyNumber}
                  photoUrl={viceCaptain.photoUrl}
                  size="md"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-amber-400">
                    Vice Captain (VC)
                  </div>
                  <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                    {viceCaptain.name}
                  </div>
                  <div className="text-xs text-[var(--text-muted)]">
                    #{viceCaptain.jerseyNumber} · {viceCaptain.positions.join(' / ')}
                  </div>
                </div>
              </>
            ) : (
              <div className="text-xs text-[var(--text-muted)]">Vice Captain: Not assigned</div>
            )}
          </div>
        </div>
      )}

      {/* Filters Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search player name..."
            className="w-full pl-9 pr-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
          />
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          <button
            type="button"
            onClick={() => setPosFilter('ALL')}
            className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              posFilter === 'ALL'
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'bg-[var(--bg-surface-2)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
          >
            All ({playersWithStats.length})
          </button>
          {POSITIONS.map((pos) => (
            <button
              key={pos}
              type="button"
              onClick={() => setPosFilter(pos)}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                posFilter === pos
                  ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                  : 'bg-[var(--bg-surface-2)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {pos}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-10 text-center">
          <p className="text-sm text-[var(--text-muted)]">
            No players match this filter.
          </p>
        </div>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((player) => {
            const defensive = isDefensivePlayer(player);
            return (
              <article
                key={player.id}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-5 flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <PlayerAvatar
                      name={player.name}
                      jerseyNumber={player.jerseyNumber}
                      photoUrl={player.photoUrl}
                      size="lg"
                    />
                    <div className="min-w-0">
                      <h3 className="text-base font-bold text-[var(--text-primary)] truncate">
                        {player.name}
                        {player.leadershipRole === 'captain' && (
                          <span className="ml-2 text-xs font-bold text-[var(--accent)]">
                            (C)
                          </span>
                        )}
                        {player.leadershipRole === 'vice_captain' && (
                          <span className="ml-2 text-xs font-bold text-amber-400">
                            (VC)
                          </span>
                        )}
                      </h3>
                      <div className="text-xs text-[var(--text-muted)] mt-0.5">
                        #{player.jerseyNumber} · Age {player.age} · {player.positions.join(' / ')}
                        {player.leadershipRole === 'captain' && ' · Captain'}
                        {player.leadershipRole === 'vice_captain' && ' · Vice Captain'}
                      </div>
                    </div>
                  </div>

                  {session.isAdmin && (
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(player)}
                        aria-label={`Edit ${player.name}`}
                        className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)] transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deletePlayer(player.id)}
                        aria-label={`Delete ${player.name}`}
                        className="p-1.5 rounded-md text-[var(--text-muted)] hover:text-red-400 hover:bg-[var(--bg-surface-2)] transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>

                {/* Stats Grid */}
                <div className="grid grid-cols-3 gap-x-4 gap-y-3 pt-4 border-t border-[var(--border-subtle)] text-left">
                  <div>
                    <div className="text-[11px] text-[var(--text-muted)]">Games</div>
                    <div className="font-mono-num text-base font-bold text-[var(--text-primary)]">
                      {player.stats.gamesPlayed}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--text-muted)]">Goals</div>
                    <div className="font-mono-num text-base font-bold text-[var(--text-primary)]">
                      {player.stats.goals}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--text-muted)]">Assists</div>
                    <div className="font-mono-num text-base font-bold text-[var(--text-primary)]">
                      {player.stats.assists}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--text-muted)]">Hat-Tricks</div>
                    <div className="font-mono-num text-base font-bold text-[var(--text-primary)]">
                      {player.stats.hatTricks}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--text-muted)]">MOTM Won</div>
                    <div className="font-mono-num text-base font-bold text-[var(--text-primary)]">
                      {player.stats.motm}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--text-muted)]">Penalties</div>
                    <div className="font-mono-num text-base font-bold text-[var(--text-primary)]">
                      {player.stats.penaltiesScored}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--text-muted)]">Yellow Cards</div>
                    <div className="font-mono-num text-base font-bold text-amber-400">
                      {player.stats.yellowCards}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--text-muted)]">Red Cards</div>
                    <div className="font-mono-num text-base font-bold text-red-400">
                      {player.stats.redCards}
                    </div>
                  </div>
                  <div>
                    <div className="text-[11px] text-[var(--text-muted)]">Clean Sheets</div>
                    <div className="font-mono-num text-base font-bold text-emerald-400">
                      {defensive ? player.stats.cleanSheets : '—'}
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[820px]">
            <thead>
              <tr className="border-b border-[var(--border-subtle)] text-xs text-[var(--text-muted)]">
                <th className="py-3 px-4 font-semibold">Player</th>
                <th className="py-3 px-3 font-semibold">Pos</th>
                <th className="py-3 px-3 font-semibold text-right">Age</th>
                <th className="py-3 px-3 font-semibold text-right">GP</th>
                <th className="py-3 px-3 font-semibold text-right">Goals</th>
                <th className="py-3 px-3 font-semibold text-right">Assists</th>
                <th className="py-3 px-3 font-semibold text-right">Hat-Tricks</th>
                <th className="py-3 px-3 font-semibold text-right">MOTM</th>
                <th className="py-3 px-3 font-semibold text-right">Pen</th>
                <th className="py-3 px-3 font-semibold text-right">YC</th>
                <th className="py-3 px-3 font-semibold text-right">RC</th>
                <th className="py-3 px-3 font-semibold text-right">CS (GK/DEF)</th>
                {session.isAdmin && <th className="py-3 px-4 font-semibold text-right">Actions</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
              {filtered.map((player) => {
                const defensive = isDefensivePlayer(player);
                return (
                  <tr key={player.id} className="hover:bg-[var(--bg-surface-2)]/60 transition-colors">
                    <td className="py-3 px-4">
                      <div className="flex items-center gap-3">
                        <PlayerAvatar
                          name={player.name}
                          jerseyNumber={player.jerseyNumber}
                          photoUrl={player.photoUrl}
                          size="sm"
                        />
                        <div>
                          <div className="font-semibold text-[var(--text-primary)]">
                            {player.name}
                            {player.leadershipRole === 'captain' && (
                              <span className="ml-1.5 text-xs font-bold text-[var(--accent)]">
                                (C)
                              </span>
                            )}
                            {player.leadershipRole === 'vice_captain' && (
                              <span className="ml-1.5 text-xs font-bold text-amber-400">
                                (VC)
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-[var(--text-muted)] font-mono-num">
                            #{player.jerseyNumber}
                            {player.leadershipRole === 'captain' && ' · Captain'}
                            {player.leadershipRole === 'vice_captain' && ' · Vice Captain'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-xs text-[var(--text-muted)]">
                      {player.positions.join(', ')}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num">{player.age}</td>
                    <td className="py-3 px-3 text-right font-mono-num">{player.stats.gamesPlayed}</td>
                    <td className="py-3 px-3 text-right font-mono-num font-bold text-[var(--text-primary)]">
                      {player.stats.goals}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num">{player.stats.assists}</td>
                    <td className="py-3 px-3 text-right font-mono-num">{player.stats.hatTricks}</td>
                    <td className="py-3 px-3 text-right font-mono-num">{player.stats.motm}</td>
                    <td className="py-3 px-3 text-right font-mono-num">{player.stats.penaltiesScored}</td>
                    <td className="py-3 px-3 text-right font-mono-num text-amber-400">
                      {player.stats.yellowCards}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num text-red-400">
                      {player.stats.redCards}
                    </td>
                    <td className="py-3 px-3 text-right font-mono-num text-emerald-400">
                      {defensive ? player.stats.cleanSheets : '—'}
                    </td>
                    {session.isAdmin && (
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => openEdit(player)}
                            className="p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deletePlayer(player.id)}
                            className="p-1.5 rounded text-[var(--text-muted)] hover:text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Add / Edit Player Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-xs p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 shadow-2xl my-8">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                {editingPlayer ? `Edit ${editingPlayer.name}` : 'Register New Player'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Player name"
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                    Age
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={65}
                    required
                    value={age}
                    onChange={(e) => setAge(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                    Jersey Number
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={99}
                    required
                    value={jerseyNumber}
                    onChange={(e) => setJerseyNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                    Player Photo
                  </label>
                  <label className="flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-dashed border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-xs font-medium text-[var(--text-muted)] hover:border-[var(--accent)] hover:text-[var(--text-primary)] cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{uploadingPhoto ? 'Uploading...' : photoUrl ? 'Change Photo' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoSelect}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-muted)] mb-2">
                  Club Leadership Role
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      ['none', 'Squad Player'],
                      ['captain', 'Captain (C)'],
                      ['vice_captain', 'Vice Captain (VC)'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setLeadershipRole(val)}
                      className={`py-2 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                        leadershipRole === val
                          ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-muted)] mb-2">
                  Positions (Select one or more)
                </label>
                <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                  {POSITIONS.map((pos) => {
                    const selected = positions.includes(pos);
                    return (
                      <button
                        key={pos}
                        type="button"
                        onClick={() => togglePosition(pos)}
                        className={`py-1.5 rounded-md text-xs font-semibold border transition-colors ${
                          selected
                            ? 'bg-[var(--accent)] border-[var(--accent)] text-[var(--accent-fg)]'
                            : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                        }`}
                      >
                        {pos}
                      </button>
                    );
                  })}
                </div>
              </div>

              {formErr && (
                <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">
                  {formErr}
                </p>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-lg border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving || uploadingPhoto}
                  className="px-4 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold disabled:opacity-50"
                >
                  {saving ? 'Saving...' : editingPlayer ? 'Save Changes' : 'Add Player'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
