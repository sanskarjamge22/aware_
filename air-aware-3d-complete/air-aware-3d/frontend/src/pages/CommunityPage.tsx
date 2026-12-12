import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Camera, MapPin, Megaphone, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { PollutionReport } from '../types/airAware';

export const CommunityPage: React.FC = () => {
  const { cities, selectedCityId, user } = useApp();
  const [reports, setReports] = useState<PollutionReport[]>([]);
  const [disclaimer, setDisclaimer] = useState('');
  const [cityId, setCityId] = useState(selectedCityId);
  const [category, setCategory] = useState<PollutionReport['category']>('visible_smoke');
  const [locationLabel, setLocationLabel] = useState('');
  const [description, setDescription] = useState('');
  const [observedAt, setObservedAt] = useState(() => new Date().toISOString().slice(0, 16));
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [modNoteById, setModNoteById] = useState<Record<string, string>>({});
  const [modFeedback, setModFeedback] = useState<string | null>(null);

  const canModerate = user?.role === 'moderator' || user?.role === 'admin';

  const loadReports = () => {
    api
      .getReports()
      .then((res) => {
        setReports(res.reports);
        setDisclaimer(res.disclaimer);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadReports();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    setSubmitting(true);

    try {
      const fd = new FormData();
      fd.append('cityId', cityId);
      fd.append('category', category);
      fd.append('locationLabel', locationLabel);
      fd.append('description', description);
      fd.append('observedAt', observedAt);
      if (imageFile) fd.append('image', imageFile);

      const res = await api.submitReport(fd);
      setStatusMsg({ type: 'ok', text: res.message });
      setLocationLabel('');
      setDescription('');
      setImageFile(null);
      loadReports();
    } catch (err) {
      setStatusMsg({
        type: 'err',
        text: err instanceof Error ? err.message : 'Failed to submit report.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleModerate = async (
    reportId: string,
    nextStatus: PollutionReport['verificationStatus'],
  ) => {
    setModFeedback(null);
    try {
      await api.moderateReport(reportId, {
        status: nextStatus,
        moderatorNote: modNoteById[reportId] || `Reviewed by ${user?.role}`,
      });
      setModFeedback(`Report updated to ${nextStatus.toUpperCase()}.`);
      loadReports();
    } catch (err) {
      setModFeedback(err instanceof Error ? err.message : 'Moderation failed.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan-300 uppercase">
          <Megaphone className="w-4 h-4" aria-hidden="true" />
          Citizen Reporting & Community Observations
        </div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-white mt-1">
          YOUR CITY, YOUR AIR
        </h1>
        <p className="text-xs sm:text-sm text-slate-400">
          Report visible smoke, construction dust, unusual burning, or industrial plumes. All citizen reports are marked{' '}
          <strong className="text-amber-300">Unverified</strong> until reviewed and are never merged into official CPCB AQI readings.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Report Submission Form */}
        <section className="lg:col-span-5 glass-card rounded-2xl p-5 space-y-4">
          <h2 className="text-lg font-display font-bold text-white">Submit Community Observation</h2>

          {!user ? (
            <div className="p-4 rounded-xl bg-slate-900/90 border border-cyan-500/30 space-y-3 text-xs">
              <p className="text-slate-200">
                Authentication is required to prevent spam and validate community reports.
              </p>
              <Link
                to="/profile"
                className="inline-block px-4 py-2 rounded-xl bg-cyan-500 text-slate-950 font-semibold"
              >
                Sign In or Register
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3 text-xs">
              <div>
                <label htmlFor="report-city" className="block text-slate-300 mb-1">
                  City / Town
                </label>
                <select
                  id="report-city"
                  value={cityId}
                  onChange={(e) => setCityId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-100"
                >
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.state})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="report-category" className="block text-slate-300 mb-1">
                  Observation Category
                </label>
                <select
                  id="report-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-100"
                >
                  <option value="visible_smoke">Visible Smoke</option>
                  <option value="construction_dust">Construction Dust</option>
                  <option value="unusual_burning">Unusual Waste / Biomass Burning</option>
                  <option value="industrial_emissions">Visible Industrial Emissions</option>
                  <option value="road_dust">Heavy Road Dust</option>
                  <option value="other">Other</option>
                </select>
              </div>

              <div>
                <label htmlFor="report-location" className="block text-slate-300 mb-1">
                  Neighborhood / Landmark
                </label>
                <input
                  id="report-location"
                  type="text"
                  required
                  minLength={2}
                  value={locationLabel}
                  onChange={(e) => setLocationLabel(e.target.value)}
                  placeholder="e.g., Near Wakad Bridge / MIDC Gate 2"
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-100"
                />
              </div>

              <div>
                <label htmlFor="report-time" className="block text-slate-300 mb-1">
                  Observed Date & Time
                </label>
                <input
                  id="report-time"
                  type="datetime-local"
                  required
                  value={observedAt}
                  onChange={(e) => setObservedAt(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-100"
                />
              </div>

              <div>
                <label htmlFor="report-desc" className="block text-slate-300 mb-1">
                  Description (min 10 chars)
                </label>
                <textarea
                  id="report-desc"
                  required
                  minLength={10}
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe what you observed (smoke color, wind direction, duration)..."
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-100"
                />
              </div>

              <div>
                <label htmlFor="report-image" className="block text-slate-300 mb-1 inline-flex items-center gap-1">
                  <Camera className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                  Optional Photo (JPEG/PNG/WebP, max 2MB)
                </label>
                <input
                  id="report-image"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => setImageFile(e.target.files?.[0] || null)}
                  className="w-full text-slate-300"
                />
              </div>

              {statusMsg && (
                <div
                  role="status"
                  className={`p-3 rounded-xl border ${
                    statusMsg.type === 'ok'
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                      : 'bg-red-500/15 border-red-400/40 text-red-200'
                  }`}
                >
                  {statusMsg.text}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-semibold disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Submit Citizen Report'}
              </button>
            </form>
          )}
        </section>

        {/* Community Feed */}
        <section className="lg:col-span-7 space-y-4">
          <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-200 flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{disclaimer || 'Community reports are unverified citizen observations, not official AQI.'}</span>
          </div>

          {modFeedback && (
            <div
              role="status"
              className="p-3 rounded-xl bg-cyan-500/15 border border-cyan-400/40 text-xs text-cyan-100"
            >
              {modFeedback}
            </div>
          )}

          {reports.length === 0 ? (
            <div className="glass-card rounded-2xl p-8 text-center text-sm text-slate-400">
              No citizen observations submitted yet. Sign in to file the first community observation!
            </div>
          ) : (
            <div className="space-y-3">
              {reports.map((r) => (
                <article key={r.id} className="glass-card rounded-2xl p-4 space-y-2 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm text-white inline-flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
                      {r.locationLabel} ({r.cityId.toUpperCase()})
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full border font-semibold uppercase text-[10px] ${
                        r.verificationStatus === 'acknowledged'
                          ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                          : r.verificationStatus === 'under_review'
                            ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                            : 'bg-amber-500/20 border-amber-400/40 text-amber-200'
                      }`}
                    >
                      {r.verificationStatus}
                    </span>
                  </div>
                  <p className="text-slate-200">{r.description}</p>
                  {r.moderatorNote && (
                    <p className="text-[11px] text-cyan-300">Moderator note: {r.moderatorNote}</p>
                  )}
                  {r.imageUrl && (
                    <img
                      src={r.imageUrl}
                      alt={`Citizen observation at ${r.locationLabel}`}
                      className="max-h-44 rounded-xl border border-slate-800 object-cover"
                    />
                  )}
                  <div className="text-[11px] text-slate-400 flex flex-wrap justify-between pt-1">
                    <span>Category: {r.category.replace('_', ' ')}</span>
                    <span>Observed: {r.observedAt} • Reported by {r.reporterName}</span>
                  </div>

                  {canModerate && (
                    <div className="pt-2 mt-2 border-t border-slate-800 space-y-2" data-testid={`mod-controls-${r.id}`}>
                      <input
                        type="text"
                        aria-label={`Moderator note for ${r.locationLabel}`}
                        value={modNoteById[r.id] || ''}
                        onChange={(e) => setModNoteById((prev) => ({ ...prev, [r.id]: e.target.value }))}
                        placeholder="Optional moderator note..."
                        className="w-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100"
                      />
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleModerate(r.id, 'under_review')}
                          className="px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-semibold"
                        >
                          Mark Under Review
                        </button>
                        <button
                          type="button"
                          onClick={() => handleModerate(r.id, 'acknowledged')}
                          className="px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-semibold"
                        >
                          Acknowledge
                        </button>
                        <button
                          type="button"
                          onClick={() => handleModerate(r.id, 'rejected')}
                          className="px-2.5 py-1 rounded-lg bg-rose-500/20 border border-rose-400/40 text-rose-200 font-semibold"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          )}

          <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 text-[11px] text-slate-400 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
            Protected by server-side validation, rate limiting, HTML sanitization, and magic-byte image verification.
          </div>
        </section>
      </div>
    </div>
  );
};
