import React, { useState } from 'react';
import { HeartPulse, ShieldAlert, Users } from 'lucide-react';
import { useApp } from '../context/AppContext';
import {
  CPCB_CATEGORIES,
  POLLUTANT_EDUCATION,
  getContextualDailyAdvice,
} from '../utils/cpcb';

const CITIZEN_GROUPS = [
  {
    id: 'children',
    label: 'Children',
    whySensitive: 'Children breathe faster per kilogram of body weight and their lungs are still developing.',
    guidance: [
      'Move outdoor sports or playground periods indoors when local CPCB AQI exceeds 200 (Poor).',
      'Watch for persistent coughing or wheezing after outdoor play on Moderate/Poor days.',
    ],
  },
  {
    id: 'older_adults',
    label: 'Older Adults',
    whySensitive: 'Aging cardiovascular and respiratory systems have lower reserve capacity during pollution spikes.',
    guidance: [
      'Schedule morning walks only after checking current AQI; avoid early-morning winter inversions when pollutants pool near ground level.',
      'Keep prescribed heart and blood-pressure medications consistent.',
    ],
  },
  {
    id: 'asthma',
    label: 'People with Asthma',
    whySensitive: 'PM2.5, NO2, SO2, and ozone can irritate hyper-responsive airways and trigger bronchospasm.',
    guidance: [
      'Always carry your clinician-prescribed reliever inhaler outdoors.',
      'Follow your written asthma action plan and consult a physician if symptom frequency rises.',
    ],
  },
  {
    id: 'respiratory_heart',
    label: 'Respiratory & Heart Conditions',
    whySensitive: 'Fine particles can worsen systemic inflammation and cardiovascular workload.',
    guidance: [
      'Reduce strenuous outdoor exertion at Moderate (101–200) and avoid prolonged exertion at Poor+ (>200).',
      'Keep indoor environments well-filtered and free of tobacco smoke or incense/biomass smoke.',
    ],
  },
  {
    id: 'outdoor_worker',
    label: 'Outdoor Workers',
    whySensitive: 'Traffic police, delivery riders, and construction workers face high cumulative daily exposure.',
    guidance: [
      'Take periodic rest breaks in cleaner indoor/shaded spaces when feasible.',
      'Use a properly fitted certified particulate respirator (N95/FFP2) during Poor–Severe conditions as recommended by authorities.',
    ],
  },
  {
    id: 'general',
    label: 'General Population',
    whySensitive: 'Even healthy adults experience throat irritation and reduced stamina during Very Poor / Severe episodes.',
    guidance: [
      'Check AirAware 3D before high-intensity outdoor running or cycling.',
      'Prefer quieter green routes away from congested diesel corridors.',
    ],
  },
];

