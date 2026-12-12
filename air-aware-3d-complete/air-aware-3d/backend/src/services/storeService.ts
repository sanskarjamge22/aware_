import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { env } from '../config/env.js';

export interface StoredUser {
  id: string;
  email: string;
  fullName: string;
  passwordHash: string;
  role: 'citizen' | 'moderator' | 'admin';
  createdAt: string;
}

export interface UserPreferences {
  userId: string;
  preferredCityId: string;
  aqiAlertThreshold: number;
  reducedMotion: boolean;
  lowPower3d: boolean;
  healthProfile: 'general' | 'children' | 'older_adults' | 'asthma' | 'respiratory_heart' | 'outdoor_worker';
  emailNotifications: boolean;
  updatedAt: string;
}

export interface PollutionReport {
  id: string;
  userId: string;
  reporterName: string;
  cityId: string;
  category:
    | 'visible_smoke'
    | 'construction_dust'
    | 'unusual_burning'
    | 'industrial_emissions'
    | 'road_dust'
    | 'other';
  description: string;
  locationLabel: string;
  latitude: number | null;
  longitude: number | null;
  observedAt: string;
  imageUrl: string | null;
  verificationStatus: 'unverified' | 'under_review' | 'acknowledged' | 'rejected';
  moderatorNote: string | null;
  createdAt: string;
}

export interface NotificationLog {
  id: string;
  userId: string;
  cityId: string | null;
  channel: 'in_app' | 'email' | 'alert_banner';
  title: string;
  body: string;
  aqiAtTrigger: number | null;
  sentAt: string;
}

interface LocalDbState {
  users: StoredUser[];
  preferences: UserPreferences[];
  reports: PollutionReport[];
  notifications: NotificationLog[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'local-store.json');

let supabaseAdmin: SupabaseClient | null = null;
if (env.supabaseUrl && env.supabaseServiceRoleKey && !env.supabaseUrl.includes('your-project-ref')) {
  supabaseAdmin = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
    auth: { persistSession: false },
  });
}

export function isSupabaseConfigured(): boolean {
  return supabaseAdmin !== null;
}

async function readLocalDb(): Promise<LocalDbState> {
  try {
    const raw = await fs.readFile(DB_FILE, 'utf-8');
    return JSON.parse(raw) as LocalDbState;
  } catch {
    return { users: [], preferences: [], reports: [], notifications: [] };
  }
}

async function writeLocalDb(state: LocalDbState): Promise<void> {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(DB_FILE, JSON.stringify(state, null, 2), 'utf-8');
}

export async function createUser(email: string, fullName: string, password: string): Promise<StoredUser> {
  const normalizedEmail = email.trim().toLowerCase();
  const passwordHash = await bcrypt.hash(password, 12);
  const newUser: StoredUser = {
    id: crypto.randomUUID(),
    email: normalizedEmail,
    fullName: fullName.trim(),
    passwordHash,
    role: 'citizen',
    createdAt: new Date().toISOString(),
  };

  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin
      .from('users')
      .insert({
        id: newUser.id,
        email: newUser.email,
        full_name: newUser.fullName,
        password_hash: newUser.passwordHash,
        role: newUser.role,
      })
      .select('id, email, full_name, password_hash, role, created_at')
      .single();

    if (error) {
      throw new Error(error.message.includes('duplicate') ? 'Email already registered' : error.message);
    }

    await supabaseAdmin.from('user_preferences').insert({
      user_id: data.id,
      preferred_city_id: 'pune',
      aqi_alert_threshold: 200,
    });

    return {
      id: data.id,
      email: data.email,
      fullName: data.full_name,
      passwordHash: data.password_hash,
      role: data.role,
      createdAt: data.created_at,
    };
  }

  const db = await readLocalDb();
  if (db.users.some((u) => u.email === normalizedEmail)) {
    throw new Error('Email already registered');
  }
  db.users.push(newUser);
  db.preferences.push({
    userId: newUser.id,
    preferredCityId: 'pune',
    aqiAlertThreshold: 200,
    reducedMotion: false,
    lowPower3d: false,
    healthProfile: 'general',
    emailNotifications: false,
    updatedAt: new Date().toISOString(),
  });
  await writeLocalDb(db);
  return newUser;
}

