export type AqiCategory =
  | 'Good'
  | 'Satisfactory'
  | 'Moderate'
  | 'Poor'
  | 'Very Poor'
  | 'Severe';

export type PollutantCode = 'PM2.5' | 'PM10' | 'NO2' | 'SO2' | 'CO' | 'O3' | 'NH3';

export interface Breakpoint {
  bpLo: number;
  bpHi: number;
  iLo: number;
  iHi: number;
}

/**
 * Official Indian CPCB National Air Quality Index (NAQI) breakpoints.
 * Units:
 * - PM2.5, PM10, NO2, SO2, O3, NH3: ug/m3
 * - CO: mg/m3
 */
export const CPCB_BREAKPOINTS: Record<PollutantCode, Breakpoint[]> = {
  'PM2.5': [
    { bpLo: 0, bpHi: 30, iLo: 0, iHi: 50 },
    { bpLo: 30, bpHi: 60, iLo: 51, iHi: 100 },
    { bpLo: 60, bpHi: 90, iLo: 101, iHi: 200 },
    { bpLo: 90, bpHi: 120, iLo: 201, iHi: 300 },
    { bpLo: 120, bpHi: 250, iLo: 301, iHi: 400 },
    { bpLo: 250, bpHi: 500, iLo: 401, iHi: 500 },
  ],
  PM10: [
    { bpLo: 0, bpHi: 50, iLo: 0, iHi: 50 },
    { bpLo: 50, bpHi: 100, iLo: 51, iHi: 100 },
    { bpLo: 100, bpHi: 250, iLo: 101, iHi: 200 },
    { bpLo: 250, bpHi: 350, iLo: 201, iHi: 300 },
    { bpLo: 350, bpHi: 430, iLo: 301, iHi: 400 },
    { bpLo: 430, bpHi: 600, iLo: 401, iHi: 500 },
  ],
  NO2: [
    { bpLo: 0, bpHi: 40, iLo: 0, iHi: 50 },
    { bpLo: 40, bpHi: 80, iLo: 51, iHi: 100 },
    { bpLo: 80, bpHi: 180, iLo: 101, iHi: 200 },
    { bpLo: 180, bpHi: 280, iLo: 201, iHi: 300 },
    { bpLo: 280, bpHi: 400, iLo: 301, iHi: 400 },
    { bpLo: 400, bpHi: 600, iLo: 401, iHi: 500 },
  ],
  O3: [
    { bpLo: 0, bpHi: 50, iLo: 0, iHi: 50 },
    { bpLo: 50, bpHi: 100, iLo: 51, iHi: 100 },
    { bpLo: 100, bpHi: 168, iLo: 101, iHi: 200 },
    { bpLo: 168, bpHi: 208, iLo: 201, iHi: 300 },
    { bpLo: 208, bpHi: 748, iLo: 301, iHi: 400 },
    { bpLo: 748, bpHi: 1000, iLo: 401, iHi: 500 },
  ],
  CO: [
    { bpLo: 0, bpHi: 1.0, iLo: 0, iHi: 50 },
    { bpLo: 1.0, bpHi: 2.0, iLo: 51, iHi: 100 },
    { bpLo: 2.0, bpHi: 10.0, iLo: 101, iHi: 200 },
    { bpLo: 10.0, bpHi: 17.0, iLo: 201, iHi: 300 },
    { bpLo: 17.0, bpHi: 34.0, iLo: 301, iHi: 400 },
    { bpLo: 34.0, bpHi: 50.0, iLo: 401, iHi: 500 },
  ],
  SO2: [
    { bpLo: 0, bpHi: 40, iLo: 0, iHi: 50 },
    { bpLo: 40, bpHi: 80, iLo: 51, iHi: 100 },
    { bpLo: 80, bpHi: 380, iLo: 101, iHi: 200 },
    { bpLo: 380, bpHi: 800, iLo: 201, iHi: 300 },
    { bpLo: 800, bpHi: 1600, iLo: 301, iHi: 400 },
    { bpLo: 1600, bpHi: 2000, iLo: 401, iHi: 500 },
  ],
  NH3: [
    { bpLo: 0, bpHi: 200, iLo: 0, iHi: 50 },
    { bpLo: 200, bpHi: 400, iLo: 51, iHi: 100 },
    { bpLo: 400, bpHi: 800, iLo: 101, iHi: 200 },
    { bpLo: 800, bpHi: 1200, iLo: 201, iHi: 300 },
    { bpLo: 1200, bpHi: 1800, iLo: 301, iHi: 400 },
    { bpLo: 1800, bpHi: 2400, iLo: 401, iHi: 500 },
  ],
};

