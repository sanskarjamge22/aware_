import { env } from '../config/env.js';
import { CityMetadata, INDIAN_CITIES, getCityById } from '../data/cities.js';
import {
  AqiCategory,
  CpcbAqiResult,
  computeCpcbAqi,
  haversineDistanceKm,
} from '../utils/cpcbAqi.js';

export interface PollutantSnapshot {
  pm25: number | null; // ug/m3
  pm10: number | null; // ug/m3
  no2: number | null;  // ug/m3
  so2: number | null;  // ug/m3
  coMgM3: number | null; // mg/m3
  o3: number | null;   // ug/m3
  dust: number | null; // ug/m3
}

export interface WeatherSnapshot {
  temperatureC: number | null;
  humidityPct: number | null;
  windSpeedKmh: number | null;
  windDirectionDeg: number | null;
  pressureHpa: number | null;
  precipitationMm: number | null;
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
  pollutants: PollutantSnapshot;
  weather: WeatherSnapshot;
  history24h: HourlyPoint[];
  history7d: HourlyPoint[];
  forecast72h: HourlyPoint[];
  cpcbLiveStationReading?: {
    stationName: string;
    aqi: number;
    observedAt: string;
    provider: string;
  } | null;
}

interface CacheEntry {
  data: CityAirQualityData;
  expiresAt: number;
}

const CACHE_TTL_MS = 10 * 60 * 1000; // 10 minutes
const cityCache = new Map<string, CacheEntry>();

function safeNum(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) {
    return Math.round(val * 100) / 100;
  }
  return null;
}

function buildHourlySeries(aqJson: any, weatherJson: any): {
  currentIdx: number;
  points: HourlyPoint[];
} {
  const aqHourly = aqJson?.hourly || {};
  const wHourly = weatherJson?.hourly || {};
  const times: string[] = Array.isArray(aqHourly.time) ? aqHourly.time : [];

  const nowMs = Date.now();
  let currentIdx = times.length > 0 ? times.length - 1 : 0;
  let minDiff = Infinity;

  for (let i = 0; i < times.length; i++) {
    const tMs = Date.parse(times[i] + ':00+05:30') || Date.parse(times[i]);
    if (!Number.isNaN(tMs)) {
      const diff = Math.abs(nowMs - tMs);
      if (tMs <= nowMs + 30 * 60 * 1000 && diff < minDiff) {
        minDiff = diff;
        currentIdx = i;
      }
    }
  }

  const points: HourlyPoint[] = times.map((time: string, i: number) => {
    const pm25 = safeNum(aqHourly.pm2_5?.[i]);
    const pm10 = safeNum(aqHourly.pm10?.[i]);
    const no2 = safeNum(aqHourly.nitrogen_dioxide?.[i]);
    const so2 = safeNum(aqHourly.sulphur_dioxide?.[i]);
    const coUg = safeNum(aqHourly.carbon_monoxide?.[i]);
    const coMgM3 = coUg !== null ? Math.round((coUg / 1000) * 1000) / 1000 : null;
    const o3 = safeNum(aqHourly.ozone?.[i]);

    const cpcb = computeCpcbAqi({ pm25, pm10, no2, so2, coMgM3, o3 });

    return {
      time,
      aqi: cpcb.aqi,
      category: cpcb.category,
      pm25,
      pm10,
      no2,
      so2,
      coMgM3,
      o3,
      temperatureC: safeNum(wHourly.temperature_2m?.[i]),
      humidityPct: safeNum(wHourly.relative_humidity_2m?.[i]),
      windSpeedKmh: safeNum(wHourly.wind_speed_10m?.[i]),
      windDirectionDeg: safeNum(wHourly.wind_direction_10m?.[i]),
      pressureHpa: safeNum(wHourly.surface_pressure?.[i]),
      precipitationMm: safeNum(wHourly.precipitation?.[i]),
      isForecast: i > currentIdx,
    };
  });

  return { currentIdx, points };
}

async function fetchWithTimeout(url: string, timeoutMs = 8500): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function tryFetchCpcbDataGov(cityName: string): Promise<{
  stationName: string;
  aqi: number;
  observedAt: string;
  provider: string;
} | null> {
  if (!env.dataGovInApiKey) return null;
  try {
    const url =
      `https://api.data.gov.in/resource/3b01bcb8-0b14-4abf-b6f2-c1bfd384ba69` +
      `?api-key=${encodeURIComponent(env.dataGovInApiKey)}&format=json&limit=5&filters[city]=${encodeURIComponent(cityName)}`;
    const res = await fetchWithTimeout(url, 6000);
    if (!res.ok) return null;
    const json: any = await res.json();
    const records = Array.isArray(json?.records) ? json.records : [];
    if (records.length === 0) return null;
    const first = records[0];
    const parsedVal = Number(first.pollutant_avg || first.aqi);
    if (!Number.isFinite(parsedVal)) return null;
    return {
      stationName: String(first.station || `${cityName} CPCB Station`),
      aqi: Math.round(parsedVal),
      observedAt: String(first.last_update || new Date().toISOString()),
      provider: 'CPCB via data.gov.in',
    };
  } catch {
    return null;
  }
}

