import React, { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Activity,
  BarChart3,
  Bot,
  Compass,
  Eye,
  GitCompare,
  Globe,
  GraduationCap,
  HeartPulse,
  Info,
  Map,
  Megaphone,
  Menu,
  SearchCode,
  Settings,
  Sparkles,
  TrendingUp,
  Wind,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { getCategoryMeta } from '../utils/cpcb';

const NAV_ITEMS = [
  { to: '/', label: 'Home', icon: Sparkles },
  { to: '/dashboard', label: 'Live AQI', icon: Activity },
  { to: '/globe', label: '3D Globe', icon: Globe },
  { to: '/map', label: 'India Map', icon: Map },
  { to: '/maharashtra', label: 'Maharashtra', icon: Compass },
  { to: '/predict', label: 'Prediction', icon: TrendingUp },
  { to: '/detective', label: 'Detective', icon: SearchCode },
  { to: '/health', label: 'Health', icon: HeartPulse },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/compare', label: 'Compare', icon: GitCompare },
  { to: '/assistant', label: 'AERO AI', icon: Bot },
  { to: '/community', label: 'Citizen Air', icon: Megaphone },
  { to: '/education', label: 'Learn', icon: GraduationCap },
  { to: '/about', label: 'About', icon: Info },
  { to: '/profile', label: 'Settings', icon: Settings },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { activeCityData, reducedMotion, setReducedMotion, user } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const aqi = activeCityData?.cpcbAqi.aqi ?? null;
  const catMeta = getCategoryMeta(activeCityData?.cpcbAqi.category);

  return (
    <div className="min-h-screen flex flex-col bg-[#050814] aurora-bg text-slate-100">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:px-4 focus:py-2 focus:bg-cyan-500 focus:text-slate-950 focus:rounded-lg focus:font-semibold"
      >
        Skip to main content
      </a>

      <header className="sticky top-0 z-40 border-b border-cyan-500/15 bg-[#050814]/85 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-3">
          <Link to="/" className="flex items-center gap-2.5 group shrink-0">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-cyan-500 flex items-center justify-center shadow-neon">
              <Wind className="w-5 h-5 text-slate-950" aria-hidden="true" />
            </div>
            <div>
              <span className="font-display font-bold tracking-tight text-base sm:text-lg text-white">
                AIR AWARE <span className="text-cyan-400">3D</span>
              </span>
              <span className="hidden sm:block text-[10px] text-slate-400 -mt-1">
                Environmental Intelligence
              </span>
            </div>
          </Link>

          <div className="flex items-center gap-2 sm:gap-3">
            {activeCityData && (
              <Link
                to="/dashboard"
                className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-900/90 border border-slate-700/80 hover:border-cyan-400/50 text-xs transition-colors"
                aria-label={`Selected city ${activeCityData.city.name}, AQI ${aqi ?? 'Unavailable'}`}
              >
                <span className="font-medium text-slate-200">{activeCityData.city.name}</span>
                <span className={`px-2 py-0.5 rounded-full font-semibold border ${catMeta.badgeBg}`}>
                  {aqi !== null ? `AQI ${aqi} • ${catMeta.shortLabel}` : 'UNAVAILABLE'}
                </span>
              </Link>
            )}

            <button
              type="button"
              onClick={() => setReducedMotion(!reducedMotion)}
              aria-pressed={reducedMotion}
              title="Toggle Reduced Motion"
              className="px-2.5 py-1.5 rounded-lg bg-slate-900/80 border border-slate-700 text-xs text-slate-300 hover:border-cyan-400 inline-flex items-center gap-1"
            >
              <Eye className="w-3.5 h-3.5 text-cyan-400" aria-hidden="true" />
              <span className="hidden md:inline">{reducedMotion ? 'Motion: Off' : 'Motion: On'}</span>
            </button>

            <Link
              to="/profile"
              className="hidden sm:inline-flex px-3 py-1.5 rounded-lg bg-cyan-500/15 border border-cyan-500/35 text-xs font-medium text-cyan-200 hover:bg-cyan-500/25"
            >
              {user ? user.fullName.split(' ')[0] : 'Sign In'}
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((o) => !o)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileOpen}
              className="lg:hidden p-2 rounded-lg bg-slate-900 border border-slate-700 text-slate-200"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Desktop horizontal nav bar */}
        <nav aria-label="Primary navigation" className="hidden lg:block border-t border-slate-800/70">
          <div className="max-w-7xl mx-auto px-4 py-1.5 flex items-center gap-1 overflow-x-auto">
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                className={({ isActive }) =>
                  `px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                    isActive
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800/60 border border-transparent'
                  }`
                }
              >
                <Icon className="w-3.5 h-3.5" aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </div>
        </nav>

        {/* Mobile navigation drawer */}
        {mobileOpen && (
          <nav
            aria-label="Mobile navigation"
            className="lg:hidden border-t border-slate-800 bg-slate-950/95 px-4 py-3 grid grid-cols-2 sm:grid-cols-3 gap-2"
          >
            {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
              <NavLink
                key={to}
                to={to}
                end={to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `px-3 py-2 rounded-xl text-xs font-medium inline-flex items-center gap-2 ${
                    isActive
                      ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                      : 'bg-slate-900/80 text-slate-300 border border-slate-800'
                  }`
                }
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                {label}
              </NavLink>
            ))}
          </nav>
        )}
      </header>

      <main id="main-content" className="flex-1 max-w-7xl w-full mx-auto px-4 py-6">
        {children}
      </main>

      <footer className="border-t border-slate-800/80 bg-[#040711] py-6 px-4 text-xs text-slate-400">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <p className="font-semibold text-slate-200">
              AIR AWARE 3D — "Know Your Air. Predict Pollution. Protect Every Breath."
            </p>
            <p className="mt-1">
              Indian CPCB NAQI methodology • Open-Meteo CAMS Air Quality & Weather attribution • Not a medical diagnosis tool.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/about" className="hover:text-cyan-300">Methodology</Link>
            <Link to="/health" className="hover:text-cyan-300">Public Health</Link>
            <Link to="/community" className="hover:text-cyan-300">Citizen Reporting</Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
