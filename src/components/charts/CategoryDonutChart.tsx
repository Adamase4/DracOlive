import React, { useState } from 'react';
import { CHART_COLORS } from '../../constants/treasury';
import type { CategoryBreakdownItem, ThemeClasses } from '../../types/treasury';
import { formatNegEUR } from '../../utils/formatters';

interface CategoryDonutChartProps {
  data: CategoryBreakdownItem[];
  totalDespeses: number;
  darkMode: boolean;
  theme: ThemeClasses;
}

export const CategoryDonutChart: React.FC<CategoryDonutChartProps> = ({
  data,
  totalDespeses,
  darkMode,
  theme,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const total = data.reduce((sum, item) => sum + (Number(item.value) || 0), 0);
  const radius = 68;
  const circumference = 2 * Math.PI * radius;

  const segments = data.reduce<
    Array<{
      name: string;
      value: number;
      idx: number;
      color: string;
      percent: number;
      dasharray: string;
      dashoffset: number;
      nextOffset: number;
    }>
  >((acc, item, idx) => {
    const prevOffset = idx > 0 ? acc[idx - 1].nextOffset : 0;
    const ratio = total > 0 ? item.value / total : 0;
    const arcLen = ratio * circumference;
    const length = Math.max(0, arcLen - (data.length > 1 ? 3 : 0));
    acc.push({
      ...item,
      idx,
      color: CHART_COLORS[idx % CHART_COLORS.length],
      percent: Math.round(ratio * 100),
      dasharray: `${length} ${circumference}`,
      dashoffset: -prevOffset,
      nextOffset: prevOffset + arcLen,
    });
    return acc;
  }, []);

  const activeSeg = hoveredIdx !== null ? segments[hoveredIdx] : null;

  return (
    <div className="flex flex-col justify-between flex-1 gap-3">
      <div className="h-56 w-full relative flex items-center justify-center">
        <svg
          viewBox="0 0 200 200"
          className="w-48 h-48 -rotate-90"
          role="img"
          aria-label="Distribució de Despeses per Categoria"
        >
          <circle
            cx="100"
            cy="100"
            r={radius}
            fill="none"
            stroke={darkMode ? 'rgba(255,255,255,0.06)' : 'rgba(20,32,15,0.08)'}
            strokeWidth="22"
          />
          {segments.map((seg) => (
            <circle
              key={seg.name}
              cx="100"
              cy="100"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={hoveredIdx === seg.idx ? '26' : '22'}
              strokeDasharray={seg.dasharray}
              strokeDashoffset={seg.dashoffset}
              strokeLinecap="butt"
              opacity={hoveredIdx === null || hoveredIdx === seg.idx ? 1 : 0.35}
              onMouseEnter={() => setHoveredIdx(seg.idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => setHoveredIdx((prev) => (prev === seg.idx ? null : seg.idx))}
              className="cursor-pointer transition-all duration-200"
            />
          ))}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-8">
          <span className={`text-[10px] font-extrabold uppercase tracking-widest truncate max-w-[120px] ${theme.muted}`}>
            {activeSeg ? `${activeSeg.name} (${activeSeg.percent}%)` : 'Despesa Total'}
          </span>
          <span className={`font-display font-black text-base sm:text-lg num-tabular mt-0.5 ${theme.expenseText}`}>
            {formatNegEUR(activeSeg ? activeSeg.value : totalDespeses)}
          </span>
        </div>
      </div>

      <div className={`grid grid-cols-2 gap-x-4 gap-y-2 pt-3 border-t text-xs ${theme.divider}`}>
        {segments.slice(0, 6).map((cat) => (
          <button
            key={cat.name}
            type="button"
            onMouseEnter={() => setHoveredIdx(cat.idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            onClick={() => setHoveredIdx((prev) => (prev === cat.idx ? null : cat.idx))}
            className={`flex items-center justify-between gap-2 min-w-0 rounded-lg px-1.5 py-0.5 transition cursor-pointer text-left ${
              hoveredIdx === cat.idx ? (darkMode ? 'bg-white/10' : 'bg-black/5') : ''
            }`}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: cat.color }}
              />
              <span className="truncate font-semibold">{cat.name}</span>
            </div>
            <span className={`font-bold num-tabular shrink-0 ${theme.expenseText}`}>
              {formatNegEUR(cat.value)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
