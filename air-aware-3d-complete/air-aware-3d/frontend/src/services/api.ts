import {
  AssistantReply,
  CityAirQualityData,
  CityMetadata,
  DetectiveReport,
  PollutionReport,
  PredictionResponse,
  UserPreferences,
  UserProfile,
} from '../types/airAware';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '/api';

const TOKEN_KEY = 'airaware_auth_token';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // ignore storage restriction
  }
}

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = getStoredToken();
  const headers = new Headers(init.headers);
  if (token) headers.set('Authorization', `Bearer ${token}`);
  if (!(init.body instanceof FormData) && !headers.has('Content-Type') && init.body) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(`${API_BASE}${path}`, { ...init, headers });
  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(json?.error || `Request failed with status ${res.status}`);
  }
  return json as T;
}

export const api = {
  health: () => apiFetch<{ status: string; databaseMode: string; mlServiceStatus: string; cityCount: number }>('/health'),
  getCities: (params?: { q?: string; maharashtra?: boolean }) => {
    const qs = new URLSearchParams();
    if (params?.q) qs.set('q', params.q);
    if (params?.maharashtra) qs.set('maharashtra', 'true');
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch<{ count: number; cities: CityMetadata[] }>(`/cities${suffix}`);
  },
  getCityAirQuality: (cityId: string, opts?: { lat?: number; lon?: number; refresh?: boolean }) => {
    const qs = new URLSearchParams();
    if (opts?.lat !== undefined) qs.set('lat', String(opts.lat));
    if (opts?.lon !== undefined) qs.set('lon', String(opts.lon));
    if (opts?.refresh) qs.set('refresh', 'true');
    const suffix = qs.toString() ? `?${qs.toString()}` : '';
    return apiFetch<CityAirQualityData>(`/air-quality/${encodeURIComponent(cityId)}${suffix}`);
  },
  getSnapshotAll: (maharashtraOnly = false) =>
    apiFetch<{ count: number; fetchedAt: string; cities: CityAirQualityData[] }>(
      `/air-quality/snapshot/all${maharashtraOnly ? '?maharashtra=true' : ''}`,
    ),
  getPrediction: (cityId: string) =>
    apiFetch<PredictionResponse>(`/predict/${encodeURIComponent(cityId)}`),
  getDetective: (cityId: string) =>
    apiFetch<DetectiveReport>(`/detective/${encodeURIComponent(cityId)}`),
  askAssistant: (question: string, cityId: string) =>
    apiFetch<AssistantReply>('/assistant/ask', {
      method: 'POST',
      body: JSON.stringify({ question, cityId }),
    }),
  register: (payload: { email: string; fullName: string; password: string }) =>
    apiFetch<{ token: string; user: UserProfile }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  login: (payload: { email: string; password: string }) =>
    apiFetch<{ token: string; user: UserProfile }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getMe: () =>
    apiFetch<{ user: UserProfile; preferences: UserPreferences; notifications: any[] }>('/auth/me'),
  updatePreferences: (patch: Partial<UserPreferences>) =>
    apiFetch<{ preferences: UserPreferences }>('/preferences', {
      method: 'PUT',
      body: JSON.stringify(patch),
    }),
  getReports: (cityId?: string) =>
    apiFetch<{ count: number; disclaimer: string; reports: PollutionReport[] }>(
      `/reports${cityId ? `?cityId=${encodeURIComponent(cityId)}` : ''}`,
    ),
  submitReport: (formData: FormData) =>
    apiFetch<{ report: PollutionReport; message: string }>('/reports', {
      method: 'POST',
      body: formData,
    }),
  moderateReport: (
    reportId: string,
    payload: { status: PollutionReport['verificationStatus']; moderatorNote?: string | null },
  ) =>
    apiFetch<{ report: PollutionReport }>(`/reports/${encodeURIComponent(reportId)}/moderate`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    }),
  getAdminUsers: () =>
    apiFetch<{ count: number; users: Array<UserProfile & { createdAt: string }> }>('/admin/users'),
  updateUserRole: (userId: string, role: UserProfile['role']) =>
    apiFetch<{ user: UserProfile }>(`/admin/users/${encodeURIComponent(userId)}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    }),
};
