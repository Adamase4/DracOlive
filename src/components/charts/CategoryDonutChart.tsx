import React, { useState } from 'react';
import { CHART_COLORS } from '../../constants/treasury';
import type { CategoryBreakdownItem, ThemeClasses } from '../../types/treasury';
import { formatNegEUR } from '../../utils/formatters';

interface CategoryDonutChartProps {
  data: CategoryBreakdownItem[];
  totalDespeses: number;
  darkMode: boolean;
  theme: ThemeClasses;
  onSelectCategory?: (category: string) => void;
}

export const CategoryDonutChart: React.FC<CategoryDonutChartProps> = ({
  data,
  totalDespeses,
  darkMode,
  theme,
  onSelectCategory,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const total = data.reduce((sum, item) => sum + (Number(item.value) || 0), 0);

  // Diàmetre interior generós (150px dins viewBox 220×220) per evitar qualsevol col·lisió amb imports llargs
  const radius = 84;
  const strokeWidth = 17;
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
    const length = Math.max(0, arcLen - (data.length > 1 ? 3.5 : 0));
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
  const centerAmount = activeSeg ? activeSeg.value : totalDespeses;

  return (
    <div className="flex flex-col justify-between flex-1 gap-4">
      <div className="h-56 w-full relative flex items-center justify-center">
        <svg
          viewBox="0 0 220 220"
          className="w-52 h-52 -rotate-90"
          role="img"
          aria-label="Distribució de Despeses per Categoria"
        >
          <circle
            cx="110"
            cy="110"
            r={radius}
            fill="none"
            stroke={darkMode ? 'rgba(255,255,255,0.06)' : '#E7ECE4'}
            strokeWidth={strokeWidth}
          />
          {segments.map((seg) => (
            <circle
              key={seg.name}
              cx="110"
              cy="110"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={hoveredIdx === seg.idx ? strokeWidth + 3.5 : strokeWidth}
              strokeDasharray={seg.dasharray}
              strokeDashoffset={seg.dashoffset}
              strokeLinecap="butt"
              opacity={hoveredIdx === null || hoveredIdx === seg.idx ? 1 : 0.28}
              style={
                hoveredIdx === seg.idx
                  ? { filter: `drop-shadow(0 0 8px ${seg.color}66)` }
                  : undefined
              }
              onMouseEnter={() => setHoveredIdx(seg.idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              onClick={() => {
                if (onSelectCategory) onSelectCategory(seg.name);
                else setHoveredIdx((prev) => (prev === seg.idx ? null : seg.idx));
              }}
              className="cursor-pointer transition-all duration-150"
            />
          ))}
        </svg>

        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-10">
          <span
            className={`text-[10px] uppercase tracking-[0.09em] font-semibold truncate max-w-[126px] ${theme.muted}`}
          >
            {activeSeg ? activeSeg.name : 'Despesa total'}
          </span>
          <span
            className={`font-display font-bold text-base num-tabular mt-0.5 ${
              centerAmount === 0 ? theme.muted : theme.expenseText
            }`}
          >
            {formatNegEUR(centerAmount)}
          </span>
          {activeSeg && (
            <span
              className="mt-1 px-2 py-0.5 rounded-full text-[10px] font-bold num-tabular"
              style={{
                backgroundColor: `${activeSeg.color}22`,
                color: activeSeg.color,
              }}
            >
              {activeSeg.percent}% del total
            </span>
          )}
        </div>
      </div>

      {/* Llegenda: 1 columna en mòbil estret (sense truncar noms), 2 columnes en >= sm */}
      <div className={`grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1.5 pt-3 border-t text-xs ${theme.divider}`}>
        {segments.slice(0, 6).map((cat) => (
          <button
            key={cat.name}
            type="button"
            onMouseEnter={() => setHoveredIdx(cat.idx)}
            onMouseLeave={() => setHoveredIdx(null)}
            onClick={() => {
              if (onSelectCategory) onSelectCategory(cat.name);
              else setHoveredIdx((prev) => (prev === cat.idx ? null : cat.idx));
            }}
            title={onSelectCategory ? `Filtrar despeses de ${cat.name}` : undefined}
            className={`flex items-center justify-between gap-2 min-w-0 rounded-lg px-2 py-1 transition cursor-pointer text-left ${
              hoveredIdx === cat.idx ? (darkMode ? 'bg-white/[0.07]' : 'bg-[#EDF0EA]') : ''
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ backgroundColor: cat.color }}
              />
              <span className="truncate font-medium">{cat.name}</span>
            </div>
            <span className={`font-semibold num-tabular shrink-0 ${theme.expenseText}`}>
              {formatNegEUR(cat.value)}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
