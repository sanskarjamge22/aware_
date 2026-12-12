export type AqiCategory =
  | 'Good'
  | 'Satisfactory'
  | 'Moderate'
  | 'Poor'
  | 'Very Poor'
  | 'Severe';

export type PollutantCode = 'PM2.5' | 'PM10' | 'NO2' | 'SO2' | 'CO' | 'O3' | 'NH3';

export interface MonitoringStationRef {
  id: string;
  cityId: string;
  stationName: string;
  operator: string;
  latitude: number;
  longitude: number;
  stationType: 'CAAQMS' | 'SAFAR' | 'MPCB' | 'MODEL_GRID';
  isDirectLocalStation: boolean;
}

export interface CityMetadata {
  id: string;
  name: string;
  state: string;
  latitude: number;
  longitude: number;
  isMaharashtra: boolean;
  populationTier: 'metro' | 'tier2' | 'town';
  hasDirectStation: boolean;
  nearestStationNote?: string;
  regionalContext: string;
  stations: MonitoringStationRef[];
}

export interface CpcbAqiResult {
  aqi: number | null;
  category: AqiCategory | null;
  colorHex: string;
  healthImpact: string;
  prominentPollutant: PollutantCode | null;
  subIndices: Partial<Record<PollutantCode, number>>;
  availablePollutantCount: number;
  hasParticulateMatter: boolean;
  isOfficialCpcbValid: boolean;
  validationNote: string;
}

export interface HourlyPoint {
  time: string;
  aqi: number | null;
  category: AqiCategory | null;
  pm25: number | null;
  pm10: number | null;
  no2: number | null;
  so2: number | null;
  coMgM3: number | null;
  o3: number | null;
  temperatureC: number | null;
  humidityPct: number | null;
  windSpeedKmh: number | null;
  windDirectionDeg: number | null;
  pressureHpa: number | null;
  precipitationMm: number | null;
  isForecast: boolean;
}

export interface CityAirQualityData {
  city: CityMetadata;
  status: 'ok' | 'stale' | 'unavailable';
  statusMessage: string;
  dataKind: 'live_station' | 'atmospheric_model' | 'unavailable';
  dataProvider: string;
  attribution: string;
  observedAt: string;
  fetchedAt: string;
  isStale: boolean;
  station: {
    name: string;
    operator: string;
    stationType: string;
    distanceKm: number;
    isDirectLocalStation: boolean;
    note: string | null;
  };
  cpcbAqi: CpcbAqiResult;
  pollutants: {
    pm25: number | null;
    pm10: number | null;
    no2: number | null;
    so2: number | null;
    coMgM3: number | null;
    o3: number | null;
    dust: number | null;
  };
  weather: {
    temperatureC: number | null;
    humidityPct: number | null;
    windSpeedKmh: number | null;
    windDirectionDeg: number | null;
    pressureHpa: number | null;
    precipitationMm: number | null;
  };
  history24h: HourlyPoint[];
  history7d: HourlyPoint[];
  forecast72h: HourlyPoint[];
}

export interface PredictionResponse {
  cityId: string;
  cityName: string;
  forecastMethod: 'ml_trained' | 'atmospheric_model';
  modelSummary: {
    selectedAlgorithm: string;
    reason: string;
    trainingRows?: number;
    validationRows?: number;
    validationMetrics: {
      algorithm: string;
      mae: number;
      rmse: number;
      r2: number;
      testSamples: number;
    } | null;
    candidateComparison?: Array<{
      algorithm: string;
      mae: number;
      rmse: number;
      r2: number;
      testSamples: number;
    }>;
  };
  currentAqi: number | null;
  currentCategory: AqiCategory | null;
  observedAt: string;
  generatedAt: string;
  dataSource: string;
  horizonForecasts: Array<{
    horizonHours: number;
    targetTime: string;
    predictedAqi: number;
    predictedCategory: AqiCategory;
    uncertaintyLow: number;
    uncertaintyHigh: number;
    pm25: number | null;
    pm10: number | null;
  }>;
  hourlySeries: Array<{
    time: string;
    horizonHours?: number;
    aqi: number | null;
    atmosphericAqi?: number;
    category: AqiCategory | null;
    uncertaintyLow?: number;
    uncertaintyHigh?: number;
    pm25: number | null;
    pm10: number | null;
    windSpeedKmh: number | null;
  }>;
}

export interface DetectiveReport {
  cityId: string;
  cityName: string;
  observedAt: string;
  currentAqi: number | null;
  aqiCategory: string | null;
  prominentPollutant: string | null;
  diagnosticMetrics: {
    pm25ToPm10Ratio: number | null;
    fineFractionLabel: string;
    dispersionCondition: 'poor_trapping' | 'moderate' | 'favorable_dispersion' | 'unknown';
  };
  possibleContributors: Array<{
    id: string;
    name: string;
    category: string;
    confidenceLevel: 'high' | 'moderate' | 'low';
    evidenceType: string;
    attributionScope: string;
    whyItMatters: string;
    supportingEvidence: string[];
    dataSources: string[];
  }>;
  methodologyDistinction: {
    measuredPollutant: string;
    possibleContributor: string;
    modelEstimatedSource: string;
    scientificallyVerifiedAttribution: string;
  };
  disclaimer: string;
}

export interface AssistantReply {
  answer: string;
  mode: 'llm_grounded' | 'deterministic_grounded';
  modelUsed: string;
  selectedCityId: string;
  selectedCityName: string;
  observedAt: string;
  sources: string[];
  disclaimer: string;
}

export interface PollutionReport {
  id: string;
  userId: string;
  reporterName: string;
  cityId: string;
  category:
    | 'visible_smoke'
    | 'construction_dust'
    | 'unusual_burning'
    | 'industrial_emissions'
    | 'road_dust'
    | 'other';
  description: string;
  locationLabel: string;
  latitude: number | null;
  longitude: number | null;
  observedAt: string;
  imageUrl: string | null;
  verificationStatus: 'unverified' | 'under_review' | 'acknowledged' | 'rejected';
  moderatorNote: string | null;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  role: 'citizen' | 'moderator' | 'admin';
}

export interface UserPreferences {
  userId: string;
  preferredCityId: string;
  aqiAlertThreshold: number;
  reducedMotion: boolean;
  lowPower3d: boolean;
  healthProfile: 'general' | 'children' | 'older_adults' | 'asthma' | 'respiratory_heart' | 'outdoor_worker';
  emailNotifications: boolean;
  updatedAt: string;
}
