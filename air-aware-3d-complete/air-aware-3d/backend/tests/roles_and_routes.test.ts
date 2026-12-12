import { beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { upsertSeededRoleUser } from '../src/services/storeService.js';

function makeOpenMeteoAqPayload() {
  const times: string[] = [];
  const pm25: number[] = [];
  const pm10: number[] = [];
  const no2: number[] = [];
  const so2: number[] = [];
  const co: number[] = [];
  const o3: number[] = [];
  const dust: number[] = [];
  const base = Date.now() - 168 * 3600 * 1000;
  for (let i = 0; i < 240; i++) {
    const dt = new Date(base + i * 3600 * 1000);
    times.push(dt.toISOString().slice(0, 16));
    pm25.push(55 + (i % 10));
    pm10.push(95 + (i % 15));
    no2.push(32);
    so2.push(14);
    co.push(900);
    o3.push(48);
    dust.push(12);
  }
  return {
    current: {
      time: times[168],
      pm2_5: 62,
      pm10: 110,
      nitrogen_dioxide: 36,
      sulphur_dioxide: 15,
      carbon_monoxide: 950,
      ozone: 52,
      dust: 16,
    },
    hourly: {
      time: times,
      pm2_5: pm25,
      pm10,
      nitrogen_dioxide: no2,
      sulphur_dioxide: so2,
      carbon_monoxide: co,
      ozone: o3,
      dust,
    },
  };
}

function makeOpenMeteoWeatherPayload() {
  const times: string[] = [];
  const arr = (v: number) => Array.from({ length: 240 }, () => v);
  const base = Date.now() - 168 * 3600 * 1000;
  for (let i = 0; i < 240; i++) {
    times.push(new Date(base + i * 3600 * 1000).toISOString().slice(0, 16));
  }
  return {
    current: {
      temperature_2m: 26.5,
      relative_humidity_2m: 62,
      wind_speed_10m: 7.2,
      wind_direction_10m: 240,
      surface_pressure: 1012,
      precipitation: 0,
    },
    hourly: {
      time: times,
      temperature_2m: arr(26),
      relative_humidity_2m: arr(60),
      wind_speed_10m: arr(7.5),
      wind_direction_10m: arr(230),
      surface_pressure: arr(1012),
      precipitation: arr(0),
    },
  };
}

describe('Complete RBAC Matrix (Guest, Citizen, Moderator, Admin)', () => {
  const app = createApp();
  let citizenToken = '';
  let citizenId = '';
  let modToken = '';
  let adminToken = '';
  let adminId = '';

  beforeEach(async () => {
    vi.restoreAllMocks();
    const ts = Date.now() + Math.floor(Math.random() * 10000);
    const citEmail = `cit_${ts}@airaware.test`;
    const modEmail = `mod_${ts}@airaware.test`;
    const admEmail = `adm_${ts}@airaware.test`;

    const citReg = await request(app).post('/api/auth/register').send({
      email: citEmail,
      fullName: 'Citizen One',
      password: 'Password123!',
    });
    citizenToken = citReg.body.token;
    citizenId = citReg.body.user.id;

    await upsertSeededRoleUser(modEmail, 'Mod One', 'Password123!', 'moderator');
    const modLogin = await request(app).post('/api/auth/login').send({
      email: modEmail,
      password: 'Password123!',
    });
    modToken = modLogin.body.token;

    const admUser = await upsertSeededRoleUser(admEmail, 'Admin One', 'Password123!', 'admin');
    adminId = admUser.id;
    const admLogin = await request(app).post('/api/auth/login').send({
      email: admEmail,
      password: 'Password123!',
    });
    adminToken = admLogin.body.token;
  });

  it('enforces full auth lifecycle: login failure, profile fetch, preference updates, and role restrictions', async () => {
    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'nonexistent@airaware.test',
      password: 'WrongPassword1!',
    });
    expect(badLogin.status).toBe(401);

    const meRes = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${citizenToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.user.role).toBe('citizen');

    const badPref = await request(app)
      .put('/api/preferences')
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({ preferredCityId: 'nonexistent-city' });
    expect(badPref.status).toBe(400);

    const okPref = await request(app)
      .put('/api/preferences')
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({
        preferredCityId: 'mumbai',
        aqiAlertThreshold: 150,
        reducedMotion: true,
        healthProfile: 'asthma',
      });
    expect(okPref.status).toBe(200);
    expect(okPref.body.preferences.preferredCityId).toBe('mumbai');
    expect(okPref.body.preferences.healthProfile).toBe('asthma');

    // Guest & Citizen & Moderator are blocked from Admin endpoints
    const guestAdmin = await request(app).get('/api/admin/users');
    expect(guestAdmin.status).toBe(401);

    const citAdmin = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${citizenToken}`);
    expect(citAdmin.status).toBe(403);

    const modAdmin = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${modToken}`);
    expect(modAdmin.status).toBe(403);

    // Admin can list users and update citizen role, but cannot demote self
    const admList = await request(app)
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(admList.status).toBe(200);
    expect(admList.body.users.some((u: any) => u.id === citizenId)).toBe(true);

    const promote = await request(app)
      .patch(`/api/admin/users/${citizenId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'moderator' });
    expect(promote.status).toBe(200);
    expect(promote.body.user.role).toBe('moderator');

    const selfDemote = await request(app)
      .patch(`/api/admin/users/${adminId}/role`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ role: 'citizen' });
    expect(selfDemote.status).toBe(400);
  });

  it('enforces Citizen vs Moderator vs Admin report submission and moderation lifecycle', async () => {
    const createRes = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({
        cityId: 'nashik',
        category: 'unusual_burning',
        locationLabel: 'Satpur <script>alert(9)</script> MIDC',
        description: 'Open waste burning smoke observed near factory wall.',
        observedAt: '2026-12-12T11:30',
      });
    expect(createRes.status).toBe(201);
    expect(createRes.body.report.verificationStatus).toBe('unverified');
    expect(createRes.body.report.locationLabel).not.toContain('<script>');
    const reportId = createRes.body.report.id;

    // Citizen cannot moderate
    const citMod = await request(app)
      .patch(`/api/reports/${reportId}/moderate`)
      .set('Authorization', `Bearer ${citizenToken}`)
      .send({ status: 'acknowledged' });
    expect(citMod.status).toBe(403);

    // Moderator marks under_review then acknowledged
    const modReview = await request(app)
      .patch(`/api/reports/${reportId}/moderate`)
      .set('Authorization', `Bearer ${modToken}`)
      .send({ status: 'under_review', moderatorNote: 'Forwarded to MPCB regional desk' });
    expect(modReview.status).toBe(200);
    expect(modReview.body.report.verificationStatus).toBe('under_review');

    const modAck = await request(app)
      .patch(`/api/reports/${reportId}/moderate`)
      .set('Authorization', `Bearer ${modToken}`)
      .send({ status: 'acknowledged', moderatorNote: 'Confirmed smoke plume alert' });
    expect(modAck.status).toBe(200);
    expect(modAck.body.report.verificationStatus).toBe('acknowledged');

    // Admin rejects report -> excluded from public GET /api/reports
    const admReject = await request(app)
      .patch(`/api/reports/${reportId}/moderate`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'rejected', moderatorNote: 'Duplicate entry' });
    expect(admReject.status).toBe(200);

    const listAfter = await request(app).get('/api/reports?cityId=nashik');
    expect(listAfter.status).toBe(200);
    expect(listAfter.body.reports.some((r: any) => r.id === reportId)).toBe(false);
  });
});

describe('API Resilience, Mocked Upstream, Prediction & Assistant Coverage', () => {
  const app = createApp();

  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('handles upstream live response, stale fallback, unavailable honesty, prediction fallback, and AERO AI modes', async () => {
    const aqPayload = makeOpenMeteoAqPayload();
    const wPayload = makeOpenMeteoWeatherPayload();

    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input: any) => {
      const url = String(input);
      if (url.includes('air-quality-api.open-meteo.com')) {
        return new Response(JSON.stringify(aqPayload), { status: 200 });
      }
      if (url.includes('api.open-meteo.com')) {
        return new Response(JSON.stringify(wPayload), { status: 200 });
      }
      // Simulate ML microservice offline to verify honest atmospheric_model fallback
      throw new Error('Connection refused');
    });

    const liveRes = await request(app).get('/api/air-quality/kolhapur?refresh=true');
    expect(liveRes.status).toBe(200);
    expect(liveRes.body.status).toBe('ok');
    expect(liveRes.body.cpcbAqi.aqi).toBeGreaterThan(0);

    // Prediction fallback
    const predRes = await request(app).get('/api/predict/kolhapur');
    expect(predRes.status).toBe(200);
    expect(predRes.body.forecastMethod).toBe('atmospheric_model');
    expect(predRes.body.horizonForecasts.length).toBeGreaterThan(0);

    // Detective
    const detRes = await request(app).get('/api/detective/kolhapur');
    expect(detRes.status).toBe(200);
    expect(detRes.body.possibleContributors.length).toBeGreaterThan(0);

    // AERO AI across different question patterns
    for (const q of [
      'What is PM2.5?',
      'Is Kolhapur better than Delhi?',
      'What is causing pollution in Kolhapur?',
      'How will air change tomorrow?',
      'What precautions are recommended?',
      'Which nearby station has data?',
      'Give me an overview',
    ]) {
      const aiRes = await request(app)
        .post('/api/assistant/ask')
        .send({ question: q, cityId: 'kolhapur' });
      expect(aiRes.status).toBe(200);
      expect(aiRes.body.answer.length).toBeGreaterThan(15);
    }

    const badAi = await request(app).post('/api/assistant/ask').send({ question: 'a', cityId: 'kolhapur' });
    expect(badAi.status).toBe(400);

    // Now simulate upstream failure for an uncached city -> honest 'unavailable' (never fabricated)
    fetchMock.mockRejectedValue(new Error('Upstream timeout'));
    const unavailRes = await request(app).get('/api/air-quality/amravati?refresh=true');
    expect(unavailRes.status).toBe(200);
    expect(unavailRes.body.status).toBe('unavailable');
    expect(unavailRes.body.cpcbAqi.aqi).toBeNull();
  });
});
