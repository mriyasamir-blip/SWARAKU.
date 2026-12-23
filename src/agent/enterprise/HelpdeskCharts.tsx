import React, { useState } from 'react';

export interface SimpleChartDatum {
  label: string;
  value: number;
  color?: string;
}

export const VerticalBarChart: React.FC<{
  data: SimpleChartDatum[];
  height?: number;
  unit?: string;
}> = ({ data, height = 190, unit = '' }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const maxVal = Math.max(1, ...data.map((d) => d.value));

  return (
    <div className="w-full space-y-2">
      <div
        className="w-full flex items-end justify-between gap-2 sm:gap-3 pt-6 pb-1 border-b border-slate-200 relative"
        style={{ height }}
      >
        {data.map((item, idx) => {
          const pct = Math.max(item.value > 0 ? 6 : 2, Math.round((item.value / maxVal) * 100));
          const isHovered = hoverIdx === idx;
          return (
            <div
              key={item.label}
              onMouseEnter={() => setHoverIdx(idx)}
              onMouseLeave={() => setHoverIdx(null)}
              className="flex-1 h-full flex flex-col items-center justify-end gap-1 relative min-w-0"
            >
              <span
                className={`text-[10px] font-bold font-mono tabular-nums transition-opacity ${
                  isHovered ? 'text-[#0B1E4A] opacity-100' : 'text-slate-500 opacity-90'
                }`}
              >
                {item.value.toLocaleString('id-ID')}
                {unit}
              </span>
              <div
                className="w-full max-w-[44px] rounded-t-lg transition-all duration-300"
                style={{
                  height: `${pct}%`,
                  backgroundColor: item.color || '#2563EB',
                  opacity: hoverIdx === null || isHovered ? 1 : 0.45,
                }}
              />
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-2">
        {data.map((item) => (
          <div
            key={item.label}
            className="flex-1 text-center text-[11px] font-medium text-slate-500 truncate"
            title={item.label}
          >
            {item.label}
          </div>
        ))}
      </div>
    </div>
  );
};

export const HorizontalBarChart: React.FC<{
  data: SimpleChartDatum[];
  unit?: string;
  showPercentOfTotal?: boolean;
}> = ({ data, unit = '', showPercentOfTotal = false }) => {
  const maxVal = Math.max(1, ...data.map((d) => d.value));
  const total = Math.max(1, data.reduce((sum, d) => sum + d.value, 0));

  return (
    <div className="space-y-3">
      {data.map((item) => {
        const widthPct = item.value > 0 ? Math.max(4, Math.round((item.value / maxVal) * 100)) : 0;
        const sharePct = Math.round((item.value / total) * 100);
        return (
          <div key={item.label} className="space-y-1">
            <div className="flex items-center justify-between gap-3 text-xs">
              <span className="font-semibold text-slate-700 truncate">{item.label}</span>
              <span className="font-mono font-bold text-slate-900 tabular-nums shrink-0">
                {item.value.toLocaleString('id-ID')}
                {unit}
                {showPercentOfTotal ? ` (${sharePct}%)` : ''}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${widthPct}%`,
                  backgroundColor: item.color || '#2563EB',
                }}
              />
            </div>
          </div>
        );
      })}
      {data.length === 0 && (
        <p className="text-xs text-slate-400 text-center py-4">Belum ada data pada rentang ini.</p>
      )}
    </div>
  );
};

export const DonutChart: React.FC<{
  data: SimpleChartDatum[];
  size?: number;
  centerLabel?: string;
  centerValue?: string | number;
}> = ({ data, size = 160, centerLabel = 'Total', centerValue }) => {
  const total = data.reduce((acc, d) => acc + Math.max(0, d.value), 0);
  const stroke = 22;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  let cumulative = 0;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#F1F5F9"
          strokeWidth={stroke}
        />
        {total > 0 &&
          data.map((slice) => {
            if (slice.value <= 0) return null;
            const frac = slice.value / total;
            const dash = frac * circumference;
            const offset = -cumulative * circumference;
            cumulative += frac;
            return (
              <circle
                key={slice.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={slice.color || '#2563EB'}
                strokeWidth={stroke}
                strokeDasharray={`${dash} ${circumference}`}
                strokeDashoffset={offset}
                strokeLinecap="butt"
              />
            );
          })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span className="text-xl font-extrabold text-slate-900 font-mono tabular-nums leading-none">
          {centerValue ?? total.toLocaleString('id-ID')}
        </span>
        <span className="text-[10px] font-semibold text-slate-500 mt-1">{centerLabel}</span>
      </div>
    </div>
  );
};

export interface TrendSeriesPoint {
  label: string;
  primary: number;
  secondary?: number;
}

export const TrendLineChart: React.FC<{
  data: TrendSeriesPoint[];
  primaryLabel: string;
  secondaryLabel?: string;
  primaryColor?: string;
  secondaryColor?: string;
  height?: number;
  unit?: string;
  fillPrimary?: boolean;
}> = ({
  data,
  primaryLabel,
  secondaryLabel,
  primaryColor = '#2563EB',
  secondaryColor = '#94A3B8',
  height = 175,
  unit = '',
  fillPrimary = true,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const width = 420;
  const padX = 20;
  const padY = 18;
  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [d.primary, d.secondary ?? 0])
  );

  const toX = (idx: number) =>
    data.length <= 1
      ? width / 2
      : padX + (idx / (data.length - 1)) * (width - padX * 2);
  const toY = (val: number) =>
    height - padY - (val / maxVal) * (height - padY * 2);

  const primaryLine = data
    .map((d, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(d.primary).toFixed(1)}`)
    .join(' ');
  const primaryArea =
    data.length > 0
      ? `${primaryLine} L ${toX(data.length - 1).toFixed(1)} ${(height - padY).toFixed(1)} L ${toX(0).toFixed(1)} ${(height - padY).toFixed(1)} Z`
      : '';
  const secondaryLine =
    secondaryLabel && data.some((d) => typeof d.secondary === 'number')
      ? data
          .map(
            (d, i) =>
              `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(d.secondary ?? 0).toFixed(1)}`
          )
          .join(' ')
      : '';

  const hovered = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-700">
            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: primaryColor }} />
            {primaryLabel}
          </span>
          {secondaryLabel && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-slate-500">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: secondaryColor }}
              />
              {secondaryLabel}
            </span>
          )}
        </div>
        {hovered && (
          <span className="font-mono font-bold text-slate-800 bg-slate-100 px-2 py-0.5 rounded-md tabular-nums">
            {hovered.label}: {hovered.primary.toLocaleString('id-ID')}
            {unit}
            {secondaryLabel && typeof hovered.secondary === 'number'
              ? ` vs ${hovered.secondary.toLocaleString('id-ID')}${unit}`
              : ''}
          </span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full overflow-visible"
        style={{ height }}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((t) => {
          const y = padY + t * (height - padY * 2);
          return (
            <line
              key={t}
              x1={padX}
              x2={width - padX}
              y1={y}
              y2={y}
              stroke="#E2E8F0"
              strokeDasharray="3 3"
              strokeWidth={1}
            />
          );
        })}

        {fillPrimary && primaryArea && (
          <path d={primaryArea} fill={primaryColor} fillOpacity={0.12} />
        )}

        {secondaryLine && (
          <path
            d={secondaryLine}
            fill="none"
            stroke={secondaryColor}
            strokeWidth={2}
            strokeDasharray="4 4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {primaryLine && (
          <path
            d={primaryLine}
            fill="none"
            stroke={primaryColor}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {data.map((d, i) => (
          <g
            key={d.label}
            onMouseEnter={() => setHoverIdx(i)}
            onMouseLeave={() => setHoverIdx(null)}
            className="cursor-pointer"
          >
            <circle cx={toX(i)} cy={toY(d.primary)} r={12} fill="transparent" />
            <circle
              cx={toX(i)}
              cy={toY(d.primary)}
              r={hoverIdx === i ? 4.5 : 3}
              fill="#FFFFFF"
              stroke={primaryColor}
              strokeWidth={2}
            />
          </g>
        ))}
      </svg>

      <div className="flex items-center justify-between text-[10px] font-medium text-slate-400 px-1">
        {data.map((d, i) => {
          const show =
            data.length <= 8 || i === 0 || i === data.length - 1 || i % Math.ceil(data.length / 6) === 0;
          return (
            <span key={`${d.label}-${i}`} className="truncate">
              {show ? d.label : ''}
            </span>
          );
        })}
      </div>
    </div>
  );
};
