import React from 'react';

interface SuaSpeakLogoProps {
  size?: number;
  className?: string;
  showWordmark?: boolean;
  subtitle?: string;
}

export const SuaSpeakLogo: React.FC<SuaSpeakLogoProps> = ({
  size = 36,
  className = '',
  showWordmark = false,
  subtitle,
}) => {
  return (
    <div className={`inline-flex items-center gap-3 select-none ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label="SuaSpeak Logo"
        className="shrink-0"
      >
        <defs>
          <linearGradient id="suaspeak-bg" x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#1E293B" />
          </linearGradient>
          <linearGradient id="suaspeak-wave" x1="16" y1="18" x2="48" y2="46" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38BDF8" />
            <stop offset="100%" stopColor="#34D399" />
          </linearGradient>
        </defs>

        <rect
          x="3"
          y="3"
          width="58"
          height="58"
          rx="16"
          fill="url(#suaspeak-bg)"
          stroke="#38BDF8"
          strokeOpacity="0.45"
          strokeWidth="2"
        />

        <path
          d="M17 45.5L13 53.5L23.5 48.5"
          fill="#0F172A"
          stroke="#38BDF8"
          strokeOpacity="0.55"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        <rect x="17" y="27" width="4.5" height="10" rx="2.25" fill="#38BDF8" />
        <rect x="24.5" y="20" width="4.5" height="24" rx="2.25" fill="url(#suaspeak-wave)" />
        <rect x="32" y="15" width="4.5" height="34" rx="2.25" fill="url(#suaspeak-wave)" />
        <rect x="39.5" y="22" width="4.5" height="20" rx="2.25" fill="#34D399" />
        <rect x="47" y="28" width="4.5" height="8" rx="2.25" fill="#34D399" fillOpacity="0.85" />
      </svg>

      {showWordmark && (
        <div className="leading-tight">
          <div className="flex items-baseline gap-0.5 font-bold tracking-tight text-slate-900 dark:text-slate-50">
            <span className="text-xl">Sua</span>
            <span className="text-xl text-sky-600 dark:text-sky-400">Speak</span>
          </div>
          {subtitle && (
            <div className="text-[11px] font-normal text-slate-500 dark:text-slate-400 tracking-normal">
              {subtitle}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
