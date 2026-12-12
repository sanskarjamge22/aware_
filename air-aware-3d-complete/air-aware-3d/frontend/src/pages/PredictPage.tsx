import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Cpu, ShieldAlert, TrendingUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { PredictionResponse } from '../types/airAware';
import { CitySearchBar } from '../components/CitySearchBar';
import { getCategoryMeta } from '../utils/cpcb';

export const PredictPage: React.FC = () => {
  const { selectedCityId, activeCityData } = useApp();
  const [prediction, setPrediction] = useState<PredictionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    api
      .getPrediction(selectedCityId)
      .then((res) => {
        if (!cancelled) setPrediction(res);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Forecast failed.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedCityId]);

  const chartData =
    prediction?.hourlySeries.slice(0, 72).map((pt) => ({
      time: pt.time.slice(5, 16).replace('T', ' '),
      aqi: pt.aqi,
      low: pt.uncertaintyLow,
      high: pt.uncertaintyHigh,
      atmosphericAqi: pt.atmosphericAqi,
    })) || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan-300 uppercase">
            <TrendingUp className="w-4 h-4" aria-hidden="true" />
            AI & Atmospheric Forecasting (6h – 72h)
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white mt-1">
            Air Quality Prediction Engine — {activeCityData?.city.name || selectedCityId}
          </h1>
        </div>
        <CitySearchBar className="w-full md:w-80" />
      </div>

      {loading && (
        <div className="glass-card rounded-2xl p-8 text-center text-slate-300">
          Training & evaluating chronological ML time-series models for {selectedCityId}...
        </div>
      )}

      {error && (
        <div className="glass-card rounded-2xl p-6 text-amber-200 border border-amber-400/40 flex items-center gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-400" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {prediction && (
        <>
          {/* Method & Validation Transparency Banner */}
          <div className="glass-card rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold border inline-flex items-center gap-1.5 ${
                    prediction.forecastMethod === 'ml_trained'
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                      : 'bg-amber-500/20 border-amber-400/50 text-amber-200'
                  }`}
                >
                  <Cpu className="w-3.5 h-3.5" aria-hidden="true" />
                  {prediction.forecastMethod === 'ml_trained'
                    ? `Scikit-Learn Time-Split ML (${prediction.modelSummary.selectedAlgorithm})`
                    : 'Atmospheric Model Forecast (ML Fallback)'}
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  Generated: {prediction.generatedAt}
                </span>
              </div>
              <p className="text-xs text-slate-300">{prediction.modelSummary.reason}</p>
              <p className="text-[11px] text-slate-400">Source: {prediction.dataSource}</p>
            </div>

            {prediction.modelSummary.validationMetrics && (
              <div className="grid grid-cols-3 gap-3 shrink-0">
                <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-center">
                  <div className="text-[10px] text-slate-400 uppercase">Held-Out MAE</div>
                  <div className="text-lg font-mono font-bold text-cyan-300">
                    {prediction.modelSummary.validationMetrics.mae}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-center">
                  <div className="text-[10px] text-slate-400 uppercase">Held-Out RMSE</div>
                  <div className="text-lg font-mono font-bold text-emerald-300">
                    {prediction.modelSummary.validationMetrics.rmse}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/90 border border-slate-800 text-center">
                  <div className="text-[10px] text-slate-400 uppercase">R² Score</div>
                  <div className="text-lg font-mono font-bold text-violet-300">
                    {prediction.modelSummary.validationMetrics.r2}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* 6h / 12h / 24h / 48h / 72h Horizon Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {prediction.horizonForecasts.map((h) => {
              const meta = getCategoryMeta(h.predictedCategory);
              const shift =
                prediction.currentAqi !== null ? h.predictedAqi - prediction.currentAqi : null;
              return (
                <div key={h.horizonHours} className="glass-card rounded-2xl p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-mono text-cyan-300">+{h.horizonHours} Hours</span>
                    {shift !== null && (
                      <span
                        className={`text-[11px] font-mono ${
                          shift > 0 ? 'text-amber-300' : 'text-emerald-300'
                        }`}
                      >
                        {shift >= 0 ? `+${shift}` : shift} AQI
                      </span>
                    )}
                  </div>
                  <div className="text-3xl font-display font-bold" style={{ color: meta.colorHex }}>
                    {h.predictedAqi}
                  </div>
                  <span className={`inline-block text-[10px] px-2 py-0.5 rounded-full border ${meta.badgeBg}`}>
                    {h.predictedCategory}
                  </span>
                  <div className="text-[11px] text-slate-400">
                    Interval: {h.uncertaintyLow} – {h.uncertaintyHigh}
                  </div>
                  <div className="text-[10px] text-slate-500 font-mono">{h.targetTime}</div>
                </div>
              );
            })}
          </div>

          {/* 72h Forecast Trajectory with Uncertainty Band */}
          <div className="glass-card rounded-2xl p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-display font-bold text-white">
                72-Hour Forecast Trajectory & Prediction Uncertainty Interval
              </h2>
              <span className="text-xs text-slate-400">
                Shaded band reflects empirical validation residual spread
              </span>
            </div>

            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="forecastGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#06b6d4" stopOpacity={0.45} />
                      <stop offset="95%" stopColor="#06b6d4" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                  <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#94a3b8' }} minTickGap={28} />
                  <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} domain={[0, 'auto']} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0f172a',
                      borderColor: 'rgba(56,189,248,0.4)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="high"
                    stroke="rgba(56,189,248,0.3)"
                    fill="rgba(56,189,248,0.08)"
                    name="Upper Bound"
                  />
                  <Area
                    type="monotone"
                    dataKey="aqi"
                    stroke="#22d3ee"
                    strokeWidth={2.5}
                    fill="url(#forecastGrad)"
                    name="Predicted CPCB AQI"
                  />
                  <Area
                    type="monotone"
                    dataKey="low"
                    stroke="rgba(16,185,129,0.3)"
                    fill="transparent"
                    name="Lower Bound"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Model Comparison Table */}
          {prediction.modelSummary.candidateComparison &&
            prediction.modelSummary.candidateComparison.length > 0 && (
              <div className="glass-card rounded-2xl p-5 space-y-3">
                <h2 className="text-base font-display font-bold text-white">
                  Time-Split Cross-Model Validation Benchmark
                </h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="text-slate-400 border-b border-slate-800">
                      <tr>
                        <th className="py-2 pr-4">Algorithm</th>
                        <th className="py-2 pr-4">MAE</th>
                        <th className="py-2 pr-4">RMSE</th>
                        <th className="py-2 pr-4">R²</th>
                        <th className="py-2">Held-Out Test Hours</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      {prediction.modelSummary.candidateComparison.map((row) => (
                        <tr
                          key={row.algorithm}
                          className={
                            row.algorithm === prediction.modelSummary.selectedAlgorithm
                              ? 'text-emerald-300 font-semibold'
                              : 'text-slate-300'
                          }
                        >
                          <td className="py-2.5 pr-4">
                            {row.algorithm}
                            {row.algorithm === prediction.modelSummary.selectedAlgorithm && ' (Selected)'}
                          </td>
                          <td className="py-2.5 pr-4 font-mono">{row.mae}</td>
                          <td className="py-2.5 pr-4 font-mono">{row.rmse}</td>
                          <td className="py-2.5 pr-4 font-mono">{row.r2}</td>
                          <td className="py-2.5 font-mono">{row.testSamples}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4 text-xs text-slate-400 flex items-start gap-2.5">
            <ShieldAlert className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" aria-hidden="true" />
            <p>
              <strong>Prediction Limitations:</strong> Short-term ML forecasts depend on recent hourly persistence and upstream atmospheric meteorology. Sudden local events (e.g., waste fires, firecrackers, or dust storms) may exceed historical variance bands.
            </p>
          </div>
        </>
      )}
    </div>
  );
};