export async function findUserByEmail(email: string): Promise<StoredUser | null> {
  const normalizedEmail = email.trim().toLowerCase();

  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin
      .from('users')
      .select('id, email, full_name, password_hash, role, created_at')
      .eq('email', normalizedEmail)
      .maybeSingle();
    if (error || !data) return null;
    return {
      id: data.id,
      email: data.email,
      fullName: data.full_name,
      passwordHash: data.password_hash,
      role: data.role,
      createdAt: data.created_at,
    };
  }

  const db = await readLocalDb();
  return db.users.find((u) => u.email === normalizedEmail) || null;
}

export async function findUserById(userId: string): Promise<StoredUser | null> {
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin
      .from('users')
      .select('id, email, full_name, password_hash, role, created_at')
      .eq('id', userId)
      .maybeSingle();
    if (error || !data) return null;
    return {
      id: data.id,
      email: data.email,
      fullName: data.full_name,
      passwordHash: data.password_hash,
      role: data.role,
      createdAt: data.created_at,
    };
  }

  const db = await readLocalDb();
  return db.users.find((u) => u.id === userId) || null;
}

export async function listAllUsers(): Promise<Array<Omit<StoredUser, 'passwordHash'>>> {
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin
      .from('users')
      .select('id, email, full_name, role, created_at')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error || !data) return [];
    return data.map((u: any) => ({
      id: u.id,
      email: u.email,
      fullName: u.full_name,
      role: u.role,
      createdAt: u.created_at,
    }));
  }

  const db = await readLocalDb();
  return db.users.map(({ passwordHash: _ph, ...safe }) => safe);
}

export async function updateUserRole(
  userId: string,
  role: StoredUser['role'],
): Promise<Omit<StoredUser, 'passwordHash'> | null> {
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin
      .from('users')
      .update({ role, updated_at: new Date().toISOString() })
      .eq('id', userId)
      .select('id, email, full_name, role, created_at')
      .maybeSingle();
    if (error || !data) return null;
    return {
      id: data.id,
      email: data.email,
      fullName: data.full_name,
      role: data.role,
      createdAt: data.created_at,
    };
  }

  const db = await readLocalDb();
  const user = db.users.find((u) => u.id === userId);
  if (!user) return null;
  user.role = role;
  await writeLocalDb(db);
  const { passwordHash: _ph, ...safe } = user;
  return safe;
}

export async function upsertSeededRoleUser(
  email: string,
  fullName: string,
  password: string,
  role: StoredUser['role'],
): Promise<Omit<StoredUser, 'passwordHash'>> {
  const existing = await findUserByEmail(email);
  if (existing) {
    const updated = await updateUserRole(existing.id, role);
    return updated!;
  }
  const created = await createUser(email, fullName, password);
  if (role !== 'citizen') {
    const updated = await updateUserRole(created.id, role);
    return updated!;
  }
  const { passwordHash: _ph, ...safe } = created;
  return safe;
}

export async function getUserPreferences(userId: string): Promise<UserPreferences> {
  const defaults: UserPreferences = {
    userId,
    preferredCityId: 'pune',
    aqiAlertThreshold: 200,
    reducedMotion: false,
    lowPower3d: false,
    healthProfile: 'general',
    emailNotifications: false,
    updatedAt: new Date().toISOString(),
  };

  if (supabaseAdmin) {
    const { data } = await supabaseAdmin
      .from('user_preferences')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle();
    if (!data) return defaults;
    return {
      userId: data.user_id,
      preferredCityId: data.preferred_city_id || 'pune',
      aqiAlertThreshold: data.aqi_alert_threshold ?? 200,
      reducedMotion: Boolean(data.reduced_motion),
      lowPower3d: Boolean(data.low_power_3d),
      healthProfile: data.health_profile || 'general',
      emailNotifications: Boolean(data.email_notifications),
      updatedAt: data.updated_at,
    };
  }

  const db = await readLocalDb();
  return db.preferences.find((p) => p.userId === userId) || defaults;
}

export async function upsertUserPreferences(
  userId: string,
  patch: Partial<Omit<UserPreferences, 'userId' | 'updatedAt'>>,
): Promise<UserPreferences> {
  const current = await getUserPreferences(userId);
  const next: UserPreferences = {
    ...current,
    ...patch,
    userId,
    updatedAt: new Date().toISOString(),
  };

  if (supabaseAdmin) {
    await supabaseAdmin.from('user_preferences').upsert({
      user_id: next.userId,
      preferred_city_id: next.preferredCityId,
      aqi_alert_threshold: next.aqiAlertThreshold,
      reduced_motion: next.reducedMotion,
      low_power_3d: next.lowPower3d,
      health_profile: next.healthProfile,
      email_notifications: next.emailNotifications,
      updated_at: next.updatedAt,
    });
    return next;
  }

  const db = await readLocalDb();
  const idx = db.preferences.findIndex((p) => p.userId === userId);
  if (idx >= 0) db.preferences[idx] = next;
  else db.preferences.push(next);
  await writeLocalDb(db);
  return next;
}

