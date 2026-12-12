import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { GitCompare } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCategoryMeta } from '../utils/cpcb';

export const ComparePage: React.FC = () => {
  const { cities, snapshots, loadSnapshots } = useApp();
  const [selectedIds, setSelectedIds] = useState<string[]>(['pune', 'mumbai', 'delhi', 'bengaluru']);

  useEffect(() => {
    if (snapshots.length === 0) loadSnapshots();
  }, [snapshots.length, loadSnapshots]);

  const toggleCity = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((x) => x !== id)
          : prev
        : prev.length < 5
          ? [...prev, id]
          : [...prev.slice(1), id],
    );
  };

  const compared = snapshots.filter((s) => selectedIds.includes(s.city.id));
  const chartData = compared.map((s) => ({
    name: s.city.name,
    AQI: s.cpcbAqi.aqi ?? 0,
    PM25: s.pollutants.pm25 ?? 0,
    PM10: s.pollutants.pm10 ?? 0,
    NO2: s.pollutants.no2 ?? 0,
  }));

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan-300 uppercase">
          <GitCompare className="w-4 h-4" aria-hidden="true" />
          Multi-City Benchmarking (Select up to 5)
        </div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-white mt-1">
          Indian City Air Quality Comparison
        </h1>
      </div>

      <div className="glass-card rounded-2xl p-4 flex flex-wrap gap-2">
        {cities.map((c) => {
          const active = selectedIds.includes(c.id);
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => toggleCity(c.id)}
              aria-pressed={active}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors ${
                active
                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-cyan-400/50'
              }`}
            >
              {c.name}
            </button>
          );
        })}
      </div>

      <div className="glass-card rounded-2xl p-5">
        <h2 className="text-base font-display font-bold text-white mb-3">
          AQI & Key Pollutant Comparison
        </h2>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
              <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#cbd5e1' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: 10, fontSize: 12 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="AQI" fill="#22d3ee" radius={[6, 6, 0, 0]} />
              <Bar dataKey="PM25" fill="#10b981" radius={[6, 6, 0, 0]} name="PM2.5 (µg/m³)" />
              <Bar dataKey="PM10" fill="#f59e0b" radius={[6, 6, 0, 0]} name="PM10 (µg/m³)" />
              <Bar dataKey="NO2" fill="#8b5cf6" radius={[6, 6, 0, 0]} name="NO2 (µg/m³)" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {compared.map((s) => {
          const meta = getCategoryMeta(s.cpcbAqi.category);
          return (
            <div key={s.city.id} className="glass-card rounded-2xl p-4 space-y-2 text-xs">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-base font-display font-bold text-white">{s.city.name}</h3>
                  <p className="text-slate-400">{s.city.state}</p>
                </div>
                <span className={`px-2 py-0.5 rounded-full border text-[10px] font-semibold ${meta.badgeBg}`}>
                  {s.cpcbAqi.category || 'N/A'}
                </span>
              </div>
              <div className="text-3xl font-display font-bold" style={{ color: meta.colorHex }}>
                {s.cpcbAqi.aqi ?? 'N/A'}
              </div>
              <p className="text-slate-300">Driver: {s.cpcbAqi.prominentPollutant ?? 'N/A'}</p>
              <p className="text-slate-400">
                Wind: {s.weather.windSpeedKmh ?? 'N/A'} km/h • Temp: {s.weather.temperatureC ?? 'N/A'} °C
              </p>
              <p className="text-[11px] text-slate-500">Observed: {s.observedAt}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
};
