'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { 
  Package, 
  Phone, 
  Lock, 
  Eye, 
  EyeOff, 
  User, 
  ArrowRight, 
  ShieldCheck, 
  AlertCircle, 
  Sun, 
  Moon,
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

function LoginContent() {
  const [isRegisterMode, setIsRegisterMode] = useState(false);
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'admin' | 'manager' | 'staff'>('admin');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    if (typeof window !== 'undefined') {
      return (localStorage.getItem('theme') as 'dark' | 'light') || 'dark';
    }
    return 'dark';
  });

  const { login, register, user } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams?.get('from') || '/products';

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  useEffect(() => {
    if (user) {
      router.replace(redirectTarget);
    }
  }, [user, router, redirectTarget]);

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
    // Only accept numbers, maximum 10 digits
    const cleaned = e.target.value.replace(/\D/g, '').slice(0, 10);
    setPhone(cleaned);
    if (error) setError('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');

    if (phone.length < 10) {
      setError('Kripya 10-digit valid mobile number enter karein.');
      return;
    }

    if (!password || password.length < 4) {
      setError('Password kam se kam 4 characters ka hona chahiye.');
      return;
    }

    setIsSubmitting(true);

    try {
      if (isRegisterMode) {
        if (!name.trim()) {
          setError('Kripya apna naam enter karein.');
          setIsSubmitting(false);
          return;
        }

        const res = await register(name, phone, password, role);
        if (!res.success) {
          setError(res.error || 'Registration failed');
          setIsSubmitting(false);
          return;
        }

        setSuccessMsg('Account created successfully! Redirecting...');
        setTimeout(() => {
          router.push(redirectTarget);
          router.refresh();
        }, 600);
      } else {
        const res = await login(phone, password);
        if (!res.success) {
          setError(res.error || 'Login failed');
          setIsSubmitting(false);
          return;
        }

        setSuccessMsg(
          res.isFirstTimeSetup 
            ? 'First-time setup complete! Welcome to Godown.' 
            : 'Login successful! Redirecting...'
        );

        setTimeout(() => {
          router.push(redirectTarget);
          router.refresh();
        }, 500);
      }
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

      {/* Top Bar with Brand & Theme Switcher */}
      <div className="absolute top-4 sm:top-6 left-4 sm:left-8 right-4 sm:right-8 flex items-center justify-between z-20">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 text-white flex items-center justify-center shadow-md">
            <Package size={18} />
          </div>
          <div className="flex flex-col">
            <span className="font-extrabold text-sm sm:text-base tracking-wider text-text-primary">
              GODOWN
            </span>
            <span className="text-[0.62rem] text-text-muted font-medium -mt-0.5">
              Inventory & Warehouse
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          className="p-2 rounded-xl bg-bg-secondary/70 border border-glass-border text-text-muted hover:text-text-primary transition-all shadow-xs cursor-pointer active:scale-95"
          title="Toggle Dark / Light Theme"
        >
          {theme === 'dark' ? (
            <Sun size={17} className="text-amber-400" />
          ) : (
            <Moon size={17} className="text-purple-400" />
          )}
        </button>
      </div>

      {/* Main Authentication Card */}
      <div className="w-full max-w-[420px] relative z-10 pt-12 sm:pt-0">
        <div className="glass-panel p-6 sm:p-8 rounded-3xl border border-glass-border/70 shadow-2xl backdrop-blur-2xl flex flex-col gap-6">
          {/* Card Header */}
          <div className="flex flex-col items-center text-center gap-2">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-500 flex items-center justify-center shadow-xs mb-1">
              <ShieldCheck size={26} />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-text-primary">
              {isRegisterMode ? 'Create Godown Account' : 'Warehouse Login'}
            </h2>
            <p className="text-xs text-text-muted max-w-[280px]">
              {isRegisterMode 
                ? 'Apna mobile number aur details daal kar account banayein' 
                : 'Apne registered mobile number aur password se sign in karein'}
            </p>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-bg-tertiary border border-glass-border text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setIsRegisterMode(false);
                setError('');
                setSuccessMsg('');
              }}
              className={`py-2 rounded-lg transition-all cursor-pointer ${
                !isRegisterMode 
                  ? 'bg-blue-600 text-white shadow-sm' 
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setIsRegisterMode(true);
                setError('');
                setSuccessMsg('');
              }}
              className={`py-2 rounded-lg transition-all cursor-pointer ${
                isRegisterMode 
                  ? 'bg-blue-600 text-white shadow-sm' 
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              Register New
            </button>
          </div>

          {/* Error & Success Feedback Alerts */}
          {error && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-rose-500/10 border border-rose-500/25 text-rose-500 text-xs animate-in fade-in duration-200">
              <AlertCircle size={16} className="shrink-0 mt-0.5" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          {successMsg && (
            <div className="flex items-start gap-2.5 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/25 text-emerald-500 text-xs animate-in fade-in duration-200">
              <CheckCircle2 size={16} className="shrink-0 mt-0.5" />
              <span className="leading-relaxed">{successMsg}</span>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {/* Name Input (Register mode only) */}
            {isRegisterMode && (
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary flex items-center justify-between">
                  <span>Full Name</span>
                  <span className="text-[0.62rem] text-text-muted">Required</span>
                </label>
                <div className="relative">
                  <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Ramesh Sharma"
                    className="glass-input !pl-10 text-xs font-medium py-2.5 rounded-xl w-full"
                  />
                </div>
              </div>
            )}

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
                  required
                  autoFocus
                  value={phone}
                  onChange={handlePhoneChange}
                  placeholder="98765 43210"
                  className="glass-input !pl-20 text-xs font-mono font-semibold tracking-wider py-2.5 rounded-xl w-full"
                />
              </div>
              <span className="text-[0.62rem] text-text-muted">
                10-digit mobile number bina 0 ya +91 ke enter karein
              </span>
            </div>

            {/* Role Select (Register mode only) */}
            {isRegisterMode && (
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-semibold text-text-secondary">
                  Access Role
                </label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as 'admin' | 'manager' | 'staff')}
                  className="glass-input text-xs font-medium py-2.5 rounded-xl w-full cursor-pointer"
                >
                  <option value="admin">Administrator (Full Access)</option>
                  <option value="manager">Warehouse Manager (Stock & Staff)</option>
                  <option value="staff">Loading / Warehouse Staff</option>
                </select>
              </div>
            )}

            {/* Password Input */}
            <div className="flex flex-col gap-1.5">
              <label className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                <Lock size={13} className="text-blue-500" />
                <span>Password</span>
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Apna password enter karein"
                  className="glass-input !pr-10 text-xs font-medium py-2.5 rounded-xl w-full"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary p-1 rounded-md transition-colors cursor-pointer"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isSubmitting || phone.length < 10 || password.length < 4}
              className={`btn-primary py-2.5 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 mt-2 cursor-pointer shadow-lg transition-all ${
                isSubmitting ? 'opacity-70 cursor-not-allowed' : 'active:scale-[0.98]'
              }`}
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                  <span>{isRegisterMode ? 'Creating Account...' : 'Authenticating...'}</span>
                </>
              ) : (
                <>
                  <span>{isRegisterMode ? 'Register Account' : 'Sign In to Godown'}</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </form>

          {/* First Time User Helper Callout */}
          {!isRegisterMode && (
            <div className="p-3 rounded-2xl bg-blue-500/5 border border-blue-500/15 flex items-start gap-2 text-[0.68rem] text-text-muted">
              <Sparkles size={14} className="text-blue-400 shrink-0 mt-0.5" />
              <span>
                <strong>First-time setup?</strong> Agar koi user nahi hai, toh pehli baar koi bhi phone aur password daalne par automatic Admin account create ho jayega.
              </span>
            </div>
          )}

          {/* Card Footer */}
          <div className="text-center pt-2 border-t border-glass-border/40">
            <span className="text-[0.65rem] text-text-muted">
              Secure Session Authentication • Encrypted JWT Tokens
            </span>
          </div>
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
