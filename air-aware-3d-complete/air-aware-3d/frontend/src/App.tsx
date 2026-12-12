import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { Layout } from './components/Layout';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomePage } from './pages/HomePage';

// Lazy-load heavier visualization/chart/map pages for faster Core Web Vitals
const DashboardPage = lazy(() => import('./pages/DashboardPage').then((m) => ({ default: m.DashboardPage })));
const GlobePage = lazy(() => import('./pages/GlobePage').then((m) => ({ default: m.GlobePage })));
const MapPage = lazy(() => import('./pages/MapPage').then((m) => ({ default: m.MapPage })));
const MaharashtraPage = lazy(() => import('./pages/MaharashtraPage').then((m) => ({ default: m.MaharashtraPage })));
const PredictPage = lazy(() => import('./pages/PredictPage').then((m) => ({ default: m.PredictPage })));
const DetectivePage = lazy(() => import('./pages/DetectivePage').then((m) => ({ default: m.DetectivePage })));
const HealthPage = lazy(() => import('./pages/HealthPage').then((m) => ({ default: m.HealthPage })));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage').then((m) => ({ default: m.AnalyticsPage })));
const ComparePage = lazy(() => import('./pages/ComparePage').then((m) => ({ default: m.ComparePage })));
const AssistantPage = lazy(() => import('./pages/AssistantPage').then((m) => ({ default: m.AssistantPage })));
const CommunityPage = lazy(() => import('./pages/CommunityPage').then((m) => ({ default: m.CommunityPage })));
const EducationPage = lazy(() => import('./pages/EducationPage').then((m) => ({ default: m.EducationPage })));
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const ProfilePage = lazy(() => import('./pages/ProfilePage').then((m) => ({ default: m.ProfilePage })));

const RouteFallback: React.FC = () => (
  <div className="glass-card rounded-2xl p-8 text-center text-sm text-cyan-300 font-mono">
    Loading AirAware 3D module...
  </div>
);

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <Layout>
          <ErrorBoundary>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/globe" element={<GlobePage />} />
                <Route path="/map" element={<MapPage />} />
                <Route path="/maharashtra" element={<MaharashtraPage />} />
                <Route path="/predict" element={<PredictPage />} />
                <Route path="/detective" element={<DetectivePage />} />
                <Route path="/health" element={<HealthPage />} />
                <Route path="/analytics" element={<AnalyticsPage />} />
                <Route path="/compare" element={<ComparePage />} />
                <Route path="/assistant" element={<AssistantPage />} />
                <Route path="/community" element={<CommunityPage />} />
                <Route path="/education" element={<EducationPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/profile" element={<ProfilePage />} />
              </Routes>
            </Suspense>
          </ErrorBoundary>
        </Layout>
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
