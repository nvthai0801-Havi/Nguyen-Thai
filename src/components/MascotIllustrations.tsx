import React from 'react';

export type FeatureArtworkVariant =
  | 'lessons'
  | 'vocab'
  | 'dictation'
  | 'translation'
  | 'roleplay'
  | 'shadowing'
  | 'reflex'
  | 'leaderboard';

export const SuaSpeakHeroMascot: React.FC<{ className?: string }> = ({ className = 'w-20 h-20' }) => (
  <svg
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    {/* Acoustic ripples */}
    <path
      d="M96 42C102 48 102 60 96 66"
      stroke="#38BDF8"
      strokeWidth="3.5"
      strokeLinecap="round"
    />
    <path
      d="M104 34C113 44 113 64 104 74"
      stroke="#0EA5E9"
      strokeOpacity="0.6"
      strokeWidth="3.5"
      strokeLinecap="round"
    />

    {/* Graduation cap */}
    <path
      d="M36 27L62 17L88 27L62 37L36 27Z"
      fill="#1E293B"
      stroke="#0F172A"
      strokeWidth="2.5"
      strokeLinejoin="round"
    />
    <path
      d="M46 31V39C46 42.5 53 45 62 45C71 45 78 42.5 78 39V31"
      fill="#334155"
      stroke="#0F172A"
      strokeWidth="2.5"
    />
    <path d="M84 29V41" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
    <circle cx="84" cy="43" r="2.5" fill="#F59E0B" />

    {/* Main rounded speech-bubble body */}
    <rect
      x="30"
      y="36"
      width="60"
      height="54"
      rx="20"
      fill="#7DD3FC"
      stroke="#1E293B"
      strokeWidth="3"
    />
    <path
      d="M43 89L37 101L53 91"
      fill="#7DD3FC"
      stroke="#1E293B"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Soft inner belly highlight */}
    <rect x="37" y="42" width="46" height="40" rx="14" fill="#BAE6FD" fillOpacity="0.7" />

    {/* Friendly eyes & smile */}
    <circle cx="49" cy="59" r="3.8" fill="#1E293B" />
    <circle cx="71" cy="59" r="3.8" fill="#1E293B" />
    <circle cx="47.8" cy="57.7" r="1.2" fill="#FFFFFF" />
    <circle cx="69.8" cy="57.7" r="1.2" fill="#FFFFFF" />
    <ellipse cx="42.5" cy="65.5" rx="4" ry="2.2" fill="#FDA4AF" fillOpacity="0.85" />
    <ellipse cx="77.5" cy="65.5" rx="4" ry="2.2" fill="#FDA4AF" fillOpacity="0.85" />
    <path
      d="M52 67.5C54.5 72 65.5 72 68 67.5"
      stroke="#1E293B"
      strokeWidth="3"
      strokeLinecap="round"
    />

    {/* Arms + Cute legs */}
    <path d="M29 63C21 60 18 53 20 47" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
    <circle cx="20" cy="46" r="3.5" fill="#FDE047" stroke="#1E293B" strokeWidth="2.5" />
    <path d="M91 63C98 66 101 73 98 78" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />

    <path d="M51 91V106" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
    <path d="M70 91V106" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
    <path d="M46 106H54" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
    <path d="M67 106H75" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
  </svg>
);

