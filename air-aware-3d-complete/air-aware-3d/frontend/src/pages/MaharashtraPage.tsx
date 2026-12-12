import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, Compass, Filter } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AqiCategory } from '../types/airAware';
import { getCategoryMeta } from '../utils/cpcb';

export const MaharashtraPage: React.FC = () => {
  const { snapshots, snapshotsLoading, loadSnapshots, setSelectedCityId } = useApp();
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [stationFilter, setStationFilter] = useState<'all' | 'direct' | 'nearest'>('all');
  const [search, setSearch] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    if (snapshots.length === 0) loadSnapshots();
  }, [snapshots.length, loadSnapshots]);

  const mhCities = useMemo(() => {
    return snapshots
      .filter((s) => s.city.isMaharashtra)
      .filter((s) => {
        if (categoryFilter !== 'all' && s.cpcbAqi.category !== categoryFilter) return false;
        if (stationFilter === 'direct' && !s.city.hasDirectStation) return false;
        if (stationFilter === 'nearest' && s.city.hasDirectStation) return false;
        if (search.trim() && !s.city.name.toLowerCase().includes(search.trim().toLowerCase())) {
          return false;
        }
        return true;
      });
  }, [snapshots, categoryFilter, stationFilter, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-300 uppercase">
            <Compass className="w-4 h-4" aria-hidden="true" />
            Maharashtra Regional Coverage (13 Cities & Towns)
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white mt-1">
            Maharashtra City Explorer
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Includes Mumbai, Pune, Nashik, Nagpur, Kolhapur, Chhatrapati Sambhajinagar, Thane, Navi Mumbai, Solapur, Amravati, Lonavala, Shirur, and Shikrapur.
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="glass-card rounded-2xl p-4 flex flex-wrap items-center gap-3">
        <Filter className="w-4 h-4 text-cyan-400" aria-hidden="true" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter Maharashtra city..."
          aria-label="Filter Maharashtra city"
          className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100"
        />

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by AQI Category"
          className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100"
        >
          <option value="all">All AQI Categories</option>
          {(['Good', 'Satisfactory', 'Moderate', 'Poor', 'Very Poor', 'Severe'] as AqiCategory[]).map(
            (cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ),
          )}
        </select>

        <select
          value={stationFilter}
          onChange={(e) => setStationFilter(e.target.value as any)}
          aria-label="Filter by station availability"
          className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-xs text-slate-100"
        >
          <option value="all">All Locations (13)</option>
          <option value="direct">Direct CAAQMS / SAFAR Cities (10)</option>
          <option value="nearest">Model + Nearest Station Towns (3)</option>
        </select>
      </div>

      {snapshotsLoading && mhCities.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center text-slate-300">
          Fetching live Maharashtra air quality observations...
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {mhCities.map((item) => {
            const meta = getCategoryMeta(item.cpcbAqi.category);
            return (
              <article
                key={item.city.id}
                className="glass-card glass-card-hover rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <h2 className="text-lg font-display font-bold text-white">{item.city.name}</h2>
                      <p className="text-[11px] text-slate-400">
                        {item.city.latitude.toFixed(2)}°N, {item.city.longitude.toFixed(2)}°E
                      </p>
                    </div>
                    <div className="text-right">
                      <span
                        className="text-2xl font-display font-bold"
                        style={{ color: meta.colorHex }}
                      >
                        {item.cpcbAqi.aqi ?? 'N/A'}
                      </span>
                      <div className={`text-[10px] px-2 py-0.5 rounded-full border ${meta.badgeBg}`}>
                        {item.cpcbAqi.category || 'Unavailable'}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-1">
                    <div className="p-2 rounded-lg bg-slate-900/75 border border-slate-800">
                      PM2.5: <strong>{item.pollutants.pm25 ?? 'N/A'}</strong> µg/m³
                    </div>
                    <div className="p-2 rounded-lg bg-slate-900/75 border border-slate-800">
                      PM10: <strong>{item.pollutants.pm10 ?? 'N/A'}</strong> µg/m³
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">{item.city.regionalContext}</p>

                  {!item.city.hasDirectStation && (
                    <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-400/30 text-[11px] text-amber-200 flex items-start gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        No local CAAQMS station inside town; showing atmospheric coordinates + nearest station ({item.station.name}, {item.station.distanceKm} km).
                      </span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedCityId(item.city.id);
                    navigate('/dashboard');
                  }}
                  className="w-full py-2 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/25 inline-flex items-center justify-center gap-1.5"
                >
                  Inspect {item.city.name} Dashboard <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