export function calculateSubIndex(pollutant: PollutantCode, concentration: number | null | undefined): number | null {
  if (concentration === null || concentration === undefined || Number.isNaN(concentration) || concentration < 0) {
    return null;
  }

  const ranges = CPCB_BREAKPOINTS[pollutant];
  for (const bp of ranges) {
    if (concentration <= bp.bpHi) {
      const ratio = (bp.iHi - bp.iLo) / (bp.bpHi - bp.bpLo);
      return Math.round(ratio * (concentration - bp.bpLo) + bp.iLo);
    }
  }

  // Above highest defined breakpoint (> 500)
  const last = ranges[ranges.length - 1];
  const extraRatio = (last.iHi - last.iLo) / (last.bpHi - last.bpLo);
  return Math.min(999, Math.round(extraRatio * (concentration - last.bpLo) + last.iLo));
}

export function classifyCpcbAqi(aqi: number): {
  category: AqiCategory;
  colorHex: string;
  badgeText: string;
  healthImpact: string;
} {
  if (aqi <= 50) {
    return {
      category: 'Good',
      colorHex: '#10b981',
      badgeText: 'Good (0–50)',
      healthImpact: 'Minimal impact on the general population.',
    };
  }
  if (aqi <= 100) {
    return {
      category: 'Satisfactory',
      colorHex: '#84cc16',
      badgeText: 'Satisfactory (51–100)',
      healthImpact: 'Minor breathing discomfort may occur in sensitive individuals.',
    };
  }
  if (aqi <= 200) {
    return {
      category: 'Moderate',
      colorHex: '#f59e0b',
      badgeText: 'Moderate (101–200)',
      healthImpact: 'May cause breathing discomfort to people with lung or heart conditions, children, and older adults.',
    };
  }
  if (aqi <= 300) {
    return {
      category: 'Poor',
      colorHex: '#f97316',
      badgeText: 'Poor (201–300)',
      healthImpact: 'May cause breathing discomfort to most people on prolonged outdoor exposure.',
    };
  }
  if (aqi <= 400) {
    return {
      category: 'Very Poor',
      colorHex: '#ef4444',
      badgeText: 'Very Poor (301–400)',
      healthImpact: 'May cause respiratory illness on prolonged exposure; stronger effect on people with heart/lung disease.',
    };
  }
  return {
    category: 'Severe',
    colorHex: '#b91c1c',
    badgeText: 'Severe (401–500)',
    healthImpact: 'Affects healthy people and seriously impacts those with existing respiratory or cardiovascular conditions.',
  };
}

export interface PollutantInput {
  pm25?: number | null; // ug/m3
  pm10?: number | null; // ug/m3
  no2?: number | null;  // ug/m3
  so2?: number | null;  // ug/m3
  coMgM3?: number | null; // mg/m3 (CPCB uses mg/m3)
  o3?: number | null;   // ug/m3
  nh3?: number | null;  // ug/m3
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

/**
 * Official CPCB NAQI Computation:
 * - Calculates individual sub-indices
 * - Overall AQI = MAX(subIndices), never the average
 * - Requires >= 3 pollutants with at least one particulate matter (PM2.5 or PM10)
 */
export function computeCpcbAqi(input: PollutantInput): CpcbAqiResult {
  const candidates: Array<[PollutantCode, number | null | undefined]> = [
    ['PM2.5', input.pm25],
    ['PM10', input.pm10],
    ['NO2', input.no2],
    ['SO2', input.so2],
    ['CO', input.coMgM3],
    ['O3', input.o3],
    ['NH3', input.nh3],
  ];

  const subIndices: Partial<Record<PollutantCode, number>> = {};
  let maxSubIndex = -1;
  let prominentPollutant: PollutantCode | null = null;
  let availableCount = 0;

  for (const [code, value] of candidates) {
    const sub = calculateSubIndex(code, value);
    if (sub !== null) {
      subIndices[code] = sub;
      availableCount += 1;
      if (sub > maxSubIndex) {
        maxSubIndex = sub;
        prominentPollutant = code;
      }
    }
  }

  const hasParticulateMatter = subIndices['PM2.5'] !== undefined || subIndices['PM10'] !== undefined;
  const isOfficialCpcbValid = availableCount >= 3 && hasParticulateMatter;

  if (availableCount === 0 || maxSubIndex < 0) {
    return {
      aqi: null,
      category: null,
      colorHex: '#64748b',
      healthImpact: 'Insufficient pollutant measurements to compute CPCB AQI.',
      prominentPollutant: null,
      subIndices,
      availablePollutantCount: 0,
      hasParticulateMatter: false,
      isOfficialCpcbValid: false,
      validationNote: 'No valid pollutant concentrations available.',
    };
  }

  const classification = classifyCpcbAqi(maxSubIndex);
  const validationNote = isOfficialCpcbValid
    ? `Computed via official CPCB maximum sub-index rule across ${availableCount} pollutants (prominent: ${prominentPollutant}).`
    : `Partial sub-index estimate (${availableCount} pollutants; CPCB requires >=3 pollutants including PM2.5 or PM10).`;

  return {
    aqi: maxSubIndex,
    category: classification.category,
    colorHex: classification.colorHex,
    healthImpact: classification.healthImpact,
    prominentPollutant,
    subIndices,
    availablePollutantCount: availableCount,
    hasParticulateMatter,
    isOfficialCpcbValid,
    validationNote,
  };
}

export function haversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}
