import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { env } from '../config/env.js';
import { INDIAN_CITIES, getCityById } from '../data/cities.js';
import { getAllCitiesSnapshot, getCityAirQuality } from '../services/airQualityService.js';
import { analyzePollutionSources } from '../services/detectiveService.js';
import { answerEnvironmentalQuestion } from '../services/assistantService.js';
import {
  createReport,
  createUser,
  findUserByEmail,
  findUserById,
  getUserPreferences,
  isSupabaseConfigured,
  listAllUsers,
  listReports,
  listUserNotifications,
  updateReportModeration,
  updateUserRole,
  upsertUserPreferences,
} from '../services/storeService.js';
import {
  AuthenticatedRequest,
  requireAuth,
  requireRole,
  sanitizePlainText,
  signAuthToken,
} from '../middleware/auth.js';
import { uploadReportImage, validateAndSaveUploadedImage } from '../middleware/upload.js';

export const apiRouter = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many authentication attempts. Please wait 15 minutes.' },
});

const reportLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many reports submitted. Please wait before submitting again.' },
});

const aiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many AERO AI requests. Please wait a minute.' },
});

// Health endpoint
apiRouter.get('/health', async (_req, res) => {
  let mlStatus = 'unreachable';
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    const mlRes = await fetch(`${env.mlServiceUrl}/health`, { signal: controller.signal });
    clearTimeout(timer);
    if (mlRes.ok) mlStatus = 'healthy';
  } catch {
    mlStatus = 'offline_fallback_active';
  }

  res.json({
    status: 'ok',
    service: 'air-aware-3d-backend',
    timestamp: new Date().toISOString(),
    databaseMode: isSupabaseConfigured() ? 'supabase_postgres' : 'local_json_store',
    mlServiceStatus: mlStatus,
    cityCount: INDIAN_CITIES.length,
  });
});

// Cities registry & search
apiRouter.get('/cities', (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const state = String(req.query.state || '').trim().toLowerCase();
  const maharashtraOnly = req.query.maharashtra === 'true';

  const filtered = INDIAN_CITIES.filter((c) => {
    if (maharashtraOnly && !c.isMaharashtra) return false;
    if (state && c.state.toLowerCase() !== state) return false;
    if (q && !c.name.toLowerCase().includes(q) && !c.state.toLowerCase().includes(q)) return false;
    return true;
  });

  res.json({ count: filtered.length, cities: filtered });
});

// Snapshot of all 21 cities (or Maharashtra subset)
apiRouter.get('/air-quality/snapshot/all', async (req, res) => {
  const maharashtraOnly = req.query.maharashtra === 'true';
  const cities = await getAllCitiesSnapshot(maharashtraOnly);
  res.json({
    count: cities.length,
    fetchedAt: new Date().toISOString(),
    cities,
  });
});

// Single city live AQI + weather + 7d history + 72h forecast
apiRouter.get('/air-quality/:cityId', async (req, res) => {
  const cityId = String(req.params.cityId || '').toLowerCase();
  const lat = req.query.lat !== undefined ? Number(req.query.lat) : undefined;
  const lon = req.query.lon !== undefined ? Number(req.query.lon) : undefined;
  const refresh = req.query.refresh === 'true';

  if (lat !== undefined && (Number.isNaN(lat) || lat < -90 || lat > 90)) {
    res.status(400).json({ error: 'Invalid latitude coordinate.' });
    return;
  }
  if (lon !== undefined && (Number.isNaN(lon) || lon < -180 || lon > 180)) {
    res.status(400).json({ error: 'Invalid longitude coordinate.' });
    return;
  }

  const data = await getCityAirQuality(cityId, lat, lon, refresh);
  if (!data) {
    res.status(404).json({ error: `City '${cityId}' not found in AirAware registry.` });
    return;
  }
  res.json(data);
});

// Pollution Detective endpoint
apiRouter.get('/detective/:cityId', async (req, res) => {
  const cityId = String(req.params.cityId || '').toLowerCase();
  const aq = await getCityAirQuality(cityId);
  if (!aq) {
    res.status(404).json({ error: `City '${cityId}' not found.` });
    return;
  }
  const report = analyzePollutionSources(aq);
  res.json(report);
});

