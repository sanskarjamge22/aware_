-- AirAware 3D - Supabase PostgreSQL Schema
-- Migration 001: Core tables, constraints, foreign keys, and indexes

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. users (linked to Supabase auth.users or standalone app accounts)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 100),
  password_hash TEXT,
  role TEXT NOT NULL DEFAULT 'citizen' CHECK (role IN ('citizen', 'moderator', 'admin')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. cities
CREATE TABLE IF NOT EXISTS public.cities (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  state TEXT NOT NULL,
  country TEXT NOT NULL DEFAULT 'India',
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  is_maharashtra BOOLEAN NOT NULL DEFAULT FALSE,
  population_tier TEXT NOT NULL DEFAULT 'metro' CHECK (population_tier IN ('metro', 'tier2', 'town')),
  has_direct_station BOOLEAN NOT NULL DEFAULT TRUE,
  nearest_station_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_cities_state ON public.cities(state);
CREATE INDEX IF NOT EXISTS idx_cities_maharashtra ON public.cities(is_maharashtra);

-- 3. monitoring_stations
CREATE TABLE IF NOT EXISTS public.monitoring_stations (
  id TEXT PRIMARY KEY,
  city_id TEXT NOT NULL REFERENCES public.cities(id) ON DELETE CASCADE,
  station_name TEXT NOT NULL,
  operator TEXT NOT NULL DEFAULT 'CPCB / MPCB',
  latitude DOUBLE PRECISION NOT NULL CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION NOT NULL CHECK (longitude BETWEEN -180 AND 180),
  station_type TEXT NOT NULL DEFAULT 'CAAQMS' CHECK (station_type IN ('CAAQMS', 'SAFAR', 'MPCB', 'MODEL_GRID')),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_seen_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_stations_city ON public.monitoring_stations(city_id);

-- 4. air_quality_readings
CREATE TABLE IF NOT EXISTS public.air_quality_readings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id TEXT NOT NULL REFERENCES public.cities(id) ON DELETE CASCADE,
  station_id TEXT REFERENCES public.monitoring_stations(id) ON DELETE SET NULL,
  aqi INTEGER NOT NULL CHECK (aqi BETWEEN 0 AND 1000),
  aqi_category TEXT NOT NULL CHECK (aqi_category IN ('Good', 'Satisfactory', 'Moderate', 'Poor', 'Very Poor', 'Severe')),
  prominent_pollutant TEXT NOT NULL,
  is_official_cpcb_valid BOOLEAN NOT NULL DEFAULT TRUE,
  data_kind TEXT NOT NULL CHECK (data_kind IN ('live_station', 'atmospheric_model', 'historical', 'demonstration')),
  data_provider TEXT NOT NULL,
  observed_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (city_id, observed_at, data_provider)
);
CREATE INDEX IF NOT EXISTS idx_aq_readings_city_time ON public.air_quality_readings(city_id, observed_at DESC);

-- 5. pollutant_readings
CREATE TABLE IF NOT EXISTS public.pollutant_readings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reading_id UUID NOT NULL REFERENCES public.air_quality_readings(id) ON DELETE CASCADE,
  pollutant_code TEXT NOT NULL CHECK (pollutant_code IN ('PM2.5', 'PM10', 'NO2', 'SO2', 'CO', 'O3', 'NH3')),
  concentration DOUBLE PRECISION NOT NULL CHECK (concentration >= 0),
  unit TEXT NOT NULL CHECK (unit IN ('ug/m3', 'mg/m3')),
  sub_index INTEGER CHECK (sub_index BETWEEN 0 AND 1000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (reading_id, pollutant_code)
);
CREATE INDEX IF NOT EXISTS idx_pollutant_reading_id ON public.pollutant_readings(reading_id);

-- 6. weather_observations
CREATE TABLE IF NOT EXISTS public.weather_observations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id TEXT NOT NULL REFERENCES public.cities(id) ON DELETE CASCADE,
  temperature_c DOUBLE PRECISION,
  humidity_pct DOUBLE PRECISION CHECK (humidity_pct BETWEEN 0 AND 100),
  wind_speed_kmh DOUBLE PRECISION CHECK (wind_speed_kmh >= 0),
  wind_direction_deg DOUBLE PRECISION CHECK (wind_direction_deg BETWEEN 0 AND 360),
  pressure_hpa DOUBLE PRECISION CHECK (pressure_hpa BETWEEN 800 AND 1100),
  precipitation_mm DOUBLE PRECISION CHECK (precipitation_mm >= 0),
  data_provider TEXT NOT NULL,
  observed_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (city_id, observed_at, data_provider)
);
CREATE INDEX IF NOT EXISTS idx_weather_city_time ON public.weather_observations(city_id, observed_at DESC);

-- 7. prediction_models
CREATE TABLE IF NOT EXISTS public.prediction_models (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  model_name TEXT NOT NULL,
  algorithm TEXT NOT NULL,
  version TEXT NOT NULL,
  mae DOUBLE PRECISION,
  rmse DOUBLE PRECISION,
  r2_score DOUBLE PRECISION,
  training_window_hours INTEGER,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  trained_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (model_name, version)
);

-- 8. air_quality_forecasts
CREATE TABLE IF NOT EXISTS public.air_quality_forecasts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id TEXT NOT NULL REFERENCES public.cities(id) ON DELETE CASCADE,
  model_id UUID REFERENCES public.prediction_models(id) ON DELETE SET NULL,
  horizon_hours INTEGER NOT NULL CHECK (horizon_hours IN (6, 12, 24, 48, 72)),
  predicted_aqi INTEGER NOT NULL CHECK (predicted_aqi BETWEEN 0 AND 1000),
  predicted_category TEXT NOT NULL CHECK (predicted_category IN ('Good', 'Satisfactory', 'Moderate', 'Poor', 'Very Poor', 'Severe')),
  uncertainty_low INTEGER NOT NULL,
  uncertainty_high INTEGER NOT NULL,
  forecast_method TEXT NOT NULL CHECK (forecast_method IN ('ml_trained', 'atmospheric_model')),
  data_source TEXT NOT NULL,
  target_at TIMESTAMPTZ NOT NULL,
  generated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_forecasts_city_gen ON public.air_quality_forecasts(city_id, generated_at DESC);

-- 9. pollution_reports (Citizen Reporting - "YOUR CITY, YOUR AIR")
CREATE TABLE IF NOT EXISTS public.pollution_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  city_id TEXT NOT NULL REFERENCES public.cities(id) ON DELETE RESTRICT,
  category TEXT NOT NULL CHECK (category IN ('visible_smoke', 'construction_dust', 'unusual_burning', 'industrial_emissions', 'road_dust', 'other')),
  description TEXT NOT NULL CHECK (char_length(description) BETWEEN 10 AND 1000),
  location_label TEXT NOT NULL CHECK (char_length(location_label) BETWEEN 2 AND 200),
  latitude DOUBLE PRECISION CHECK (latitude BETWEEN -90 AND 90),
  longitude DOUBLE PRECISION CHECK (longitude BETWEEN -180 AND 180),
  observed_at TIMESTAMPTZ NOT NULL,
  image_url TEXT,
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('unverified', 'under_review', 'acknowledged', 'rejected')),
  moderator_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_reports_city_status ON public.pollution_reports(city_id, verification_status, created_at DESC);