export async function getCityAirQuality(
  cityId: string,
  userLat?: number,
  userLon?: number,
  forceRefresh = false,
): Promise<CityAirQualityData | null> {
  const city = getCityById(cityId);
  if (!city) return null;

  const cached = cityCache.get(city.id);
  if (!forceRefresh && cached && cached.expiresAt > Date.now()) {
    return withStationDistance(cached.data, userLat, userLon);
  }

  const aqUrl =
    `https://air-quality-api.open-meteo.com/v1/air-quality` +
    `?latitude=${city.latitude}&longitude=${city.longitude}` +
    `&hourly=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,dust` +
    `&current=pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone,dust` +
    `&timezone=Asia%2FKolkata&past_days=7&forecast_days=4`;

  const weatherUrl =
    `https://api.open-meteo.com/v1/forecast` +
    `?latitude=${city.latitude}&longitude=${city.longitude}` +
    `&hourly=temperature_2m,relative_humidity_2m,precipitation,surface_pressure,wind_speed_10m,wind_direction_10m` +
    `&current=temperature_2m,relative_humidity_2m,precipitation,surface_pressure,wind_speed_10m,wind_direction_10m` +
    `&timezone=Asia%2FKolkata&past_days=7&forecast_days=4`;

  try {
    const [aqRes, wRes, cpcbStation] = await Promise.all([
      fetchWithTimeout(aqUrl),
      fetchWithTimeout(weatherUrl),
      tryFetchCpcbDataGov(city.name),
    ]);

    if (!aqRes.ok || !wRes.ok) {
      throw new Error(`Upstream API returned HTTP ${aqRes.status}/${wRes.status}`);
    }

    const [aqJson, wJson]: [any, any] = await Promise.all([aqRes.json(), wRes.json()]);

    const curAq = aqJson?.current || {};
    const curW = wJson?.current || {};

    const { currentIdx, points } = buildHourlySeries(aqJson, wJson);
    const currentPoint = points[currentIdx];

    const pm25 = safeNum(curAq.pm2_5) ?? currentPoint?.pm25 ?? null;
    const pm10 = safeNum(curAq.pm10) ?? currentPoint?.pm10 ?? null;
    const no2 = safeNum(curAq.nitrogen_dioxide) ?? currentPoint?.no2 ?? null;
    const so2 = safeNum(curAq.sulphur_dioxide) ?? currentPoint?.so2 ?? null;
    const coUg = safeNum(curAq.carbon_monoxide);
    const coMgM3 =
      coUg !== null ? Math.round((coUg / 1000) * 1000) / 1000 : currentPoint?.coMgM3 ?? null;
    const o3 = safeNum(curAq.ozone) ?? currentPoint?.o3 ?? null;
    const dust = safeNum(curAq.dust);

    const cpcbAqi = computeCpcbAqi({ pm25, pm10, no2, so2, coMgM3, o3 });

    const primaryStation = city.stations[0];
    const refLat = userLat ?? city.latitude;
    const refLon = userLon ?? city.longitude;
    const distanceKm = haversineDistanceKm(
      refLat,
      refLon,
      primaryStation.latitude,
      primaryStation.longitude,
    );

    const history7d = points.slice(0, currentIdx + 1);
    const history24h = history7d.slice(-24);
    const forecast72h = points.slice(currentIdx + 1, currentIdx + 73);

    const observedAt =
      typeof curAq.time === 'string'
        ? curAq.time
        : currentPoint?.time || new Date().toISOString();

    const data: CityAirQualityData = {
      city,
      status: 'ok',
      statusMessage: city.hasDirectStation
        ? 'Live atmospheric & air-quality data retrieved via Open-Meteo CAMS/Weather APIs and mapped to Indian CPCB AQI methodology.'
        : 'Town without dedicated CAAQMS sensor: showing Open-Meteo atmospheric grid observation for exact coordinates alongside nearest monitoring station distance.',
      dataKind: cpcbStation ? 'live_station' : 'atmospheric_model',
      dataProvider: cpcbStation
        ? 'CPCB (data.gov.in) + Open-Meteo Air Quality & Weather'
        : 'Open-Meteo CAMS Air Quality & Weather API (Indian CPCB AQI Scale)',
      attribution: 'Air quality & weather data via Open-Meteo.com (CAMS Copernicus); CPCB station metadata.',
      observedAt,
      fetchedAt: new Date().toISOString(),
      isStale: false,
      station: {
        name: cpcbStation?.stationName || primaryStation.stationName,
        operator: primaryStation.operator,
        stationType: primaryStation.stationType,
        distanceKm,
        isDirectLocalStation: primaryStation.isDirectLocalStation,
        note: city.nearestStationNote || null,
      },
      cpcbAqi,
      pollutants: { pm25, pm10, no2, so2, coMgM3, o3, dust },
      weather: {
        temperatureC: safeNum(curW.temperature_2m) ?? currentPoint?.temperatureC ?? null,
        humidityPct: safeNum(curW.relative_humidity_2m) ?? currentPoint?.humidityPct ?? null,
        windSpeedKmh: safeNum(curW.wind_speed_10m) ?? currentPoint?.windSpeedKmh ?? null,
        windDirectionDeg: safeNum(curW.wind_direction_10m) ?? currentPoint?.windDirectionDeg ?? null,
        pressureHpa: safeNum(curW.surface_pressure) ?? currentPoint?.pressureHpa ?? null,
        precipitationMm: safeNum(curW.precipitation) ?? currentPoint?.precipitationMm ?? null,
      },
      history24h,
      history7d,
      forecast72h,
      cpcbLiveStationReading: cpcbStation,
    };

    cityCache.set(city.id, { data, expiresAt: Date.now() + CACHE_TTL_MS });
    return data;
  } catch (err) {
    // Graceful honest fallback to last successful cached observation if available
    if (cached) {
      const staleData: CityAirQualityData = {
        ...cached.data,
        status: 'stale',
        isStale: true,
        statusMessage: `Live upstream request failed (${err instanceof Error ? err.message : 'network error'}). Showing last successful observation from ${cached.data.observedAt}.`,
      };
      return withStationDistance(staleData, userLat, userLon);
    }

    // Never fabricate live readings when upstream is unreachable and no cache exists
    const primaryStation = city.stations[0];
    const refLat = userLat ?? city.latitude;
    const refLon = userLon ?? city.longitude;
    return {
      city,
      status: 'unavailable',
      statusMessage:
        'Live air quality data is currently temporarily unavailable from upstream APIs. No cached observation is available, and synthetic readings are never fabricated.',
      dataKind: 'unavailable',
      dataProvider: 'Unavailable (upstream connection error)',
      attribution: 'Open-Meteo Air Quality & Weather API',
      observedAt: new Date().toISOString(),
      fetchedAt: new Date().toISOString(),
      isStale: true,
      station: {
        name: primaryStation.stationName,
        operator: primaryStation.operator,
        stationType: primaryStation.stationType,
        distanceKm: haversineDistanceKm(refLat, refLon, primaryStation.latitude, primaryStation.longitude),
        isDirectLocalStation: primaryStation.isDirectLocalStation,
        note: city.nearestStationNote || null,
      },
      cpcbAqi: computeCpcbAqi({}),
      pollutants: { pm25: null, pm10: null, no2: null, so2: null, coMgM3: null, o3: null, dust: null },
      weather: { temperatureC: null, humidityPct: null, windSpeedKmh: null, windDirectionDeg: null, pressureHpa: null, precipitationMm: null },
      history24h: [],
      history7d: [],
      forecast72h: [],
      cpcbLiveStationReading: null,
    };
  }
}

function withStationDistance(
  data: CityAirQualityData,
  userLat?: number,
  userLon?: number,
): CityAirQualityData {
  if (userLat === undefined || userLon === undefined) return data;
  const station = data.city.stations[0];
  return {
    ...data,
    station: {
      ...data.station,
      distanceKm: haversineDistanceKm(userLat, userLon, station.latitude, station.longitude),
    },
  };
}

export async function getAllCitiesSnapshot(maharashtraOnly = false): Promise<CityAirQualityData[]> {
  const targets = maharashtraOnly
    ? INDIAN_CITIES.filter((c) => c.isMaharashtra)
    : INDIAN_CITIES;

  // Fetch in small batches of 5 to respect upstream rate limits
  const results: CityAirQualityData[] = [];
  const batchSize = 5;
  for (let i = 0; i < targets.length; i += batchSize) {
    const batch = targets.slice(i, i + batchSize);
    const settled = await Promise.all(batch.map((city) => getCityAirQuality(city.id)));
    for (const item of settled) {
      if (item) results.push(item);
    }
  }
  return results;
}
