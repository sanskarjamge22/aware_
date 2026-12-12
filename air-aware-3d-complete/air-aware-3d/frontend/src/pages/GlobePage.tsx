import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { EarthGlobe3D } from '../components/EarthGlobe3D';
import { getCategoryMeta } from '../utils/cpcb';

export const GlobePage: React.FC = () => {
  const { cities, snapshots, loadSnapshots, selectedCityId, setSelectedCityId, activeCityData } =
    useApp();

  useEffect(() => {
    if (snapshots.length === 0) loadSnapshots();
  }, [snapshots.length, loadSnapshots]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white">
            Interactive 3D Pollution Globe
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Explore India and Maharashtra on a real-time 3D Earth with color-coded CPCB AQI city markers.
          </p>
        </div>
        <Link
          to="/map"
          className="px-4 py-2 rounded-xl bg-slate-900 border border-cyan-500/40 text-xs font-semibold text-cyan-200 hover:bg-cyan-500/15 inline-flex items-center gap-1.5"
        >
          Switch to 2D Map View <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <EarthGlobe3D
        cities={cities}
        snapshots={snapshots}
        selectedCityId={selectedCityId}
        onSelectCity={setSelectedCityId}
        heightClass="h-[520px]"
      />

      {activeCityData && (
        <div className="glass-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-mono text-cyan-400">SELECTED GLOBE MARKER</div>
            <h2 className="text-xl font-display font-bold text-white">
              {activeCityData.city.name}, {activeCityData.city.state}
            </h2>
            <p className="text-xs text-slate-300 mt-1">{activeCityData.city.regionalContext}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <div className="text-3xl font-display font-bold text-cyan-300">
                {activeCityData.cpcbAqi.aqi ?? 'N/A'}
              </div>
              <span
                className={`text-xs px-2.5 py-0.5 rounded-full border ${
                  getCategoryMeta(activeCityData.cpcbAqi.category).badgeBg
                }`}
              >
                {activeCityData.cpcbAqi.category || 'Unavailable'}
              </span>
            </div>
            <Link
              to="/dashboard"
              className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-semibold text-xs"
            >
              Open Full Dashboard
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};