export const HealthPage: React.FC = () => {
  const { activeCityData } = useApp();
  const [activeGroup, setActiveGroup] = useState('children');
  const aqi = activeCityData?.cpcbAqi.aqi ?? null;
  const advice = getContextualDailyAdvice(aqi);
  const selectedGroup = CITIZEN_GROUPS.find((g) => g.id === activeGroup) || CITIZEN_GROUPS[0];

  return (
    <div className="space-y-8">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-mono text-emerald-300 uppercase">
          <HeartPulse className="w-4 h-4" aria-hidden="true" />
          Public Health & Environmental Awareness
        </div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-white mt-1">
          BREATHE SAFE — Air Quality & Public Health
        </h1>
        <p className="text-xs sm:text-sm text-slate-400">
          Evidence-based awareness using Indian CPCB AQI categories. Not a medical diagnosis tool.
        </p>
      </div>

      {/* Contextual Daily Recommendations */}
      <section className="glass-card rounded-2xl p-5 space-y-3 border-emerald-500/30">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-display font-bold text-white">
            Daily Contextual Recommendations — {activeCityData?.city.name || 'Selected City'}
          </h2>
          <span className="text-xs font-mono text-cyan-300">
            Current CPCB AQI: {aqi ?? 'Unavailable'} ({activeCityData?.cpcbAqi.category ?? 'N/A'})
          </span>
        </div>
        <ul className="space-y-1.5 text-xs text-slate-200 list-disc pl-5">
          {advice.map((tip, i) => (
            <li key={i}>{tip}</li>
          ))}
        </ul>
      </section>

      {/* A. AQI Health Explainer */}
      <section className="space-y-3">
        <h2 className="text-xl font-display font-bold text-white">
          Indian CPCB AQI Categories & Health Relevance
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {CPCB_CATEGORIES.map((c) => (
            <div key={c.category} className="glass-card rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${c.badgeBg}`}>
                  {c.category}
                </span>
                <span className="font-mono text-xs text-slate-300">AQI {c.range}</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{c.healthGuidance}</p>
            </div>
          ))}
        </div>
      </section>

      {/* C. Citizen Health Awareness Groups */}
      <section className="glass-card rounded-2xl p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Users className="w-5 h-5 text-cyan-400" aria-hidden="true" />
          <h2 className="text-lg font-display font-bold text-white">
            Citizen Group Awareness Guides
          </h2>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Citizen sensitivity groups">
          {CITIZEN_GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              role="tab"
              aria-selected={activeGroup === g.id}
              onClick={() => setActiveGroup(g.id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors ${
                activeGroup === g.id
                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                  : 'bg-slate-900 border-slate-700 text-slate-300 hover:border-cyan-400/50'
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        <div role="tabpanel" className="p-4 rounded-xl bg-slate-900/75 border border-slate-800 space-y-2">
          <h3 className="text-base font-display font-bold text-emerald-300">{selectedGroup.label}</h3>
          <p className="text-xs text-slate-300">
            <strong>Why it matters:</strong> {selectedGroup.whySensitive}
          </p>
          <ul className="space-y-1 text-xs text-slate-200 list-disc pl-5">
            {selectedGroup.guidance.map((line, i) => (
              <li key={i}>{line}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* E. Original Educational SVG Illustrations */}
      <section className="space-y-3">
        <h2 className="text-xl font-display font-bold text-white">
          Visual Air Pollution Science & Respiratory Education
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* 1. PM2.5 Particle Size Comparison */}
          <div className="glass-card rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-display font-bold text-cyan-300">
              1. PM2.5 & PM10 Particle-Size Scale Comparison
            </h3>
            <svg viewBox="0 0 360 130" className="w-full h-32" role="img" aria-label="Comparison of human hair 70 micrometers, PM10 10 micrometers, and PM2.5 2.5 micrometers">
              <rect x="0" y="0" width="360" height="130" rx="12" fill="#071022" />
              <circle cx="70" cy="65" r="46" fill="rgba(148,163,184,0.28)" stroke="#94a3b8" strokeWidth="2" />
              <text x="70" y="122" fill="#cbd5e1" fontSize="10" textAnchor="middle">Human Hair (~70 µm)</text>
              <circle cx="190" cy="65" r="14" fill="rgba(245,158,11,0.45)" stroke="#f59e0b" strokeWidth="2" />
              <text x="190" y="102" fill="#fcd34d" fontSize="10" textAnchor="middle">PM10 (≤10 µm)</text>
              <circle cx="285" cy="65" r="5" fill="#22d3ee" />
              <text x="285" y="102" fill="#67e8f9" fontSize="10" textAnchor="middle">PM2.5 (≤2.5 µm)</text>
            </svg>
            <p className="text-xs text-slate-300">
              Nearly 30 PM2.5 particles fit across the width of a single human hair. Smaller size lets them bypass nasal hairs and throat mucus.
            </p>
          </div>

          {/* 2. Human Respiratory Entry */}
          <div className="glass-card rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-display font-bold text-emerald-300">
              2. How Pollution Enters the Respiratory System
            </h3>
            <svg viewBox="0 0 360 130" className="w-full h-32" role="img" aria-label="Diagram showing upper airway trapping PM10 and deep lung alveoli reached by PM2.5">
              <rect x="0" y="0" width="360" height="130" rx="12" fill="#071022" />
              <path d="M120 18 L120 52 L90 82 M120 52 L150 82" stroke="#38bdf8" strokeWidth="6" fill="none" strokeLinecap="round" />
              <ellipse cx="82" cy="88" rx="22" ry="26" fill="rgba(16,185,129,0.22)" stroke="#10b981" strokeWidth="1.5" />
              <ellipse cx="158" cy="88" rx="22" ry="26" fill="rgba(16,185,129,0.22)" stroke="#10b981" strokeWidth="1.5" />
              <text x="200" y="34" fill="#fcd34d" fontSize="10">Upper Airway: Traps coarse PM10</text>
              <text x="200" y="66" fill="#67e8f9" fontSize="10">Bronchi: Irritated by NO₂ / SO₂ / O₃</text>
              <text x="200" y="98" fill="#34d399" fontSize="10">Deep Alveoli: Reached by PM2.5</text>
            </svg>
            <p className="text-xs text-slate-300">
              Coarse PM10 deposits mainly in the nose and upper airways, whereas fine PM2.5 travels into gas-exchange alveoli.
            </p>
          </div>

          {/* 3. How Pollution Travels & Trapping */}
          <div className="glass-card rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-display font-bold text-amber-300">
              3. How Air Pollution Travels & Traps (Wind vs Inversion)
            </h3>
            <svg viewBox="0 0 360 130" className="w-full h-32" role="img" aria-label="Illustration comparing wind dispersion against low-wind thermal inversion trapping">
              <rect x="0" y="0" width="360" height="130" rx="12" fill="#071022" />
              <line x1="180" y1="10" x2="180" y2="120" stroke="#334155" strokeDasharray="4 4" />
              <text x="90" y="22" fill="#34d399" fontSize="10" textAnchor="middle">Windy Dispersion (&gt;15 km/h)</text>
              <path d="M25 75 Q90 50 155 45" stroke="#10b981" strokeWidth="2.5" fill="none" />
              <text x="90" y="112" fill="#94a3b8" fontSize="9.5" textAnchor="middle">Plumes dilute rapidly</text>
              <text x="270" y="22" fill="#f97316" fontSize="10" textAnchor="middle">Calm Inversion (&lt;8 km/h)</text>
              <line x1="195" y1="48" x2="345" y2="48" stroke="#f59e0b" strokeWidth="2" strokeDasharray="5 3" />
              <rect x="205" y="62" width="130" height="32" rx="8" fill="rgba(249,115,22,0.25)" />
              <text x="270" y="82" fill="#fed7aa" fontSize="10" textAnchor="middle">Pollutants Trapped Low</text>
            </svg>
            <p className="text-xs text-slate-300">
              Cool winter nights create a warm lid (temperature inversion) above cities, trapping vehicle and smoke emissions near ground level.
            </p>
          </div>

          {/* 4. Indoor vs Outdoor Comparison */}
          <div className="glass-card rounded-2xl p-5 space-y-3">
            <h3 className="text-sm font-display font-bold text-violet-300">
              4. Indoor vs Outdoor Air Exposure Factors
            </h3>
            <svg viewBox="0 0 360 130" className="w-full h-32" role="img" aria-label="Comparison of outdoor infiltration and indoor cooking or biomass sources">
              <rect x="0" y="0" width="360" height="130" rx="12" fill="#071022" />
              <rect x="20" y="34" width="140" height="76" rx="8" fill="rgba(139,92,246,0.18)" stroke="#a78bfa" />
              <text x="90" y="55" fill="#ddd6fe" fontSize="10" textAnchor="middle">Indoor Air</text>
              <text x="90" y="74" fill="#cbd5e1" fontSize="9" textAnchor="middle">Cooking fumes, incense,</text>
              <text x="90" y="88" fill="#cbd5e1" fontSize="9" textAnchor="middle">outdoor PM2.5 infiltration</text>
              <rect x="200" y="34" width="140" height="76" rx="8" fill="rgba(6,182,212,0.18)" stroke="#22d3ee" />
              <text x="270" y="55" fill="#a5f3fc" fontSize="10" textAnchor="middle">Outdoor Air</text>
              <text x="270" y="74" fill="#cbd5e1" fontSize="9" textAnchor="middle">Traffic NO₂, road PM10,</text>
              <text x="270" y="88" fill="#cbd5e1" fontSize="9" textAnchor="middle">regional smoke plumes</text>
            </svg>
            <p className="text-xs text-slate-300">
              Use kitchen exhaust fans when cooking, avoid indoor solid-fuel/incense smoke, and ventilate indoors during cleaner midday hours.
            </p>
          </div>
        </div>
      </section>

      {/* B. Pollutant Health Education */}
      <section className="space-y-3">
        <h2 className="text-xl font-display font-bold text-white">Pollutant Health Education</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Object.values(POLLUTANT_EDUCATION).map((p) => (
            <div key={p.name} className="glass-card rounded-2xl p-4 space-y-2 text-xs">
              <h3 className="text-base font-display font-bold text-cyan-300">
                {p.name} — {p.fullName}
              </h3>
              <p className="text-slate-300">{p.meaning}</p>
              <p>
                <strong className="text-slate-100">Sources:</strong> {p.sources.join(', ')}
              </p>
              <p>
                <strong className="text-slate-100">Health Effects:</strong> {p.healthRelevance}
              </p>
              <p className="text-emerald-300">
                <strong>Precautions:</strong> {p.precautions}
              </p>
            </div>
          ))}
        </div>
      </section>

      <div className="rounded-2xl border border-amber-400/35 bg-amber-500/10 p-4 text-xs text-amber-200 flex items-start gap-2.5">
        <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" aria-hidden="true" />
        <p>
          <strong>Public Health Disclaimer:</strong> AirAware 3D provides general environmental health awareness and is not a medical diagnosis platform. No mask, air purifier, or precaution completely eliminates health risks; seek qualified medical care for respiratory or cardiac symptoms.
        </p>
      </div>
    </div>
  );
};
