import React, { useId } from 'react';

interface MiniSparklineProps {
  values: number[];
  strokeColor: string;
}

/**
 * Gràfic sparkline SVG pur i lleuger per a la Portada (evita carregar Recharts en el bundle inicial).
 */
export const MiniSparkline: React.FC<MiniSparklineProps> = ({ values, strokeColor }) => {
  const gradId = useId();
  const safeValues = values.length >= 2 ? values : [0, ...values, 0];
  const width = 160;
  const height = 36;
  const padY = 4;
  const maxVal = Math.max(...safeValues, 1);

  const points = safeValues.map((val, idx) => {
    const x = (idx / Math.max(1, safeValues.length - 1)) * width;
    const ratio = Math.max(0, val) / maxVal;
    const y = height - padY - ratio * (height - padY * 2);
    return { x, y };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className="w-full h-9 overflow-visible"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.42" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path d={linePath} fill="none" stroke={strokeColor} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
};
