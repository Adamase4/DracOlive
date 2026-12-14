import React, { useEffect, useRef, useState } from 'react';

interface AnimatedAmountProps {
  value: number;
  formatter: (val: number) => string;
  durationMs?: number;
  className?: string;
  /** Separa la part decimal i moneda (,77 €) amb mida i opacitat més suaus estil banca moderna */
  splitDecimals?: boolean;
  /** Acabat metàl·lic marfil/plata per a la xifra protagonista en mode fosc */
  metallic?: boolean;
}

/**
 * Transició numèrica fluida (count-up ease-out) quan canvia l'exercici o els filtres.
 * Respecta prefers-reduced-motion renderitzant el valor final immediatament.
 */
export const AnimatedAmount: React.FC<AnimatedAmountProps> = ({
  value,
  formatter,
  durationMs = 340,
  className = '',
  splitDecimals = false,
  metallic = false,
}) => {
  const [displayValue, setDisplayValue] = useState<number>(value);
  const previousRef = useRef<number>(value);

  useEffect(() => {
    const from = previousRef.current;
    const to = value;
    previousRef.current = to;

    if (from === to) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced || typeof requestAnimationFrame === 'undefined') {
      const id = window.setTimeout(() => setDisplayValue(to), 0);
      return () => window.clearTimeout(id);
    }

    let frameId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / durationMs);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(from + (to - from) * eased);
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        setDisplayValue(to);
      }
    };

    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  }, [value, durationMs]);

  const formatted = formatter(displayValue);
  const metallicClass = metallic
    ? 'bg-gradient-to-b from-white via-[#F4F6F3] to-[#BFCAC2] bg-clip-text text-transparent'
    : '';

  if (splitDecimals) {
    const match = formatted.match(/^(.*?)(,\d{2})(\s*€)?$/);
    if (match) {
      const [, intPart, decPart, currency = ''] = match;
      return (
        <span className={`num-tabular inline-flex items-baseline ${className}`}>
          <span className={metallicClass}>{intPart}</span>
          <span className="text-[0.64em] font-semibold opacity-65 tracking-normal">
            {decPart}
            {currency}
          </span>
        </span>
      );
    }
  }

  return <span className={`num-tabular ${metallicClass} ${className}`}>{formatted}</span>;
};