-- 10. official_alerts
CREATE TABLE IF NOT EXISTS public.official_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  city_id TEXT REFERENCES public.cities(id) ON DELETE CASCADE,
  state TEXT,
  severity TEXT NOT NULL CHECK (severity IN ('advisory', 'moderate', 'poor', 'severe', 'emergency')),
  title TEXT NOT NULL,
  message TEXT NOT NULL,
  source_agency TEXT NOT NULL,
  source_url TEXT,
  issued_at TIMESTAMPTZ NOT NULL,
  expires_at TIMESTAMPTZ,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_alerts_active ON public.official_alerts(is_active, issued_at DESC);

-- 11. user_preferences
CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.users(id) ON DELETE CASCADE,
  preferred_city_id TEXT REFERENCES public.cities(id) ON DELETE SET NULL,
  aqi_alert_threshold INTEGER NOT NULL DEFAULT 200 CHECK (aqi_alert_threshold BETWEEN 50 AND 500),
  reduced_motion BOOLEAN NOT NULL DEFAULT FALSE,
  low_power_3d BOOLEAN NOT NULL DEFAULT FALSE,
  health_profile TEXT NOT NULL DEFAULT 'general' CHECK (health_profile IN ('general', 'children', 'older_adults', 'asthma', 'respiratory_heart', 'outdoor_worker')),
  email_notifications BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. notification_logs
CREATE TABLE IF NOT EXISTS public.notification_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  city_id TEXT REFERENCES public.cities(id) ON DELETE SET NULL,
  channel TEXT NOT NULL CHECK (channel IN ('in_app', 'email', 'alert_banner')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  aqi_at_trigger INTEGER,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notif_user_time ON public.notification_logs(user_id, sent_at DESC);
