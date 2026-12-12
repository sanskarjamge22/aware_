import React, { useEffect, useState } from 'react';
import { CircleMarker, MapContainer, Popup, TileLayer, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { Layers, LocateFixed, Radio } from 'lucide-react';
import { CityAirQualityData, PollutionReport } from '../types/airAware';
import { getCategoryMeta, windDegreesToCompass } from '../utils/cpcb';

export type MapLayerType =
  | 'aqi'
  | 'pm25'
  | 'pm10'
  | 'forecast'
  | 'stations'
  | 'weather'
  | 'alerts';

interface IndiaPollutionMapProps {
  snapshots: CityAirQualityData[];
  selectedCityId: string;
  onSelectCity: (cityId: string) => void;
  reports?: PollutionReport[];
  focusMaharashtra?: boolean;
  onRequestLocation?: () => void;
}

const MapViewportController: React.FC<{ center: [number, number]; zoom: number }> = ({
  center,
  zoom,
}) => {
  const map = useMap();
  useEffect(() => {
    map.setView(center, zoom, { animate: true });
  }, [center, zoom, map]);
  return null;
};

export const IndiaPollutionMap: React.FC<IndiaPollutionMapProps> = ({
  snapshots,
  selectedCityId,
  onSelectCity,
  reports = [],
  focusMaharashtra = false,
  onRequestLocation,
}) => {
  const [layer, setLayer] = useState<MapLayerType>('aqi');
  const [regionMode, setRegionMode] = useState<'india' | 'maharashtra'>(
    focusMaharashtra ? 'maharashtra' : 'india',
  );

  const center: [number, number] =
    regionMode === 'maharashtra' ? [19.1, 75.3] : [21.3, 78.8];
  const zoom = regionMode === 'maharashtra' ? 7 : 5;

  const selectedSnapshot = snapshots.find((s) => s.city.id === selectedCityId) || snapshots[0];

  const layerOptions: Array<{ id: MapLayerType; label: string }> = [
    { id: 'aqi', label: 'CPCB AQI' },
    { id: 'pm25', label: 'PM2.5' },
    { id: 'pm10', label: 'PM10' },
    { id: 'forecast', label: '24h Forecast' },
    { id: 'stations', label: 'Monitoring Stations' },
    { id: 'weather', label: 'Weather & Wind' },
    { id: 'alerts', label: 'Alerts & Reports' },
  ];

  return (
    <div className="space-y-4">
      <div className="glass-card rounded-2xl p-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Map data layers">
          <span className="text-xs text-slate-400 mr-1 inline-flex items-center gap-1">
            <Layers className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
            Layer:
          </span>
          {layerOptions.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setLayer(opt.id)}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-colors ${
                layer === opt.id
                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                  : 'bg-slate-900/80 border-slate-700 text-slate-300 hover:border-cyan-400/60'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setRegionMode('india')}
            className={`px-3 py-1 rounded-lg text-xs font-medium border ${
              regionMode === 'india'
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                : 'bg-slate-900 border-slate-700 text-slate-300'
            }`}
          >
            All India
          </button>
          <button
            type="button"
            onClick={() => setRegionMode('maharashtra')}
            className={`px-3 py-1 rounded-lg text-xs font-medium border ${
              regionMode === 'maharashtra'
                ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                : 'bg-slate-900 border-slate-700 text-slate-300'
            }`}
          >
            Maharashtra Focus
          </button>
          {onRequestLocation && (
            <button
              type="button"
              onClick={onRequestLocation}
              className="px-3 py-1 rounded-lg text-xs font-medium border border-slate-700 bg-slate-900 text-cyan-300 hover:border-cyan-400 inline-flex items-center gap-1"
            >
              <LocateFixed className="w-3.5 h-3.5" aria-hidden="true" />
              My Distance
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className="lg:col-span-2 glass-card rounded-2xl overflow-hidden h-[480px] relative">
          <MapContainer
            center={center}
            zoom={zoom}
            scrollWheelZoom
            className="w-full h-full z-10"
          >
            <MapViewportController center={center} zoom={zoom} />
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
              url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
            />

            {layer !== 'stations' &&
              snapshots.map((snap) => {
                const f24 = snap.forecast72h[23];
                const aqiVal =
                  layer === 'forecast' ? f24?.aqi ?? snap.cpcbAqi.aqi : snap.cpcbAqi.aqi;
                const cat =
                  layer === 'forecast'
                    ? f24?.category ?? snap.cpcbAqi.category
                    : snap.cpcbAqi.category;
                const meta = getCategoryMeta(cat);

                let radius = 10;
                if (layer === 'pm25' && snap.pollutants.pm25 !== null) {
                  radius = Math.min(24, Math.max(7, snap.pollutants.pm25 / 5));
                } else if (layer === 'pm10' && snap.pollutants.pm10 !== null) {
                  radius = Math.min(26, Math.max(7, snap.pollutants.pm10 / 9));
                } else if (aqiVal !== null) {
                  radius = Math.min(24, Math.max(8, aqiVal / 14));
                }

                const isSelected = snap.city.id === selectedCityId;

                return (
                  <CircleMarker
                    key={snap.city.id}
                    center={[snap.city.latitude, snap.city.longitude]}
                    radius={isSelected ? radius + 3 : radius}
                    pathOptions={{
                      color: isSelected ? '#22d3ee' : meta.colorHex,
                      fillColor: meta.colorHex,
                      fillOpacity: layer === 'alerts' && (aqiVal ?? 0) < 200 ? 0.25 : 0.72,
                      weight: isSelected ? 3 : 1.5,
                    }}
                    eventHandlers={{
                      click: () => onSelectCity(snap.city.id),
                    }}
                  >
                    <Popup>
                      <div className="text-xs space-y-1 min-w-[200px]">
                        <div className="font-bold text-sm text-cyan-300">
                          {snap.city.name}, {snap.city.state}
                        </div>
                        <div>
                          CPCB AQI: <strong>{aqiVal ?? 'N/A'}</strong> ({cat ?? 'Unavailable'})
                        </div>
                        <div>
                          PM2.5: {snap.pollutants.pm25 ?? 'N/A'} µg/m³ | PM10: {snap.pollutants.pm10 ?? 'N/A'} µg/m³
                        </div>
                        {layer === 'weather' && (
                          <div>
                            Temp: {snap.weather.temperatureC ?? 'N/A'} °C | Wind:{' '}
                            {snap.weather.windSpeedKmh ?? 'N/A'} km/h{' '}
                            {windDegreesToCompass(snap.weather.windDirectionDeg)}
                          </div>
                        )}
                        <div className="text-slate-400">
                          Station: {snap.station.name} ({snap.station.distanceKm} km)
                        </div>
                        <div className="text-slate-400">Observed: {snap.observedAt}</div>
                      </div>
                    </Popup>
                  </CircleMarker>
                );
              })}

            {/* Monitoring Station Markers */}
            {(layer === 'stations' || layer === 'aqi') &&
              snapshots.flatMap((snap) =>
                snap.city.stations.map((st) => (
                  <CircleMarker
                    key={st.id}
                    center={[st.latitude, st.longitude]}
                    radius={layer === 'stations' ? 8 : 4}
                    pathOptions={{
                      color: st.isDirectLocalStation ? '#38bdf8' : '#f59e0b',
                      fillColor: st.isDirectLocalStation ? '#06b6d4' : '#f59e0b',
                      fillOpacity: 0.9,
                      weight: 1.5,
                    }}
                    eventHandlers={{ click: () => onSelectCity(snap.city.id) }}
                  >
                    <Popup>
                      <div className="text-xs space-y-1">
                        <div className="font-semibold text-cyan-300">{st.stationName}</div>
                        <div>Operator: {st.operator} ({st.stationType})</div>
                        <div>
                          {st.isDirectLocalStation
                            ? 'Direct local monitoring station'
                            : 'Nearest reference station (outside town center)'}
                        </div>
                      </div>
                    </Popup>
                  </CircleMarker>
                )),
              )}

            {/* Citizen Unverified Reports Overlay */}
            {layer === 'alerts' &&
              reports
                .filter((r) => r.latitude !== null && r.longitude !== null)
                .map((r) => (
                  <CircleMarker
                    key={r.id}
                    center={[r.latitude!, r.longitude!]}
                    radius={7}
                    pathOptions={{
                      color: '#a855f7',
                      fillColor: '#c084fc',
                      fillOpacity: 0.85,
                      weight: 2,
                    }}
                  >
                    <Popup>
                      <div className="text-xs space-y-1">
                        <div className="font-semibold text-purple-300">
                          Community Report ({r.verificationStatus.toUpperCase()})
                        </div>
                        <div>{r.locationLabel}</div>
                        <div>{r.description}</div>
                        <div className="text-amber-300">Not an official CPCB reading.</div>
                      </div>
                    </Popup>
                  </CircleMarker>
                ))}
          </MapContainer>
        </div>

        {/* Selected City Map Side Info Panel */}
        <div className="glass-card rounded-2xl p-5 flex flex-col justify-between space-y-4">
          {selectedSnapshot ? (
            <>
              <div className="space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <span className="text-xs font-mono text-cyan-400 uppercase tracking-wider">
                      Selected Station Detail
                    </span>
                    <h3 className="text-xl font-display font-bold text-white">
                      {selectedSnapshot.city.name}
                    </h3>
                    <p className="text-xs text-slate-400">{selectedSnapshot.city.state}</p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-xs font-semibold border ${
                      getCategoryMeta(selectedSnapshot.cpcbAqi.category).badgeBg
                    }`}
                  >
                    {selectedSnapshot.cpcbAqi.category || 'N/A'}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                    <div className="text-[11px] text-slate-400">CPCB AQI</div>
                    <div className="text-2xl font-display font-bold text-cyan-300">
                      {selectedSnapshot.cpcbAqi.aqi ?? 'N/A'}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                    <div className="text-[11px] text-slate-400">Prominent</div>
                    <div className="text-lg font-mono font-bold text-emerald-300">
                      {selectedSnapshot.cpcbAqi.prominentPollutant ?? 'N/A'}
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                    <div className="text-[11px] text-slate-400">PM2.5 / PM10</div>
                    <div className="text-sm font-mono text-slate-100">
                      {selectedSnapshot.pollutants.pm25 ?? '-'} / {selectedSnapshot.pollutants.pm10 ?? '-'} µg/m³
                    </div>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                    <div className="text-[11px] text-slate-400">Wind & Temp</div>
                    <div className="text-sm font-mono text-slate-100">
                      {selectedSnapshot.weather.windSpeedKmh ?? '-'} km/h •{' '}
                      {selectedSnapshot.weather.temperatureC ?? '-'}°C
                    </div>
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 text-xs space-y-1.5">
                  <div className="flex items-center gap-1.5 text-cyan-300 font-medium">
                    <Radio className="w-3.5 h-3.5" aria-hidden="true" />
                    {selectedSnapshot.station.name}
                  </div>
                  <p className="text-slate-400">
                    Distance: <strong className="text-slate-200">{selectedSnapshot.station.distanceKm} km</strong> •{' '}
                    {selectedSnapshot.station.operator}
                  </p>
                  <p className="text-slate-400">Observed: {selectedSnapshot.observedAt}</p>
                  <p className="text-slate-400">Source: {selectedSnapshot.dataProvider}</p>
                  {selectedSnapshot.station.note && (
                    <p className="text-amber-300 pt-1">{selectedSnapshot.station.note}</p>
                  )}
                </div>
              </div>

              <div className="text-[11px] text-slate-400 border-t border-slate-800 pt-3">
                Note: Map renders only real city coordinates and verified station metadata — no fabricated sensor heatmaps.
              </div>
            </>
          ) : (
            <div className="text-sm text-slate-400">Loading station map details...</div>
          )}
        </div>
      </div>
    </div>
  );
};
