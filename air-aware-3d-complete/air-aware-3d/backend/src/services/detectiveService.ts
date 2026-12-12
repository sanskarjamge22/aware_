import { CityAirQualityData } from './airQualityService.js';

export interface PossibleContributor {
  id: string;
  name: string;
  category:
    | 'vehicle_emissions'
    | 'industrial_activity'
    | 'construction_dust'
    | 'road_dust'
    | 'waste_burning'
    | 'power_generation'
    | 'agricultural_burning'
    | 'natural_dust'
    | 'weather_trapping';
  confidenceLevel: 'high' | 'moderate' | 'low';
  evidenceType: 'observational_pattern' | 'meteorological_factor' | 'regional_context';
  attributionScope: 'Possible contributor (pattern-based inference, not chemical source apportionment)';
  whyItMatters: string;
  supportingEvidence: string[];
  dataSources: string[];
}

export interface PollutionDetectiveReport {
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
  possibleContributors: PossibleContributor[];
  methodologyDistinction: {
    measuredPollutant: string;
    possibleContributor: string;
    modelEstimatedSource: string;
    scientificallyVerifiedAttribution: string;
  };
  disclaimer: string;
}

export function analyzePollutionSources(aq: CityAirQualityData): PollutionDetectiveReport {
  const { pollutants, weather, city, cpcbAqi } = aq;
  const pm25 = pollutants.pm25;
  const pm10 = pollutants.pm10;
  const no2 = pollutants.no2;
  const so2 = pollutants.so2;
  const co = pollutants.coMgM3;
  const o3 = pollutants.o3;
  const dust = pollutants.dust;

  const pmRatio =
    pm25 !== null && pm10 !== null && pm10 > 0
      ? Math.round((pm25 / pm10) * 100) / 100
      : null;

  let fineFractionLabel = 'Insufficient PM data to compute PM2.5/PM10 ratio.';
  if (pmRatio !== null) {
    if (pmRatio >= 0.62) {
      fineFractionLabel = `High fine-particle fraction (PM2.5/PM10 = ${pmRatio}), consistent with combustion/secondary aerosol dominance.`;
    } else if (pmRatio <= 0.45) {
      fineFractionLabel = `Coarse-particle dominance (PM2.5/PM10 = ${pmRatio}), consistent with resuspended road, construction, or mineral dust.`;
    } else {
      fineFractionLabel = `Mixed fine and coarse particulate profile (PM2.5/PM10 = ${pmRatio}).`;
    }
  }

  const wind = weather.windSpeedKmh;
  const humidity = weather.humidityPct;
  let dispersionCondition: 'poor_trapping' | 'moderate' | 'favorable_dispersion' | 'unknown' = 'unknown';
  if (wind !== null) {
    if (wind < 8) dispersionCondition = 'poor_trapping';
    else if (wind < 16) dispersionCondition = 'moderate';
    else dispersionCondition = 'favorable_dispersion';
  }

  const contributors: PossibleContributor[] = [];

  // 1. Weather trapping / atmospheric stagnation
  if (wind !== null && wind < 10) {
    contributors.push({
      id: 'weather_trapping',
      name: 'Low-Wind Atmospheric Stagnation & Boundary Layer Trapping',
      category: 'weather_trapping',
      confidenceLevel: wind < 6 ? 'high' : 'moderate',
      evidenceType: 'meteorological_factor',
      attributionScope: 'Possible contributor (pattern-based inference, not chemical source apportionment)',
      whyItMatters:
        'Calm surface winds reduce horizontal dilution of emissions, allowing local particulate and gaseous pollutants to accumulate near breathing height.',
      supportingEvidence: [
        `Observed 10m wind speed is low at ${wind} km/h.`,
        humidity !== null ? `Relative humidity is ${humidity}%, which can promote hygroscopic particle growth.` : 'Humidity data unavailable.',
        weather.precipitationMm !== null && weather.precipitationMm === 0 ? 'Zero precipitation observed (no wet deposition washout).' : 'Check precipitation radar for wet scavenging.',
      ],
      dataSources: ['Open-Meteo Weather API (10m wind, humidity, precipitation)'],
    });
  }

  // 2. Vehicle emissions
  if ((no2 !== null && no2 >= 25) || (co !== null && co >= 0.6) || (pmRatio !== null && pmRatio >= 0.58)) {
    const ev: string[] = [];
    if (no2 !== null) ev.push(`Measured NO2 concentration: ${no2} ug/m3 (traffic combustion marker).`);
    if (co !== null) ev.push(`Measured CO concentration: ${co} mg/m3 (incomplete fuel combustion indicator).`);
    if (pmRatio !== null) ev.push(`PM2.5/PM10 ratio of ${pmRatio} indicates substantial fine combustion aerosol share.`);
    contributors.push({
      id: 'vehicle_emissions',
      name: 'Urban Vehicular Exhaust & Freight Corridors',
      category: 'vehicle_emissions',
      confidenceLevel: no2 !== null && no2 >= 40 ? 'high' : 'moderate',
      evidenceType: 'observational_pattern',
      attributionScope: 'Possible contributor (pattern-based inference, not chemical source apportionment)',
      whyItMatters:
        'Diesel freight, two-wheelers, and congested urban corridors emit nitrogen oxides (NOx), carbon monoxide, and primary fine soot (PM2.5).',
      supportingEvidence: ev,
      dataSources: ['Open-Meteo CAMS Air Quality', `Regional context: ${city.name}`],
    });
  }

  // 3. Road dust & Construction dust
  if ((pm10 !== null && pm10 >= 55) || (pmRatio !== null && pmRatio <= 0.5) || (dust !== null && dust >= 15)) {
    const ev: string[] = [];
    if (pm10 !== null) ev.push(`Elevated coarse particulate matter PM10: ${pm10} ug/m3.`);
    if (pmRatio !== null) ev.push(`PM2.5/PM10 ratio is ${pmRatio}, showing significant coarse fraction (PM10 - PM2.5).`);
    if (dust !== null) ev.push(`Mineral/surface dust component estimated at ${dust} ug/m3.`);
    contributors.push({
      id: 'construction_road_dust',
      name: 'Road Dust Resuspension & Construction Activity',
      category: 'construction_dust',
      confidenceLevel: pm10 !== null && pm10 >= 100 ? 'high' : 'moderate',
      evidenceType: 'observational_pattern',
      attributionScope: 'Possible contributor (pattern-based inference, not chemical source apportionment)',
      whyItMatters:
        'Unpaved road shoulders, heavy vehicle turbulence, and active infrastructure/real-estate construction lift coarse PM10 particles into urban air.',
      supportingEvidence: ev,
      dataSources: ['Open-Meteo CAMS PM10 & Dust', `Urban profile: ${city.regionalContext}`],
    });
  }

  // 4. Industrial / Power generation (SO2 signature)
  if (so2 !== null && so2 >= 12) {
    contributors.push({
      id: 'industrial_power',
      name: 'Industrial Boilers & Fossil Power Generation',
      category: city.id === 'nagpur' || city.id === 'chennai' ? 'power_generation' : 'industrial_activity',
      confidenceLevel: so2 >= 30 ? 'high' : 'moderate',
      evidenceType: 'observational_pattern',
      attributionScope: 'Possible contributor (pattern-based inference, not chemical source apportionment)',
      whyItMatters:
        'Sulfur dioxide (SO2) primarily originates from sulfur-containing coal, furnace oil, and diesel combustion in industrial zones and power plants.',
      supportingEvidence: [
        `Observed SO2 concentration: ${so2} ug/m3.`,
        `Regional industrial context: ${city.regionalContext}`,
      ],
      dataSources: ['Open-Meteo CAMS SO2', 'CPCB / MPCB regional land-use context'],
    });
  }

  // 5. Secondary photochemical ozone
  if (o3 !== null && o3 >= 70) {
    contributors.push({
      id: 'photochemical_ozone',
      name: 'Secondary Photochemical Smog (Ozone Formation)',
      category: 'vehicle_emissions',
      confidenceLevel: o3 >= 100 ? 'high' : 'moderate',
      evidenceType: 'observational_pattern',
      attributionScope: 'Possible contributor (pattern-based inference, not chemical source apportionment)',
      whyItMatters:
        'Ground-level ozone is not emitted directly; it forms in sunlight when NOx (from vehicles/industry) reacts with volatile organic compounds (VOCs).',
      supportingEvidence: [
        `Observed O3 concentration: ${o3} ug/m3.`,
        weather.temperatureC !== null ? `Ambient temperature: ${weather.temperatureC} °C.` : 'Warm daytime sunlight accelerates ozone chemistry.',
      ],
      dataSources: ['Open-Meteo CAMS Ozone & Temperature'],
    });
  }

  // 6. Waste / Biomass / Agricultural burning (fine PM + CO without proportional high SO2)
  if (pm25 !== null && pm25 >= 45 && (co !== null && co >= 0.7)) {
    contributors.push({
      id: 'waste_biomass_burning',
      name: 'Open Waste, Biomass, or Seasonal Agricultural Burning',
      category: city.state === 'Delhi' || city.state === 'Uttar Pradesh' ? 'agricultural_burning' : 'waste_burning',
      confidenceLevel: pm25 >= 75 ? 'moderate' : 'low',
      evidenceType: 'regional_context',
      attributionScope: 'Possible contributor (pattern-based inference, not chemical source apportionment)',
      whyItMatters:
        'Uncontrolled solid-waste burning, winter heating fires, and crop-residue plumes release dense fine PM2.5 and carbon monoxide.',
      supportingEvidence: [
        `Elevated PM2.5 (${pm25} ug/m3) paired with CO (${co} mg/m3).`,
        'Note: Confirming exact biomass share requires potassium/levoglucosan chemical tracers or satellite fire-count correlation.',
      ],
      dataSources: ['Open-Meteo CAMS PM2.5 & CO'],
    });
  }

  // 7. Natural / desert dust (arid regions or high dust layer)
  if ((dust !== null && dust >= 30) || ['jaipur', 'ahmedabad', 'solapur'].includes(city.id)) {
    contributors.push({
      id: 'natural_dust',
      name: 'Natural Arid / Long-Range Mineral Dust',
      category: 'natural_dust',
      confidenceLevel: dust !== null && dust >= 50 ? 'moderate' : 'low',
      evidenceType: 'regional_context',
      attributionScope: 'Possible contributor (pattern-based inference, not chemical source apportionment)',
      whyItMatters:
        'Dry regional soils and long-range wind transport from arid western corridors elevate background PM10 and mineral dust.',
      supportingEvidence: [
        dust !== null ? `CAMS mineral dust column estimate: ${dust} ug/m3.` : 'Regional semi-arid climate context.',
        wind !== null ? `Surface wind speed: ${wind} km/h.` : 'Surface wind data unavailable.',
      ],
      dataSources: ['Open-Meteo CAMS Dust Layer', 'Regional Climatology'],
    });
  }

  // Ensure at least one baseline contextual note when air is currently clean
  if (contributors.length === 0 && cpcbAqi.aqi !== null) {
    contributors.push({
      id: 'baseline_dispersion',
      name: 'Normal Urban Background & Favorable Dispersion',
      category: 'weather_trapping',
      confidenceLevel: 'moderate',
      evidenceType: 'meteorological_factor',
      attributionScope: 'Possible contributor (pattern-based inference, not chemical source apportionment)',
      whyItMatters:
        'Current pollutant concentrations remain within lower thresholds, aided by atmospheric mixing or lower local emission intensity.',
      supportingEvidence: [
        `Current CPCB AQI is ${cpcbAqi.aqi} (${cpcbAqi.category}).`,
        wind !== null ? `Wind speed of ${wind} km/h supports ongoing dispersion.` : 'Monitor wind shifts over the next 24h.',
      ],
      dataSources: ['Open-Meteo CAMS & Weather API'],
    });
  }

  return {
    cityId: city.id,
    cityName: city.name,
    observedAt: aq.observedAt,
    currentAqi: cpcbAqi.aqi,
    aqiCategory: cpcbAqi.category,
    prominentPollutant: cpcbAqi.prominentPollutant,
    diagnosticMetrics: {
      pm25ToPm10Ratio: pmRatio,
      fineFractionLabel,
      dispersionCondition,
    },
    possibleContributors: contributors,
    methodologyDistinction: {
      measuredPollutant: 'Direct or model-grid concentrations of PM2.5, PM10, NO2, SO2, CO, and O3 at observation time.',
      possibleContributor: 'Activity sectors inferred from pollutant ratios (e.g., PM2.5/PM10, NO2/CO) and local meteorology.',
      modelEstimatedSource: 'Atmospheric dispersion & CAMS chemical transport grid estimates.',
      scientificallyVerifiedAttribution: 'Requires laboratory filter chemical speciation (CMB/PMF receptor modeling) — NOT claimed from AQI readings alone.',
    },
    disclaimer:
      'Pollution Detective identifies scientifically plausible contributors from pollutant patterns and weather conditions. Exact source percentages (e.g. "70% traffic") cannot be determined from AQI alone and are intentionally never fabricated.',
  };
}
