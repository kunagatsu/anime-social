'use client';

import { getApiBaseUrl } from '@/lib/api/client';
import {
  AuthSession,
  AuthUser,
  clearStoredAccessToken,
  clearStoredUser,
  fetchMe,
  getStoredAccessToken,
  getStoredUser,
  login as apiLogin,
  register as apiRegister,
  setStoredAccessToken,
  setStoredUser,
} from '@/lib/auth';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

type AuthContextValue = {
  apiBaseUrl: string;
  accessToken: string | null;
  user: AuthUser | null;
  loading: boolean;
  login: (dto: { email: string; password: string }) => Promise<AuthSession>;
  register: (dto: {
    username: string;
    email: string;
    password: string;
    displayName?: string;
  }) => Promise<AuthSession>;
  logout: () => void;
  refreshMe: () => Promise<void>;
  authFetch: (path: string, init?: RequestInit) => Promise<Response>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const apiBaseUrl = useMemo(() => getApiBaseUrl(), []);
  const [accessToken, setAccessToken] = useState<string | null>(() => getStoredAccessToken());
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = accessToken;
    if (!token) {
      setLoading(false);
      return;
    }
    void (async () => {
      try {
        const me = await fetchMe(apiBaseUrl, token);
        setUser(me.user);
        setStoredUser(me.user);
      } catch {
        clearStoredAccessToken();
        clearStoredUser();
        setAccessToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    })();
  }, [apiBaseUrl, accessToken]);

  async function login(dto: { email: string; password: string }) {
    const session = await apiLogin(apiBaseUrl, dto);
    setStoredAccessToken(session.accessToken);
    setStoredUser(session.user);
    setAccessToken(session.accessToken);
    setUser(session.user);
    return session;
  }

  async function register(dto: {
    username: string;
    email: string;
    password: string;
    displayName?: string;
  }) {
    const session = await apiRegister(apiBaseUrl, dto);
    setStoredAccessToken(session.accessToken);
    setStoredUser(session.user);
    setAccessToken(session.accessToken);
    setUser(session.user);
    return session;
  }

  function logout() {
    clearStoredAccessToken();
    clearStoredUser();
    setAccessToken(null);
    setUser(null);
  }

  async function authFetch(path: string, init?: RequestInit) {
    const headers = new Headers(init?.headers ?? undefined);
    if (accessToken) headers.set('authorization', `Bearer ${accessToken}`);
    return fetch(`${apiBaseUrl}${path}`, { ...init, headers });
  }

  async function refreshMe() {
    const token = accessToken;
    if (!token) return;
    const me = await fetchMe(apiBaseUrl, token);
    setUser(me.user);
    setStoredUser(me.user);
  }

  const value: AuthContextValue = {
    apiBaseUrl,
    accessToken,
    user,
    loading,
    login,
    register,
    logout,
    refreshMe,
    authFetch,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
