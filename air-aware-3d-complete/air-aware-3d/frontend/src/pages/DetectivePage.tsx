import React, { useEffect, useState } from 'react';
import { CheckCircle2, Info, SearchCode, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { DetectiveReport } from '../types/airAware';
import { AeroCharacter3D } from '../components/AeroCharacter3D';
import { CitySearchBar } from '../components/CitySearchBar';

export const DetectivePage: React.FC = () => {
  const { selectedCityId } = useApp();
  const [report, setReport] = useState<DetectiveReport | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    api
      .getDetective(selectedCityId)
      .then((res) => {
        if (!cancelled) setReport(res);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedCityId]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan-300 uppercase">
            <SearchCode className="w-4 h-4" aria-hidden="true" />
            Source Intelligence Investigation
          </div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-white mt-1">
            POLLUTION DETECTIVE — Discover What&apos;s Polluting Your City
          </h1>
        </div>
        <CitySearchBar className="w-full md:w-80" />
      </div>

      {loading && (
        <div className="glass-card rounded-2xl p-8 text-center text-slate-300">
          Inspecting pollutant ratios, wind dispersion, and regional clues...
        </div>
      )}

      {report && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-4">
              <AeroCharacter3D
                mode="detective"
                compact
                tip={`Investigating ${report.cityName}: ${report.diagnosticMetrics.fineFractionLabel}`}
              />
            </div>

            <div className="lg:col-span-8 glass-card rounded-2xl p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-mono text-slate-400">CASE FILE • {report.observedAt}</div>
                  <h2 className="text-xl font-display font-bold text-white">
                    {report.cityName} Diagnostic Summary
                  </h2>
                </div>
                <span className="px-3 py-1 rounded-full bg-cyan-500/20 border border-cyan-400/40 text-xs font-semibold text-cyan-200">
                  AQI {report.currentAqi ?? 'N/A'} ({report.aqiCategory ?? 'N/A'})
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                  <div className="text-slate-400">PM2.5 / PM10 Ratio</div>
                  <div className="text-xl font-mono font-bold text-emerald-300 mt-1">
                    {report.diagnosticMetrics.pm25ToPm10Ratio ?? 'N/A'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                  <div className="text-slate-400">Prominent Pollutant</div>
                  <div className="text-xl font-mono font-bold text-cyan-300 mt-1">
                    {report.prominentPollutant ?? 'N/A'}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                  <div className="text-slate-400">Dispersion Regime</div>
                  <div className="text-sm font-mono font-bold text-amber-300 mt-2 uppercase">
                    {report.diagnosticMetrics.dispersionCondition.replace('_', ' ')}
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-300">{report.diagnosticMetrics.fineFractionLabel}</p>
            </div>
          </div>

          {/* Contributor Investigation Cards */}
          <section aria-label="Possible pollution contributors" className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {report.possibleContributors.map((c) => (
              <article key={c.id} className="glass-card rounded-2xl p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-base font-display font-bold text-white">{c.name}</h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border shrink-0 ${
                      c.confidenceLevel === 'high'
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                        : c.confidenceLevel === 'moderate'
                          ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                          : 'bg-slate-700/50 border-slate-500/50 text-slate-200'
                    }`}
                  >
                    {c.confidenceLevel.toUpperCase()} CONFIDENCE
                  </span>
                </div>

                <p className="text-[11px] font-mono text-amber-300">{c.attributionScope}</p>
                <p className="text-xs text-slate-300 leading-relaxed">{c.whyItMatters}</p>

                <div className="space-y-1 border-t border-slate-800 pt-2.5">
                  <div className="text-[11px] font-semibold text-slate-200">Supporting Evidence:</div>
                  <ul className="space-y-1 text-xs text-slate-300">
                    {c.supportingEvidence.map((ev, i) => (
                      <li key={i} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>{ev}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="text-[11px] text-slate-400 pt-1">
                  Sources: {c.dataSources.join(' • ')}
                </div>
              </article>
            ))}
          </section>

          {/* Scientific Integrity Distinction */}
          <section className="glass-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm font-display font-bold text-white">
              <ShieldCheck className="w-4 h-4 text-emerald-400" aria-hidden="true" />
              Scientific Evidence Distinction (No Fabricated Source Percentages)
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <div className="font-semibold text-cyan-300 mb-1">1. Measured Pollutant</div>
                <p className="text-slate-300">{report.methodologyDistinction.measuredPollutant}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <div className="font-semibold text-emerald-300 mb-1">2. Possible Contributor</div>
                <p className="text-slate-300">{report.methodologyDistinction.possibleContributor}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <div className="font-semibold text-amber-300 mb-1">3. Model-Estimated Source</div>
                <p className="text-slate-300">{report.methodologyDistinction.modelEstimatedSource}</p>
              </div>
              <div className="p-3 rounded-xl bg-slate-900/80 border border-slate-800">
                <div className="font-semibold text-violet-300 mb-1">4. Verified Attribution</div>
                <p className="text-slate-300">
                  {report.methodologyDistinction.scientificallyVerifiedAttribution}
                </p>
              </div>
            </div>
            <p className="text-xs text-slate-400 flex items-start gap-2 pt-1">
              <Info className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{report.disclaimer}</span>
            </p>
          </section>
        </>
      )}
    </div>
  );
};
