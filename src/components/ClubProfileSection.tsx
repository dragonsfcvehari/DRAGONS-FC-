import React, { useState } from 'react';
import { Calendar, MapPin, Trophy, Users, Swords, MessageSquare, Newspaper, Database } from 'lucide-react';
import { useClub } from '../context/ClubContext';
import { ClubLogoImage } from './AvatarOrCrest';
import { formatTeamDisplay, getMatchOutcome } from '../utils/clubEngine';

export const ClubProfileSection: React.FC = () => {
  const { db, session, hasSeeded, seedStarterData, clubMilestones, playersWithStats, setActiveSection } = useClub();
  const [seeding, setSeeding] = useState(false);

  if (!db || !clubMilestones) return null;

  const { settings } = db;
  const recentMatches = [...db.matches]
    .sort((a, b) => b.gameNumber - a.gameNumber)
    .slice(0, 3);
  const latestNews = db.news[0];

  const handleSeed = async () => {
    setSeeding(true);
    try {
      await seedStarterData();
    } finally {
      setSeeding(false);
    }
  };

  return (
    <div className="space-y-10">
      {session.isAdmin && !hasSeeded && db.players.length === 0 && db.matches.length === 0 && (
        <div className="rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-[var(--text-primary)]">
              Initialize Starter Club Data
            </div>
            <p className="text-xs text-[var(--text-muted)]">
              Load the starter Dragons FC squad, Vehari Champions Tri-Series, sample fixtures, and club news into Firestore.
            </p>
          </div>
          <button
            type="button"
            onClick={handleSeed}
            disabled={seeding}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <Database className="w-3.5 h-3.5" />
            <span>{seeding ? 'Loading...' : 'Load Starter Data'}</span>
          </button>
        </div>
      )}
      {/* Hero Club Profile */}
      <section className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div
          className="absolute inset-0 pointer-events-none opacity-35"
          style={{
            background:
              'radial-gradient(circle at 80% 25%, var(--accent-soft) 0%, transparent 55%), radial-gradient(circle at 15% 85%, var(--accent-soft) 0%, transparent 45%)',
          }}
        />
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 p-6 sm:p-10 items-center">
          {/* Crest Logo */}
          <div className="lg:col-span-5 flex justify-center">
            <div className="w-60 h-72 sm:w-72 sm:h-84 rounded-2xl overflow-hidden border border-[var(--border-subtle)] bg-[#070708] shadow-2xl flex items-center justify-center p-2">
              <ClubLogoImage
                src={settings.logoUrl}
                alt={`${settings.name} Official Crest`}
                className="w-full h-full object-contain rounded-xl"
              />
            </div>
          </div>

          {/* Club Identity */}
          <div className="lg:col-span-7 space-y-6">
            <div>
              <p className="text-xs font-medium tracking-widest uppercase text-[var(--accent)] mb-2">
                Official Football Club Profile
              </p>
              <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-wide text-[var(--text-primary)] leading-tight [text-wrap:balance]">
                {settings.name}
              </h1>
              <p className="text-lg sm:text-xl text-[var(--text-muted)] mt-3 max-w-2xl leading-relaxed">
                {settings.slogan}
              </p>
            </div>

            {/* Key Club Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border-subtle)]">
              <div className="flex items-start gap-3 p-4 rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)]">
                <MapPin className="w-5 h-5 text-[var(--accent)] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs text-[var(--text-muted)]">Home Ground</div>
                  <div className="text-sm sm:text-base font-semibold text-[var(--text-primary)] mt-0.5">
                    {settings.homeGround}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 p-4 rounded-xl bg-[var(--bg-surface-2)] border border-[var(--border-subtle)]">
                <Calendar className="w-5 h-5 text-[var(--accent)] shrink-0 mt-0.5" />
                <div>
                  <div className="text-xs text-[var(--text-muted)]">Established Date</div>
                  <div className="text-sm sm:text-base font-semibold text-[var(--text-primary)] mt-0.5">
                    Est. {settings.estDate}
                  </div>
                </div>
              </div>
            </div>

            {/* Primary Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setActiveSection('players')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <Users className="w-4 h-4" />
                <span>Explore Squad</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('matches')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] hover:border-[var(--accent)] text-sm font-semibold text-[var(--text-primary)] transition-colors whitespace-nowrap"
              >
                <Swords className="w-4 h-4 text-[var(--accent)]" />
                <span>Match Results</span>
              </button>
              <button
                type="button"
                onClick={() => setActiveSection('discord')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] hover:border-[var(--accent)] text-sm font-semibold text-[var(--text-primary)] transition-colors whitespace-nowrap"
              >
                <MessageSquare className="w-4 h-4 text-[var(--accent)]" />
                <span>DRAGONS 🍁 DISCORD</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Full-Width 4-Column Club Snapshot Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="text-xs text-[var(--text-muted)]">External Matches</div>
          <div className="font-mono-num text-3xl font-bold text-[var(--text-primary)] mt-1">
            {clubMilestones.totalGames}
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-1">
            {clubMilestones.wins}W · {clubMilestones.draws}D · {clubMilestones.losses}L
          </div>
        </div>

        <div className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="text-xs text-[var(--text-muted)]">Squad Roster</div>
          <div className="font-mono-num text-3xl font-bold text-[var(--text-primary)] mt-1">
            {playersWithStats.length}
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-1">Registered Dragons Players</div>
        </div>

        <div className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="text-xs text-[var(--text-muted)]">Club Goals Scored</div>
          <div className="font-mono-num text-3xl font-bold text-[var(--text-primary)] mt-1">
            {clubMilestones.goalsScored}
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-1">
            {clubMilestones.cleanSheets} Clean Sheets
          </div>
        </div>

        <div className="p-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <div className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
            <Trophy className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>Total Trophies</span>
          </div>
          <div className="font-mono-num text-3xl font-bold text-[var(--text-primary)] mt-1">
            {clubMilestones.trophies.total}
          </div>
          <div className="text-xs text-[var(--text-muted)] mt-1">
            {clubMilestones.trophies.first} First · {clubMilestones.trophies.second} Second · {clubMilestones.trophies.third} Third
          </div>
        </div>
      </section>

      {/* Recent Results & Latest News Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-5">
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                Recent Match Results
              </h2>
              <button
                type="button"
                onClick={() => setActiveSection('matches')}
                className="text-xs font-semibold text-[var(--accent)] hover:underline whitespace-nowrap"
              >
                View All Matches
              </button>
            </div>
            {recentMatches.length === 0 ? (
              <p className="text-sm text-[var(--text-muted)] py-6">No matches recorded yet.</p>
            ) : (
              <div className="divide-y divide-[var(--border-subtle)]">
                {recentMatches.map((m) => {
                  const outcome = getMatchOutcome(m);
                  const teamA = formatTeamDisplay(m.teamAName, m.matchScope);
                  const teamB = formatTeamDisplay(m.teamBName, m.matchScope);
                  return (
                    <div
                      key={m.id}
                      className="py-3.5 flex items-center justify-between gap-4 text-sm"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-[var(--text-primary)] truncate">
                          {teamA} vs {teamB}
                        </div>
                        <div className="text-xs text-[var(--text-muted)] mt-0.5">
                          Game #{m.gameNumber} · {m.date}
                          {m.tournamentName ? ` · ${m.tournamentName}` : ''}
                        </div>
                      </div>
                      <div className="flex items-center gap-3 shrink-0">
                        <span className="font-mono-num text-base font-bold text-[var(--text-primary)]">
                          {m.homeScore} - {m.awayScore}
                        </span>
                        <span
                          className={`text-xs font-semibold uppercase ${
                            m.matchScope === 'interclub'
                              ? 'text-[var(--text-muted)]'
                              : outcome === 'won'
                              ? 'text-emerald-400'
                              : outcome === 'loss'
                              ? 'text-red-400'
                              : 'text-amber-400'
                          }`}
                        >
                          {m.matchScope === 'interclub' ? 'Inter-Club' : outcome}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="lg:col-span-5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-4 mb-5">
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)] flex items-center gap-2">
                <Newspaper className="w-4 h-4 text-[var(--accent)]" />
                <span>DRAGONS 🍁 NEWS</span>
              </h2>
              <button
                type="button"
                onClick={() => setActiveSection('news')}
                className="text-xs font-semibold text-[var(--accent)] hover:underline whitespace-nowrap"
              >
                All News
              </button>
            </div>
            {latestNews ? (
              <div className="space-y-3">
                {latestNews.photoUrl && (
                  <img
                    src={latestNews.photoUrl}
                    alt={latestNews.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-36 object-cover rounded-lg border border-[var(--border-subtle)]"
                  />
                )}
                <h3 className="text-base font-bold text-[var(--text-primary)] leading-snug">
                  {latestNews.title}
                </h3>
                <p className="text-sm text-[var(--text-muted)] line-clamp-3 leading-relaxed">
                  {latestNews.body}
                </p>
                <div className="text-xs text-[var(--text-muted)]">
                  By {latestNews.authorName} · {new Date(latestNews.createdAt).toLocaleDateString()}
                </div>
              </div>
            ) : (
              <p className="text-sm text-[var(--text-muted)] py-6">No club news published yet.</p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
