'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';

export interface AuthUser {
  id: string;
  name: string;
  phone: string;
  role: 'super_admin' | 'admin' | 'manager' | 'staff';
  branch: string;
  allowedMenus?: string[];
  menuOrder?: string[];
}

export interface LoginResult {
  success: boolean;
  error?: string;
  user?: AuthUser;
  isFirstTimeSetup?: boolean;
  lockedOut?: boolean;
  retryAfterSeconds?: number;
  attemptsRemaining?: number;
}

interface AuthContextType {
  user: AuthUser | null;
  isLoading: boolean;
  login: (phone: string, password: string) => Promise<LoginResult>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
  rotateTokens: () => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

type RefreshResult =
  | { status: 'ok'; user: AuthUser }
  | { status: 'unauthorized' }
  | { status: 'transient_error' };

type PatchedFetch = typeof window.fetch & {
  __godownWrapped?: boolean;
  __godownOriginalFetch?: typeof window.fetch;
};

let sharedRefreshPromise: Promise<RefreshResult> | null = null;
let onUserRefreshedHandler: ((user: AuthUser) => void) | null = null;
let onSessionInvalidatedHandler: (() => void) | null = null;

function getRawFetch(): typeof window.fetch {
  if (typeof window === 'undefined') return fetch;
  const currentFetch = window.fetch as PatchedFetch;
  return currentFetch.__godownOriginalFetch ?? currentFetch;
}

async function performTokenRefresh(): Promise<RefreshResult> {
  if (sharedRefreshPromise) {
    return sharedRefreshPromise;
  }

  sharedRefreshPromise = (async (): Promise<RefreshResult> => {
    try {
      const baseFetch = getRawFetch();
      const res = await baseFetch.call(window, '/api/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
      });

      if (res.ok) {
        const data = await res.json();
        if (data?.success && data?.user) {
          try {
            localStorage.setItem('godown_user', JSON.stringify(data.user));
          } catch {
            // Ignore localStorage quota/private mode errors
          }
          onUserRefreshedHandler?.(data.user);
          return { status: 'ok', user: data.user };
        }
        return { status: 'transient_error' };
      }

      // Only explicit 401/403 means the refresh token itself is missing, expired, or revoked
      if (res.status === 401 || res.status === 403) {
        return { status: 'unauthorized' };
      }

      return { status: 'transient_error' };
    } catch (err) {
      console.warn('Silent token rotation transient error:', err);
      return { status: 'transient_error' };
    } finally {
      sharedRefreshPromise = null;
    }
  })();

  return sharedRefreshPromise;
}

function installGlobalFetchInterceptor() {
  if (typeof window === 'undefined') return;

  const currentFetch = window.fetch as PatchedFetch;
  const originalFetch = currentFetch.__godownOriginalFetch ?? currentFetch;

  const wrappedFetch: PatchedFetch = async function (
    input: RequestInfo | URL,
    init?: RequestInit
  ): Promise<Response> {
    const url =
      typeof input === 'string'
        ? input
        : input instanceof URL
          ? input.href
          : input instanceof Request
            ? input.url
            : '';

    const isSameOrigin = url.startsWith('/') || url.startsWith(window.location.origin);
    const isProtectedApiCall = isSameOrigin && url.includes('/api/') && !url.includes('/api/auth/');

    let retryRequest: Request | null = null;
    if (isProtectedApiCall && input instanceof Request) {
      try {
        retryRequest = input.clone();
      } catch {
        retryRequest = null;
      }
    }

    const response = await originalFetch.call(window, input, init);

    if (response.status === 401 && isProtectedApiCall) {
      const refreshResult = await performTokenRefresh();
      if (refreshResult.status === 'ok') {
        return originalFetch.call(window, retryRequest ?? input, init);
      }
      if (refreshResult.status === 'unauthorized') {
        if (onSessionInvalidatedHandler) {
          onSessionInvalidatedHandler();
        } else {
          try {
            localStorage.removeItem('godown_user');
          } catch {
            // Ignore storage errors
          }
          if (!window.location.pathname.startsWith('/login')) {
            window.location.replace(`/login?from=${encodeURIComponent(window.location.pathname)}`);
          }
        }
      }
    }

    return response;
  };

  wrappedFetch.__godownWrapped = true;
  wrappedFetch.__godownOriginalFetch = originalFetch;
  window.fetch = wrappedFetch;
}

