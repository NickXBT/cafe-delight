import React from 'react';

interface CafeDelightLogoProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
  name?: string;
}

export const CafeDelightLogo: React.FC<CafeDelightLogoProps> = ({
  variant = 'light',
  compact = false,
  name = 'Cafe Delight',
}) => {
  const titleColor = variant === 'light' ? 'text-cream-50' : 'text-espresso-950';
  const subColor = variant === 'light' ? 'text-amber-200/80' : 'text-espresso-800/70';

  return (
    <div className="inline-flex items-center gap-3 select-none">
      <div
        className={`relative flex items-center justify-center rounded-full border ${
          variant === 'light'
            ? 'h-10 w-10 border-amber-400/40 bg-amber-500/15 text-amber-300'
            : 'h-10 w-10 border-forest-800/20 bg-forest-900 text-amber-300'
        }`}
      >
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
          <path
            d="M5 12C5 15.866 8.13401 19 12 19C15.866 19 19 15.866 19 12H5Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M19 13.5H20.2C21.1941 13.5 22 14.3059 22 15.3C22 16.2941 21.1941 17.1 20.2 17.1H18.4"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M9 6.5C9 7.5 10 8 10 9M12 5.5C12 6.8 13 7.5 13 8.8M15 6.5C15 7.5 16 8 16 9"
            stroke="#F5B041"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <div className="flex flex-col leading-tight">
        <span className={`font-display text-lg font-bold tracking-wide ${titleColor}`}>
          {name}
        </span>
        {!compact && (
          <span className={`text-[10px] font-semibold tracking-[0.22em] uppercase ${subColor}`}>
            Kitchen &amp; Roastery
          </span>
        )}
      </div>
    </div>
  );
};

