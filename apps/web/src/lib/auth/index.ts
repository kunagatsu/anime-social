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

export function getStoredAccessToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setStoredAccessToken(token: string) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(TOKEN_KEY, token);
}

export function clearStoredAccessToken() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(TOKEN_KEY);
}

export function getStoredUser(): AuthUser | null {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
}

export function setStoredUser(user: AuthUser) {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(USER_KEY, JSON.stringify(user));
}

export function clearStoredUser() {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(USER_KEY);
}

async function readErrorMessage(res: Response) {
  try {
    const json = (await res.json()) as { message?: string | string[] };
    const msg = json?.message;
    if (Array.isArray(msg)) return msg.join(', ');
    if (typeof msg === 'string' && msg.trim()) return msg;
  } catch {
    // ignore
  }
  try {
    const text = await res.text();
    if (text.trim()) return text;
  } catch {
    // ignore
  }
  return `HTTP ${res.status}`;
}

export async function fetchMe(apiBaseUrl: string, accessToken: string) {
  const res = await fetch(`${apiBaseUrl}/api/auth/me`, {
    headers: { authorization: `Bearer ${accessToken}` },
    cache: 'no-store',
  });
  if (!res.ok) throw new Error(`Me failed: ${res.status}`);
  return (await res.json()) as { user: AuthUser };
}

export async function login(
  apiBaseUrl: string,
  dto: { email: string; password: string },
): Promise<AuthSession> {
  const res = await fetch(`${apiBaseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(dto),
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res));
  }
  return (await res.json()) as AuthSession;
}

export async function register(
  apiBaseUrl: string,
  dto: { username: string; email: string; password: string; displayName?: string },
): Promise<AuthSession> {
  const res = await fetch(`${apiBaseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(dto),
  });
  if (!res.ok) {
    throw new Error(await readErrorMessage(res));
  }
  return (await res.json()) as AuthSession;
}

export * from './return-to';
