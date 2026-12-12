-- AirAware 3D - Supabase Row Level Security (RLS) Policies
-- Migration 002: Enforce strict least-privilege access on all 12 tables

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.cities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.monitoring_stations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.air_quality_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pollutant_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.weather_observations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prediction_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.air_quality_forecasts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.pollution_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.official_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;

-- Public read-only environmental reference & telemetry data
CREATE POLICY "Public read cities" ON public.cities FOR SELECT USING (TRUE);
CREATE POLICY "Public read stations" ON public.monitoring_stations FOR SELECT USING (TRUE);
CREATE POLICY "Public read aq readings" ON public.air_quality_readings FOR SELECT USING (TRUE);
CREATE POLICY "Public read pollutant readings" ON public.pollutant_readings FOR SELECT USING (TRUE);
CREATE POLICY "Public read weather" ON public.weather_observations FOR SELECT USING (TRUE);
CREATE POLICY "Public read models" ON public.prediction_models FOR SELECT USING (TRUE);
CREATE POLICY "Public read forecasts" ON public.air_quality_forecasts FOR SELECT USING (TRUE);
CREATE POLICY "Public read alerts" ON public.official_alerts FOR SELECT USING (TRUE);

-- Users can only read/update their own profile (never password_hash via anon key)
CREATE POLICY "Users read own profile" ON public.users
  FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users update own profile" ON public.users
  FOR UPDATE USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id AND role = 'citizen');

-- User preferences strictly scoped to owner
CREATE POLICY "Users manage own preferences" ON public.user_preferences
  FOR ALL USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Notification logs strictly scoped to owner
CREATE POLICY "Users read own notifications" ON public.notification_logs
  FOR SELECT USING (auth.uid() = user_id);

-- Community pollution reports: anyone can read non-rejected reports, authenticated users create their own
CREATE POLICY "Public read non-rejected reports" ON public.pollution_reports
  FOR SELECT USING (verification_status <> 'rejected');

CREATE POLICY "Authenticated users insert own reports" ON public.pollution_reports
  FOR INSERT WITH CHECK (auth.uid() = user_id AND verification_status = 'unverified');

CREATE POLICY "Moderators update report status" ON public.pollution_reports
  FOR UPDATE USING (
    EXISTS (
      SELECT 1 FROM public.users u
      WHERE u.id = auth.uid() AND u.role IN ('moderator', 'admin')
    )
  );
