import React from 'react';
import {
  AlertTriangle,
  Compass,
  Droplets,
  Gauge,
  Radio,
  RefreshCw,
  Thermometer,
  Wind,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AqiGauge } from '../components/AqiGauge';
import { CitySearchBar } from '../components/CitySearchBar';
import {
  POLLUTANT_EDUCATION,
  getCategoryMeta,
  getContextualDailyAdvice,
  windDegreesToCompass,
} from '../utils/cpcb';
import { PollutantCode } from '../types/airAware';

export const DashboardPage: React.FC = () => {
  const { activeCityData, activeLoading, activeError, refreshActiveCity } = useApp();

  if (activeLoading && !activeCityData) {
    return (
      <div className="glass-card rounded-2xl p-8 text-center text-slate-300">
        Loading live air quality telemetry and CPCB sub-indices...
      </div>
    );
  }

  if (activeError && !activeCityData) {
    return (
      <div className="glass-card rounded-2xl p-8 text-center space-y-3">
        <AlertTriangle className="w-8 h-8 text-amber-400 mx-auto" aria-hidden="true" />
        <p className="text-slate-200">{activeError}</p>
        <button
          type="button"
          onClick={() => refreshActiveCity(true)}
          className="px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 font-semibold text-sm"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!activeCityData) return null;

  const { city, cpcbAqi, pollutants, weather, station } = activeCityData;
  const adviceList = getContextualDailyAdvice(cpcbAqi.aqi);
  const meta = getCategoryMeta(cpcbAqi.category);

  const pollutantCards: Array<{
    code: Exclude<PollutantCode, 'NH3'>;
    value: number | null;
    unit: string;
    subIndex: number | undefined;
  }> = [
    { code: 'PM2.5', value: pollutants.pm25, unit: 'µg/m³', subIndex: cpcbAqi.subIndices['PM2.5'] },
    { code: 'PM10', value: pollutants.pm10, unit: 'µg/m³', subIndex: cpcbAqi.subIndices.PM10 },
    { code: 'NO2', value: pollutants.no2, unit: 'µg/m³', subIndex: cpcbAqi.subIndices.NO2 },
    { code: 'SO2', value: pollutants.so2, unit: 'µg/m³', subIndex: cpcbAqi.subIndices.SO2 },
    { code: 'CO', value: pollutants.coMgM3, unit: 'mg/m³', subIndex: cpcbAqi.subIndices.CO },
    { code: 'O3', value: pollutants.o3, unit: 'µg/m³', subIndex: cpcbAqi.subIndices.O3 },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white">
            Live Air Quality Dashboard — {city.name}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            {city.state}, India ({city.latitude.toFixed(4)}°N, {city.longitude.toFixed(4)}°E)
          </p>
        </div>
        <div className="flex items-center gap-2 w-full md:w-auto">
          <CitySearchBar className="flex-1 md:w-80" />
          <button
            type="button"
            onClick={() => refreshActiveCity(true)}
            aria-label="Refresh live air quality data"
            className="p-2.5 rounded-xl bg-slate-900 border border-cyan-500/30 text-cyan-300 hover:bg-cyan-500/15"
          >
            <RefreshCw className={`w-4 h-4 ${activeLoading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Transparency / Stale / Town Notice Banner */}
      {(activeCityData.isStale || station.note || activeCityData.status === 'unavailable') && (
        <div
          role="status"
          className="rounded-2xl border border-amber-400/40 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 flex items-start gap-2.5"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" aria-hidden="true" />
          <div className="space-y-1">
            <p className="font-semibold">{activeCityData.statusMessage}</p>
            {station.note && <p>{station.note}</p>}
          </div>
        </div>
      )}

      {/* Main Gauge + Station + Weather Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4 glass-card rounded-2xl p-5 flex flex-col justify-between">
          <AqiGauge
            aqi={cpcbAqi.aqi}
            category={cpcbAqi.category}
            prominentPollutant={cpcbAqi.prominentPollutant}
            isOfficialCpcbValid={cpcbAqi.isOfficialCpcbValid}
          />
          <p className="text-xs text-slate-300 text-center border-t border-slate-800 pt-3">
            {cpcbAqi.healthImpact}
          </p>
        </div>

        <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Monitoring Station & Provenance Card */}
          <div className="glass-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-mono text-cyan-300 uppercase">
              <Radio className="w-4 h-4" aria-hidden="true" />
              Monitoring Station & Source
            </div>
            <div className="space-y-1.5 text-xs">
              <p className="text-base font-display font-bold text-white">{station.name}</p>
              <p className="text-slate-300">
                Operator: <span className="text-slate-100 font-medium">{station.operator}</span> ({station.stationType})
              </p>
              <p className="text-slate-300">
                Distance from selected coordinates:{' '}
                <span className="text-emerald-300 font-mono font-semibold">{station.distanceKm} km</span>
              </p>
              <p className="text-slate-300">
                Data Type:{' '}
                <span className="px-2 py-0.5 rounded bg-slate-800 text-cyan-200 font-mono">
                  {activeCityData.dataKind}
                </span>
              </p>
              <p className="text-slate-400">Provider: {activeCityData.dataProvider}</p>
              <p className="text-slate-400">Last Updated: {activeCityData.observedAt}</p>
            </div>
          </div>

          {/* Meteorology Card */}
          <div className="glass-card rounded-2xl p-5 space-y-3">
            <div className="text-xs font-mono text-emerald-300 uppercase">
              Meteorology Affecting Dispersion
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <div className="flex items-center gap-1.5 text-slate-400">
                  <Thermometer className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                  Temperature
                </div>
                <div className="text-lg font-display font-bold text-white mt-1">
                  {weather.temperatureC !== null ? `${weather.temperatureC} °C` : 'N/A'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <div className="flex items-center gap-1.5 text-slate-400">
                  <Droplets className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                  Humidity
                </div>
                <div className="text-lg font-display font-bold text-white mt-1">
                  {weather.humidityPct !== null ? `${weather.humidityPct}%` : 'N/A'}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <div className="flex items-center gap-1.5 text-slate-400">
                  <Wind className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
                  Wind Speed & Dir
                </div>
                <div className="text-sm font-display font-bold text-white mt-1 inline-flex items-center gap-1">
                  {weather.windSpeedKmh !== null ? `${weather.windSpeedKmh} km/h` : 'N/A'}
                  <Compass className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                  {windDegreesToCompass(weather.windDirectionDeg)}
                </div>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <div className="flex items-center gap-1.5 text-slate-400">
                  <Gauge className="w-3.5 h-3.5 text-violet-400" aria-hidden="true" />
                  Pressure
                </div>
                <div className="text-lg font-display font-bold text-white mt-1">
                  {weather.pressureHpa !== null ? `${weather.pressureHpa} hPa` : 'N/A'}
                </div>
              </div>
            </div>
          </div>

          {/* Contextual Daily Recommendations */}
          <div className="sm:col-span-2 glass-card rounded-2xl p-5">
            <div className="flex items-center justify-between mb-2">
              <h2 className="text-sm font-display font-bold text-white">
                Contextual Daily Precaution Guidance
              </h2>
              <span className={`text-[11px] px-2 py-0.5 rounded-full border ${meta.badgeBg}`}>
                {cpcbAqi.category || 'Status'}
              </span>
            </div>
            <ul className="space-y-1.5 text-xs text-slate-300 list-disc pl-4">
              {adviceList.map((item, idx) => (
                <li key={idx}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Pollutant Breakdown Section */}
      <section aria-label="Pollutant concentration breakdown" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xl font-display font-bold text-white">
            Individual Pollutant Breakdown & CPCB Sub-Indices
          </h2>
          <span className="text-xs text-slate-400 font-mono">{cpcbAqi.validationNote}</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {pollutantCards.map(({ code, value, unit, subIndex }) => {
            const edu = POLLUTANT_EDUCATION[code];
            const isDriver = cpcbAqi.prominentPollutant === code;
            return (
              <article
                key={code}
                className={`glass-card rounded-2xl p-5 space-y-3 ${
                  isDriver ? 'border-cyan-400/60 shadow-neon' : ''
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-base font-display font-bold text-white flex items-center gap-2">
                      {edu.name}
                      {isDriver && (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200 border border-cyan-400/40">
                          Prominent Driver
                        </span>
                      )}
                    </h3>
                    <p className="text-[11px] text-slate-400">{edu.fullName}</p>
                  </div>
                  <div className="text-right">
                    <div className="text-xl font-mono font-bold text-cyan-300">
                      {value !== null ? value : 'N/A'}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {unit} • Sub-Index: {subIndex ?? 'N/A'}
                    </div>
                  </div>
                </div>

                <div className="text-xs text-slate-300 space-y-1.5 border-t border-slate-800 pt-2.5">
                  <p>
                    <strong className="text-slate-100">Meaning:</strong> {edu.meaning}
                  </p>
                  <p>
                    <strong className="text-slate-100">Sources:</strong> {edu.sources.join(', ')}
                  </p>
                  <p>
                    <strong className="text-slate-100">Env. Impact:</strong> {edu.environmentalImpact}
                  </p>
                  <p>
                    <strong className="text-slate-100">Health:</strong> {edu.healthRelevance}
                  </p>
                  <p className="text-emerald-300">
                    <strong>Precaution:</strong> {edu.precautions}
                  </p>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
