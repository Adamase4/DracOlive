import React, { useState } from 'react';
import type { MonthlyPoint, ThemeClasses } from '../../types/treasury';
import { formatEUR, formatNegEUR, formatPosEUR, formatSignedEUR, roundMoney } from '../../utils/formatters';

interface MonthlyBarChartProps {
  data: MonthlyPoint[];
  darkMode: boolean;
  theme: ThemeClasses;
  onSelectMonth?: (monthCode: string) => void;
}

/** Calcula un sostre net divisible per 4 perquè les marques de l'eix Y siguin sempre nombres rodons */
function computeCleanAxisMax(rawMax: number): number {
  const safe = Math.max(rawMax, 100);
  const rawStep = safe / 4;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawStep)));
  const normalized = rawStep / magnitude;
  const candidates = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  const niceNorm = candidates.find((c) => normalized <= c) ?? 10;
  return niceNorm * magnitude * 4;
}

function formatTickValue(val: number): string {
  if (val === 0) return '0';
  if (val >= 1000) {
    const k = val / 1000;
    return Number.isInteger(k) ? `${k}k` : `${k.toFixed(1)}k`;
  }
  return String(Math.round(val));
}

export const MonthlyBarChart: React.FC<MonthlyBarChartProps> = ({
  data,
  darkMode,
  theme,
  onSelectMonth,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const rawMax = Math.max(
    ...data.map((d) => Math.max(Number(d.Ingressos) || 0, Number(d.Despeses) || 0)),
    100
  );
  const maxVal = computeCleanAxisMax(rawMax);
  const ticks = [0, 0.25, 0.5, 0.75, 1];

  const svgW = 600;
  const svgH = 248;
  const padL = 42;
  const padR = 10;
  const padT = 16;
  const padB = 28;
  const chartW = svgW - padL - padR;
  const chartH = svgH - padT - padB;
  const slotW = chartW / Math.max(data.length, 1);
  const barW = Math.min(13, slotW * 0.34);

  const hoveredItem = hoveredIdx !== null ? data[hoveredIdx] : null;
  const hoveredNet = hoveredItem
    ? roundMoney((Number(hoveredItem.Ingressos) || 0) - (Number(hoveredItem.Despeses) || 0))
    : 0;

  return (
    <div className="relative w-full select-none">
      {hoveredItem && (
        <div
          className={`absolute top-1 right-1 z-20 rounded-xl border px-3 py-2 text-xs shadow-lg pointer-events-none ${
            darkMode
              ? 'bg-[#0D130F]/96 border-white/[0.15] text-[#F4F6F3]'
              : 'bg-white/98 border-[#CFD8CB] text-[#121B14]'
          }`}
        >
          <div className={`font-bold mb-1 ${theme.accentText}`}>{hoveredItem.name}</div>
          <div className="flex items-center justify-between gap-4 num-tabular">
            <span className={theme.muted}>Ingressos</span>
            <span className={`font-bold ${hoveredItem.Ingressos === 0 ? theme.muted : theme.incomeText}`}>
              {formatPosEUR(hoveredItem.Ingressos)}
            </span>
          </div>
          <div className="flex items-center justify-between gap-4 num-tabular">
            <span className={theme.muted}>Despeses</span>
            <span className={`font-bold ${hoveredItem.Despeses === 0 ? theme.muted : theme.expenseText}`}>
              {formatNegEUR(hoveredItem.Despeses)}
            </span>
          </div>
          <div className={`flex items-center justify-between gap-4 num-tabular mt-1 pt-1 border-t ${theme.divider}`}>
            <span className={theme.muted}>Balanç</span>
            <span
              className={`font-bold ${
                hoveredNet > 0 ? theme.incomeText : hoveredNet < 0 ? theme.expenseText : theme.muted
              }`}
            >
              {hoveredNet === 0 ? formatEUR(0) : formatSignedEUR(hoveredNet)}
            </span>
          </div>
          {onSelectMonth && (hoveredItem.Ingressos > 0 || hoveredItem.Despeses > 0) && (
            <div className={`text-[10px] mt-1 pt-1 border-t ${theme.divider} ${theme.muted}`}>
              Prem per filtrar apunts d’aquest mes
            </div>
          )}
        </div>
      )}

      {/* Contenidor amb scroll horitzontal suau en mòbils estrets perquè les etiquetes mantinguin mida llegible */}
      <div className="w-full overflow-x-auto custom-scroll pb-1">
        <div className="min-w-[500px] sm:min-w-0 h-60 w-full">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            preserveAspectRatio="xMidYMid meet"
            className="w-full h-full"
            role="img"
            aria-label="Evolució Mensual Ingressos vs Despeses"
          >
            <defs>
              <linearGradient id="fintechBarInSvg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={darkMode ? '#34d399' : '#10b981'} stopOpacity="0.95" />
                <stop offset="100%" stopColor={darkMode ? '#059669' : '#047857'} stopOpacity="0.72" />
              </linearGradient>
              <linearGradient id="fintechBarOutSvg" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={darkMode ? '#fb7185' : '#f43f5e'} stopOpacity="0.95" />
                <stop offset="100%" stopColor={darkMode ? '#e11d48' : '#be123c'} stopOpacity="0.72" />
              </linearGradient>
            </defs>

            {ticks.map((t) => {
              const y = padT + chartH - t * chartH;
              const labelVal = maxVal * t;
              return (
                <g key={t}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={svgW - padR}
                    y2={y}
                    stroke={darkMode ? 'rgba(255,255,255,0.08)' : '#D9E1D6'}
                    strokeDasharray={t === 0 ? undefined : '3 3'}
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="11"
                    fontWeight="500"
                    fill={darkMode ? '#8F9E93' : '#556459'}
                  >
                    {formatTickValue(labelVal)}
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
                  onClick={() => {
                    if (onSelectMonth && (d.Ingressos > 0 || d.Despeses > 0)) {
                      onSelectMonth(String(d.monthIndex).padStart(2, '0'));
                    } else {
                      setHoveredIdx((prev) => (prev === idx ? null : idx));
                    }
                  }}
                  className="cursor-pointer"
                >
                  <rect
                    x={slotX + 2}
                    y={padT}
                    width={Math.max(slotW - 4, 4)}
                    height={chartH}
                    rx="6"
                    fill={
                      isHovered
                        ? darkMode
                          ? 'rgba(255,255,255,0.04)'
                          : 'rgba(22,48,32,0.05)'
                        : 'transparent'
                    }
                  />
                  {incH > 0 && (
                    <rect
                      x={centerX - barW - 1.5}
                      y={padT + chartH - incH}
                      width={barW}
                      height={incH}
                      rx="3.5"
                      fill="url(#fintechBarInSvg)"
                      opacity={hoveredIdx === null || isHovered ? 1 : 0.4}
                    />
                  )}
                  {expH > 0 && (
                    <rect
                      x={centerX + 1.5}
                      y={padT + chartH - expH}
                      width={barW}
                      height={expH}
                      rx="3.5"
                      fill="url(#fintechBarOutSvg)"
                      opacity={hoveredIdx === null || isHovered ? 1 : 0.4}
                    />
                  )}
                  <text
                    x={centerX}
                    y={svgH - 7}
                    textAnchor="middle"
                    fontSize="11"
                    fontWeight={isHovered ? '700' : '500'}
                    fill={
                      isHovered
                        ? darkMode
                          ? '#EAB308'
                          : '#163020'
                        : darkMode
                        ? '#8F9E93'
                        : '#556459'
                    }
                  >
                    {d.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between sm:justify-center gap-3 sm:gap-6 text-xs font-semibold mt-2">
        <div className="flex items-center gap-5">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" />
            <span className={theme.muted}>Ingressos</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-sm bg-rose-500" />
            <span className={theme.muted}>Despeses</span>
          </span>
        </div>
        <span className={`sm:hidden text-[11px] font-medium ${theme.muted}`}>
          Llisca els mesos →
        </span>
      </div>
    </div>
  );
};
