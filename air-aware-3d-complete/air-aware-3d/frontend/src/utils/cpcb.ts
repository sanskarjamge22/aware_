import { AqiCategory, PollutantCode } from '../types/airAware';

export const CPCB_CATEGORIES: Array<{
  category: AqiCategory;
  range: string;
  min: number;
  max: number;
  colorHex: string;
  badgeBg: string;
  textColor: string;
  shortLabel: string;
  healthGuidance: string;
}> = [
  {
    category: 'Good',
    range: '0–50',
    min: 0,
    max: 50,
    colorHex: '#10b981',
    badgeBg: 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200',
    textColor: 'text-emerald-400',
    shortLabel: 'GOOD',
    healthGuidance: 'Air quality poses minimal risk. Ideal for outdoor activity.',
  },
  {
    category: 'Satisfactory',
    range: '51–100',
    min: 51,
    max: 100,
    colorHex: '#84cc16',
    badgeBg: 'bg-lime-500/20 border-lime-400/50 text-lime-200',
    textColor: 'text-lime-400',
    shortLabel: 'SATISFACTORY',
    healthGuidance: 'Acceptable air quality; minor breathing discomfort possible for unusually sensitive people.',
  },
  {
    category: 'Moderate',
    range: '101–200',
    min: 101,
    max: 200,
    colorHex: '#f59e0b',
    badgeBg: 'bg-amber-500/20 border-amber-400/50 text-amber-200',
    textColor: 'text-amber-400',
    shortLabel: 'MODERATE',
    healthGuidance: 'May cause breathing discomfort to people with asthma, lung/heart disease, children, and older adults.',
  },
  {
    category: 'Poor',
    range: '201–300',
    min: 201,
    max: 300,
    colorHex: '#f97316',
    badgeBg: 'bg-orange-500/20 border-orange-400/50 text-orange-200',
    textColor: 'text-orange-400',
    shortLabel: 'POOR',
    healthGuidance: 'Prolonged exposure may cause breathing discomfort to most people; reduce heavy outdoor exertion.',
  },
  {
    category: 'Very Poor',
    range: '301–400',
    min: 301,
    max: 400,
    colorHex: '#ef4444',
    badgeBg: 'bg-red-500/20 border-red-400/50 text-red-200',
    textColor: 'text-red-400',
    shortLabel: 'VERY POOR',
    healthGuidance: 'May cause respiratory illness on prolonged exposure. Sensitive groups should avoid outdoor exertion.',
  },
  {
    category: 'Severe',
    range: '401–500',
    min: 401,
    max: 500,
    colorHex: '#b91c1c',
    badgeBg: 'bg-rose-700/30 border-rose-400/60 text-rose-100',
    textColor: 'text-rose-400',
    shortLabel: 'SEVERE',
    healthGuidance: 'Affects healthy people and seriously impacts those with existing respiratory or cardiovascular conditions.',
  },
];

export function getCategoryMeta(category: AqiCategory | null | undefined) {
  return CPCB_CATEGORIES.find((c) => c.category === category) || {
    category: 'Moderate' as AqiCategory,
    range: 'N/A',
    min: 0,
    max: 500,
    colorHex: '#64748b',
    badgeBg: 'bg-slate-700/40 border-slate-500/40 text-slate-200',
    textColor: 'text-slate-300',
    shortLabel: 'UNAVAILABLE',
    healthGuidance: 'Live reading currently unavailable.',
  };
}

export function classifyClientAqi(aqi: number): AqiCategory {
  if (aqi <= 50) return 'Good';
  if (aqi <= 100) return 'Satisfactory';
  if (aqi <= 200) return 'Moderate';
  if (aqi <= 300) return 'Poor';
  if (aqi <= 400) return 'Very Poor';
  return 'Severe';
}

export function windDegreesToCompass(deg: number | null | undefined): string {
  if (deg === null || deg === undefined) return 'N/A';
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(((deg % 360) / 45)) % 8];
}

export const POLLUTANT_EDUCATION: Record<
  Exclude<PollutantCode, 'NH3'>,
  {
    name: string;
    fullName: string;
    unit: string;
    meaning: string;
    sources: string[];
    environmentalImpact: string;
    healthRelevance: string;
    precautions: string;
  }
