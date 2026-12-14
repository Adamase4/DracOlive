import React, { useId, useState } from 'react';
import type { CashflowPoint, ThemeClasses } from '../../types/treasury';
import { formatEUR, formatSignedEUR, roundMoney } from '../../utils/formatters';

interface CashflowChartProps {
  data: CashflowPoint[];
  pendingTotal: number;
  darkMode: boolean;
  theme: ThemeClasses;
  onSelectMonth?: (monthCode: string) => void;
}

function formatTickValue(val: number): string {
  if (Math.abs(val) < 0.01) return '0';
  const sign = val < 0 ? '-' : '';
  const abs = Math.abs(val);
  if (abs >= 1000) {
    const k = abs / 1000;
    return `${sign}${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return `${sign}${Math.round(abs)}`;
}

function computeNiceBounds(rawMin: number, rawMax: number) {
  const safeMin = Math.min(rawMin, 0);
  const safeMax = Math.max(rawMax, 100);
  const roughStep = Math.max((safeMax - safeMin) / 4, 1);
  const magnitude = Math.pow(10, Math.floor(Math.log10(roughStep)));
  const normalized = roughStep / magnitude;
  const niceNorm =
    normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10;
  const step = niceNorm * magnitude;
  const minVal = Math.floor(safeMin / step) * step;
  const maxVal = Math.ceil(safeMax / step) * step;
  const ticks: number[] = [];
  for (let v = minVal; v <= maxVal + step * 0.01; v += step) {
    ticks.push(Math.round(v * 100) / 100);
  }
  return { minVal, maxVal: Math.max(maxVal, minVal + step), ticks };
}

function buildSmoothCurve(
  points: Array<{ x: number; y: number }>,
  minY: number,
  maxY: number
): string {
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

export const CashflowChart: React.FC<CashflowChartProps> = ({
  data,
  pendingTotal,
  darkMode,
  theme,
  onSelectMonth,
}) => {
  const gradId = useId();
  const glowId = useId();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const lastPoint = data[data.length - 1];
  const currentFinal = lastPoint?.cumulative ?? 0;
  const projectedFinal = roundMoney(currentFinal - pendingTotal);

  const allValues = [...data.map((d) => d.cumulative), projectedFinal, 0];
  const rawMin = Math.min(...allValues);
  const rawMax = Math.max(...allValues, 100);
  const { minVal, maxVal, ticks } = computeNiceBounds(rawMin, rawMax);
  const domainSpan = Math.max(maxVal - minVal, 1);

  const svgW = 1040;
  const svgH = 215;
  const padL = 52;
  const padR = 20;
  const padT = 16;
  const padB = 28;
  const chartW = svgW - padL - padR;
  const chartH = svgH - padT - padB;

  const toY = (v: number) => padT + chartH - ((v - minVal) / domainSpan) * chartH;
  const toX = (idx: number) =>
    padL + (data.length > 1 ? (idx / (data.length - 1)) * chartW : chartW / 2);

  const points = data.map((d, idx) => ({
    ...d,
    idx,
    x: toX(idx),
    y: toY(d.cumulative),
  }));

  const linePath = buildSmoothCurve(points, padT, padT + chartH);
  const zeroY = toY(0);
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${zeroY.toFixed(1)} L ${points[0].x.toFixed(1)} ${zeroY.toFixed(1)} Z`
      : '';
  const lastActiveIdx = points.reduce(
    (last, p) => (p.hasActivity ? p.idx : last),
    Math.max(0, points.length - 1)
  );

  const hovered = hoveredIdx !== null ? points[hoveredIdx] : null;
  const lineColor = darkMode ? '#EAB308' : '#163020';

  return (
    <div className="relative w-full select-none">
      {hovered && (
        <div
          className={`absolute top-1 right-1 z-20 rounded-xl border px-3 py-2 text-xs shadow-lg pointer-events-none ${
            darkMode
              ? 'bg-[#0D130F]/96 border-white/[0.15] text-[#F4F6F3]'
              : 'bg-white/98 border-[#CFD8CB] text-[#121B14]'
          }`}
        >
          <div className={`font-bold mb-1 ${theme.accentText}`}>{hovered.name}</div>
          <div className="flex items-center justify-between gap-4 num-tabular">
            <span className={theme.muted}>Saldo acumulat</span>
            <span className="font-bold">{formatEUR(hovered.cumulative)}</span>
          </div>
          <div className="flex items-center justify-between gap-4 num-tabular">
            <span className={theme.muted}>Variació mes</span>
            <span
              className={`font-bold ${
                hovered.net > 0 ? theme.incomeText : hovered.net < 0 ? theme.expenseText : theme.muted
              }`}
            >
              {hovered.net === 0 ? formatEUR(0) : formatSignedEUR(hovered.net)}
            </span>
          </div>
          {onSelectMonth && hovered.hasActivity && (
            <div className={`text-[10px] mt-1 pt-1 border-t ${theme.divider} ${theme.muted}`}>
              Prem per filtrar moviments del mes
            </div>
          )}
        </div>
      )}

      <div className="w-full overflow-x-auto custom-scroll pb-1">
        <div className="min-w-[600px] sm:min-w-0 h-56 w-full">
          <svg
            viewBox={`0 0 ${svgW} ${svgH}`}
            preserveAspectRatio="xMidYMid meet"
            className="w-full h-full"
            role="img"
            aria-label="Corba de flux de caixa acumulat"
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={lineColor} stopOpacity={darkMode ? 0.34 : 0.2} />
                <stop offset="100%" stopColor={lineColor} stopOpacity={0} />
              </linearGradient>
              <filter id={glowId} x="-10%" y="-25%" width="120%" height="150%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {ticks.map((val, i) => {
              const y = toY(val);
              return (
                <g key={i}>
                  <line
                    x1={padL}
                    y1={y}
                    x2={svgW - padR}
                    y2={y}
                    stroke={darkMode ? 'rgba(255,255,255,0.07)' : '#DDE4DA'}
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padL - 8}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="10.5"
                    fill={darkMode ? '#8F9E93' : '#556459'}
                  >
                    {formatTickValue(val)}
                  </text>
                </g>
              );
            })}

            {/* Línia de projecció post-pendents si hi ha deutes pendents */}
            {pendingTotal > 0 && (
              <line
                x1={padL}
                y1={toY(projectedFinal)}
                x2={svgW - padR}
                y2={toY(projectedFinal)}
                stroke={darkMode ? 'rgba(244, 63, 94, 0.55)' : 'rgba(190, 18, 60, 0.5)'}
                strokeDasharray="5 4"
                strokeWidth="1.25"
              />
            )}

            {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
            {linePath && (
              <path
                d={linePath}
                fill="none"
                stroke={lineColor}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                filter={darkMode ? `url(#${glowId})` : undefined}
              />
            )}

            {points.map((p) => {
              const isHovered = hoveredIdx === p.idx;
              const isLivePoint = p.idx === lastActiveIdx;
              return (
                <g
                  key={p.monthCode}
                  onMouseEnter={() => setHoveredIdx(p.idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  onClick={() => {
                    if (onSelectMonth && p.hasActivity) onSelectMonth(p.monthCode);
                  }}
                  className={p.hasActivity && onSelectMonth ? 'cursor-pointer' : ''}
                >
                  <rect
                    x={p.x - chartW / (data.length * 2)}
                    y={padT}
                    width={chartW / data.length}
                    height={chartH}
                    fill="transparent"
                  />
                  {isHovered && (
                    <line
                      x1={p.x}
                      y1={padT}
                      x2={p.x}
                      y2={padT + chartH}
                      stroke={darkMode ? 'rgba(234,179,8,0.35)' : 'rgba(22,48,32,0.25)'}
                      strokeDasharray="2 2"
                    />
                  )}
                  {isLivePoint && !isHovered && (
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={6}
                      fill={lineColor}
                      className="animate-live-ring"
                    />
                  )}
                  {(isHovered || isLivePoint) && (
                    <circle
                      cx={p.x}
                      cy={p.y}
                      r={isHovered ? 5 : 3.8}
                      fill={isHovered ? lineColor : darkMode ? '#111613' : '#FFFFFF'}
                      stroke={lineColor}
                      strokeWidth={isHovered ? 2.5 : 2.2}
                    />
                  )}
                  <text
                    x={p.x}
                    y={svgH - 6}
                    textAnchor="middle"
                    fontSize="10.5"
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
                    {p.name}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-xs mt-1.5">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span
              className="w-3 h-0.5 rounded-full"
              style={{ backgroundColor: lineColor }}
            />
            <span className={theme.muted}>Saldo acumulat ({formatEUR(currentFinal)})</span>
          </span>
          {pendingTotal > 0 && (
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="w-3 border-t border-dashed border-rose-500" />
              <span className={theme.muted}>
                Projecció sense pendents: <strong className="text-current num-tabular">{formatEUR(projectedFinal)}</strong>
              </span>
            </span>
          )}
        </div>
        <span className={`sm:hidden text-[11px] font-medium ${theme.muted}`}>Llisca →</span>
      </div>
    </div>
  );
};
