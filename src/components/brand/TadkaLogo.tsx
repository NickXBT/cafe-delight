import React from 'react';

interface TadkaLogoProps {
  variant?: 'dark' | 'light';
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
}

export const TadkaLogo: React.FC<TadkaLogoProps> = ({
  variant = 'dark',
  size = 'md',
  showTagline = false,
}) => {
  const sizes = {
    sm: { icon: 28, text: 'text-base', sub: 'text-[10px]' },
    md: { icon: 36, text: 'text-xl', sub: 'text-[11px]' },
    lg: { icon: 44, text: 'text-2xl', sub: 'text-xs' },
  }[size];

  const textColor = variant === 'light' ? 'text-cream-50' : 'text-charcoal-950';
  const subColor = variant === 'light' ? 'text-cream-200/75' : 'text-charcoal-800/65';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <svg
        width={sizes.icon}
        height={sizes.icon}
        viewBox="0 0 44 44"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <rect width="44" height="44" rx="12" fill="#113226" />
        <rect x="1" y="1" width="42" height="42" rx="11" stroke="#E59A2D" strokeOpacity="0.45" strokeWidth="1.2" />
        {/* Cloche + Flame emblem */}
        <path
          d="M11 28.5H33"
          stroke="#F5B041"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M13 26C13 20.4772 17.0294 16 22 16C26.9706 16 31 20.4772 31 26"
          stroke="#FDFAF5"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M22 11.5C22 11.5 24.4 13.4 24.4 15C24.4 16.3255 23.3255 17.4 22 17.4C20.6745 17.4 19.6 16.3255 19.6 15C19.6 13.4 22 11.5 22 11.5Z"
          fill="#E59A2D"
        />
        <circle cx="22" cy="22" r="2" fill="#F5B041" />
      </svg>
      <div className="flex flex-col leading-none">
        <span className={`font-bold tracking-tight ${sizes.text} ${textColor}`}>
          Tadka<span className="text-amber-gold">Table</span>
        </span>
        {showTagline && (
          <span className={`mt-0.5 font-medium tracking-wider uppercase ${sizes.sub} ${subColor}`}>
            Restaurant OS
          </span>
        )}
      </div>
    </div>
  );
};

