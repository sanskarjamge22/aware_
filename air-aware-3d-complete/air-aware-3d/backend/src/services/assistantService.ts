import { env } from '../config/env.js';
import { INDIAN_CITIES } from '../data/cities.js';
import { CityAirQualityData, getCityAirQuality } from './airQualityService.js';
import { analyzePollutionSources } from './detectiveService.js';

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

function findMentionedCities(question: string, defaultCityId: string): string[] {
  const q = question.toLowerCase();
  const matched = INDIAN_CITIES.filter((c) => q.includes(c.name.toLowerCase()) || q.includes(c.id)).map(
    (c) => c.id,
  );
  if (matched.length === 0) return [defaultCityId];
  if (!matched.includes(defaultCityId) && q.includes('compare')) {
    return [defaultCityId, ...matched];
  }
  return Array.from(new Set(matched)).slice(0, 3);
}

function buildGroundingContext(citiesData: CityAirQualityData[]): string {
  return citiesData
    .map((aq) => {
      const detective = analyzePollutionSources(aq);
      const next24 = aq.forecast72h[23] || aq.forecast72h[aq.forecast72h.length - 1];
      return JSON.stringify({
        city: aq.city.name,
        state: aq.city.state,
        status: aq.status,
        observedAt: aq.observedAt,
        dataProvider: aq.dataProvider,
        station: aq.station,
        cpcbAqi: aq.cpcbAqi.aqi,
        category: aq.cpcbAqi.category,
        prominentPollutant: aq.cpcbAqi.prominentPollutant,
        pollutants: aq.pollutants,
        weather: aq.weather,
        next24hAtmosphericForecast: next24
          ? { time: next24.time, aqi: next24.aqi, category: next24.category }
          : null,
        possibleContributors: detective.possibleContributors.map((c) => ({
          name: c.name,
          confidence: c.confidenceLevel,
          evidence: c.supportingEvidence,
        })),
      });
    })
    .join('\n');
}

