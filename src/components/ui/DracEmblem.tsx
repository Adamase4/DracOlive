import React from 'react';

export const DracEmblem: React.FC<{ size?: 'md' | 'lg' }> = ({ size = 'md' }) => {
  const dims = size === 'lg' ? 'w-14 h-14 sm:w-16 sm:h-16 rounded-2xl' : 'w-9 h-9 sm:w-10 sm:h-10 rounded-xl';
  const svgDims = size === 'lg' ? 'w-9 h-9 sm:w-10 sm:h-10' : 'w-5 h-5 sm:w-6 sm:h-6';

  return (
    <div className="relative group shrink-0">
      <div
        className={`absolute -inset-1 ${
          size === 'lg' ? 'rounded-3xl' : 'rounded-2xl'
        } bg-gradient-to-tr from-yellow-400/35 via-emerald-400/20 to-amber-300/35 blur-md opacity-80 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none`}
      />
      <div
        className={`relative ${dims} bg-gradient-to-br from-[#2b521e] via-[#172e10] to-[#0b1708] border border-yellow-300/55 shadow-[inset_0_1px_0_0_rgba(255,255,255,0.28),0_10px_25px_-5px_rgba(250,204,21,0.28)] flex items-center justify-center overflow-hidden`}
      >
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(254,240,138,0.25),transparent_60%)] pointer-events-none" />
        <svg
          viewBox="0 0 64 64"
          fill="none"
          className={`${svgDims} relative z-10 drop-shadow-[0_2px_8px_rgba(250,204,21,0.45)]`}
          aria-hidden="true"
        >
          <path
            d="M36 8C26 12 20 20 22 30C16 28 13 22 15 16C10 22 10 33 17 40C22 45 20 52 15 56C25 56 35 51 39 42C44 44 50 42 53 37C47 38 43 35 43 30C48 28 52 23 52 17C47 20 42 20 39 17C41 13 40 10 36 8Z"
            fill="#FACC15"
          />
          <path
            d="M46 13L50 10L49 15L54 16L49 18"
            stroke="#FEF08A"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="33" cy="22" r="2.2" fill="#14200F" />
        </svg>
      </div>
    </div>
  );
};
