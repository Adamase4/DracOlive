import React, { useId } from 'react';

interface MiniSparklineProps {
  values: number[];
  strokeColor: string;
  heightClass?: string;
}

function buildSmoothSparkline(points: Array<{ x: number; y: number }>, minY: number, maxY: number): string {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  const clamp = (y: number) => Math.max(minY, Math.min(maxY, y));
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = clamp(p1.y + (p2.y - p0.y) / 6);
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = clamp(p2.y - (p3.y - p1.y) / 6);
    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

/**
 * Gràfic sparkline SVG suau (corba Bézier) i lleuger per a Portada i targetes KPI.
 */
export const MiniSparkline: React.FC<MiniSparklineProps> = ({
  values,
  strokeColor,
  heightClass = 'h-9',
}) => {
  const gradId = useId();
  const safeValues = values.length >= 2 ? values : [0, ...values, 0];
  const width = 160;
  const height = 36;
  const padY = 4;
  const minVal = Math.min(...safeValues, 0);
  const maxVal = Math.max(...safeValues, minVal + 1);
  const span = Math.max(maxVal - minVal, 1);

  const points = safeValues.map((val, idx) => {
    const x = (idx / Math.max(1, safeValues.length - 1)) * width;
    const ratio = (val - minVal) / span;
    const y = height - padY - ratio * (height - padY * 2);
    return { x, y };
  });

  const linePath = buildSmoothSparkline(points, padY, height - padY);
  const areaPath = `${linePath} L ${width} ${height} L 0 ${height} Z`;

  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      preserveAspectRatio="none"
      className={`w-full ${heightClass} overflow-visible`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={strokeColor} stopOpacity="0.34" />
          <stop offset="100%" stopColor={strokeColor} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={areaPath} fill={`url(#${gradId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={strokeColor}
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
};
