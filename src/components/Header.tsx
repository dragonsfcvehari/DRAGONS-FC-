import React from 'react';
import { LogIn, LogOut } from 'lucide-react';
import { useClub } from '../context/ClubContext';
import { ActiveSection } from '../types';

interface NavTab {
  id: ActiveSection;
  label: string;
  adminOnly?: boolean;
}

const SECTION_TABS: NavTab[] = [
  { id: 'profile', label: 'Profile' },
  { id: 'players', label: 'Players Stats' },
  { id: 'milestones', label: 'Milestones' },
  { id: 'matches', label: 'Match Results' },
  { id: 'tournaments', label: 'Tournaments' },
  { id: 'head-to-head', label: 'Head-to-Head' },
  { id: 'discipline', label: 'Discipline' },
  { id: 'news', label: 'DRAGONS 🍁 NEWS' },
  { id: 'discord', label: 'DRAGONS 🍁 DISCORD' },
  { id: 'settings', label: 'Club Settings', adminOnly: true },
  { id: 'access', label: 'Access Control', adminOnly: true },
];

export const Header: React.FC = () => {
  const { db, session, activeSection, setActiveSection, setLoginModalOpen, logout } = useClub();
  const clubName = db?.settings.name || 'DRAGONS FC';

  const visibleTabs = SECTION_TABS.filter((tab) => !tab.adminOnly || session.isAdmin);

  return (
    <header className="sticky top-0 z-40 border-b border-[var(--border-subtle)] bg-[var(--bg-canvas)]/95 backdrop-blur-md">
      {/* Strict 3-Zone Top Bar */}
      <div className="max-w-[1360px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single clean wordmark */}
        <button
          type="button"
          onClick={() => setActiveSection('profile')}
          className="font-display text-lg sm:text-xl font-bold tracking-wider text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors whitespace-nowrap shrink-0 text-left"
        >
          {clubName}
        </button>

        {/* Zone 2: 5 concise single-line links */}
        <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[var(--text-muted)]">
          <button
            type="button"
            onClick={() => setActiveSection('profile')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              activeSection === 'profile' || activeSection === 'milestones'
                ? 'border-[var(--accent)] text-[var(--text-primary)]'
                : 'border-transparent hover:text-[var(--text-primary)]'
            }`}
          >
            Club
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('players')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              activeSection === 'players'
                ? 'border-[var(--accent)] text-[var(--text-primary)]'
                : 'border-transparent hover:text-[var(--text-primary)]'
            }`}
          >
            Squad
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('matches')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              activeSection === 'matches' || activeSection === 'tournaments' || activeSection === 'head-to-head'
                ? 'border-[var(--accent)] text-[var(--text-primary)]'
                : 'border-transparent hover:text-[var(--text-primary)]'
            }`}
          >
            Matches
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('discipline')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              activeSection === 'discipline'
                ? 'border-[var(--accent)] text-[var(--text-primary)]'
                : 'border-transparent hover:text-[var(--text-primary)]'
            }`}
          >
            Discipline
          </button>
          <button
            type="button"
            onClick={() => setActiveSection('news')}
            className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
              activeSection === 'news' || activeSection === 'discord'
                ? 'border-[var(--accent)] text-[var(--text-primary)]'
                : 'border-transparent hover:text-[var(--text-primary)]'
            }`}
          >
            Community
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="shrink-0">
          {session.authenticated ? (
            <button
              type="button"
              onClick={logout}
              title={session.email || 'Signed in'}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent)] text-xs font-semibold text-[var(--text-primary)] transition-colors whitespace-nowrap shrink-0"
            >
              <span>{session.isOwner ? 'DRAGON' : session.displayName}</span>
              <LogOut className="w-3.5 h-3.5 text-[var(--accent)]" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setLoginModalOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Sign In</span>
            </button>
          )}
        </div>
      </div>

      {/* Section Navigation Strip */}
      <div className="border-t border-[var(--border-subtle)] bg-[var(--bg-surface)]/70">
        <div className="max-w-[1360px] mx-auto px-4 sm:px-6 flex items-center gap-1 overflow-x-auto py-2 no-scrollbar">
          {visibleTabs.map((tab) => {
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>
    </header>
  );
};
