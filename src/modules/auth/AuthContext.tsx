import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AUTH_EXPIRED_EVENT,
  AUTH_REFRESHED_EVENT,
  clearUserScopedStorage,
  fetchCurrentUser,
  getStoredAuth,
  loginUser,
  logoutUser,
  registerUser,
  setStoredAuth,
} from './authApi';
import type { AuthUser } from './types';

export interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  isProfileLoading: boolean;
  authError: string | null;
  profileError: string | null;
  login: (email: string, password: string) => Promise<AuthUser>;
  register: (email: string, password: string, fullName: string) => Promise<AuthUser>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AuthUser | null>(() => getStoredAuth()?.user ?? null);
  const [isAuthLoading, setIsAuthLoading] = useState(false);
  const [isProfileLoading, setIsProfileLoading] = useState<boolean>(() =>
    Boolean(getStoredAuth()?.access_token)
  );
  const [authError, setAuthError] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const loadProfile = useCallback(async () => {
    if (!getStoredAuth()?.access_token) {
      setIsProfileLoading(false);
      setProfileError(null);
      return;
    }
    setIsProfileLoading(true);
    setProfileError(null);
    try {
      const me = await fetchCurrentUser();
      if (me) {
        setUser(me);
        setProfileError(null);
      } else {
        setStoredAuth(null);
        clearUserScopedStorage();
        setUser(null);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unable to load user profile';
      setProfileError(msg);
    } finally {
      setIsProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    const onExpired = () => {
      setUser(null);
      setIsProfileLoading(false);
      setProfileError(null);
      setAuthError('Your session has expired. Please sign in again.');
    };
    const onRefreshed = (event: Event) => {
      const customEvent = event as CustomEvent<AuthUser>;
      if (customEvent.detail) {
        setUser(customEvent.detail);
        setProfileError(null);
      }
    };
    window.addEventListener(AUTH_EXPIRED_EVENT, onExpired);
    window.addEventListener(AUTH_REFRESHED_EVENT, onRefreshed);
    return () => {
      window.removeEventListener(AUTH_EXPIRED_EVENT, onExpired);
      window.removeEventListener(AUTH_REFRESHED_EVENT, onRefreshed);
    };
  }, []);

  useEffect(() => {
    if (!getStoredAuth()?.access_token) {
      setIsProfileLoading(false);
      return;
    }
    let cancelled = false;
    setIsProfileLoading(true);
    setProfileError(null);
    fetchCurrentUser()
      .then((me) => {
        if (cancelled) return;
        if (me) {
          setUser(me);
          setProfileError(null);
        } else {
          setStoredAuth(null);
          clearUserScopedStorage();
          setUser(null);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : 'Unable to load user profile';
        setProfileError(msg);
      })
      .finally(() => {
        if (!cancelled) {
          setIsProfileLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setIsAuthLoading(true);
    setAuthError(null);
    setProfileError(null);
    try {
      const res = await loginUser(email, password);
      setUser(res.user);
      return res.user;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Login failed';
      setAuthError(msg);
      throw err;
    } finally {
      setIsAuthLoading(false);
    }
  }, []);

  const register = useCallback(async (email: string, password: string, fullName: string) => {
    setIsAuthLoading(true);
    setAuthError(null);
    setProfileError(null);
    try {
      const res = await registerUser(email, password, fullName);
      setUser(res.user);
      return res.user;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Registration failed';
      setAuthError(msg);
      throw err;
    } finally {
      setIsAuthLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await logoutUser();
    setUser(null);
    setAuthError(null);
    setProfileError(null);
    setIsProfileLoading(false);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: Boolean(user),
        isAuthLoading,
        isProfileLoading,
        authError,
        profileError,
        login,
        register,
        logout,
        refreshProfile: loadProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuthContext(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuthContext must be used within an AuthProvider');
  }
  return ctx;
}
