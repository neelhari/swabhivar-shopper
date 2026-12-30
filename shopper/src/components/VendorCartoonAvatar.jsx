import React from 'react';

const PALETTES = [
  { cardBg: 'bg-gradient-to-br from-amber-50 via-orange-50 to-yellow-50 border-amber-200/70', awningA: '#e85d2c', awningB: '#fbbf24' },
  { cardBg: 'bg-gradient-to-br from-blue-50 via-indigo-50 to-sky-50 border-blue-200/70', awningA: '#012980', awningB: '#38bdf8' },
  { cardBg: 'bg-gradient-to-br from-emerald-50 via-teal-50 to-green-50 border-emerald-200/70', awningA: '#036e26', awningB: '#34d399' },
  { cardBg: 'bg-gradient-to-br from-rose-50 via-pink-50 to-fuchsia-50 border-rose-200/70', awningA: '#be123c', awningB: '#f472b6' },
];

export function getVendorCardTheme(index = 0) {
  return PALETTES[Math.abs(Number(index) || 0) % PALETTES.length];
}

/**
 * Clean illustrated Vendor Shop Cartoon badge displayed beside Vendor Shop names.
 */
export function VendorCartoonAvatar({ index = 0, size = 'sm' }) {
  const theme = getVendorCardTheme(index);
  const dim = size === 'lg' ? 'w-14 h-14' : size === 'md' ? 'w-10 h-10' : 'w-8 h-8';

  return (
    <div className={`${dim} rounded-xl bg-white shadow-xs border border-white/80 flex items-center justify-center shrink-0 overflow-hidden p-0.5`}>
      <svg viewBox="0 0 64 64" className="w-full h-full" fill="none">
        {/* Soft background circle */}
        <circle cx="32" cy="32" r="30" fill="#FFF7ED" />
        {/* Storefront base */}
        <rect x="12" y="28" width="40" height="24" rx="4" fill="#FFFFFF" stroke={theme.awningA} strokeWidth="2.2" />
        {/* Store window & friendly shopkeeper cartoon */}
        <rect x="17" y="34" width="16" height="13" rx="2" fill="#E0F2FE" />
        <circle cx="25" cy="39" r="3.5" fill="#FDBA74" />
        <path d="M20 46c1-3 9-3 10 0" fill={theme.awningA} />
        {/* Door */}
        <rect x="37" y="35" width="10" height="17" rx="2" fill={theme.awningB} opacity="0.85" />
        {/* Striped Awning Roof */}
        <path d="M9 28l5-12h36l5 12H9z" fill={theme.awningA} />
        <path d="M19 16l-2 12h8l1-12h-7zm15 0l1 12h8l-2-12h-7z" fill={theme.awningB} />
        {/* Scallops */}
        <circle cx="14" cy="28" r="3.5" fill={theme.awningA} />
        <circle cx="23" cy="28" r="3.5" fill={theme.awningB} />
        <circle cx="32" cy="28" r="3.5" fill={theme.awningA} />
        <circle cx="41" cy="28" r="3.5" fill={theme.awningB} />
        <circle cx="50" cy="28" r="3.5" fill={theme.awningA} />
      </svg>
    </div>
  );
}
