import React, { useEffect, useState } from 'react';
import { Database, Info, ShieldCheck } from 'lucide-react';
import { api } from '../services/api';

export const AboutPage: React.FC = () => {
  const [health, setHealth] = useState<{
    status: string;
    databaseMode: string;
    mlServiceStatus: string;
    cityCount: number;
  } | null>(null);

  useEffect(() => {
    api.health().then(setHealth).catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan-300 uppercase">
          <Info className="w-4 h-4" aria-hidden="true" />
          Architecture, Data Attribution & Scientific Integrity
        </div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-white mt-1">
          About AIR AWARE 3D
        </h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <section className="glass-card rounded-2xl p-5 space-y-2 text-xs text-slate-300 leading-relaxed">
          <h2 className="text-base font-display font-bold text-white">Platform Mission</h2>
          <p>
            AIR AWARE 3D combines real atmospheric telemetry, official Indian CPCB NAQI calculations,
            chronologically validated machine learning forecasts, 3D geospatial visualization, and public health
            education to empower citizens across Maharashtra and India.
          </p>
          <p className="text-cyan-300 font-medium pt-1">
            "Know Your Air. Predict Pollution. Protect Every Breath."
          </p>
        </section>

        <section className="glass-card rounded-2xl p-5 space-y-2 text-xs text-slate-300">
          <h2 className="text-base font-display font-bold text-white flex items-center gap-2">
            <Database className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            Live System Status
          </h2>
          {health ? (
            <ul className="space-y-1 font-mono">
              <li>Backend API: {health.status}</li>
              <li>Database Layer: {health.databaseMode}</li>
              <li>Python ML Engine: {health.mlServiceStatus}</li>
              <li>Supported Indian Locations: {health.cityCount}</li>
            </ul>
          ) : (
            <p className="text-slate-400">Checking backend health status...</p>
          )}
        </section>

        <section className="glass-card rounded-2xl p-5 space-y-2 text-xs text-slate-300 md:col-span-2">
          <h2 className="text-base font-display font-bold text-white flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-cyan-400" aria-hidden="true" />
            Data Sources, Attribution & Honesty Commitments
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong>Open-Meteo Air Quality (CAMS Copernicus) & Weather APIs:</strong> Hourly & current PM2.5, PM10, NO₂, SO₂, CO, O₃, mineral dust, temperature, humidity, wind, and surface pressure.
            </li>
            <li>
              <strong>CPCB / data.gov.in Integration:</strong> Supports official CPCB CAAQMS live station feeds via server-side API key (`DATA_GOV_IN_API_KEY`) and implements exact CPCB NAQI sub-index breakpoints & maximum-pollutant aggregation.
            </li>
            <li>
              <strong>OpenStreetMap & Leaflet:</strong> Geospatial city/station coordinates without fabricated sensor heatmaps.
            </li>
            <li>
              <strong>Scientific Transparency:</strong> Live readings, atmospheric model grids, held-out ML forecasts, and unverified citizen reports are always distinctly labeled and never mixed or fabricated.
            </li>
          </ul>
        </section>
      </div>
    </div>
  );
};