export const FeatureCardArtwork: React.FC<{ variant: FeatureArtworkVariant }> = ({ variant }) => {
  switch (variant) {
    case 'lessons':
      return (
        <svg viewBox="0 0 96 96" fill="none" className="w-20 h-20">
          {/* Stack of books + buddy */}
          <rect x="20" y="54" width="44" height="12" rx="4" fill="#60A5FA" stroke="#1E293B" strokeWidth="2.5" />
          <rect x="24" y="42" width="42" height="12" rx="4" fill="#34D399" stroke="#1E293B" strokeWidth="2.5" />
          <rect x="22" y="30" width="40" height="12" rx="4" fill="#FBBF24" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="68" cy="36" r="14" fill="#93C5FD" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="64" cy="34" r="2" fill="#1E293B" />
          <circle cx="72" cy="34" r="2" fill="#1E293B" />
          <path d="M64 40C66 42.5 70 42.5 72 40" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
          <circle cx="68" cy="68" r="10" fill="#10B981" stroke="#1E293B" strokeWidth="2.5" />
          <path d="M64 68L67 71L73 65" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'vocab':
      return (
        <svg viewBox="0 0 96 96" fill="none" className="w-20 h-20">
          <rect x="16" y="22" width="44" height="52" rx="8" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
          <rect x="24" y="31" width="24" height="18" rx="4" fill="#FCA5A5" stroke="#1E293B" strokeWidth="2" />
          <path d="M24 57H50M24 64H42" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="67" cy="48" r="14" fill="#86EFAC" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="63" cy="46" r="2" fill="#1E293B" />
          <circle cx="71" cy="46" r="2" fill="#1E293B" />
          <path d="M63 52C65 54 69 54 71 52" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
          <path d="M60 72C65 76 74 75 77 68" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'dictation':
      return (
        <svg viewBox="0 0 96 96" fill="none" className="w-20 h-20">
          {/* Open notebook + headphones */}
          <path d="M20 58C20 54 24 51 30 51H46V74H26C22 74 20 71 20 68V58Z" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
          <path d="M76 58C76 54 72 51 66 51H50V74H70C74 74 76 71 76 68V58Z" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="48" cy="41" r="15" fill="#C4B5FD" stroke="#1E293B" strokeWidth="2.5" />
          <path d="M30 42C30 27 66 27 66 42" stroke="#1E293B" strokeWidth="3.5" strokeLinecap="round" />
          <rect x="26" y="38" width="7" height="12" rx="3.5" fill="#3B82F6" stroke="#1E293B" strokeWidth="2" />
          <rect x="63" y="38" width="7" height="12" rx="3.5" fill="#3B82F6" stroke="#1E293B" strokeWidth="2" />
          <circle cx="44" cy="40" r="2" fill="#1E293B" />
          <circle cx="52" cy="40" r="2" fill="#1E293B" />
          <path d="M44 46C46 48 50 48 52 46" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'translation':
      return (
        <svg viewBox="0 0 96 96" fill="none" className="w-20 h-20">
          <rect x="44" y="24" width="34" height="46" rx="7" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
          <path d="M52 36H70M52 46H70M52 56H64" stroke="#10B981" strokeWidth="3" strokeLinecap="round" />
          {/* Pencil */}
          <path d="M22 60L38 28L46 32L30 64L20 68L22 60Z" fill="#FACC15" stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="34" cy="52" r="11" fill="#BAE6FD" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="30.5" cy="51" r="1.8" fill="#1E293B" />
          <circle cx="37.5" cy="51" r="1.8" fill="#1E293B" />
          <path d="M31 55.5C32.5 57.5 35.5 57.5 37 55.5" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    case 'roleplay':
      return (
        <svg viewBox="0 0 96 96" fill="none" className="w-20 h-20">
          <rect x="20" y="22" width="40" height="28" rx="10" fill="#FDBA74" stroke="#1E293B" strokeWidth="2.5" />
          <path d="M30 50L26 58L38 50" fill="#FDBA74" stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="34" cy="35" r="2.2" fill="#1E293B" />
          <circle cx="46" cy="35" r="2.2" fill="#1E293B" />
          <path d="M35 41C37.5 43.5 42.5 43.5 45 41" stroke="#1E293B" strokeWidth="2" strokeLinecap="round" />
          <rect x="38" y="48" width="38" height="24" rx="9" fill="#93C5FD" stroke="#1E293B" strokeWidth="2.5" />
          <path d="M64 72L70 79L58 72" fill="#93C5FD" stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M48 59H66M48 64H60" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'shadowing':
      return (
        <svg viewBox="0 0 96 96" fill="none" className="w-20 h-20">
          <rect x="16" y="24" width="64" height="44" rx="10" fill="#FDA4AF" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="48" cy="46" r="13" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
          <path d="M44 40L55 46L44 52V40Z" fill="#EF4444" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
          <rect x="28" y="73" width="40" height="6" rx="3" fill="#1E293B" />
        </svg>
      );
    case 'reflex':
      return (
        <svg viewBox="0 0 96 96" fill="none" className="w-20 h-20">
          <rect x="20" y="26" width="48" height="44" rx="10" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
          <rect x="20" y="26" width="48" height="13" rx="6" fill="#38BDF8" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="34" cy="52" r="4" fill="#10B981" />
          <circle cx="48" cy="52" r="4" fill="#10B981" />
          <circle cx="62" cy="52" r="4" fill="#F59E0B" />
          <path d="M72 22L66 36H75L69 50" stroke="#F59E0B" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'leaderboard':
      return (
        <svg viewBox="0 0 96 96" fill="none" className="w-20 h-20">
          {/* Podium & trophy */}
          <rect x="16" y="56" width="18" height="18" rx="3" fill="#CBD5E1" stroke="#1E293B" strokeWidth="2.5" />
          <rect x="38" y="44" width="20" height="30" rx="3" fill="#93C5FD" stroke="#1E293B" strokeWidth="2.5" />
          <rect x="62" y="60" width="18" height="14" rx="3" fill="#FDBA74" stroke="#1E293B" strokeWidth="2.5" />
          <path d="M40 24H56V32C56 36.5 52.5 40 48 40C43.5 40 40 36.5 40 32V24Z" fill="#FACC15" stroke="#1E293B" strokeWidth="2.5" />
          <path d="M48 40V44" stroke="#1E293B" strokeWidth="2.5" />
        </svg>
      );
  }
};

export const CategoryArtwork: React.FC<{ categoryId: string; className?: string }> = ({
  categoryId,
  className = 'w-11 h-11',
}) => {
  switch (categoryId) {
    case 'daily_life':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="14" y="24" width="28" height="24" rx="7" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
          <path d="M42 29H46C49 29 51 31 51 34C51 37 49 39 46 39H42" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M21 15C21 17.5 23 18.5 23 20.5M28 13C28 16 30 17 30 20M35 15C35 17.5 37 18.5 37 20.5" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="28" cy="36" r="5" fill="#93C5FD" stroke="#1E293B" strokeWidth="2" />
        </svg>
      );
    case 'food_shopping':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="14" y="22" width="36" height="30" rx="6" fill="#FBBF24" stroke="#1E293B" strokeWidth="2.5" />
          <path d="M23 22V19C23 14.5 27 12 32 12C37 12 41 14.5 41 19V22" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="25" cy="32" r="2.2" fill="#1E293B" />
          <circle cx="39" cy="32" r="2.2" fill="#1E293B" />
          <path d="M26 39C28.5 42 35.5 42 38 39" stroke="#1E293B" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'travel':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="34" r="18" fill="#7DD3FC" stroke="#1E293B" strokeWidth="2.5" />
          <path d="M16 34H48M32 16C37 22 37 46 32 52M32 16C27 22 27 46 32 52" stroke="#1E293B" strokeWidth="2" />
          <path d="M41 14L50 18L44 24L40 20L41 14Z" fill="#FACC15" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'workplace':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="12" y="22" width="40" height="28" rx="6" fill="#C4B5FD" stroke="#1E293B" strokeWidth="2.5" />
          <path d="M24 22V17C24 15 26 14 28 14H36C38 14 40 15 40 17V22" stroke="#1E293B" strokeWidth="2.5" />
          <path d="M12 33H52" stroke="#1E293B" strokeWidth="2.5" />
          <rect x="28" y="30" width="8" height="6" rx="2" fill="#FDE047" stroke="#1E293B" strokeWidth="2" />
        </svg>
      );
    case 'technical':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <circle cx="32" cy="32" r="14" fill="#6EE7B7" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="5" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2.5" />
          <path d="M32 12V18M32 46V52M12 32H18M46 32H52M18 18L22 22M42 42L46 46M46 18L42 22M22 42L18 46" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    case 'career':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M32 12C39 18 42 28 42 38H22C22 28 25 18 32 12Z" fill="#FDBA74" stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="32" cy="28" r="4" fill="#FFFFFF" stroke="#1E293B" strokeWidth="2" />
          <path d="M22 34L15 41L22 42M42 34L49 41L42 42" fill="#93C5FD" stroke="#1E293B" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M28 43L32 52L36 43" fill="#FDE047" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'health_services':
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <path d="M32 50C32 50 13 38 13 25C13 19 17.5 14 23.5 14C27.5 14 30.5 16.5 32 19.5C33.5 16.5 36.5 14 40.5 14C46.5 14 51 19 51 25C51 38 32 50 32 50Z" fill="#FDA4AF" stroke="#1E293B" strokeWidth="2.5" strokeLinejoin="round" />
          <path d="M32 25V37M26 31H38" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 64 64" fill="none" className={className} aria-hidden="true">
          <rect x="11" y="15" width="28" height="20" rx="8" fill="#FDE047" stroke="#1E293B" strokeWidth="2.5" />
          <rect x="25" y="29" width="28" height="20" rx="8" fill="#93C5FD" stroke="#1E293B" strokeWidth="2.5" />
          <circle cx="35" cy="39" r="2" fill="#1E293B" />
          <circle cx="43" cy="39" r="2" fill="#1E293B" />
        </svg>
      );
  }
};
