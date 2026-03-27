import { getApiBaseUrl } from '@/config/api';
import * as SecureStore from 'expo-secure-store';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type AuthUser = {
  id: string;
  username: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  bannerUrl: string | null;
  accentColor: string | null;
  onboardingCompleted: boolean;
};

export type AuthSession = {
  accessToken: string;
  user: AuthUser;
};

const TOKEN_KEY = 'anime_social_access_token';
const USER_KEY = 'anime_social_user';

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
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
  authFetch: (path: string, init?: RequestInit) => Promise<Response>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const apiBaseUrl = useMemo(() => getApiBaseUrl(), []);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let canceled = false;
    async function init() {
      try {
        const [token, cachedUser] = await Promise.all([
          SecureStore.getItemAsync(TOKEN_KEY),
          SecureStore.getItemAsync(USER_KEY),
        ]);
        if (canceled) return;
        if (!token) {
          setLoading(false);
          return;
        }
        setAccessToken(token);
        if (cachedUser) {
          try {
            setUser(JSON.parse(cachedUser) as AuthUser);
          } catch {
            // ignore
          }
        }
        const meRes = await fetch(`${apiBaseUrl}/api/auth/me`, {
          headers: { authorization: `Bearer ${token}` },
        });
        if (!meRes.ok) throw new Error('me failed');
        const json = (await meRes.json()) as { user: AuthUser };
        await SecureStore.setItemAsync(USER_KEY, JSON.stringify(json.user));
        if (!canceled) setUser(json.user);
      } catch {
        await SecureStore.deleteItemAsync(TOKEN_KEY);
        await SecureStore.deleteItemAsync(USER_KEY);
        if (!canceled) {
          setAccessToken(null);
          setUser(null);
        }
      } finally {
        if (!canceled) setLoading(false);
      }
    }
    void init();
    return () => {
      canceled = true;
    };
  }, [apiBaseUrl]);

  async function refreshMe() {
    const token = accessToken;
    if (!token) return;
    const meRes = await fetch(`${apiBaseUrl}/api/auth/me`, {
      headers: { authorization: `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!meRes.ok) throw new Error('me failed');
    const json = (await meRes.json()) as { user: AuthUser };
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(json.user));
    setUser(json.user);
  }

  async function login(dto: { email: string; password: string }) {
    const res = await fetch(`${apiBaseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      const raw = await res.text().catch(() => '');
      let message: string | null = null;
      try {
        const json = JSON.parse(raw) as { message?: string | string[] };
        const msg = json?.message;
        if (Array.isArray(msg)) message = msg.join(', ');
        else if (typeof msg === 'string' && msg.trim()) message = msg;
      } catch {
        // ignore parse errors
      }
      throw new Error(message ?? raw ?? `Login failed: ${res.status}`);
    }
    const session = (await res.json()) as AuthSession;
    await SecureStore.setItemAsync(TOKEN_KEY, session.accessToken);
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(session.user));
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
    const res = await fetch(`${apiBaseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(dto),
    });
    if (!res.ok) {
      const raw = await res.text().catch(() => '');
      let message: string | null = null;
      try {
        const json = JSON.parse(raw) as { message?: string | string[] };
        const msg = json?.message;
        if (Array.isArray(msg)) message = msg.join(', ');
        else if (typeof msg === 'string' && msg.trim()) message = msg;
      } catch {
        // ignore parse errors
      }
      throw new Error(message ?? raw ?? `Register failed: ${res.status}`);
    }
    const session = (await res.json()) as AuthSession;
    await SecureStore.setItemAsync(TOKEN_KEY, session.accessToken);
    await SecureStore.setItemAsync(USER_KEY, JSON.stringify(session.user));
    setAccessToken(session.accessToken);
    setUser(session.user);
    return session;
  }

  async function logout() {
    await SecureStore.deleteItemAsync(TOKEN_KEY);
    await SecureStore.deleteItemAsync(USER_KEY);
    setAccessToken(null);
    setUser(null);
  }

  async function authFetch(path: string, init?: RequestInit) {
    const headers = new Headers(init?.headers ?? undefined);
    if (accessToken) headers.set('authorization', `Bearer ${accessToken}`);
    return fetch(`${apiBaseUrl}${path}`, { ...init, headers });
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
