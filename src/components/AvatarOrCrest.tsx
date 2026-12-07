import React, { useState } from 'react';

interface PlayerAvatarProps {
  name: string;
  jerseyNumber?: number;
  photoUrl?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

const SIZE_CLASSES = {
  sm: 'w-9 h-9 text-xs',
  md: 'w-12 h-12 text-sm',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-24 h-24 text-2xl',
};

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  name,
  jerseyNumber,
  photoUrl,
  size = 'md',
}) => {
  const [imgError, setImgError] = useState(false);
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0]?.toUpperCase())
    .join('');

  if (photoUrl && !imgError) {
    return (
      <img
        src={photoUrl}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${SIZE_CLASSES[size]} rounded-lg object-cover border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] shrink-0`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`${SIZE_CLASSES[size]} rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface-2)] flex flex-col items-center justify-center shrink-0 select-none relative overflow-hidden`}
    >
      <div
        className="absolute inset-0 opacity-20"
        style={{
          background:
            'radial-gradient(circle at 30% 25%, var(--accent) 0%, transparent 70%)',
        }}
      />
      <span className="font-display font-bold tracking-wider text-[var(--text-primary)] relative z-10 leading-none">
        {initials || 'DF'}
      </span>
      {jerseyNumber !== undefined && size !== 'sm' && (
        <span className="font-mono-num text-[10px] text-[var(--accent)] font-semibold relative z-10 mt-0.5">
          #{jerseyNumber}
        </span>
      )}
    </div>
  );
};

interface ClubLogoProps {
  src: string;
  alt: string;
  className?: string;
}

export const ClubLogoImage: React.FC<ClubLogoProps> = ({ src, alt, className = '' }) => {
  const [failed, setFailed] = useState(false);

  if (failed || !src) {
    return (
      <div
        className={`flex items-center justify-center bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] text-[var(--accent)] font-display font-bold ${className}`}
      >
        DFC
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
};
