import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { BarChart3, Download } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CitySearchBar } from '../components/CitySearchBar';
import { CPCB_CATEGORIES } from '../utils/cpcb';

export const AnalyticsPage: React.FC = () => {
  const { activeCityData, snapshots, loadSnapshots } = useApp();
  const [windowFilter, setWindowFilter] = useState<'24h' | '7d'>('24h');

  useEffect(() => {
    if (snapshots.length === 0) loadSnapshots();
  }, [snapshots.length, loadSnapshots]);

  const series = useMemo(() => {
    if (!activeCityData) return [];
    const src = windowFilter === '24h' ? activeCityData.history24h : activeCityData.history7d;
    return src.map((pt) => ({
      time: pt.time.slice(5, 16).replace('T', ' '),
      aqi: pt.aqi ?? 0,
      pm25: pt.pm25 ?? 0,
      pm10: pt.pm10 ?? 0,
      no2: pt.no2 ?? 0,
      so2: pt.so2 ?? 0,
      o3: pt.o3 ?? 0,
      wind: pt.windSpeedKmh ?? 0,
      temp: pt.temperatureC ?? 0,
    }));
  }, [activeCityData, windowFilter]);

  const forecast48 = useMemo(() => {
    if (!activeCityData) return [];
    return activeCityData.forecast72h.slice(0, 48).map((pt) => ({
      time: pt.time.slice(5, 16).replace('T', ' '),
      aqi: pt.aqi ?? 0,
      pm25: pt.pm25 ?? 0,
    }));
  }, [activeCityData]);

  // Daily 7-day average aggregation (Weekly AQI Analysis)
  const weeklyBars = useMemo(() => {
    if (!activeCityData) return [];
    const buckets = new Map<string, number[]>();
    activeCityData.history7d.forEach((pt) => {
      if (pt.aqi === null) return;
      const day = pt.time.slice(0, 10);
      const list = buckets.get(day) || [];
      list.push(pt.aqi);
      buckets.set(day, list);
    });
    return Array.from(buckets.entries()).map(([day, vals]) => ({
      day: day.slice(5),
      avgAqi: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length),
      peakAqi: Math.max(...vals),
    }));
  }, [activeCityData]);

  const pollutantCompare = useMemo(() => {
    if (!activeCityData) return [];
    const s = activeCityData.cpcbAqi.subIndices;
    return [
      { name: 'PM2.5', subIndex: s['PM2.5'] ?? 0 },
      { name: 'PM10', subIndex: s.PM10 ?? 0 },
      { name: 'NO2', subIndex: s.NO2 ?? 0 },
      { name: 'SO2', subIndex: s.SO2 ?? 0 },
      { name: 'CO', subIndex: s.CO ?? 0 },
      { name: 'O3', subIndex: s.O3 ?? 0 },
    ];
  }, [activeCityData]);

  const cityCompare = useMemo(() => {
    return snapshots
      .filter((s) => s.cpcbAqi.aqi !== null)
      .slice(0, 12)
      .map((s) => ({
        city: s.city.name,
        aqi: s.cpcbAqi.aqi ?? 0,
      }));
  }, [snapshots]);

  const categoryDist = useMemo(() => {
    if (!activeCityData) return [];
    const counts = new Map<string, number>();
    activeCityData.history7d.forEach((pt) => {
      if (!pt.category) return;
      counts.set(pt.category, (counts.get(pt.category) || 0) + 1);
    });
    return CPCB_CATEGORIES.map((c) => ({
      name: c.category,
      value: counts.get(c.category) || 0,
      color: c.colorHex,
    })).filter((d) => d.value > 0);
  }, [activeCityData]);

  // Diurnal / Hour-of-day pattern (Seasonal/Diurnal profile across 7 days)
  const diurnalProfile = useMemo(() => {
    if (!activeCityData) return [];
    const hourBuckets = new Map<string, number[]>();
    activeCityData.history7d.forEach((pt) => {
      if (pt.aqi === null) return;
      const hr = pt.time.slice(11, 13) + ':00';
      const arr = hourBuckets.get(hr) || [];
      arr.push(pt.aqi);
      hourBuckets.set(hr, arr);
    });
    return Array.from(hourBuckets.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([hour, vals]) => ({
        hour,
        avgAqi: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length),
      }));
  }, [activeCityData]);

  // Backtest comparison: observed last 24h vs naive 24h persistence baseline
  const predVsActual = useMemo(() => {
    if (!activeCityData) return [];
    const h = activeCityData.history7d;
    return h.slice(-24).map((pt, idx) => {
      const prevIdx = h.length - 24 + idx - 6;
      return {
        time: pt.time.slice(11, 16),
        actualAqi: pt.aqi ?? 0,
        baseline6hAgo: prevIdx >= 0 ? h[prevIdx].aqi ?? 0 : pt.aqi ?? 0,
      };
    });
  }, [activeCityData]);

  const handleDownloadCsv = () => {
    if (!activeCityData) return;
    const rows = [
      ['time', 'aqi', 'category', 'pm25', 'pm10', 'no2', 'so2', 'coMgM3', 'o3', 'tempC', 'windKmh'].join(','),
      ...activeCityData.history7d.map((r) =>
        [
          r.time,
          r.aqi ?? '',
          r.category ?? '',
          r.pm25 ?? '',
          r.pm10 ?? '',
          r.no2 ?? '',
          r.so2 ?? '',
          r.coMgM3 ?? '',
          r.o3 ?? '',
          r.temperatureC ?? '',
          r.windSpeedKmh ?? '',
        ].join(','),
      ),
    ];
    const blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `airaware-${activeCityData.city.id}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan-300 uppercase">
            <BarChart3 className="w-4 h-4" aria-hidden="true" />
            Real-Time & Historical Telemetry Charts
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white mt-1">
            Air Quality Analytics — {activeCityData?.city.name || 'City'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CitySearchBar className="w-60" />
          <div className="inline-flex rounded-xl bg-slate-900 border border-slate-700 p-1">
            <button
              type="button"
              onClick={() => setWindowFilter('24h')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                windowFilter === '24h' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300'
              }`}
            >
              24 Hours
            </button>
            <button
              type="button"
              onClick={() => setWindowFilter('7d')}
              className={`px-3 py-1 rounded-lg text-xs font-semibold ${
                windowFilter === '7d' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300'
              }`}
            >
              7 Days
            </button>
          </div>
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="px-3 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/30 inline-flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* 1. 24h/7d AQI Trend */}
        <div className="glass-card rounded-2xl p-5 space-y-2">
          <h2 className="text-sm font-display font-bold text-white">
            1. {windowFilter === '24h' ? '24-Hour' : '7-Day'} CPCB AQI Trend
          </h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#94a3b8' }} minTickGap={24} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: 10, fontSize: 12 }} />
                <Line type="monotone" dataKey="aqi" stroke="#22d3ee" strokeWidth={2.5} dot={false} name="CPCB AQI" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. 48-Hour Forecast */}
        <div className="glass-card rounded-2xl p-5 space-y-2">
          <h2 className="text-sm font-display font-bold text-white">
            2. 48-Hour Atmospheric Pollution Forecast
          </h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={forecast48}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#94a3b8' }} minTickGap={24} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: 10, fontSize: 12 }} />
                <Line type="monotone" dataKey="aqi" stroke="#10b981" strokeWidth={2.5} dot={false} name="Forecast AQI" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 3. PM2.5 & 4. PM10 Trends */}
        <div className="glass-card rounded-2xl p-5 space-y-2">
          <h2 className="text-sm font-display font-bold text-white">
            3 & 4. PM2.5 vs PM10 Concentration Trend (µg/m³)
          </h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={series}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#94a3b8' }} minTickGap={24} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: 10, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="pm25" stroke="#f59e0b" strokeWidth={2} dot={false} name="PM2.5" />
                <Line type="monotone" dataKey="pm10" stroke="#8b5cf6" strokeWidth={2} dot={false} name="PM10" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 5. Pollutant Sub-Index Comparison */}
        <div className="glass-card rounded-2xl p-5 space-y-2">
          <h2 className="text-sm font-display font-bold text-white">
            5. Current CPCB Pollutant Sub-Index Comparison
          </h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pollutantCompare}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: 10, fontSize: 12 }} />
                <Bar dataKey="subIndex" fill="#06b6d4" radius={[6, 6, 0, 0]} name="CPCB Sub-Index" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 6 & 7. Weekly & Daily History */}
        <div className="glass-card rounded-2xl p-5 space-y-2">
          <h2 className="text-sm font-display font-bold text-white">
            6 & 7. 7-Day Daily Average vs Peak AQI History
          </h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyBars}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: 10, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="avgAqi" fill="#10b981" radius={[6, 6, 0, 0]} name="Daily Avg AQI" />
                <Bar dataKey="peakAqi" fill="#f97316" radius={[6, 6, 0, 0]} name="Daily Peak AQI" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 8. City-to-City Comparison */}
        <div className="glass-card rounded-2xl p-5 space-y-2">
          <h2 className="text-sm font-display font-bold text-white">
            8. Cross-India City AQI Comparison
          </h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={cityCompare} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis type="number" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <YAxis type="category" dataKey="city" width={95} tick={{ fontSize: 10, fill: '#cbd5e1' }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: 10, fontSize: 12 }} />
                <Bar dataKey="aqi" fill="#38bdf8" radius={[0, 6, 6, 0]} name="CPCB AQI" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 9. Weather vs Pollution Relationship */}
        <div className="glass-card rounded-2xl p-5 space-y-2">
          <h2 className="text-sm font-display font-bold text-white">
            9. Wind Speed (km/h) vs CPCB AQI Relationship
          </h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis type="number" dataKey="wind" name="Wind km/h" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <YAxis type="number" dataKey="aqi" name="CPCB AQI" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} contentStyle={{ backgroundColor: '#0f172a', borderRadius: 10, fontSize: 12 }} />
                <Scatter data={series} fill="#34d399" name="Hourly Observation" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 10. Diurnal / Temporal Pattern */}
        <div className="glass-card rounded-2xl p-5 space-y-2">
          <h2 className="text-sm font-display font-bold text-white">
            10. Hourly Diurnal Pollution Cycle (7-Day Average by Hour)
          </h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={diurnalProfile}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="hour" tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: 10, fontSize: 12 }} />
                <Line type="monotone" dataKey="avgAqi" stroke="#a78bfa" strokeWidth={2.5} name="Avg AQI by Hour" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 11. Prediction Baseline vs Actual Observations */}
        <div className="glass-card rounded-2xl p-5 space-y-2">
          <h2 className="text-sm font-display font-bold text-white">
            11. Actual AQI vs 6-Hour Persistence Baseline
          </h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={predVsActual}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: '#94a3b8' }} minTickGap={18} />
                <YAxis tick={{ fontSize: 10, fill: '#94a3b8' }} />
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: 10, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Line type="monotone" dataKey="actualAqi" stroke="#22d3ee" strokeWidth={2} dot={false} name="Observed AQI" />
                <Line type="monotone" dataKey="baseline6hAgo" stroke="#f59e0b" strokeDasharray="4 4" dot={false} name="6h Persistence" />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 12. Pollution Category Distribution */}
        <div className="glass-card rounded-2xl p-5 space-y-2">
          <h2 className="text-sm font-display font-bold text-white">
            12. 7-Day CPCB AQI Category Distribution (Hours)
          </h2>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryDist} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={78} label>
                  {categoryDist.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderRadius: 10, fontSize: 12 }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
