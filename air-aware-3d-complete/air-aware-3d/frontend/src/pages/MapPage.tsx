import React, { useEffect, useState } from 'react';
import { Globe, Map as MapIcon } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { PollutionReport } from '../types/airAware';
import { IndiaPollutionMap } from '../components/IndiaPollutionMap';
import { EarthGlobe3D } from '../components/EarthGlobe3D';
import { CitySearchBar } from '../components/CitySearchBar';

export const MapPage: React.FC = () => {
  const {
    cities,
    snapshots,
    loadSnapshots,
    selectedCityId,
    setSelectedCityId,
    requestUserLocation,
  } = useApp();
  const [viewMode, setViewMode] = useState<'2d' | '3d'>('2d');
  const [reports, setReports] = useState<PollutionReport[]>([]);

  useEffect(() => {
    if (snapshots.length === 0) loadSnapshots();
    api
      .getReports()
      .then((res) => setReports(res.reports))
      .catch(() => {});
  }, [snapshots.length, loadSnapshots]);

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white">
            India & Maharashtra Live Pollution Map
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Interactive Leaflet geospatial layers and 3D Earth view with real station distances and timestamps.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <CitySearchBar className="w-64" />
          <div className="inline-flex rounded-xl bg-slate-900 border border-slate-700 p-1" role="group" aria-label="Map projection toggle">
            <button
              type="button"
              onClick={() => setViewMode('2d')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
                viewMode === '2d' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" aria-hidden="true" />
              2D Map
            </button>
            <button
              type="button"
              onClick={() => setViewMode('3d')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 ${
                viewMode === '3d' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300'
              }`}
            >
              <Globe className="w-3.5 h-3.5" aria-hidden="true" />
              3D Globe
            </button>
          </div>
        </div>
      </div>

      {viewMode === '2d' ? (
        <IndiaPollutionMap
          snapshots={snapshots}
          selectedCityId={selectedCityId}
          onSelectCity={setSelectedCityId}
          reports={reports}
          onRequestLocation={requestUserLocation}
        />
      ) : (
        <EarthGlobe3D
          cities={cities}
          snapshots={snapshots}
          selectedCityId={selectedCityId}
          onSelectCity={setSelectedCityId}
          heightClass="h-[520px]"
        />
      )}
    </div>
  );
};
