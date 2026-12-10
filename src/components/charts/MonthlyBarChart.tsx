import React, { useState } from 'react';
import type { MonthlyPoint, ThemeClasses } from '../../types/treasury';
import { formatEUR, formatNegEUR, formatPosEUR, formatSignedEUR, roundMoney } from '../../utils/formatters';

interface MonthlyBarChartProps {
  data: MonthlyPoint[];
  darkMode: boolean;
  theme: ThemeClasses;
}

export const MonthlyBarChart: React.FC<MonthlyBarChartProps> = ({ data, darkMode, theme }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const rawMax = Math.max(
    ...data.map((d) => Math.max(Number(d.Ingressos) || 0, Number(d.Despeses) || 0)),
    100
  );
  const stepUnit = rawMax > 5000 ? 1000 : rawMax > 1000 ? 500 : 250;
  const maxVal = Math.ceil(rawMax / stepUnit) * stepUnit;
  const ticks = [0, 0.25, 0.5, 0.75, 1];

  const svgW = 640;
  const svgH = 260;
  const padL = 56;
  const padR = 14;
  const padT = 18;
  const padB = 30;
  const chartW = svgW - padL - padR;
  const chartH = svgH - padT - padB;
  const slotW = chartW / Math.max(data.length, 1);
  const barW = Math.min(14, slotW * 0.34);

  const hoveredItem = hoveredIdx !== null ? data[hoveredIdx] : null;
  const hoveredNet = hoveredItem
    ? roundMoney((Number(hoveredItem.Ingressos) || 0) - (Number(hoveredItem.Despeses) || 0))
    : 0;

  return (
    <div className="relative w-full select-none">
      {hoveredItem && (
        <div
          className={`absolute top-1 right-2 z-20 rounded-xl border px-3 py-2 text-xs shadow-xl pointer-events-none backdrop-blur-md ${
            darkMode
              ? 'bg-[#0a1508]/95 border-yellow-400/40 text-white'
              : 'bg-white/95 border-amber-500/40 text-[#14200f]'
          }`}
        >
          <div className={`font-extrabold mb-1 ${theme.accentText}`}>{hoveredItem.name}</div>
          <div className="flex items-center justify-between gap-4 num-tabular">
            <span className={theme.muted}>Ingressos:</span>
            <span className={`font-extrabold ${theme.incomeText}`}>{formatPosEUR(hoveredItem.Ingressos)}</span>
          </div>
          <div className="flex items-center justify-between gap-4 num-tabular">
            <span className={theme.muted}>Despeses:</span>
            <span className={`font-extrabold ${theme.expenseText}`}>{formatNegEUR(hoveredItem.Despeses)}</span>
          </div>
          <div className={`flex items-center justify-between gap-4 num-tabular mt-1 pt-1 border-t ${theme.divider}`}>
            <span className={theme.muted}>Balanç:</span>
            <span
              className={`font-extrabold ${
                hoveredNet > 0 ? theme.incomeText : hoveredNet < 0 ? theme.expenseText : ''
              }`}
            >
              {hoveredNet === 0 ? formatEUR(0) : formatSignedEUR(hoveredNet)}
            </span>
          </div>
        </div>
      )}

      <div className="h-64 w-full">
        <svg
          viewBox={`0 0 ${svgW} ${svgH}`}
          className="w-full h-full"
          role="img"
          aria-label="Evolució Mensual Ingressos vs Despeses"
        >
          <defs>
            <linearGradient id="fintechBarInSvg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#34d399" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#059669" stopOpacity="0.7" />
            </linearGradient>
            <linearGradient id="fintechBarOutSvg" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#fb7185" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#e11d48" stopOpacity="0.7" />
            </linearGradient>
          </defs>

          {ticks.map((t) => {
            const y = padT + chartH - t * chartH;
            const labelVal = Math.round(maxVal * t);
            return (
              <g key={t}>
                <line
                  x1={padL}
                  y1={y}
                  x2={svgW - padR}
                  y2={y}
                  stroke={darkMode ? 'rgba(255,255,255,0.08)' : '#dce6d7'}
                  strokeDasharray="3 3"
                />
                <text
                  x={padL - 8}
                  y={y + 4}
                  textAnchor="end"
                  fontSize="11"
                  fill={darkMode ? 'rgba(255,255,255,0.55)' : '#4b5563'}
                >
                  {labelVal >= 1000
                    ? `${(labelVal / 1000).toFixed(labelVal % 1000 === 0 ? 0 : 1)}k`
                    : labelVal}
                </text>
              </g>
            );
          })}

          {data.map((d, idx) => {
            const slotX = padL + idx * slotW;
            const centerX = slotX + slotW / 2;
            const incH = Math.max(0, ((Number(d.Ingressos) || 0) / maxVal) * chartH);
            const expH = Math.max(0, ((Number(d.Despeses) || 0) / maxVal) * chartH);
            const isHovered = hoveredIdx === idx;

            return (
              <g
                key={d.name}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onClick={() => setHoveredIdx((prev) => (prev === idx ? null : idx))}
                className="cursor-pointer"
              >
                <rect
                  x={slotX + 2}
                  y={padT}
                  width={Math.max(slotW - 4, 4)}
                  height={chartH}
                  rx="8"
                  fill={
                    isHovered
                      ? darkMode
                        ? 'rgba(255,255,255,0.05)'
                        : 'rgba(20,32,15,0.05)'
                      : 'transparent'
                  }
                />
                {incH > 0 && (
                  <rect
                    x={centerX - barW - 2}
                    y={padT + chartH - incH}
                    width={barW}
                    height={incH}
                    rx="4"
                    fill="url(#fintechBarInSvg)"
                    opacity={hoveredIdx === null || isHovered ? 1 : 0.45}
                  />
                )}
                {expH > 0 && (
                  <rect
                    x={centerX + 2}
                    y={padT + chartH - expH}
                    width={barW}
                    height={expH}
                    rx="4"
                    fill="url(#fintechBarOutSvg)"
                    opacity={hoveredIdx === null || isHovered ? 1 : 0.45}
                  />
                )}
                <text
                  x={centerX}
                  y={svgH - 8}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={isHovered ? '800' : '600'}
                  fill={
                    isHovered
                      ? darkMode
                        ? '#facc15'
                        : '#b45309'
                      : darkMode
                      ? 'rgba(255,255,255,0.55)'
                      : '#4b5563'
                  }
                >
                  {d.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      <div className="flex items-center justify-center gap-6 text-xs font-bold mt-2">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-400" />
          <span className={theme.incomeText}>Ingressos</span>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-rose-400" />
          <span className={theme.expenseText}>Despeses</span>
        </span>
      </div>
    </div>
  );
};