// ML Prediction proxy + atmospheric fallback
apiRouter.get('/predict/:cityId', async (req, res) => {
  const cityId = String(req.params.cityId || '').toLowerCase();
  const aq = await getCityAirQuality(cityId);
  if (!aq) {
    res.status(404).json({ error: `City '${cityId}' not found.` });
    return;
  }

  // Forward historical + forecast time series to Python Scikit-Learn ML Service
  if (aq.history7d.length >= 48) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      const mlRes = await fetch(`${env.mlServiceUrl}/predict`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          city_id: aq.city.id,
          city_name: aq.city.name,
          history: aq.history7d,
          atmospheric_forecast: aq.forecast72h,
        }),
      });
      clearTimeout(timer);

      if (mlRes.ok) {
        const mlData: any = await mlRes.json();
        res.json({
          ...mlData,
          currentAqi: aq.cpcbAqi.aqi,
          currentCategory: aq.cpcbAqi.category,
          observedAt: aq.observedAt,
          dataSource: aq.dataProvider,
        });
        return;
      }
    } catch {
      // Honest fallback to atmospheric model forecast below
    }
  }

  // Honest fallback if Python ML service is unavailable or history < 48h
  const horizons = [6, 12, 24, 48, 72];
  const horizonForecasts = horizons
    .map((h) => {
      const pt = aq.forecast72h[h - 1];
      if (!pt || pt.aqi === null) return null;
      const spread = Math.max(12, Math.round(h * 0.45));
      return {
        horizonHours: h,
        targetTime: pt.time,
        predictedAqi: pt.aqi,
        predictedCategory: pt.category,
        uncertaintyLow: Math.max(0, pt.aqi - spread),
        uncertaintyHigh: Math.min(500, pt.aqi + spread),
        pm25: pt.pm25,
        pm10: pt.pm10,
      };
    })
    .filter(Boolean);

  res.json({
    cityId: aq.city.id,
    cityName: aq.city.name,
    forecastMethod: 'atmospheric_model',
    modelSummary: {
      selectedAlgorithm: 'Open-Meteo CAMS Atmospheric Transport Forecast (ML fallback)',
      reason:
        aq.history7d.length < 48
          ? 'Insufficient historical observations (<48h) for time-split ML validation.'
          : 'Python ML prediction microservice unavailable; using verified atmospheric forecast instead of fabricating ML metrics.',
      validationMetrics: null,
    },
    currentAqi: aq.cpcbAqi.aqi,
    currentCategory: aq.cpcbAqi.category,
    observedAt: aq.observedAt,
    generatedAt: new Date().toISOString(),
    dataSource: aq.dataProvider,
    horizonForecasts,
    hourlySeries: aq.forecast72h.slice(0, 72),
  });
});

// AERO AI Environmental Assistant
const assistantSchema = z.object({
  question: z.string().trim().min(2, 'Please enter a question.').max(500),
  cityId: z.string().trim().min(1).default('pune'),
});

apiRouter.post('/assistant/ask', aiLimiter, async (req, res) => {
  const parsed = assistantSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid request.' });
    return;
  }

  const city = getCityById(parsed.data.cityId) || INDIAN_CITIES[1]; // Pune default
  const reply = await answerEnvironmentalQuestion(
    sanitizePlainText(parsed.data.question),
    city.id,
  );
  res.json(reply);
});

// Authentication
const registerSchema = z.object({
  email: z.string().email().max(150),
  fullName: z.string().trim().min(2).max(100),
  password: z.string().min(8, 'Password must be at least 8 characters.').max(100),
});

apiRouter.post('/auth/register', authLimiter, async (req, res) => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
    return;
  }

  try {
    const user = await createUser(
      parsed.data.email,
      sanitizePlainText(parsed.data.fullName),
      parsed.data.password,
    );
    const token = signAuthToken({
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      role: user.role,
    });
    res.status(201).json({
      token,
      user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role },
    });
  } catch (err) {
    res.status(409).json({ error: err instanceof Error ? err.message : 'Registration failed.' });
  }
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

apiRouter.post('/auth/login', authLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Valid email and password are required.' });
    return;
  }

  const user = await findUserByEmail(parsed.data.email);
  if (!user) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const ok = await bcrypt.compare(parsed.data.password, user.passwordHash);
  if (!ok) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signAuthToken({
    userId: user.id,
    email: user.email,
    fullName: user.fullName,
    role: user.role,
  });

  res.json({
    token,
    user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role },
  });
});

apiRouter.get('/auth/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  const user = await findUserById(req.user!.userId);
  if (!user) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }
  const preferences = await getUserPreferences(user.id);
  const notifications = await listUserNotifications(user.id);
  res.json({
    user: { id: user.id, email: user.email, fullName: user.fullName, role: user.role },
    preferences,
    notifications,
  });
});

