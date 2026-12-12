import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  Bot,
  Globe,
  HeartPulse,
  Map,
  SearchCode,
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { CitySearchBar } from '../components/CitySearchBar';
import { EarthGlobe3D } from '../components/EarthGlobe3D';
import { AeroCharacter3D } from '../components/AeroCharacter3D';
import { getCategoryMeta } from '../utils/cpcb';

const AERO_TIPS = [
  'Tip: Indian CPCB AQI uses the maximum pollutant sub-index, not a simple average — so a single high pollutant like PM2.5 drives your air risk.',
  'Tip: Check PM2.5/PM10 ratios in Pollution Detective to see whether fine combustion smoke or coarse road/construction dust dominates.',
  'Tip: Smaller towns like Lonavala, Shirur, and Shikrapur transparently show atmospheric model coordinates plus distance to the nearest CPCB/MPCB station.',
  'Tip: Calm surface winds (< 8 km/h) trap emissions near breathing height — check the 72-hour Prediction Engine before planning outdoor runs.',
];

export const HomePage: React.FC = () => {
  const {
    cities,
    selectedCityId,
    setSelectedCityId,
    activeCityData,
    snapshots,
    loadSnapshots,
  } = useApp();
  const [tipIndex, setTipIndex] = useState(0);
  const navigate = useNavigate();

  useEffect(() => {
    if (snapshots.length === 0) {
      loadSnapshots();
    }
  }, [snapshots.length, loadSnapshots]);

  const aqi = activeCityData?.cpcbAqi.aqi ?? null;
  const meta = getCategoryMeta(activeCityData?.cpcbAqi.category);

  return (
    <div className="space-y-10">
      {/* Hero Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-5 pt-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/35 text-xs font-medium text-emerald-200">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" aria-hidden="true" />
            Indian CPCB NAQI Standard • Real Atmospheric & Weather Intelligence
          </div>

          <h1 className="text-3xl sm:text-5xl font-display font-bold tracking-tight text-white leading-tight">
            AIR AWARE{' '}
            <span className="bg-gradient-to-r from-emerald-400 via-cyan-300 to-violet-400 bg-clip-text text-transparent">
              3D
            </span>
          </h1>

          <p className="text-lg sm:text-xl font-display text-cyan-200">
            "Know Your Air. Predict Pollution. Protect Every Breath."
          </p>

          <p className="text-sm sm:text-base text-slate-300 max-w-2xl leading-relaxed">
            Don&apos;t just see an AQI number. Understand what pollutants are elevated in your city,
            explore possible contributors with Pollution Detective, forecast the next 72 hours with
            chronologically validated machine learning, and make informed daily health decisions.
          </p>

          <div className="max-w-xl">
            <CitySearchBar
              onSelect={() => navigate('/dashboard')}
              placeholder="Search Pune, Mumbai, Nashik, Delhi, Lonavala, Shirur..."
            />
          </div>

          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              to="/dashboard"
              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-semibold text-sm inline-flex items-center gap-2 hover:brightness-110 transition"
            >
              <Activity className="w-4 h-4" aria-hidden="true" />
              Open Live Dashboard
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>
            <Link
              to="/predict"
              className="px-5 py-2.5 rounded-xl bg-slate-900 border border-cyan-500/40 text-cyan-200 font-semibold text-sm inline-flex items-center gap-2 hover:bg-cyan-500/15 transition"
            >
              <TrendingUp className="w-4 h-4" aria-hidden="true" />
              72h ML Forecast
            </Link>
            <Link
              to="/assistant"
              className="px-5 py-2.5 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 font-semibold text-sm inline-flex items-center gap-2 hover:border-emerald-400/50 transition"
            >
              <Bot className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              Ask AERO AI
            </Link>
          </div>

          {/* Current Selected City Live Summary */}
          {activeCityData && (
            <div className="glass-card rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="text-xs text-slate-400 font-mono">
                  ACTIVE CITY • {activeCityData.observedAt}
                </div>
                <div className="text-lg font-display font-bold text-white">
                  {activeCityData.city.name}, {activeCityData.city.state}
                </div>
                <div className="text-xs text-slate-400 mt-0.5">
                  Station: {activeCityData.station.name} ({activeCityData.station.distanceKm} km)
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div className="text-2xl font-display font-bold" style={{ color: meta.colorHex }}>
                    {aqi ?? 'N/A'}
                  </div>
                  <div className={`text-xs px-2 py-0.5 rounded-full border ${meta.badgeBg}`}>
                    {activeCityData.cpcbAqi.category ?? 'Unavailable'}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right column: Interactive AERO 3D Guardian */}
        <div className="lg:col-span-5 space-y-4">
          <AeroCharacter3D
            mode="guardian"
            tip={AERO_TIPS[tipIndex]}
            onInteract={() => setTipIndex((i) => (i + 1) % AERO_TIPS.length)}
          />
          <div className="text-center text-[11px] text-slate-400">
            Click AERO to cycle environmental intelligence tips
          </div>
        </div>
      </section>

      {/* Interactive 3D Globe Preview */}
      <section aria-label="Interactive 3D Earth preview">
        <EarthGlobe3D
          cities={cities}
          snapshots={snapshots}
          selectedCityId={selectedCityId}
          onSelectCity={(id) => {
            setSelectedCityId(id);
          }}
          heightClass="h-[380px]"
        />
      </section>

      {/* Core Modules Grid */}
      <section aria-label="Platform capabilities" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[
          {
            to: '/map',
            icon: Map,
            title: '2D & 3D Pollution Maps',
            desc: 'Explore 7 live layers across India & Maharashtra including AQI, PM2.5, PM10, monitoring stations, and wind vectors.',
          },
          {
            to: '/detective',
            icon: SearchCode,
            title: 'Pollution Detective',
            desc: 'Analyze PM2.5/PM10 ratios, gaseous signatures, and wind stagnation to inspect evidence-backed possible contributors.',
          },
          {
            to: '/predict',
            icon: TrendingUp,
            title: 'ML Prediction Engine',
            desc: 'Scikit-learn models evaluated chronologically (MAE, RMSE, R²) across 6h–72h horizons with uncertainty intervals.',
          },
          {
            to: '/health',
            icon: HeartPulse,
            title: 'Breathe Safe Health Center',
            desc: 'Contextual daily guidance, respiratory illustrations, and tailored awareness for children, asthma, and outdoor workers.',
          },
          {
            to: '/maharashtra',
            icon: Globe,
            title: 'Maharashtra Explorer',
            desc: 'Dedicated coverage of 13 Maharashtra cities & towns including Mumbai, Pune, Nashik, Nagpur, Lonavala, Shirur, and Shikrapur.',
          },
          {
            to: '/community',
            icon: Bot,
            title: 'Your City, Your Air',
            desc: 'Authenticated citizen reporting for visible smoke, burning, and construction dust — cleanly separated from official AQI.',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.to}
              to={card.to}
              className="glass-card glass-card-hover rounded-2xl p-5 flex flex-col justify-between gap-3"
            >
              <div className="space-y-2">
                <div className="w-10 h-10 rounded-xl bg-cyan-500/15 border border-cyan-400/30 flex items-center justify-center">
                  <Icon className="w-5 h-5 text-cyan-300" aria-hidden="true" />
                </div>
                <h2 className="text-base font-display font-bold text-white">{card.title}</h2>
                <p className="text-xs text-slate-300 leading-relaxed">{card.desc}</p>
              </div>
              <span className="text-xs font-semibold text-emerald-300 inline-flex items-center gap-1">
                Explore <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </span>
            </Link>
          );
        })}
      </section>
    </div>
  );
};
