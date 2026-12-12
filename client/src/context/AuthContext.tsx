import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import {
  api,
  registerUserApi,
  TOKEN_KEY,
  UNAUTHORIZED_EVENT,
  type RegisterInput,
} from '../services/api';
import type { AuthUser } from '../types';

interface AuthContextValue {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (input: RegisterInput) => Promise<AuthUser>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  setUserState: (user: AuthUser) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

const THEME_KEY = 'campusly_theme';

function applyThemeClass(pref?: string | null) {
  const stored = pref || localStorage.getItem(THEME_KEY) || 'light';
  document.documentElement.classList.toggle('dark', stored === 'dark');
  if (pref) localStorage.setItem(THEME_KEY, pref);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState<boolean>(!!localStorage.getItem(TOKEN_KEY));

  useEffect(() => {
    applyThemeClass(localStorage.getItem(THEME_KEY));
  }, []);

  useEffect(() => {
    if (!localStorage.getItem(TOKEN_KEY)) return;
    api
      .get('/auth/me')
      .then((res) => {
        setUser(res.data.user);
        applyThemeClass(res.data.user?.themePreference);
      })
      .catch(() => localStorage.removeItem(TOKEN_KEY))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const onUnauthorized = () => setUser(null);
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    localStorage.setItem(TOKEN_KEY, res.data.token);
    setUser(res.data.user);
    applyThemeClass(res.data.user?.themePreference);
    return res.data.user as AuthUser;
  }, []);

  const register = useCallback(async (input: RegisterInput) => {
    const res = await registerUserApi(input);
    localStorage.setItem(TOKEN_KEY, res.token);
    setUser(res.user);
    applyThemeClass(res.user?.themePreference);
    return res.user;
  }, []);

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  const refreshUser = useCallback(async () => {
    const res = await api.get('/auth/me');
    setUser(res.data.user);
    applyThemeClass(res.data.user?.themePreference);
  }, []);

  const setUserState = useCallback((nextUser: AuthUser) => {
    setUser(nextUser);
    applyThemeClass(nextUser.themePreference);
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, register, logout, refreshUser, setUserState }),
    [user, loading, login, register, logout, refreshUser, setUserState]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