if (typeof window !== 'undefined') {
  installGlobalFetchInterceptor();
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(() => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('godown_user');
        if (stored) {
          return JSON.parse(stored);
        }
      } catch {
        // ignore
      }
    }
    return null;
  });
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const userRef = useRef<AuthUser | null>(user);

  useEffect(() => {
    userRef.current = user;
  }, [user]);

  const invalidateSession = useCallback(() => {
    setUser(null);
    try {
      localStorage.removeItem('godown_user');
    } catch {
      // Ignore storage errors
    }
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
      window.location.replace(`/login?from=${encodeURIComponent(window.location.pathname)}`);
    }
  }, []);

  // Register interceptor callbacks for live React state sync and safe revocation redirect
  useEffect(() => {
    installGlobalFetchInterceptor();

    const handleUserRefreshed = (refreshedUser: AuthUser) => {
      setUser(refreshedUser);
    };

    onUserRefreshedHandler = handleUserRefreshed;
    onSessionInvalidatedHandler = invalidateSession;

    return () => {
      if (onUserRefreshedHandler === handleUserRefreshed) {
        onUserRefreshedHandler = null;
      }
      if (onSessionInvalidatedHandler === invalidateSession) {
        onSessionInvalidatedHandler = null;
      }
    };
  }, [invalidateSession]);

  // Silently calls /api/auth/refresh to exchange refresh token for new access & rotated refresh token
  const rotateTokens = useCallback(async (): Promise<boolean> => {
    const result = await performTokenRefresh();
    if (result.status === 'ok') {
      setUser(result.user);
      return true;
    }
    if (result.status === 'unauthorized') {
      invalidateSession();
    }
    return false;
  }, [invalidateSession]);

  const refreshUser = useCallback(async () => {
    try {
      const baseFetch = getRawFetch();
      const res = await baseFetch.call(window, '/api/auth/me', {
        credentials: 'same-origin',
      });

      if (res.ok) {
        const data = await res.json();
        if (data.success && data.user) {
          setUser(data.user);
          try {
            localStorage.setItem('godown_user', JSON.stringify(data.user));
          } catch {
            // Ignore storage errors
          }
          return;
        }
      }

      // If /api/auth/me returned 401/403, try silent refresh token rotation before logging out
      if (res.status === 401 || res.status === 403) {
        const refreshResult = await performTokenRefresh();
        if (refreshResult.status === 'ok') {
          setUser(refreshResult.user);
          return;
        }
        if (refreshResult.status === 'unauthorized') {
          invalidateSession();
        }
      }
      // On transient errors (500, 502, 503, network failure), preserve current session cleanly
    } catch (err) {
      console.warn('Transient error checking session user (keeping active session):', err);
    } finally {
      setIsLoading(false);
    }
  }, [invalidateSession]);

  useEffect(() => {
    const timer = setTimeout(() => {
      refreshUser();
    }, 0);

    const handleFocus = () => {
      refreshUser();
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        refreshUser();
      }
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key !== 'godown_user') return;
      if (event.newValue === null) {
        setUser(null);
        if (!window.location.pathname.startsWith('/login')) {
          window.location.replace(`/login?from=${encodeURIComponent(window.location.pathname)}`);
        }
        return;
      }
      try {
        const syncedUser = JSON.parse(event.newValue) as AuthUser;
        setUser(syncedUser);
      } catch {
        refreshUser();
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('storage', handleStorage);

    // Periodic check every 30 seconds to keep user state and permissions synced
    const syncInterval = setInterval(() => {
      refreshUser();
    }, 30000);

    // Proactive token refresh every 25 minutes (well before 1-hour access token expires)
    const proactiveRefreshInterval = setInterval(() => {
      if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/login') && userRef.current) {
        rotateTokens();
      }
    }, 25 * 60 * 1000);

    return () => {
      clearTimeout(timer);
      clearInterval(syncInterval);
      clearInterval(proactiveRefreshInterval);
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('storage', handleStorage);
    };
  }, [refreshUser, rotateTokens]);

  const login = async (phone: string, password: string) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, password })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        return { 
          success: false, 
          error: data.error || 'Login failed',
          lockedOut: Boolean(data.lockedOut),
          retryAfterSeconds: typeof data.retryAfterSeconds === 'number' ? data.retryAfterSeconds : undefined,
          attemptsRemaining: typeof data.attemptsRemaining === 'number' ? data.attemptsRemaining : undefined
        };
      }

      setUser(data.user);
      localStorage.setItem('godown_user', JSON.stringify(data.user));
      return { 
        success: true, 
        user: data.user,
        isFirstTimeSetup: Boolean(data.isFirstTimeSetup) 
      };
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Network error during login';
      return { success: false, error: message };
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setUser(null);
      localStorage.removeItem('godown_user');
      if (typeof document !== 'undefined') {
        document.cookie = 'auth_token=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT';
        document.cookie = 'refresh_token=; path=/; max-age=0; expires=Thu, 01 Jan 1970 00:00:00 GMT';
      }
      window.location.replace('/login?logout=1');
    }
  };

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout, refreshUser, rotateTokens }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
