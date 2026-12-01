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
  const isRefreshingRef = useRef<boolean>(false);
  const refreshPromiseRef = useRef<Promise<boolean> | null>(null);

  // Silently calls /api/auth/refresh to exchange refresh token for new access & rotated refresh token
  const rotateTokens = useCallback(async (): Promise<boolean> => {
    if (isRefreshingRef.current && refreshPromiseRef.current) {
      return refreshPromiseRef.current;
    }

    isRefreshingRef.current = true;
    refreshPromiseRef.current = (async () => {
      try {
        const res = await fetch('/api/auth/refresh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' }
        });

        if (res.ok) {
          const data = await res.json();
          if (data.success && data.user) {
            setUser(data.user);
            localStorage.setItem('godown_user', JSON.stringify(data.user));
            return true;
          }
        }
        return false;
      } catch (err) {
        console.warn('Silent token rotation network warning:', err);
        return false;
      } finally {
        isRefreshingRef.current = false;
        refreshPromiseRef.current = null;
      }
    })();

    return refreshPromiseRef.current;
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me');
      if (res.ok) {
        const data = await res.json();
        if (data.success && data.user) {
          setUser(data.user);
          localStorage.setItem('godown_user', JSON.stringify(data.user));
          return;
        }
      }

      // If access token expired (401), attempt silent token rotation before giving up!
      if (res.status === 401) {
        const refreshed = await rotateTokens();
        if (refreshed) {
          return;
        }
      }

      setUser(null);
      localStorage.removeItem('godown_user');
      if (res.status === 401 && typeof window !== 'undefined' && !window.location.pathname.startsWith('/login')) {
        window.location.replace(`/login?from=${encodeURIComponent(window.location.pathname)}`);
      }
    } catch (err) {
      console.error('Failed to load session user:', err);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, [rotateTokens]);

  // Global window.fetch interceptor: catches any 401 on internal APIs, rotates tokens, and retries request
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const originalFetch = window.fetch;

    window.fetch = async function (...args) {
      const [resource] = args;
      const url = typeof resource === 'string' 
        ? resource 
        : resource instanceof Request 
          ? resource.url 
          : '';

      const response = await originalFetch.apply(this, args);

      // If an application API returned 401 and it is not an auth endpoint, auto-refresh and retry
      if (
        response.status === 401 && 
        url.includes('/api/') && 
        !url.includes('/api/auth/')
      ) {
        const rotated = await rotateTokens();
        if (rotated) {
          // Retry the original request seamlessly with the newly rotated access token!
          return originalFetch.apply(this, args);
        } else {
          setUser(null);
          localStorage.removeItem('godown_user');
          if (!window.location.pathname.startsWith('/login')) {
            window.location.replace(`/login?from=${encodeURIComponent(window.location.pathname)}`);
          }
        }
      }

      return response;
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, [rotateTokens]);

  useEffect(() => {
    const timer = setTimeout(() => {
      refreshUser();
    }, 0);

    const handleSync = () => {
      refreshUser();
    };
    window.addEventListener('focus', handleSync);
    window.addEventListener('storage', handleSync);

    // Periodic check every 15 seconds to keep user state synced
    const syncInterval = setInterval(() => {
      refreshUser();
    }, 15000);

    // Proactive token refresh every 20 minutes (before the 30-minute access token expires)
    const proactiveRefreshInterval = setInterval(() => {
      rotateTokens();
    }, 20 * 60 * 1000);

    return () => {
      clearTimeout(timer);
      clearInterval(syncInterval);
      clearInterval(proactiveRefreshInterval);
      window.removeEventListener('focus', handleSync);
      window.removeEventListener('storage', handleSync);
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
