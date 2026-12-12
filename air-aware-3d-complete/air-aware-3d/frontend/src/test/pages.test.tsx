import React from 'react';
import { describe, expect, it, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ErrorBoundary } from '../components/ErrorBoundary';
import { AeroCharacter3D } from '../components/AeroCharacter3D';
import { CitySearchBar } from '../components/CitySearchBar';
import { AppProvider } from '../context/AppContext';
import { HomePage } from '../pages/HomePage';
import { DashboardPage } from '../pages/DashboardPage';
import { GlobePage } from '../pages/GlobePage';
import { MapPage } from '../pages/MapPage';
import { MaharashtraPage } from '../pages/MaharashtraPage';
import { PredictPage } from '../pages/PredictPage';
import { DetectivePage } from '../pages/DetectivePage';
import { HealthPage } from '../pages/HealthPage';
import { AnalyticsPage } from '../pages/AnalyticsPage';
import { ComparePage } from '../pages/ComparePage';
import { AssistantPage } from '../pages/AssistantPage';
import { CommunityPage } from '../pages/CommunityPage';
import { EducationPage } from '../pages/EducationPage';
import { AboutPage } from '../pages/AboutPage';
import { ProfilePage } from '../pages/ProfilePage';

// Mock heavy WebGL/Leaflet/Recharts canvas APIs in jsdom cleanly
vi.mock('recharts', async () => {
  const actual = await vi.importActual<any>('recharts');
  return {
    ...actual,
    ResponsiveContainer: ({ children }: { children: React.ReactNode }) => (
      <div style={{ width: 600, height: 300 }}>{children}</div>
    ),
  };
});

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: any) => <div data-testid="leaflet-map">{children}</div>,
  TileLayer: () => null,
  CircleMarker: ({ children }: any) => <div>{children}</div>,
  Popup: ({ children }: any) => <div>{children}</div>,
  useMap: () => ({ setView: vi.fn() }),
}));

const MOCK_CITIES = [
  {
    id: 'pune',
    name: 'Pune',
    state: 'Maharashtra',
    latitude: 18.5204,
    longitude: 73.8567,
    isMaharashtra: true,
    populationTier: 'metro',
    hasDirectStation: true,
    regionalContext: 'Deccan plateau city',
    stations: [
      {
        id: 'pun-shivajinagar',
        cityId: 'pune',
        stationName: 'Shivajinagar - IITM / MPCB',
        operator: 'IITM / MPCB',
        latitude: 18.5314,
        longitude: 73.8446,
        stationType: 'SAFAR',
        isDirectLocalStation: true,
      },
    ],
  },
  {
    id: 'lonavala',
    name: 'Lonavala',
    state: 'Maharashtra',
    latitude: 18.7557,
    longitude: 73.4091,
    isMaharashtra: true,
    populationTier: 'town',
    hasDirectStation: false,
    nearestStationNote: 'No dedicated CAAQMS inside town.',
    regionalContext: 'Sahyadri hill corridor',
    stations: [
      {
        id: 'pun-bhumkar',
        cityId: 'lonavala',
        stationName: 'Bhumkar Chowk (Nearest)',
        operator: 'MPCB',
        latitude: 18.6108,
        longitude: 73.7431,
        stationType: 'MPCB',
        isDirectLocalStation: false,
      },
    ],
  },
];

const MOCK_HOURLY = Array.from({ length: 24 }, (_, i) => ({
  time: `2026-12-12T${String(i).padStart(2, '0')}:00`,
  aqi: 145 + i,
  category: 'Moderate',
  pm25: 72,
  pm10: 120,
  no2: 34,
  so2: 14,
  coMgM3: 0.9,
  o3: 42,
  temperatureC: 25,
  humidityPct: 60,
  windSpeedKmh: 7.5,
  windDirectionDeg: 220,
  pressureHpa: 1012,
  precipitationMm: 0,
  isForecast: false,
}));

