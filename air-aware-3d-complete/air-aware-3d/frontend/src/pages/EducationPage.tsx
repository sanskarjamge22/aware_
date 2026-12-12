import React from 'react';
import { BookOpen, GraduationCap, Leaf, Wind } from 'lucide-react';

export const EducationPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-300 uppercase">
          <GraduationCap className="w-4 h-4" aria-hidden="true" />
          Citizen Environmental Literacy
        </div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-white mt-1">
          Environmental Education Center
        </h1>
        <p className="text-xs sm:text-sm text-slate-400">
          Learn how Indian air quality is measured, why weather drives seasonal smog, and practical steps citizens and cities can take.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <article className="glass-card rounded-2xl p-5 space-y-2">
          <h2 className="text-base font-display font-bold text-cyan-300 flex items-center gap-2">
            <BookOpen className="w-4 h-4" aria-hidden="true" />
            How India Computes Official CPCB AQI
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            India&apos;s Central Pollution Control Board (CPCB) evaluates 8 criteria pollutants (PM10, PM2.5, NO₂, SO₂, CO, O₃, NH₃, Pb). Each pollutant concentration is linearly mapped to a sub-index on the 0–500 scale. The official AQI equals the <strong>highest (maximum) sub-index</strong> — never a simple average — and requires at least 3 measured pollutants including PM2.5 or PM10.
          </p>
        </article>

        <article className="glass-card rounded-2xl p-5 space-y-2">
          <h2 className="text-base font-display font-bold text-emerald-300 flex items-center gap-2">
            <Wind className="w-4 h-4" aria-hidden="true" />
            Why Winter Air Quality Worsens in Indian Cities
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            In post-monsoon and winter months (October–February), cool nighttime land surfaces trap a shallow, calm boundary layer over cities like Pune, Nagpur, Delhi, and Lucknow. Without monsoon rain washout or strong horizontal wind, daily traffic and burning emissions accumulate rapidly overnight.
          </p>
        </article>

        <article className="glass-card rounded-2xl p-5 space-y-2">
          <h2 className="text-base font-display font-bold text-amber-300 flex items-center gap-2">
            <Leaf className="w-4 h-4" aria-hidden="true" />
            Station Readings vs Atmospheric Grid Models
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Continuous Ambient Air Quality Monitoring Stations (CAAQMS) measure air at specific urban neighborhoods. Smaller towns like Lonavala, Shirur, or Shikrapur lack dedicated CAAQMS hardware, so AirAware 3D honestly combines regional atmospheric model grids (CAMS) with distance to the nearest CPCB/MPCB station.
          </p>
        </article>

        <article className="glass-card rounded-2xl p-5 space-y-2">
          <h2 className="text-base font-display font-bold text-violet-300 flex items-center gap-2">
            <GraduationCap className="w-4 h-4" aria-hidden="true" />
            Citizen Actions That Actually Help
          </h2>
          <p className="text-xs text-slate-300 leading-relaxed">
            Never burn dry leaves, plastics, or municipal waste; use public transit or carpool on high-AQI alerts; report uncovered construction debris or illegal smoke plumes through <em>Your City, Your Air</em>; and support dust-free paved shoulders and clean urban cooking/heating transitions.
          </p>
        </article>
      </div>
    </div>
  );
};
