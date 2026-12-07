import React, { useEffect, useState } from 'react';
import { Upload, Check, RotateCcw } from 'lucide-react';
import { useClub } from '../context/ClubContext';
import { ClubTheme, THEME_OPTIONS } from '../types';
import { ClubLogoImage } from './AvatarOrCrest';

const DEFAULT_LOGO = '/assets/aistudio/IMG_20261206_112117_773_e5c7d507.jpg';

export const SettingsSection: React.FC = () => {
  const { db, session, updateSettings, uploadImageFile } = useClub();

  const [name, setName] = useState(db?.settings.name || 'DRAGONS FC');
  const [slogan, setSlogan] = useState(db?.settings.slogan || '');
  const [estDate, setEstDate] = useState(db?.settings.estDate || '');
  const [homeGround, setHomeGround] = useState(db?.settings.homeGround || '');
  const [logoUrl, setLogoUrl] = useState(db?.settings.logoUrl || DEFAULT_LOGO);
  const [theme, setTheme] = useState<ClubTheme>(db?.settings.theme || 'crimson-obsidian');
  const [trophyFirst, setTrophyFirst] = useState(String(db?.settings.trophiesManual?.first ?? 0));
  const [trophySecond, setTrophySecond] = useState(String(db?.settings.trophiesManual?.second ?? 0));
  const [trophyThird, setTrophyThird] = useState(String(db?.settings.trophiesManual?.third ?? 0));

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    if (!db) return;
    setName(db.settings.name);
    setSlogan(db.settings.slogan);
    setEstDate(db.settings.estDate);
    setHomeGround(db.settings.homeGround);
    setLogoUrl(db.settings.logoUrl);
    setTheme(db.settings.theme);
    setTrophyFirst(String(db.settings.trophiesManual?.first ?? 0));
    setTrophySecond(String(db.settings.trophiesManual?.second ?? 0));
    setTrophyThird(String(db.settings.trophiesManual?.third ?? 0));
  }, [db]);

  if (!session.isAdmin) {
    return null;
  }

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageFile(file);
      setLogoUrl(url);
    } finally {
      setUploading(false);
    }
  };

  const handleThemeSelect = (selectedTheme: ClubTheme) => {
    setTheme(selectedTheme);
    document.documentElement.setAttribute('data-theme', selectedTheme);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await updateSettings({
        name: name.trim() || 'DRAGONS FC',
        slogan: slogan.trim(),
        estDate: estDate.trim(),
        homeGround: homeGround.trim(),
        logoUrl: logoUrl.trim() || DEFAULT_LOGO,
        theme,
        trophiesManual: {
          first: Math.max(0, Number(trophyFirst) || 0),
          second: Math.max(0, Number(trophySecond) || 0),
          third: Math.max(0, Number(trophyThird) || 0),
        },
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
          Club Settings
        </h1>
        <p className="text-sm text-[var(--text-muted)] mt-1">
          Restricted to DRAGON and authorized club administrators. Updates club profile identity, logo, and active website theme.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Identity */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Club Profile Details
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                Club Name
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                Established Date
              </label>
              <input
                type="text"
                required
                value={estDate}
                onChange={(e) => setEstDate(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                Club Slogan
              </label>
              <input
                type="text"
                required
                value={slogan}
                onChange={(e) => setSlogan(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                Home Ground Name
              </label>
              <input
                type="text"
                required
                value={homeGround}
                onChange={(e) => setHomeGround(e.target.value)}
                className="w-full px-3.5 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)]"
              />
            </div>
          </div>
        </div>

        {/* Logo */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
          <h2 className="text-base font-bold text-[var(--text-primary)]">Club Logo</h2>
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="w-24 h-28 rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-[#070708] p-1.5 shrink-0">
              <ClubLogoImage
                src={logoUrl}
                alt="Club Logo Preview"
                className="w-full h-full object-contain rounded-lg"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? 'Uploading...' : 'Upload New Logo'}</span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
              </label>
              <button
                type="button"
                onClick={() => setLogoUrl(DEFAULT_LOGO)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--border-subtle)] text-xs text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Restore Default Crest</span>
              </button>
            </div>
          </div>
        </div>

        {/* 5 Website Themes */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-4">
          <div>
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Website Theme (5 Options)
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Select a theme to preview immediately and save for all club visitors.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {THEME_OPTIONS.map((opt) => {
              const selected = theme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleThemeSelect(opt.id)}
                  className={`p-4 rounded-xl border text-left transition-colors ${
                    selected
                      ? 'border-[var(--accent)] bg-[var(--bg-surface-2)]'
                      : 'border-[var(--border-subtle)] bg-[var(--bg-canvas)] hover:border-[var(--accent)]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[var(--text-primary)]">
                      {opt.name}
                    </span>
                    <div className="flex items-center gap-1">
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/20"
                        style={{ backgroundColor: opt.canvas }}
                      />
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/20"
                        style={{ backgroundColor: opt.accent }}
                      />
                    </div>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-1.5 leading-snug">
                    {opt.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Historical Trophy Adjustments */}
        <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3">
          <h2 className="text-base font-bold text-[var(--text-primary)]">
            Historical Trophies (Pre-Portal Baseline)
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Completed tournaments add automatically; enter any earlier club trophies here.
          </p>
          <div className="grid grid-cols-3 gap-3 max-w-md pt-1">
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">1st Position</label>
              <input
                type="number"
                min={0}
                value={trophyFirst}
                onChange={(e) => setTrophyFirst(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm font-mono-num text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">2nd Position</label>
              <input
                type="number"
                min={0}
                value={trophySecond}
                onChange={(e) => setTrophySecond(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm font-mono-num text-[var(--text-primary)]"
              />
            </div>
            <div>
              <label className="block text-xs text-[var(--text-muted)] mb-1">3rd Position</label>
              <input
                type="number"
                min={0}
                value={trophyThird}
                onChange={(e) => setTrophyThird(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-sm font-mono-num text-[var(--text-primary)]"
              />
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-4">
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
              <Check className="w-4 h-4" />
              <span>Settings saved for all visitors</span>
            </span>
          )}
          <button
            type="submit"
            disabled={saving || uploading}
            className="px-6 py-2.5 rounded-lg bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-fg)] text-sm font-semibold transition-colors disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Club Settings'}
          </button>
        </div>
      </form>
    </div>
  );
};