export async function listReports(cityId?: string): Promise<PollutionReport[]> {
  if (supabaseAdmin) {
    let query = supabaseAdmin
      .from('pollution_reports')
      .select('*, users(full_name)')
      .neq('verification_status', 'rejected')
      .order('created_at', { ascending: false })
      .limit(100);
    if (cityId) query = query.eq('city_id', cityId);
    const { data, error } = await query;
    if (error || !data) return [];
    return data.map((r: any) => ({
      id: r.id,
      userId: r.user_id,
      reporterName: r.users?.full_name || 'Citizen Reporter',
      cityId: r.city_id,
      category: r.category,
      description: r.description,
      locationLabel: r.location_label,
      latitude: r.latitude,
      longitude: r.longitude,
      observedAt: r.observed_at,
      imageUrl: r.image_url,
      verificationStatus: r.verification_status,
      moderatorNote: r.moderator_note,
      createdAt: r.created_at,
    }));
  }

  const db = await readLocalDb();
  return db.reports
    .filter((r) => r.verificationStatus !== 'rejected')
    .filter((r) => (!cityId ? true : r.cityId === cityId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function createReport(
  input: Omit<PollutionReport, 'id' | 'verificationStatus' | 'moderatorNote' | 'createdAt'>,
): Promise<PollutionReport> {
  const record: PollutionReport = {
    ...input,
    id: crypto.randomUUID(),
    verificationStatus: 'unverified',
    moderatorNote: null,
    createdAt: new Date().toISOString(),
  };

  if (supabaseAdmin) {
    const { error } = await supabaseAdmin.from('pollution_reports').insert({
      id: record.id,
      user_id: record.userId,
      city_id: record.cityId,
      category: record.category,
      description: record.description,
      location_label: record.locationLabel,
      latitude: record.latitude,
      longitude: record.longitude,
      observed_at: record.observedAt,
      image_url: record.imageUrl,
      verification_status: 'unverified',
    });
    if (error) throw new Error(error.message);
    return record;
  }

  const db = await readLocalDb();
  db.reports.push(record);
  await writeLocalDb(db);
  return record;
}

export async function updateReportModeration(
  reportId: string,
  status: PollutionReport['verificationStatus'],
  moderatorNote: string | null,
): Promise<PollutionReport | null> {
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin
      .from('pollution_reports')
      .update({ verification_status: status, moderator_note: moderatorNote })
      .eq('id', reportId)
      .select('*')
      .maybeSingle();
    if (error || !data) return null;
    return {
      id: data.id,
      userId: data.user_id,
      reporterName: 'Citizen Reporter',
      cityId: data.city_id,
      category: data.category,
      description: data.description,
      locationLabel: data.location_label,
      latitude: data.latitude,
      longitude: data.longitude,
      observedAt: data.observed_at,
      imageUrl: data.image_url,
      verificationStatus: data.verification_status,
      moderatorNote: data.moderator_note,
      createdAt: data.created_at,
    };
  }

  const db = await readLocalDb();
  const item = db.reports.find((r) => r.id === reportId);
  if (!item) return null;
  item.verificationStatus = status;
  item.moderatorNote = moderatorNote;
  await writeLocalDb(db);
  return item;
}

export async function listUserNotifications(userId: string): Promise<NotificationLog[]> {
  if (supabaseAdmin) {
    const { data } = await supabaseAdmin
      .from('notification_logs')
      .select('*')
      .eq('user_id', userId)
      .order('sent_at', { ascending: false })
      .limit(20);
    return (data || []).map((n: any) => ({
      id: n.id,
      userId: n.user_id,
      cityId: n.city_id,
      channel: n.channel,
      title: n.title,
      body: n.body,
      aqiAtTrigger: n.aqi_at_trigger,
      sentAt: n.sent_at,
    }));
  }

  const db = await readLocalDb();
  return db.notifications
    .filter((n) => n.userId === userId)
    .sort((a, b) => b.sentAt.localeCompare(a.sentAt))
    .slice(0, 20);
}
