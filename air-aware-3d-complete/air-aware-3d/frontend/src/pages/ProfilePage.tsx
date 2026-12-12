import React, { useEffect, useState } from 'react';
import { LogOut, Settings, Shield, ShieldAlert, UserCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { UserProfile } from '../types/airAware';

export const ProfilePage: React.FC = () => {
  const {
    cities,
    user,
    preferences,
    reducedMotion,
    setReducedMotion,
    lowPower3d,
    setLowPower3d,
    loginSession,
    logoutSession,
    setSelectedCityId,
  } = useApp();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [password, setPassword] = useState('');
  const [authMsg, setAuthMsg] = useState<string | null>(null);

  const [prefCity, setPrefCity] = useState(preferences?.preferredCityId || 'pune');
  const [threshold, setThreshold] = useState(preferences?.aqiAlertThreshold || 200);
  const [healthProfile, setHealthProfile] = useState(preferences?.healthProfile || 'general');
  const [prefSaved, setPrefSaved] = useState<string | null>(null);
  const [adminUsers, setAdminUsers] = useState<Array<UserProfile & { createdAt: string }>>([]);
  const [adminMsg, setAdminMsg] = useState<string | null>(null);

  useEffect(() => {
    if (preferences) {
      setPrefCity(preferences.preferredCityId || 'pune');
      setThreshold(preferences.aqiAlertThreshold || 200);
      setHealthProfile(preferences.healthProfile || 'general');
    }
  }, [preferences]);

  useEffect(() => {
    if (user?.role !== 'admin') {
      setAdminUsers([]);
      return;
    }
    api
      .getAdminUsers()
      .then((res) => setAdminUsers(res.users))
      .catch(() => {});
  }, [user]);

  const handleRoleChange = async (userId: string, role: UserProfile['role']) => {
    setAdminMsg(null);
    try {
      const res = await api.updateUserRole(userId, role);
      setAdminUsers((prev) => prev.map((u) => (u.id === userId ? { ...u, role: res.user.role } : u)));
      setAdminMsg(`Updated ${res.user.email} to role ${res.user.role}.`);
    } catch (err) {
      setAdminMsg(err instanceof Error ? err.message : 'Role update failed.');
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthMsg(null);
    try {
      if (mode === 'register') {
        const res = await api.register({ email, fullName, password });
        loginSession(res.token, res.user);
      } else {
        const res = await api.login({ email, password });
        loginSession(res.token, res.user);
      }
      setPassword('');
    } catch (err) {
      setAuthMsg(err instanceof Error ? err.message : 'Authentication failed.');
    }
  };

  const handleSavePreferences = async (e: React.FormEvent) => {
    e.preventDefault();
    setPrefSaved(null);
    setSelectedCityId(prefCity);
    if (!user) {
      setPrefSaved('Local accessibility & city preferences saved in browser.');
      return;
    }
    try {
      await api.updatePreferences({
        preferredCityId: prefCity,
        aqiAlertThreshold: Number(threshold),
        reducedMotion,
        lowPower3d,
        healthProfile: healthProfile as any,
      });
      setPrefSaved('Account preferences synced securely to backend database.');
    } catch (err) {
      setPrefSaved(err instanceof Error ? err.message : 'Failed to save preferences.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <div className="inline-flex items-center gap-1.5 text-xs font-mono text-cyan-300 uppercase">
          <Settings className="w-4 h-4" aria-hidden="true" />
          Account, Alerts & Accessibility Preferences
        </div>
        <h1 className="text-2xl sm:text-3xl font-display font-bold text-white mt-1">
          User Profile & Settings
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Account Card */}
        <section className="glass-card rounded-2xl p-5 space-y-4">
          <h2 className="text-lg font-display font-bold text-white flex items-center gap-2">
            <Shield className="w-4 h-4 text-emerald-400" aria-hidden="true" />
            Citizen Account Authentication
          </h2>

          {user ? (
            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-400/30 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-1.5 font-semibold text-emerald-200 text-sm">
                    <UserCheck className="w-4 h-4" aria-hidden="true" />
                    {user.fullName}
                  </div>
                  <div className="text-slate-300 mt-0.5">{user.email}</div>
                  <div className="text-[11px] text-slate-400 font-mono mt-0.5">Role: {user.role}</div>
                </div>
                <button
                  type="button"
                  onClick={logoutSession}
                  className="px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-200 hover:border-red-400 inline-flex items-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                  Sign Out
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleAuth} className="space-y-3 text-xs">
              <div className="inline-flex rounded-xl bg-slate-900 border border-slate-700 p-1">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className={`px-3 py-1 rounded-lg font-semibold ${
                    mode === 'login' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  Sign In
                </button>
                <button
                  type="button"
                  onClick={() => setMode('register')}
                  className={`px-3 py-1 rounded-lg font-semibold ${
                    mode === 'register' ? 'bg-cyan-500 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  Create Account
                </button>
              </div>

              {mode === 'register' && (
                <div>
                  <label htmlFor="auth-name" className="block text-slate-300 mb-1">
                    Full Name
                  </label>
                  <input
                    id="auth-name"
                    type="text"
                    required
                    minLength={2}
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-100"
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="block text-slate-300 mb-1">
                  Email Address
                </label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-100"
                />
              </div>

              <div>
                <label htmlFor="auth-password" className="block text-slate-300 mb-1">
                  Password (min 8 characters)
                </label>
                <input
                  id="auth-password"
                  type="password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-100"
                />
              </div>

              {authMsg && (
                <div role="alert" className="p-2.5 rounded-xl bg-red-500/15 border border-red-400/40 text-red-200">
                  {authMsg}
                </div>
              )}

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-semibold"
              >
                {mode === 'login' ? 'Sign In' : 'Create Citizen Account'}
              </button>
            </form>
          )}
        </section>

        {/* Accessibility & Alert Settings */}
        <section className="glass-card rounded-2xl p-5 space-y-4">
          <h2 className="text-lg font-display font-bold text-white">
            Accessibility, 3D Performance & Alert Settings
          </h2>

          <form onSubmit={handleSavePreferences} className="space-y-4 text-xs">
            <div>
              <label htmlFor="pref-city" className="block text-slate-300 mb-1">
                Default Monitored City
              </label>
              <select
                id="pref-city"
                value={prefCity}
                onChange={(e) => setPrefCity(e.target.value)}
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
              <label htmlFor="pref-threshold" className="block text-slate-300 mb-1">
                AQI Alert Threshold (CPCB Scale: {threshold})
              </label>
              <input
                id="pref-threshold"
                type="range"
                min={50}
                max={400}
                step={25}
                value={threshold}
                onChange={(e) => setThreshold(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div>
              <label htmlFor="pref-health" className="block text-slate-300 mb-1">
                Health Awareness Profile
              </label>
              <select
                id="pref-health"
                value={healthProfile}
                onChange={(e) => setHealthProfile(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-slate-100"
              >
                <option value="general">General Population</option>
                <option value="children">Children / Family</option>
                <option value="older_adults">Older Adults</option>
                <option value="asthma">Asthma Management</option>
                <option value="respiratory_heart">Respiratory / Heart Sensitivity</option>
                <option value="outdoor_worker">Outdoor Worker</option>
              </select>
            </div>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-900/80 border border-slate-800 cursor-pointer">
              <span>
                <strong className="block text-slate-100">Reduced Motion Mode</strong>
                <span className="text-slate-400">Minimizes CSS & 3D rotation animations (WCAG 2.2 AA).</span>
              </span>
              <input
                type="checkbox"
                checked={reducedMotion}
                onChange={(e) => setReducedMotion(e.target.checked)}
                className="w-4 h-4 accent-cyan-400"
              />
            </label>

            <label className="flex items-center justify-between p-3 rounded-xl bg-slate-900/80 border border-slate-800 cursor-pointer">
              <span>
                <strong className="block text-slate-100">Low-Power 3D Mode</strong>
                <span className="text-slate-400">Replaces WebGL 3D globe/AERO with fast accessible 2D/SVG fallbacks.</span>
              </span>
              <input
                type="checkbox"
                checked={lowPower3d}
                onChange={(e) => setLowPower3d(e.target.checked)}
                className="w-4 h-4 accent-cyan-400"
              />
            </label>

            {prefSaved && (
              <div role="status" className="p-2.5 rounded-xl bg-emerald-500/15 border border-emerald-400/40 text-emerald-200">
                {prefSaved}
              </div>
            )}

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-cyan-500 text-slate-950 font-semibold"
            >
              Save Preferences
            </button>
          </form>
        </section>
      </div>

      {user?.role === 'admin' && (
        <section className="glass-card rounded-2xl p-5 space-y-4 border-violet-400/35">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-lg font-display font-bold text-white flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-violet-400" aria-hidden="true" />
              Admin User & Role Management
            </h2>
            <span className="text-xs font-mono text-violet-300">{adminUsers.length} registered accounts</span>
          </div>

          {adminMsg && (
            <div role="status" className="p-2.5 rounded-xl bg-cyan-500/15 border border-cyan-400/40 text-xs text-cyan-100">
              {adminMsg}
            </div>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead className="text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">Role</th>
                  <th className="py-2">Update Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70">
                {adminUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 pr-4 text-slate-100 font-medium">{u.fullName}</td>
                    <td className="py-2.5 pr-4 text-slate-300 font-mono">{u.email}</td>
                    <td className="py-2.5 pr-4 font-mono text-cyan-300">{u.role}</td>
                    <td className="py-2.5">
                      <select
                        aria-label={`Role for ${u.email}`}
                        value={u.role}
                        disabled={u.id === user.id}
                        onChange={(e) => handleRoleChange(u.id, e.target.value as UserProfile['role'])}
                        className="px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 disabled:opacity-50"
                      >
                        <option value="citizen">citizen</option>
                        <option value="moderator">moderator</option>
                        <option value="admin">admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
