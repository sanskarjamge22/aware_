import { describe, expect, it, vi, beforeEach } from 'vitest';
import request from 'supertest';
import { calculateSubIndex, classifyCpcbAqi, computeCpcbAqi, haversineDistanceKm } from '../src/utils/cpcbAqi.js';
import { analyzePollutionSources } from '../src/services/detectiveService.js';
import { INDIAN_CITIES } from '../src/data/cities.js';
import { createApp } from '../src/app.js';

describe('CPCB Official AQI Methodology', () => {
  it('computes exact sub-indices at CPCB breakpoints', () => {
    expect(calculateSubIndex('PM2.5', 0)).toBe(0);
    expect(calculateSubIndex('PM2.5', 30)).toBe(50);
    expect(calculateSubIndex('PM2.5', 60)).toBe(100);
    expect(calculateSubIndex('PM2.5', 90)).toBe(200);
    expect(calculateSubIndex('PM2.5', 120)).toBe(300);
    expect(calculateSubIndex('PM10', 100)).toBe(100);
    expect(calculateSubIndex('CO', 2.0)).toBe(100);
    expect(calculateSubIndex('PM2.5', -5)).toBeNull();
  });

  it('uses MAX sub-index rule instead of averaging', () => {
    const result = computeCpcbAqi({
      pm25: 90,   // sub-index 200
      pm10: 50,   // sub-index 50
      no2: 40,    // sub-index 50
    });
    expect(result.aqi).toBe(200);
    expect(result.category).toBe('Moderate');
    expect(result.prominentPollutant).toBe('PM2.5');
    expect(result.isOfficialCpcbValid).toBe(true);
  });

  it('flags partial estimates when fewer than 3 pollutants or no PM', () => {
    const noPm = computeCpcbAqi({ no2: 40, so2: 40, o3: 50 });
    expect(noPm.isOfficialCpcbValid).toBe(false);

    const twoPollutants = computeCpcbAqi({ pm25: 45, no2: 30 });
    expect(twoPollutants.isOfficialCpcbValid).toBe(false);
  });

  it('classifies all 6 Indian CPCB AQI categories accurately', () => {
    expect(classifyCpcbAqi(25).category).toBe('Good');
    expect(classifyCpcbAqi(75).category).toBe('Satisfactory');
    expect(classifyCpcbAqi(150).category).toBe('Moderate');
    expect(classifyCpcbAqi(250).category).toBe('Poor');
    expect(classifyCpcbAqi(350).category).toBe('Very Poor');
    expect(classifyCpcbAqi(450).category).toBe('Severe');
  });

  it('computes Haversine station distance accurately', () => {
    const dist = haversineDistanceKm(18.5204, 73.8567, 19.076, 72.8777); // Pune to Mumbai
    expect(dist).toBeGreaterThan(110);
    expect(dist).toBeLessThan(140);
  });
});

describe('City Registry Completeness', () => {
  it('includes all 13 Maharashtra locations and 8 other Indian cities (21 total)', () => {
    expect(INDIAN_CITIES.length).toBe(21);
    const mh = INDIAN_CITIES.filter((c) => c.isMaharashtra);
    expect(mh.length).toBe(13);
    for (const town of ['lonavala', 'shirur', 'shikrapur']) {
      const found = mh.find((c) => c.id === town);
      expect(found).toBeDefined();
      expect(found?.hasDirectStation).toBe(false);
    }
  });
});