const preferencesSchema = z.object({
  preferredCityId: z.string().optional(),
  aqiAlertThreshold: z.number().int().min(50).max(500).optional(),
  reducedMotion: z.boolean().optional(),
  lowPower3d: z.boolean().optional(),
  healthProfile: z
    .enum(['general', 'children', 'older_adults', 'asthma', 'respiratory_heart', 'outdoor_worker'])
    .optional(),
  emailNotifications: z.boolean().optional(),
});

apiRouter.put('/preferences', requireAuth, async (req: AuthenticatedRequest, res) => {
  const parsed = preferencesSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid preference values.' });
    return;
  }
  if (parsed.data.preferredCityId && !getCityById(parsed.data.preferredCityId)) {
    res.status(400).json({ error: 'Unknown preferredCityId.' });
    return;
  }
  const updated = await upsertUserPreferences(req.user!.userId, parsed.data);
  res.json({ preferences: updated });
});

// Citizen Pollution Reporting ("YOUR CITY, YOUR AIR")
apiRouter.get('/reports', async (req, res) => {
  const cityId = req.query.cityId ? String(req.query.cityId).toLowerCase() : undefined;
  const reports = await listReports(cityId);
  res.json({
    count: reports.length,
    disclaimer:
      'Community reports are citizen-submitted observations and are labeled unverified until reviewed. They are never treated as official CPCB AQI readings.',
    reports,
  });
});

const createReportSchema = z.object({
  cityId: z.string().trim().min(1),
  category: z.enum([
    'visible_smoke',
    'construction_dust',
    'unusual_burning',
    'industrial_emissions',
    'road_dust',
    'other',
  ]),
  description: z.string().trim().min(10, 'Description must be at least 10 characters.').max(1000),
  locationLabel: z.string().trim().min(2, 'Location label is required.').max(200),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  observedAt: z.string().trim().min(4).max(60),
});

apiRouter.post(
  '/reports',
  requireAuth,
  reportLimiter,
  uploadReportImage.single('image'),
  async (req: AuthenticatedRequest, res) => {
    const parsed = createReportSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid report payload.' });
      return;
    }

    const city = getCityById(parsed.data.cityId);
    if (!city) {
      res.status(400).json({ error: 'Selected city is not in the AirAware registry.' });
      return;
    }

    try {
      const imageUrl = await validateAndSaveUploadedImage(req.file);
      const report = await createReport({
        userId: req.user!.userId,
        reporterName: req.user!.fullName,
        cityId: city.id,
        category: parsed.data.category,
        description: sanitizePlainText(parsed.data.description),
        locationLabel: sanitizePlainText(parsed.data.locationLabel),
        latitude: parsed.data.latitude ?? city.latitude,
        longitude: parsed.data.longitude ?? city.longitude,
        observedAt: parsed.data.observedAt,
        imageUrl,
      });

      res.status(201).json({
        report,
        message: 'Report submitted successfully and marked as Unverified until reviewed.',
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Invalid file upload.' });
    }
  },
);

apiRouter.patch(
  '/reports/:reportId/moderate',
  requireAuth,
  requireRole('moderator', 'admin'),
  async (req: AuthenticatedRequest, res) => {
    const schema = z.object({
      status: z.enum(['unverified', 'under_review', 'acknowledged', 'rejected']),
      moderatorNote: z.string().max(400).nullable().optional(),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid moderation status.' });
      return;
    }

    const updated = await updateReportModeration(
      String(req.params.reportId),
      parsed.data.status,
      parsed.data.moderatorNote ? sanitizePlainText(parsed.data.moderatorNote) : null,
    );
    if (!updated) {
      res.status(404).json({ error: 'Report not found.' });
      return;
    }
    res.json({ report: updated });
  },
);

// Admin User & Role Management (strictly admin-only)
apiRouter.get('/admin/users', requireAuth, requireRole('admin'), async (_req, res) => {
  const users = await listAllUsers();
  res.json({ count: users.length, users });
});

apiRouter.patch(
  '/admin/users/:userId/role',
  requireAuth,
  requireRole('admin'),
  async (req: AuthenticatedRequest, res) => {
    const schema = z.object({
      role: z.enum(['citizen', 'moderator', 'admin']),
    });
    const parsed = schema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid role value.' });
      return;
    }

    const targetId = String(req.params.userId);
    if (targetId === req.user!.userId && parsed.data.role !== 'admin') {
      res.status(400).json({ error: 'Administrators cannot demote their own active account.' });
      return;
    }

    const updated = await updateUserRole(targetId, parsed.data.role);
    if (!updated) {
      res.status(404).json({ error: 'User not found.' });
      return;
    }
    res.json({ user: updated });
  },
);
