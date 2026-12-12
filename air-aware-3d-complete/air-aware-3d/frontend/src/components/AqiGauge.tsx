import React from 'react';
import { AqiCategory } from '../types/airAware';
import { getCategoryMeta } from '../utils/cpcb';

interface AqiGaugeProps {
  aqi: number | null;
  category: AqiCategory | null;
  prominentPollutant?: string | null;
  isOfficialCpcbValid?: boolean;
}

export const AqiGauge: React.FC<AqiGaugeProps> = ({
  aqi,
  category,
  prominentPollutant,
  isOfficialCpcbValid = true,
}) => {
  const meta = getCategoryMeta(category);
  const clamped = aqi !== null ? Math.min(500, Math.max(0, aqi)) : 0;
  const pct = clamped / 500;
  const radius = 84;
  const circumference = Math.PI * radius; // semicircle
  const dashOffset = circumference * (1 - pct);

  return (
    <div
      className="flex flex-col items-center justify-center p-4"
      role="region"
      aria-label={`CPCB AQI Gauge: ${aqi ?? 'Unavailable'}, Category ${category ?? 'Unavailable'}`}
    >
      <div className="relative w-56 h-36 flex items-end justify-center">
        <svg viewBox="0 0 200 115" className="w-full h-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="cpcbArcGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#10b981" />
              <stop offset="20%" stopColor="#84cc16" />
              <stop offset="45%" stopColor="#f59e0b" />
              <stop offset="65%" stopColor="#f97316" />
              <stop offset="85%" stopColor="#ef4444" />
              <stop offset="100%" stopColor="#b91c1c" />
            </linearGradient>
          </defs>
          {/* Background track */}
          <path
            d="M 16 100 A 84 84 0 0 1 184 100"
            fill="none"
            stroke="rgba(148, 163, 184, 0.18)"
            strokeWidth="14"
            strokeLinecap="round"
          />
          {/* Active gradient arc */}
          {aqi !== null && (
            <path
              d="M 16 100 A 84 84 0 0 1 184 100"
              fill="none"
              stroke="url(#cpcbArcGrad)"
              strokeWidth="14"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              style={{ transition: 'stroke-dashoffset 0.8s ease-out' }}
            />
          )}
        </svg>

        <div className="absolute bottom-1 flex flex-col items-center text-center">
          <span className="text-[11px] uppercase tracking-widest text-slate-400 font-medium">
            Indian CPCB AQI
          </span>
          <span
            className="text-4xl font-display font-bold tracking-tight"
            style={{ color: aqi !== null ? meta.colorHex : '#94a3b8' }}
          >
            {aqi !== null ? aqi : 'N/A'}
          </span>
        </div>
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
        <span
          className={`px-3 py-1 rounded-full text-xs font-semibold border tracking-wide ${meta.badgeBg}`}
        >
          {category ? `${category.toUpperCase()} (${meta.range})` : 'UNAVAILABLE'}
        </span>
        {prominentPollutant && (
          <span className="px-2.5 py-1 rounded-full text-xs font-mono bg-slate-800/80 border border-slate-700 text-cyan-300">
            Driver: {prominentPollutant}
          </span>
        )}
      </div>

      {!isOfficialCpcbValid && aqi !== null && (
        <p className="mt-2 text-[11px] text-amber-300 text-center max-w-xs">
          Partial CPCB estimate (fewer than 3 pollutants or missing PM2.5/PM10).
        </p>
      )}
    </div>
  );
};