describe('Backend REST API, Security & Error Handling', () => {
  const app = createApp();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('returns healthy status from /api/health', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.cityCount).toBe(21);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('filters cities by query and maharashtra flag', async () => {
    const res = await request(app).get('/api/cities?q=pune');
    expect(res.status).toBe(200);
    expect(res.body.cities.some((c: any) => c.id === 'pune')).toBe(true);

    const mhRes = await request(app).get('/api/cities?maharashtra=true');
    expect(mhRes.status).toBe(200);
    expect(mhRes.body.count).toBe(13);
  });

  it('rejects invalid coordinates and unknown cities safely', async () => {
    const badCoord = await request(app).get('/api/air-quality/pune?lat=999');
    expect(badCoord.status).toBe(400);

    const missing = await request(app).get('/api/air-quality/atlantis');
    expect(missing.status).toBe(404);
  });

  it('enforces authentication on protected routes and rejects invalid uploads', async () => {
    const unauthPrefs = await request(app).get('/api/auth/me');
    expect(unauthPrefs.status).toBe(401);

    const unauthReport = await request(app)
      .post('/api/reports')
      .send({ cityId: 'pune', category: 'visible_smoke', description: 'Smoke near highway', locationLabel: 'Kothrud', observedAt: '2026-12-12T10:00' });
    expect(unauthReport.status).toBe(401);

    // Register user & test authenticated report + XSS sanitization + bad upload rejection
    const email = `qa_${Date.now()}@airaware.test`;
    const reg = await request(app).post('/api/auth/register').send({
      email,
      fullName: 'QA <script>alert(1)</script> Tester',
      password: 'SecurePassword123!',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.user.fullName).not.toContain('<script>');
    const token = reg.body.token;

    const badUpload = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${token}`)
      .field('cityId', 'pune')
      .field('category', 'visible_smoke')
      .field('description', 'Testing forged executable file upload rejection')
      .field('locationLabel', 'Shivajinagar')
      .field('observedAt', '2026-12-12T12:00')
      .attach('image', Buffer.from('MZfake-exe-payload'), {
        filename: 'payload.png',
        contentType: 'image/png',
      });
    expect(badUpload.status).toBe(400);
    expect(badUpload.body.error).toContain('magic-byte');

    // Valid PNG magic bytes upload succeeds and marks report as unverified
    const validPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);
    const okReport = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${token}`)
      .field('cityId', 'pune')
      .field('category', 'construction_dust')
      .field('description', 'Heavy dust plume near metro construction site.')
      .field('locationLabel', 'Deccan Gymkhana')
      .field('observedAt', '2026-12-12T12:15')
      .attach('image', validPng, {
        filename: 'site.png',
        contentType: 'image/png',
      });
    expect(okReport.status).toBe(201);
    expect(okReport.body.report.verificationStatus).toBe('unverified');

    // Citizen cannot moderate reports (403 Forbidden)
    const modAttempt = await request(app)
      .patch(`/api/reports/${okReport.body.report.id}/moderate`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'acknowledged' });
    expect(modAttempt.status).toBe(403);
  });

  it('produces evidence-backed Pollution Detective insights without invented percentages', () => {
    const report = analyzePollutionSources({
      city: INDIAN_CITIES[1], // Pune
      status: 'ok',
      statusMessage: 'ok',
      dataKind: 'atmospheric_model',
      dataProvider: 'Open-Meteo',
      attribution: 'Open-Meteo',
      observedAt: '2026-12-12T12:00',
      fetchedAt: '2026-12-12T12:01',
      isStale: false,
      station: {
        name: 'Shivajinagar',
        operator: 'IITM',
        stationType: 'SAFAR',
        distanceKm: 1.2,
        isDirectLocalStation: true,
        note: null,
      },
      cpcbAqi: computeCpcbAqi({ pm25: 80, pm10: 140, no2: 45, so2: 18, coMgM3: 1.1, o3: 40 }),
      pollutants: { pm25: 80, pm10: 140, no2: 45, so2: 18, coMgM3: 1.1, o3: 40, dust: 12 },
      weather: { temperatureC: 24, humidityPct: 78, windSpeedKmh: 4.5, windDirectionDeg: 210, pressureHpa: 1012, precipitationMm: 0 },
      history24h: [],
      history7d: [],
      forecast72h: [],
    });

    expect(report.possibleContributors.length).toBeGreaterThan(0);
    expect(report.disclaimer).toContain('never fabricated');
    expect(JSON.stringify(report.possibleContributors)).not.toMatch(/\d+%\s+traffic/i);
  });
});
