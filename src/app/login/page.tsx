'use client';

import React, { useState, useEffect, useCallback, Suspense } from 'react';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { 
  Phone, 
  Lock, 
  Eye, 
  EyeOff, 
  ArrowRight, 
  AlertCircle, 
  Sun, 
  Moon,
  CheckCircle2,
  Clock,
  ShieldAlert
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

const emptySubscribe = () => () => {};

function useMounted() {
  return React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

function LoginContent() {
  const mounted = useMounted();
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const [attemptsRemaining, setAttemptsRemaining] = useState<number | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    const saved = localStorage.getItem('theme') as 'dark' | 'light';
    if (saved && (saved === 'dark' || saved === 'light')) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setTheme(saved);
      document.documentElement.setAttribute('data-theme', saved);
      if (saved === 'dark') {
        document.documentElement.classList.add('dark');
      } else {
        document.documentElement.classList.remove('dark');
      }
    }
  }, []);

  const { login, user } = useAuth();
  const searchParams = useSearchParams();

  const resolveRedirectTarget = useCallback((role?: string) => {
    const defaultTarget = role === 'staff' ? '/billing' : '/overview';
    const fromParam = searchParams?.get('from');
    if (!fromParam || !fromParam.startsWith('/') || fromParam.startsWith('/login')) {
      return defaultTarget;
    }
    if (role === 'staff' && fromParam.startsWith('/overview')) {
      return '/billing';
    }
    return fromParam;
  }, [searchParams]);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    if (user && !isSubmitting && !searchParams?.has('logout')) {
      window.location.replace(resolveRedirectTarget(user.role));
    }
  }, [user, isSubmitting, searchParams, resolveRedirectTarget]);

  // Guard against browser Back-Forward Cache (bfcache) restoring a stale login snapshot
  useEffect(() => {
    const handlePageShow = (event: PageTransitionEvent) => {
      if (event.persisted) {
        const stored = localStorage.getItem('godown_user');
        if (stored && !searchParams?.has('logout')) {
          try {
            const parsed = JSON.parse(stored);
            window.location.replace(resolveRedirectTarget(parsed?.role));
            return;
          } catch {
            // ignore parse error
          }
        }
        setIsSubmitting(false);
        setSuccessMsg('');
      }
    };
    window.addEventListener('pageshow', handlePageShow);
    return () => window.removeEventListener('pageshow', handlePageShow);
  }, [searchParams, resolveRedirectTarget]);

  // Live countdown timer for rate limit lockout cooldown
  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const interval = setInterval(() => {
      setLockoutSeconds((prev) => {
        if (prev <= 1) {
          setError('');
          setAttemptsRemaining(3);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [lockoutSeconds]);

  const formatTimer = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const toggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', nextTheme);
  };

  const handlePhoneChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const cleaned = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhone(cleaned);
    if (error && lockoutSeconds <= 0) setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (lockoutSeconds > 0) return;

    setError('');
    setSuccessMsg('');

    if (!phone || phone.trim() === '') {
      setError('Please enter your 10-digit registered mobile number.');
      return;
    }

    if (phone.length < 10) {
      setError('Mobile number must be exactly 10 digits.');
      return;
    }

    if (!password || password.trim() === '') {
      setError('Please enter your password.');
      return;
    }

    if (password.length < 4) {
      setError('Password must be at least 4 characters long.');
      return;
    }

    setIsSubmitting(true);

    try {
      const res = await login(phone, password);
      if (!res.success) {
        if (res.lockedOut || (res.retryAfterSeconds && res.retryAfterSeconds > 0)) {
          setLockoutSeconds(res.retryAfterSeconds || 300);
          setAttemptsRemaining(0);
          setError(res.error || 'Account temporarily locked due to 3 failed attempts. Please wait before trying again.');
        } else {
          if (typeof res.attemptsRemaining === 'number') {
            setAttemptsRemaining(res.attemptsRemaining);
          }
          setError(res.error || 'Login failed');
        }
        setIsSubmitting(false);
        return;
      }

      setSuccessMsg(
        res.isFirstTimeSetup 
          ? 'First-time setup complete! Welcome to Godown.' 
          : 'Login successful! Entering Godown...'
      );

      // Replace /login in browser history so pressing Back inside the app never returns to the login page
      const destination = resolveRedirectTarget(res.user?.role);
      setTimeout(() => {
        window.location.replace(destination);
      }, 200);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Authentication failed';
      setError(message);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 sm:p-6 lg:p-8 relative overflow-hidden bg-bg-primary text-text-primary selection:bg-blue-500 selection:text-white">
      {/* Decorative ambient background lights */}
      <div className="absolute -top-32 -left-32 w-96 h-96 bg-blue-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-purple-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-cyan-500/5 rounded-full blur-3xl pointer-events-none" />

      {/* Top Bar with Theme Switcher */}
      <div className="absolute top-4 sm:top-6 right-4 sm:right-8 flex items-center z-20">
        <button
          type="button"
          onClick={toggleTheme}
          suppressHydrationWarning
          className="p-2 rounded-xl bg-bg-secondary/70 border border-glass-border text-text-muted hover:text-text-primary transition-all shadow-xs cursor-pointer active:scale-95"
          title="Toggle Dark / Light Theme"
        >
          {mounted && theme === 'light' ? (
            <Moon size={17} className="text-purple-400" />
          ) : (
            <Sun size={17} className="text-amber-400" />
          )}
        </button>
      </div>

      {/* Main Authentication Card */}
      <div className="w-full max-w-[400px] relative z-10 pt-10 sm:pt-0">
        <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-glass-border/70 shadow-2xl backdrop-blur-2xl flex flex-col gap-5">
          {/* Card Header */}
          <div className="flex flex-col items-center text-center gap-2">
            <div className="relative h-20 w-44 flex items-center justify-center mb-1 hover:scale-105 transition-transform">
              <Image
                src="/logo.png"
                alt="Godown Warehouse"
                fill
                sizes="176px"
                className="object-contain filter drop-shadow-lg"
                priority
              />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
              Warehouse Login
            </h2>
            <p className="text-xs text-text-muted max-w-[280px]">
              Sign in with your registered mobile number and password
            </p>
          </div>

          {/* Error & Success Feedback Alerts */}
          {lockoutSeconds > 0 ? (
            <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-rose-500/15 border-2 border-rose-500/30 text-rose-600 dark:text-rose-400 text-xs animate-in fade-in duration-200">
              <ShieldAlert size={18} className="shrink-0 mt-0.5 animate-pulse text-rose-500" />
              <div className="flex flex-col gap-1 min-w-0">
                <span className="font-bold text-rose-600 dark:text-rose-300">
                  Account Locked (3 Failed Attempts)
                </span>
                <span className="leading-relaxed text-[0.72rem] text-text-secondary">
                  Security lockout active to protect warehouse data. Please wait{' '}
                  <strong className="font-mono text-rose-500 font-bold bg-rose-500/10 px-1.5 py-0.5 rounded border border-rose-500/25">
                    {formatTimer(lockoutSeconds)}
                  </strong>{' '}
                  before you can try again.
                </span>
              </div>
            </div>
          ) : error ? (
            <div className="flex flex-col gap-1 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 text-xs animate-in fade-in duration-200">
              <div className="flex items-start gap-2">
                <AlertCircle size={16} className="shrink-0 mt-0.5" />
                <span className="leading-relaxed font-medium">{error}</span>
              </div>
              {attemptsRemaining !== null && attemptsRemaining < 3 && attemptsRemaining > 0 && (
                <div className="flex items-center gap-1.5 pl-6 pt-1 text-[0.68rem] text-text-muted">
                  <span>Remaining chances:</span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3].map((step) => {
                      const isLost = step > attemptsRemaining;
                      return (
                        <span 
                          key={step} 
                          className={`w-2 h-2 rounded-full ${isLost ? 'bg-rose-500' : 'bg-emerald-500'}`}
                          title={isLost ? 'Failed attempt' : 'Remaining attempt'}
                        />
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : null}

          {successMsg && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-500 text-xs animate-in fade-in duration-200">
              <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
              <span className="leading-relaxed">{successMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            {/* Mobile Number Input */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                  <Phone size={13} className="text-blue-500" />
                  <span>Mobile Number</span>
                </label>
                <span className="text-[0.65rem] font-mono text-text-muted">
                  {phone.length}/10
                </span>
              </div>
              <div className="relative flex items-center">
                <div className="absolute left-3 flex items-center gap-1 text-xs font-semibold text-text-muted border-r border-glass-border/60 pr-2 pointer-events-none">
                  <span>🇮🇳</span>
                  <span>+91</span>
                </div>
                <input
                  type="tel"
                  inputMode="numeric"
                  autoFocus
                  disabled={lockoutSeconds > 0}
                  value={phone}
                  onChange={handlePhoneChange}
                  placeholder="0000000000"
                  className="glass-input !pl-20 text-xs font-mono font-semibold tracking-wider py-2.5 rounded-xl w-full disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>
              <span className="text-[0.62rem] text-text-muted">
                Enter 10-digit mobile number without 0 or +91
              </span>
            </div>

            {/* Password Input */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                <Lock size={13} className="text-blue-500" />
                <span>Password</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  disabled={lockoutSeconds > 0}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (error && lockoutSeconds <= 0) setError('');
                  }}
                  placeholder="Enter your password"
                  className="glass-input !pr-10 text-xs font-medium py-2.5 rounded-xl w-full disabled:opacity-50 disabled:cursor-not-allowed"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  disabled={lockoutSeconds > 0}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary p-1 rounded-md transition-colors cursor-pointer disabled:opacity-40"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting || lockoutSeconds > 0}
              className={`btn-primary py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 mt-2 cursor-pointer shadow-lg transition-all ${
                lockoutSeconds > 0
                  ? '!bg-rose-500/20 !border-rose-500/40 !text-rose-600 dark:!text-rose-300 !cursor-not-allowed shadow-none'
                  : isSubmitting 
                    ? 'opacity-70 cursor-not-allowed' 
                    : 'active:scale-[0.98]'
              }`}
            >
              {lockoutSeconds > 0 ? (
                <>
                  <Clock size={15} className="animate-spin text-rose-500" />
                  <span>Locked: Try again in {formatTimer(lockoutSeconds)}</span>
                </>
              ) : isSubmitting ? (
                <>
                  <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  <span>Authenticating...</span>
                </>
              ) : (
                <>
                  <span>Sign In to Godown</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center bg-bg-primary text-text-primary text-xs">
        Loading...
      </div>
    }>
      <LoginContent />
    </Suspense>
  );
}