> = {
  'PM2.5': {
    name: 'PM2.5',
    fullName: 'Fine Particulate Matter (≤ 2.5 µm)',
    unit: 'µg/m³',
    meaning: 'Microscopic solid & liquid droplets smaller than 2.5 micrometers — roughly 30× thinner than a human hair.',
    sources: ['Vehicle tailpipe exhaust', 'Biomass & waste burning', 'Thermal power & industrial stacks', 'Secondary urban smog'],
    environmentalImpact: 'Reduces atmospheric visibility (urban haze) and alters regional radiation balance.',
    healthRelevance: 'Small enough to travel deep into alveoli and trigger airway inflammation and cardiovascular strain.',
    precautions: 'Check AQI before outdoor exercise; use fitted certified particulate respirators (N95/FFP2) when advised.',
  },
  PM10: {
    name: 'PM10',
    fullName: 'Coarse Particulate Matter (≤ 10 µm)',
    unit: 'µg/m³',
    meaning: 'Inhalable dust and aerosol particles up to 10 micrometers in diameter.',
    sources: ['Road dust resuspension', 'Construction & demolition', 'Mining & stone crushing', 'Arid wind-blown soil'],
    environmentalImpact: 'Settles onto vegetation, soils, and urban surfaces, impairing leaf photosynthesis.',
    healthRelevance: 'Irritates nose, throat, and upper bronchial passages, worsening asthma and allergic rhinitis.',
    precautions: 'Avoid dusty construction corridors; keep windows closed during dust gusts.',
  },
  NO2: {
    name: 'NO₂',
    fullName: 'Nitrogen Dioxide',
    unit: 'µg/m³',
    meaning: 'A reactive reddish-brown gas produced during high-temperature fossil fuel combustion.',
    sources: ['Diesel & petrol traffic', 'Power plants', 'Industrial furnaces'],
    environmentalImpact: 'Precursor to ground-level ozone (smog), acid rain, and nitrate fine particles.',
    healthRelevance: 'Can inflame airway linings and increase susceptibility to respiratory infections and asthma flares.',
    precautions: 'Avoid exercising beside congested highways during peak traffic hours.',
  },
  SO2: {
    name: 'SO₂',
    fullName: 'Sulfur Dioxide',
    unit: 'µg/m³',
    meaning: 'A sharp-smelling gas released when sulfur-bearing fuels are burned.',
    sources: ['Coal thermal power plants', 'Heavy diesel/furnace oil boilers', 'Metal smelting & refineries'],
    environmentalImpact: 'Drives acid deposition and sulfate aerosol haze.',
    healthRelevance: 'Can rapidly constrict airways, especially in people with asthma during outdoor exertion.',
    precautions: 'People with asthma should stay alert near industrial belts when wind carries plumes.',
  },
  CO: {
    name: 'CO',
    fullName: 'Carbon Monoxide',
    unit: 'mg/m³',
    meaning: 'A colorless, odorless gas formed by incomplete carbon fuel combustion.',
    sources: ['Idling vehicles & congested traffic', 'Open waste/biomass burning', 'Faulty indoor stoves/generators'],
    environmentalImpact: 'Participates in atmospheric reactions that elevate ground-level ozone.',
    healthRelevance: 'Reduces oxygen delivery in the bloodstream, posing heightened risk to cardiovascular patients.',
    precautions: 'Ensure indoor combustion ventilation and avoid poorly ventilated underground parking/traffic tunnels.',
  },
  O3: {
    name: 'O₃',
    fullName: 'Ground-Level Ozone',
    unit: 'µg/m³',
    meaning: 'A secondary photochemical oxidant created when sunlight reacts with NOx and VOCs.',
    sources: ['Sunlight + traffic NOx + solvent/fuel VOCs (peaks on sunny afternoons)'],
    environmentalImpact: 'Damages crops, forest foliage, and accelerates material degradation.',
    healthRelevance: 'Causes chest tightness, coughing, and throat irritation during afternoon outdoor exertion.',
    precautions: 'Schedule vigorous outdoor workouts in early morning rather than peak sunny afternoon hours on high-O₃ days.',
  },
};

export function getContextualDailyAdvice(aqi: number | null): string[] {
  if (aqi === null) {
    return [
      'Live AQI is currently unavailable — verify local official CPCB advisories before strenuous outdoor exertion.',
    ];
  }
  if (aqi <= 50) {
    return [
      'Air quality is Good (0–50): normal outdoor activity and window ventilation are generally suitable.',
      'Continue monitoring hourly shifts if you live near high-traffic corridors.',
    ];
  }
  if (aqi <= 100) {
    return [
      'Air quality is Satisfactory (51–100): outdoor activity is fine for most people.',
      'Unusually sensitive individuals with asthma should keep prescribed rescue inhalers handy.',
    ];
  }
  if (aqi <= 200) {
    return [
      'Air quality is Moderate (101–200): sensitive groups (children, older adults, asthma/heart conditions) should shorten prolonged outdoor exertion.',
      'Prefer parks away from major arterial roads and watch local trend forecasts.',
    ];
  }
  if (aqi <= 300) {
    return [
      'Air quality is Poor (201–300): reduce prolonged or heavy outdoor exertion across all age groups.',
      'Keep indoor air cleaner by closing windows during peak traffic/evening inversion hours.',
      'Follow official public health advisories; consider a properly fitted certified particulate respirator (N95/FFP2) outdoors.',
    ];
  }
  return [
    'Air quality is Very Poor to Severe (>300): avoid strenuous outdoor activity and stay indoors as much as feasible.',
    'People with respiratory or heart conditions should follow clinician-prescribed action plans closely.',
    'Use a well-fitted certified particulate respirator (N95/FFP2) when outdoor travel is unavoidable, noting no mask eliminates all risk.',
  ];
}
