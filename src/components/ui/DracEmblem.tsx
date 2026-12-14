import React from 'react';

export const DracEmblem: React.FC<{ size?: 'md' | 'lg' }> = ({ size = 'md' }) => {
  const dims = size === 'lg' ? 'w-14 h-14 sm:w-16 sm:h-16 rounded-2xl' : 'w-9 h-9 rounded-xl';
  const svgDims = size === 'lg' ? 'w-9 h-9 sm:w-10 sm:h-10' : 'w-5 h-5';

  return (
    <div className="relative group shrink-0">
      <div
        className={`relative ${dims} bg-gradient-to-br from-[#234319] via-[#13260e] to-[#091207] border border-[#EAB308]/45 shadow-[inset_0_1px_0_0_rgba(254,240,138,0.35),0_4px_14px_-4px_rgba(234,179,8,0.28)] flex items-center justify-center overflow-hidden transition-transform duration-200 group-hover:scale-[1.03]`}
      >
        <div
          className="absolute inset-0 bg-[radial-gradient(circle_at_25%_18%,rgba(254,240,138,0.26),transparent_60%)] pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute -inset-full bg-gradient-to-r from-transparent via-white/20 to-transparent rotate-25 -translate-x-full group-hover:translate-x-full transition-transform duration-700 pointer-events-none"
          aria-hidden="true"
        />
        <svg
          viewBox="0 0 64 64"
          fill="none"
          className={`${svgDims} relative z-10 drop-shadow-[0_1px_6px_rgba(234,179,8,0.45)]`}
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