function buildDeterministicGroundedAnswer(
  question: string,
  primary: CityAirQualityData,
  others: CityAirQualityData[],
): string {
  const q = question.toLowerCase();

  if (q.includes('pm2.5') || q.includes('what is pm')) {
    const val = primary.pollutants.pm25;
    return [
      `PM2.5 refers to fine inhalable particulate matter with a diameter of 2.5 micrometers or smaller (about 1/30th the width of a human hair). Because of its tiny size, it can penetrate deep into the lower respiratory tract.`,
      val !== null
        ? `In ${primary.city.name} (observed ${primary.observedAt}), PM2.5 is ${val} µg/m³ (CPCB sub-index: ${primary.cpcbAqi.subIndices['PM2.5'] ?? 'N/A'}).`
        : `Live PM2.5 data for ${primary.city.name} is currently unavailable.`,
      `Common sources include vehicle exhaust, industrial/power combustion, waste or biomass burning, and secondary atmospheric aerosols.`,
    ].join('\n\n');
  }

  if (others.length > 0 || q.includes('better') || q.includes('compare')) {
    const all = [primary, ...others];
    const lines = all.map((c) =>
      c.cpcbAqi.aqi !== null
        ? `- **${c.city.name}**: CPCB AQI **${c.cpcbAqi.aqi}** (${c.cpcbAqi.category}), prominent pollutant ${c.cpcbAqi.prominentPollutant}, PM2.5 ${c.pollutants.pm25 ?? 'N/A'} µg/m³ (observed ${c.observedAt})`
        : `- **${c.city.name}**: Live data unavailable`,
    );
    const valid = all.filter((c) => c.cpcbAqi.aqi !== null);
    let comparisonNote = '';
    if (valid.length >= 2) {
      valid.sort((a, b) => (a.cpcbAqi.aqi ?? 999) - (b.cpcbAqi.aqi ?? 999));
      comparisonNote = `\n\nBased on latest available observations, **${valid[0].city.name}** (AQI ${valid[0].cpcbAqi.aqi}) has cleaner air than **${valid[valid.length - 1].city.name}** (AQI ${valid[valid.length - 1].cpcbAqi.aqi}).`;
    }
    return `Here is the live CPCB-mapped comparison:\n\n${lines.join('\n')}${comparisonNote}`;
  }

  if (q.includes('causing') || q.includes('source') || q.includes('why') || q.includes('polluting')) {
    const detective = analyzePollutionSources(primary);
    const bullets = detective.possibleContributors
      .slice(0, 4)
      .map((c) => `- **${c.name}** (${c.confidenceLevel} confidence): ${c.supportingEvidence[0] || c.whyItMatters}`);
    return [
      `In **${primary.city.name}** (observed ${primary.observedAt}), current CPCB AQI is **${primary.cpcbAqi.aqi ?? 'Unavailable'}** (${primary.cpcbAqi.category ?? 'N/A'}).`,
      `${detective.diagnosticMetrics.fineFractionLabel}`,
      `Possible contributors based on observed pollutant & wind patterns:\n${bullets.join('\n')}`,
      `Note: These are evidence-backed possible contributors, not chemical source apportionment percentages.`,
    ].join('\n\n');
  }

  if (q.includes('tomorrow') || q.includes('forecast') || q.includes('predict') || q.includes('change')) {
    const f24 = primary.forecast72h[23];
    const f48 = primary.forecast72h[47];
    if (!f24) {
      return `Forecast series for ${primary.city.name} is currently unavailable because upstream forecast data could not be loaded.`;
    }
    return [
      `For **${primary.city.name}** (baseline ${primary.observedAt}, current AQI **${primary.cpcbAqi.aqi ?? 'N/A'}**):`,
      `- **Next 24h atmospheric forecast** (${f24.time}): CPCB AQI **${f24.aqi ?? 'N/A'}** (${f24.category ?? 'N/A'}), PM2.5 ~${f24.pm25 ?? 'N/A'} µg/m³, wind ~${f24.windSpeedKmh ?? 'N/A'} km/h.`,
      f48
        ? `- **Next 48h atmospheric forecast** (${f48.time}): CPCB AQI **${f48.aqi ?? 'N/A'}** (${f48.category ?? 'N/A'}).`
        : '',
      `For ML time-split evaluated forecasts and confidence intervals, view the Prediction Engine page.`,
    ]
      .filter(Boolean)
      .join('\n\n');
  }

  if (q.includes('precaution') || q.includes('health') || q.includes('mask') || q.includes('safe')) {
    const aqi = primary.cpcbAqi.aqi;
    return [
      `For **${primary.city.name}** (AQI **${aqi ?? 'Unavailable'}** — ${primary.cpcbAqi.category ?? 'N/A'} as of ${primary.observedAt}):`,
      `${primary.cpcbAqi.healthImpact}`,
      `General public-health precautions:\n- Check local AQI before vigorous outdoor exercise.\n- Sensitive groups (children, older adults, people with asthma or heart/lung conditions) should limit prolonged outdoor exertion when AQI exceeds 100–200.\n- When official advisories recommend respiratory protection in Poor–Severe conditions, use a properly fitted certified particulate respirator (e.g., N95/FFP2).\n- Follow personal medical guidance from a qualified clinician if you have respiratory symptoms.`,
    ].join('\n\n');
  }

  if (q.includes('station') || q.includes('nearest') || q.includes('where')) {
    return [
      `For **${primary.city.name}**, the reference monitoring station is **${primary.station.name}** (${primary.station.operator}, type: ${primary.station.stationType}), located **${primary.station.distanceKm} km** from the selected coordinates.`,
      primary.station.note
        ? `Transparency note: ${primary.station.note}`
        : `Observation timestamp: ${primary.observedAt}. Provider: ${primary.dataProvider}.`,
    ].join('\n\n');
  }

  // Default comprehensive overview
  if (primary.cpcbAqi.aqi === null) {
    return `Live air quality data for **${primary.city.name}** is currently unavailable (${primary.statusMessage}). I will not fabricate pollutant readings—please retry shortly.`;
  }

  return [
    `**${primary.city.name} (${primary.city.state})** — Observed at ${primary.observedAt}`,
    `- **CPCB AQI**: **${primary.cpcbAqi.aqi}** (**${primary.cpcbAqi.category}**) | Prominent Pollutant: **${primary.cpcbAqi.prominentPollutant}**`,
    `- **Pollutants**: PM2.5 ${primary.pollutants.pm25 ?? 'N/A'} µg/m³ | PM10 ${primary.pollutants.pm10 ?? 'N/A'} µg/m³ | NO2 ${primary.pollutants.no2 ?? 'N/A'} µg/m³ | SO2 ${primary.pollutants.so2 ?? 'N/A'} µg/m³ | CO ${primary.pollutants.coMgM3 ?? 'N/A'} mg/m³ | O3 ${primary.pollutants.o3 ?? 'N/A'} µg/m³`,
    `- **Weather**: ${primary.weather.temperatureC ?? 'N/A'} °C, Humidity ${primary.weather.humidityPct ?? 'N/A'}%, Wind ${primary.weather.windSpeedKmh ?? 'N/A'} km/h`,
    `- **Station**: ${primary.station.name} (${primary.station.distanceKm} km away)`,
  ].join('\n');
}