const MOCK_AQ = {
  city: MOCK_CITIES[0],
  status: 'ok',
  statusMessage: 'Live data retrieved.',
  dataKind: 'atmospheric_model',
  dataProvider: 'Open-Meteo CAMS',
  attribution: 'Open-Meteo',
  observedAt: '2026-12-12T14:30',
  fetchedAt: '2026-12-12T14:31:00Z',
  isStale: false,
  station: {
    name: 'Shivajinagar - IITM / MPCB',
    operator: 'IITM / MPCB',
    stationType: 'SAFAR',
    distanceKm: 1.8,
    isDirectLocalStation: true,
    note: null,
  },
  cpcbAqi: {
    aqi: 165,
    category: 'Moderate',
    colorHex: '#f59e0b',
    healthImpact: 'May cause breathing discomfort to sensitive groups.',
    prominentPollutant: 'PM2.5',
    subIndices: { 'PM2.5': 165, PM10: 113, NO2: 43, SO2: 18, CO: 45, O3: 42 },
    availablePollutantCount: 6,
    hasParticulateMatter: true,
    isOfficialCpcbValid: true,
    validationNote: 'Computed via official CPCB maximum sub-index rule.',
  },
  pollutants: { pm25: 79, pm10: 120, no2: 34, so2: 14, coMgM3: 0.9, o3: 42, dust: 14 },
  weather: {
    temperatureC: 25,
    humidityPct: 60,
    windSpeedKmh: 7.5,
    windDirectionDeg: 220,
    pressureHpa: 1012,
    precipitationMm: 0,
  },
  history24h: MOCK_HOURLY,
  history7d: MOCK_HOURLY,
  forecast72h: MOCK_HOURLY.map((h) => ({ ...h, isForecast: true })),
};

const renderWithProviders = (ui: React.ReactElement) =>
  render(
    <AppProvider>
      <MemoryRouter>{ui}</MemoryRouter>
    </AppProvider>,
  );

