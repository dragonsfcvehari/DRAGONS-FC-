import React from 'react';
import { ClubProvider, useClub } from './context/ClubContext';
import { Header } from './components/Header';
import { LoginModal } from './components/LoginModal';
import { ClubProfileSection } from './components/ClubProfileSection';
import { PlayersSection } from './components/PlayersSection';
import { MilestonesSection } from './components/MilestonesSection';
import { MatchesSection } from './components/MatchesSection';
import { TournamentsSection } from './components/TournamentsSection';
import { HeadToHeadSection } from './components/HeadToHeadSection';
import { DisciplineSection } from './components/DisciplineSection';
import { NewsSection } from './components/NewsSection';
import { DiscordSection } from './components/DiscordSection';
import { SettingsSection } from './components/SettingsSection';
import { AccessControlSection } from './components/AccessControlSection';
import { ErrorBoundary } from './components/ErrorBoundary';

const MainShell: React.FC = () => {
  const { db, loading, error, activeSection, session, refreshClub } = useClub();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-primary)]">
        <div className="text-center space-y-2">
          <div className="font-display text-2xl font-bold tracking-wider">DRAGONS FC</div>
          <p className="text-xs text-[var(--text-muted)]">Loading club portal...</p>
        </div>
      </div>
    );
  }

  if (error || !db) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-primary)] p-4">
        <div className="max-w-md text-center space-y-3 p-6 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)]">
          <h1 className="font-display text-xl font-bold">Unable to Load Club Data</h1>
          <p className="text-sm text-[var(--text-muted)]">{error || 'Server connection error.'}</p>
          <button
            type="button"
            onClick={refreshClub}
            className="px-4 py-2 rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Header />
      <LoginModal />

      <main className="flex-1 w-full max-w-[1360px] mx-auto px-4 sm:px-6 py-8">
        {activeSection === 'profile' && <ClubProfileSection />}
        {activeSection === 'players' && <PlayersSection />}
        {activeSection === 'milestones' && <MilestonesSection />}
        {activeSection === 'matches' && <MatchesSection />}
        {activeSection === 'tournaments' && <TournamentsSection />}
        {activeSection === 'head-to-head' && <HeadToHeadSection />}
        {activeSection === 'discipline' && <DisciplineSection />}
        {activeSection === 'news' && <NewsSection />}
        {activeSection === 'discord' && <DiscordSection />}
        {activeSection === 'settings' && session.isAdmin && <SettingsSection />}
        {activeSection === 'access' && session.isAdmin && <AccessControlSection />}
      </main>

      <footer className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/50">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <span className="font-display font-semibold text-[var(--text-primary)]">
            {db.settings.name}
          </span>
          <span>
            {db.settings.homeGround} · Est. {db.settings.estDate}
          </span>
        </div>
      </footer>
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <ClubProvider>
        <MainShell />
      </ClubProvider>
    </ErrorBoundary>
  );
}
