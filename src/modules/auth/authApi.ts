import type { AuthUser, TokenResponse } from './types';

const AUTH_STORAGE_KEY = 'digital_audit_auth_v1';
export const AUTH_EXPIRED_EVENT = 'digital-audit:auth-expired';
export const AUTH_REFRESHED_EVENT = 'digital-audit:auth-refreshed';

const USER_SCOPED_STORAGE_KEYS = [
  'digital_audit_workspaces_v1',
  'digital_audit_conversations_v1',
  'digital_audit_active_conversation_id_v1',
  'digital_audit_active_workspace_id_v1',
  'digital_audit_guidelines_v1',
];

export interface StoredAuth {
  access_token: string;
  refresh_token: string;
  user: AuthUser;
}

export function clearUserScopedStorage(): void {
  try {
    for (const key of USER_SCOPED_STORAGE_KEYS) {
      localStorage.removeItem(key);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getStoredAuth(): StoredAuth | null {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (parsed?.access_token && parsed?.user) return parsed as StoredAuth;
    return null;
  } catch {
    return null;
  }
}

export function setStoredAuth(data: StoredAuth | null): void {
  try {
    if (data) {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(data));
    } else {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getAccessToken(): string | null {
  return getStoredAuth()?.access_token ?? null;
}

let refreshPromise: Promise<string | null> | null = null;

async function tryRefreshAccessToken(): Promise<string | null> {
  const stored = getStoredAuth();
  if (!stored?.refresh_token) return null;

  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const res = await fetch('/api/auth/refresh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: stored.refresh_token }),
        });
        if (!res.ok) {
          setStoredAuth(null);
          clearUserScopedStorage();
          window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
          return null;
        }
        const data: TokenResponse = await res.json();
        setStoredAuth({
          access_token: data.access_token,
          refresh_token: data.refresh_token,
          user: data.user,
        });
        window.dispatchEvent(
          new CustomEvent<AuthUser>(AUTH_REFRESHED_EVENT, { detail: data.user })
        );
        return data.access_token;
      } catch {
        return null;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

export async function apiFetch(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers || undefined);
  const token = getAccessToken();
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let response = await fetch(input, { ...init, headers });
  if (response.status === 401 && token) {
    const nextToken = await tryRefreshAccessToken();
    if (nextToken) {
      headers.set('Authorization', `Bearer ${nextToken}`);
      response = await fetch(input, { ...init, headers });
    } else {
      setStoredAuth(null);
      clearUserScopedStorage();
      window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
    }
  }
  return response;
}

export async function loginUser(email: string, password: string): Promise<TokenResponse> {
  const previousUserId = getStoredAuth()?.user?.user_id;
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) {
    let msg = `Login failed (${res.status})`;
    try {
      const d = await res.json();
      if (d?.detail) msg = String(d.detail);
    } catch {
      // Ignore
    }
    throw new Error(msg);
  }
  const data: TokenResponse = await res.json();
  if (previousUserId && previousUserId !== data.user.user_id) {
    clearUserScopedStorage();
  }
  setStoredAuth({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    user: data.user,
  });
  return data;
}

export async function registerUser(
  email: string,
  password: string,
  fullName: string
): Promise<TokenResponse> {
  const previousUserId = getStoredAuth()?.user?.user_id;
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password, full_name: fullName }),
  });
  if (!res.ok) {
    let msg = `Registration failed (${res.status})`;
    try {
      const d = await res.json();
      if (d?.detail) msg = String(d.detail);
    } catch {
      // Ignore
    }
    throw new Error(msg);
  }
  const data: TokenResponse = await res.json();
  if (previousUserId && previousUserId !== data.user.user_id) {
    clearUserScopedStorage();
  }
  setStoredAuth({
    access_token: data.access_token,
    refresh_token: data.refresh_token,
    user: data.user,
  });
  return data;
}

export async function logoutUser(): Promise<void> {
  const stored = getStoredAuth();
  try {
    if (stored?.access_token) {
      await fetch('/api/auth/logout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${stored.access_token}`,
        },
        body: JSON.stringify({ refresh_token: stored.refresh_token }),
      });
    }
  } catch {
    // Best-effort server revocation
  } finally {
    setStoredAuth(null);
    clearUserScopedStorage();
  }
}

export async function fetchCurrentUser(): Promise<AuthUser | null> {
  if (!getAccessToken()) return null;
  const res = await apiFetch('/api/auth/me');
  if (res.status === 401 || res.status === 403) {
    return null;
  }
  if (!res.ok) {
    throw new Error(`Failed to load user profile (${res.status})`);
  }
  const me: AuthUser = await res.json();
  const stored = getStoredAuth();
  if (stored) {
    setStoredAuth({ ...stored, user: me });
  }
  return me;
}