export async function answerEnvironmentalQuestion(
  question: string,
  selectedCityId: string,
): Promise<AssistantReply> {
  const cityIds = findMentionedCities(question, selectedCityId);
  const fetched = (await Promise.all(cityIds.map((id) => getCityAirQuality(id)))).filter(
    (x): x is CityAirQualityData => x !== null,
  );
  const primary = fetched.find((c) => c.city.id === selectedCityId) || fetched[0];
  const others = fetched.filter((c) => c.city.id !== primary.city.id);

  const sources = Array.from(
    new Set(fetched.flatMap((c) => [c.dataProvider, `Station metadata: ${c.station.name}`])),
  );
  const disclaimer =
    'AERO AI provides environmental awareness grounded in retrieved AirAware data. It never invents pollutant readings and is not a medical diagnosis service.';

  const systemPrompt = `You are AERO AI, the environmental intelligence assistant for AirAware 3D (India).
RULES:
1. Ground EVERY numeric reading in the JSON context below. Never invent readings or claim unavailable data exists.
2. Always include the city name, observation timestamp, and data provider/source.
3. Never give medical diagnoses; provide only general public-health awareness.
4. For Pollution Detective topics, state clearly that contributors are evidence-based possibilities, not exact chemical source percentages.
5. Keep answers clear, concise, and helpful.

LIVE GROUNDING CONTEXT:
${buildGroundingContext(fetched)}`;

  // Optional real LLM integration via backend-only API keys
  if (env.geminiApiKey) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(env.aiModel)}:generateContent?key=${encodeURIComponent(env.geminiApiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            { role: 'user', parts: [{ text: `${systemPrompt}\n\nUser Question: ${question}` }] },
          ],
          generationConfig: { temperature: 0.2, maxOutputTokens: 600 },
        }),
      });
      if (res.ok) {
        const json: any = await res.json();
        const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
        if (typeof text === 'string' && text.trim()) {
          return {
            answer: text.trim(),
            mode: 'llm_grounded',
            modelUsed: `Gemini (${env.aiModel})`,
            selectedCityId: primary.city.id,
            selectedCityName: primary.city.name,
            observedAt: primary.observedAt,
            sources,
            disclaimer,
          };
        }
      }
    } catch {
      // Fall through cleanly to grounded deterministic intelligence
    }
  } else if (env.openaiApiKey) {
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${env.openaiApiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          temperature: 0.2,
          max_tokens: 600,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: question },
          ],
        }),
      });
      if (res.ok) {
        const json: any = await res.json();
        const text = json?.choices?.[0]?.message?.content;
        if (typeof text === 'string' && text.trim()) {
          return {
            answer: text.trim(),
            mode: 'llm_grounded',
            modelUsed: 'OpenAI (gpt-4o-mini)',
            selectedCityId: primary.city.id,
            selectedCityName: primary.city.name,
            observedAt: primary.observedAt,
            sources,
            disclaimer,
          };
        }
      }
    } catch {
      // Fall through cleanly to grounded deterministic intelligence
    }
  }

  return {
    answer: buildDeterministicGroundedAnswer(question, primary, others),
    mode: 'deterministic_grounded',
    modelUsed: 'AERO Grounded Environmental Engine (Local/No external LLM key configured)',
    selectedCityId: primary.city.id,
    selectedCityName: primary.city.name,
    observedAt: primary.observedAt,
    sources,
    disclaimer,
  };
}
