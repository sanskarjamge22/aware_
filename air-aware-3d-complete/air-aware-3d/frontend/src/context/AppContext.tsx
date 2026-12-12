import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, getStoredToken, setStoredToken } from '../services/api';
import {
  CityAirQualityData,
  CityMetadata,
  UserPreferences,
  UserProfile,
} from '../types/airAware';

interface AppContextValue {
  cities: CityMetadata[];
  selectedCityId: string;
  setSelectedCityId: (cityId: string) => void;
  activeCityData: CityAirQualityData | null;
  activeLoading: boolean;
  activeError: string | null;
  refreshActiveCity: (force?: boolean) => Promise<void>;
  snapshots: CityAirQualityData[];
  snapshotsLoading: boolean;
  loadSnapshots: () => Promise<void>;
  userLocation: { lat: number; lon: number } | null;
  requestUserLocation: () => void;
  user: UserProfile | null;
  preferences: UserPreferences | null;
  reducedMotion: boolean;
  setReducedMotion: (val: boolean) => void;
  lowPower3d: boolean;
  setLowPower3d: (val: boolean) => void;
  loginSession: (token: string, user: UserProfile) => void;
  logoutSession: () => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [cities, setCities] = useState<CityMetadata[]>([]);
  const [selectedCityId, setSelectedCityIdState] = useState<string>(() => {
    try {
      return localStorage.getItem('airaware_selected_city') || 'pune';
    } catch {
      return 'pune';
    }
  });
  const [activeCityData, setActiveCityData] = useState<CityAirQualityData | null>(null);
  const [activeLoading, setActiveLoading] = useState<boolean>(true);
  const [activeError, setActiveError] = useState<string | null>(null);

  const [snapshots, setSnapshots] = useState<CityAirQualityData[]>([]);
  const [snapshotsLoading, setSnapshotsLoading] = useState<boolean>(false);

  const [userLocation, setUserLocation] = useState<{ lat: number; lon: number } | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);

  const [reducedMotion, setReducedMotionState] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('airaware_reduced_motion');
      if (saved !== null) return saved === 'true';
      return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    } catch {
      return false;
    }
  });

  const [lowPower3d, setLowPower3dState] = useState<boolean>(() => {
    try {
      return localStorage.getItem('airaware_low_power_3d') === 'true';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    document.documentElement.classList.toggle('reduced-motion', reducedMotion);
  }, [reducedMotion]);

  const setReducedMotion = useCallback((val: boolean) => {
    setReducedMotionState(val);
    try {
      localStorage.setItem('airaware_reduced_motion', String(val));
    } catch {}
  }, []);

  const setLowPower3d = useCallback((val: boolean) => {
    setLowPower3dState(val);
    try {
      localStorage.setItem('airaware_low_power_3d', String(val));
    } catch {}
  }, []);

  const setSelectedCityId = useCallback((cityId: string) => {
    setSelectedCityIdState(cityId);
    try {
      localStorage.setItem('airaware_selected_city', cityId);
    } catch {}
  }, []);

  // Load city registry on boot
  useEffect(() => {
    api
      .getCities()
      .then((res) => setCities(res.cities))
      .catch(() => {});
  }, []);

  // Restore session if token exists
  useEffect(() => {
    if (!getStoredToken()) return;
    api
      .getMe()
      .then((res) => {
        setUser(res.user);
        setPreferences(res.preferences);
        if (res.preferences?.reducedMotion) setReducedMotion(true);
        if (res.preferences?.lowPower3d) setLowPower3d(true);
      })
      .catch(() => {
        setStoredToken(null);
      });
  }, [setLowPower3d, setReducedMotion]);

  const refreshActiveCity = useCallback(
    async (force = false) => {
      setActiveLoading(true);
      setActiveError(null);
      try {
        const data = await api.getCityAirQuality(selectedCityId, {
          lat: userLocation?.lat,
          lon: userLocation?.lon,
          refresh: force,
        });
        setActiveCityData(data);
      } catch (err) {
        setActiveError(err instanceof Error ? err.message : 'Unable to fetch air quality data.');
      } finally {
        setActiveLoading(false);
      }
    },
    [selectedCityId, userLocation],
  );

  useEffect(() => {
    refreshActiveCity(false);
  }, [refreshActiveCity]);

  const loadSnapshots = useCallback(async () => {
    setSnapshotsLoading(true);
    try {
      const res = await api.getSnapshotAll(false);
      setSnapshots(res.cities);
    } catch {
      // keep existing snapshots if any
    } finally {
      setSnapshotsLoading(false);
    }
  }, []);

  const requestUserLocation = useCallback(() => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserLocation({ lat: pos.coords.latitude, lon: pos.coords.longitude });
      },
      () => {},
      { enableHighAccuracy: false, timeout: 6000 },
    );
  }, []);

  const loginSession = useCallback((token: string, nextUser: UserProfile) => {
    setStoredToken(token);
    setUser(nextUser);
    api
      .getMe()
      .then((res) => setPreferences(res.preferences))
      .catch(() => {});
  }, []);

  const logoutSession = useCallback(() => {
    setStoredToken(null);
    setUser(null);
    setPreferences(null);
  }, []);

  return (
    <AppContext.Provider
      value={{
        cities,
        selectedCityId,
        setSelectedCityId,
        activeCityData,
        activeLoading,
        activeError,
        refreshActiveCity,
        snapshots,
        snapshotsLoading,
        loadSnapshots,
        userLocation,
        requestUserLocation,
        user,
        preferences,
        reducedMotion,
        setReducedMotion,
        lowPower3d,
        setLowPower3d,
        loginSession,
        logoutSession,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