describe('100% Frontend Components & All 15 Pages Render Tests', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input: any) => {
      const url = String(input);
      if (url.includes('/api/cities')) {
        return new Response(JSON.stringify({ count: 2, cities: MOCK_CITIES }), { status: 200 });
      }
      if (url.includes('/api/air-quality/snapshot/all')) {
        return new Response(
          JSON.stringify({ count: 2, fetchedAt: '2026-12-12T14:30', cities: [MOCK_AQ, { ...MOCK_AQ, city: MOCK_CITIES[1], station: { ...MOCK_AQ.station, isDirectLocalStation: false, note: 'Nearest station' } }] }),
          { status: 200 },
        );
      }
      if (url.includes('/api/air-quality/')) {
        return new Response(JSON.stringify(MOCK_AQ), { status: 200 });
      }
      if (url.includes('/api/predict/')) {
        return new Response(
          JSON.stringify({
            cityId: 'pune',
            cityName: 'Pune',
            forecastMethod: 'ml_trained',
            modelSummary: {
              selectedAlgorithm: 'RidgeTimeSeries',
              reason: 'Lowest RMSE on chronological split',
              validationMetrics: { algorithm: 'RidgeTimeSeries', mae: 21.4, rmse: 28.2, r2: 0.62, testSamples: 40 },
              candidateComparison: [{ algorithm: 'RidgeTimeSeries', mae: 21.4, rmse: 28.2, r2: 0.62, testSamples: 40 }],
            },
            currentAqi: 165,
            currentCategory: 'Moderate',
            observedAt: '2026-12-12T14:30',
            generatedAt: '2026-12-12T14:31Z',
            dataSource: 'Open-Meteo',
            horizonForecasts: [
              { horizonHours: 6, targetTime: '2026-12-12T20:00', predictedAqi: 170, predictedCategory: 'Moderate', uncertaintyLow: 145, uncertaintyHigh: 195, pm25: 80, pm10: 122 },
            ],
            hourlySeries: MOCK_HOURLY,
          }),
          { status: 200 },
        );
      }
      if (url.includes('/api/detective/')) {
        return new Response(
          JSON.stringify({
            cityId: 'pune',
            cityName: 'Pune',
            observedAt: '2026-12-12T14:30',
            currentAqi: 165,
            aqiCategory: 'Moderate',
            prominentPollutant: 'PM2.5',
            diagnosticMetrics: { pm25ToPm10Ratio: 0.66, fineFractionLabel: 'High fine fraction', dispersionCondition: 'poor_trapping' },
            possibleContributors: [
              {
                id: 'veh',
                name: 'Urban Vehicular Exhaust',
                category: 'vehicle_emissions',
                confidenceLevel: 'moderate',
                evidenceType: 'observational_pattern',
                attributionScope: 'Possible contributor',
                whyItMatters: 'Vehicles emit NOx and soot.',
                supportingEvidence: ['NO2: 34 ug/m3'],
                dataSources: ['Open-Meteo'],
              },
            ],
            methodologyDistinction: {
              measuredPollutant: 'Direct PM/gas',
              possibleContributor: 'Inferred pattern',
              modelEstimatedSource: 'CAMS grid',
              scientificallyVerifiedAttribution: 'Lab speciation required',
            },
            disclaimer: 'Never fabricated.',
          }),
          { status: 200 },
        );
      }
      if (url.includes('/api/reports')) {
        return new Response(JSON.stringify({ count: 0, disclaimer: 'Unverified citizen observations.', reports: [] }), { status: 200 });
      }
      if (url.includes('/api/health')) {
        return new Response(JSON.stringify({ status: 'ok', databaseMode: 'local_json_store', mlServiceStatus: 'healthy', cityCount: 21 }), { status: 200 });
      }
      return new Response(JSON.stringify({}), { status: 200 });
    });
  });

  it('renders ErrorBoundary recovery UI when a child throws', () => {
    const Boom = () => {
      throw new Error('Simulated render crash');
    };
    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Simulated render crash');
    errSpy.mockRestore();
  });

  it('renders AeroCharacter3D and CitySearchBar cleanly', async () => {
    renderWithProviders(
      <>
        <AeroCharacter3D mode="detective" tip="Checking Pune particles" />
        <CitySearchBar />
      </>,
    );
    expect(screen.getByText(/Pollution Detective/i)).toBeInTheDocument();
    expect(screen.getByRole('combobox')).toBeInTheDocument();
  });

  it('renders all 15 application pages without errors', async () => {
    const pages: Array<[React.ReactElement, RegExp]> = [
      [<HomePage />, /AIR AWARE/i],
      [<DashboardPage />, /Live Air Quality Dashboard/i],
      [<GlobePage />, /Interactive 3D Pollution Globe/i],
      [<MapPage />, /India & Maharashtra Live Pollution Map/i],
      [<MaharashtraPage />, /Maharashtra City Explorer/i],
      [<PredictPage />, /Air Quality Prediction Engine/i],
      [<DetectivePage />, /POLLUTION DETECTIVE/i],
      [<HealthPage />, /BREATHE SAFE/i],
      [<AnalyticsPage />, /Air Quality Analytics/i],
      [<ComparePage />, /Indian City Air Quality Comparison/i],
      [<AssistantPage />, /AERO AI/i],
      [<CommunityPage />, /YOUR CITY, YOUR AIR/i],
      [<EducationPage />, /Environmental Education Center/i],
      [<AboutPage />, /About AIR AWARE 3D/i],
      [<ProfilePage />, /User Profile & Settings/i],
    ];

    for (const [element, headingRegex] of pages) {
      const { unmount } = renderWithProviders(element);
      await waitFor(() => {
        expect(screen.getByRole('heading', { level: 1, name: headingRegex })).toBeInTheDocument();
      });
      unmount();
    }
  });
});
