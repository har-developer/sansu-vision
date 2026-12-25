import React from 'react';

interface BrandMarkProps {
  className?: string;
}

/**
 * Standalone white-base app icon displaying rainbow-colored + − × ÷ symbols.
 */
export function BrandMark({ className = 'w-9 h-9' }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <rect x="2" y="2" width="60" height="60" rx="16" fill="#ffffff" />
      <path
        d="M20 12.5V27.5M12.5 20H27.5"
        stroke="#ff4d6d"
        strokeWidth="4.6"
        strokeLinecap="round"
      />
      <path
        d="M36.5 20H51.5"
        stroke="#ffb703"
        strokeWidth="4.6"
        strokeLinecap="round"
      />
      <path
        d="M14.2 38.2L25.8 49.8M25.8 38.2L14.2 49.8"
        stroke="#00b87c"
        strokeWidth="4.6"
        strokeLinecap="round"
      />
      <path
        d="M36.5 44H51.5"
        stroke="#2b7fff"
        strokeWidth="4.6"
        strokeLinecap="round"
      />
      <circle cx="44" cy="37.2" r="2.6" fill="#2b7fff" />
      <circle cx="44" cy="50.8" r="2.6" fill="#2b7fff" />
    </svg>
  );
}

const BRAND_TEXT = 'さんすうビジョン';

const BRAND_COLORS_LIGHT = [
  '#e11d48',
  '#ea580c',
  '#d97706',
  '#059669',
  '#0284c7',
  '#2563eb',
  '#7c3aed',
  '#db2777',
];

const BRAND_COLORS_DARK = [
  '#ff6b8a',
  '#ff9f59',
  '#ffd166',
  '#34d399',
  '#38bdf8',
  '#60a5fa',
  '#a78bfa',
  '#f472b6',
];

interface BrandLogoProps {
  darkMode: boolean;
}

/**
 * White-base rainbow + − × ÷ icon mark paired with the rainbow さんすうビジョン wordmark.
 */
export function BrandLogo({ darkMode }: BrandLogoProps) {
  const colors = darkMode ? BRAND_COLORS_DARK : BRAND_COLORS_LIGHT;

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <span
        className={`inline-flex rounded-[10px] ${
          darkMode
            ? 'shadow-[0_3px_0_rgba(0,0,0,0.28)]'
            : 'shadow-[0_3px_0_#d1e2f7]'
        }`}
      >
        <BrandMark className="w-9 h-9" />
      </span>
      <span className="text-[1.05rem] sm:text-xl font-extrabold tracking-tight leading-none">
        {Array.from(BRAND_TEXT).map((ch, idx) => (
          <span key={`${ch}-${idx}`} style={{ color: colors[idx % colors.length] }}>
            {ch}
          </span>
        ))}
      </span>
    </span>
  );
}
