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
  const [offline, setOffline] = useState(false);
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
      .catch(() => {
        if (localStorage.getItem(TOKEN_KEY)) setOffline(true);
      })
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

  if (offline) return (
    <main className="grid min-h-screen place-items-center">
      <div className="campus-card p-8 space-y-4" role="alert">
        <h1 className="text-xl font-bold">Unable to connect to Campusly</h1>
        <p>Your session is saved. Check your connection and try again.</p>
        <button className="campus-btn-dark rounded-xl px-4 py-2" onClick={() => location.reload()}>Retry</button>
      </div>
    </main>
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
