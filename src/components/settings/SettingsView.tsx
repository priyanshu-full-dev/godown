'use client';

import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  User, 
  Phone, 
  Key, 
  Shield, 
  RotateCcw, 
  Check, 
  Sun,
  Eye, 
  EyeOff, 
  Save,
  Loader2,
  Database,
  Building2,
  LayoutGrid,
  CheckCircle2,
  Lock,
  ShieldCheck
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export type ThemeMode = 'dark' | 'light' | 'emerald' | 'violet';

interface ThemeOption {
  id: ThemeMode;
  name: string;
  tag: string;
  isDefault?: boolean;
  description: string;
  colors: {
    bg: string;
    card: string;
    accent: string;
    border: string;
  };
}

const THEME_OPTIONS: ThemeOption[] = [
  {
    id: 'dark',
    name: 'Midnight Dark',
    tag: 'Dark · Blue Accent',
    isDefault: true,
    description: 'Current warehouse default theme. Deep obsidian background with blue highlights.',
    colors: {
      bg: '#0a0d14',
      card: '#111827',
      accent: '#3b82f6',
      border: 'rgba(255, 255, 255, 0.15)'
    }
  },
  {
    id: 'light',
    name: 'Classic Light',
    tag: 'Light · Royal Blue',
    description: 'High contrast crisp day mode with clean white cards and royal blue elements.',
    colors: {
      bg: '#f8fafc',
      card: '#ffffff',
      accent: '#2563eb',
      border: '#cbd5e1'
    }
  },
  {
    id: 'emerald',
    name: 'Emerald Sage',
    tag: 'Light · Mint & Green',
    description: 'Fresh mint and sage green palette with crystal clean contrast and nature tones.',
    colors: {
      bg: '#f4f8f5',
      card: '#ffffff',
      accent: '#059669',
      border: '#a7f3d0'
    }
  },
  {
    id: 'violet',
    name: 'Royal Violet',
    tag: 'Dark · Neon Purple',
    description: 'Deep luxury indigo night theme with vibrant violet and electric lavender glow.',
    colors: {
      bg: '#0c0919',
      card: '#15102a',
      accent: '#a855f7',
      border: 'rgba(168, 85, 247, 0.35)'
    }
  }
];

export default function SettingsView() {
  const { user, refreshUser } = useAuth();
  const isSuperAdmin = user?.role === 'super_admin';

  // Tab State
  const [activeTab, setActiveTab] = useState<'profile' | 'layout' | 'appearance'>('profile');

  // Form states
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [branch, setBranch] = useState(user?.branch || 'Ranchi');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (user) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (user.name) setName(user.name);
      if (user.phone) setPhone(user.phone);
      if (user.branch) setBranch(user.branch);
    }
  }, [user]);

  // Status states
  const [isSaving, setIsSaving] = useState(false);
  const [isResettingLayout, setIsResettingLayout] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Theme states
  const [currentTheme, setCurrentTheme] = useState<ThemeMode>(() => {
    if (typeof window !== 'undefined') {
      const saved = localStorage.getItem('theme') as ThemeMode;
      if (saved && ['dark', 'light', 'emerald', 'violet'].includes(saved)) {
        return saved;
      }
    }
    return 'dark';
  });

  const toggleThemeTo = (nextTheme: ThemeMode) => {
    setCurrentTheme(nextTheme);
    document.documentElement.setAttribute('data-theme', nextTheme);
    if (nextTheme === 'dark' || nextTheme === 'violet') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', nextTheme);
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user?.id) return;

    setErrorMsg(null);
    setSuccessMsg(null);

    if (newPassword && newPassword.length < 4) {
      setErrorMsg('Password must be at least 4 characters long.');
      return;
    }

    if (newPassword && newPassword !== confirmPassword) {
      setErrorMsg('New password and confirm password do not match.');
      return;
    }

    setIsSaving(true);
    try {
      const payload: Record<string, string> = {
        name: name.trim(),
        phone: phone.trim()
      };
      if (isSuperAdmin) {
        payload.branch = branch.trim() || 'Ranchi';
      }
      if (newPassword) {
        payload.password = newPassword;
      }

      const res = await fetch(`/api/users/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update settings');
      }

      setSuccessMsg('Profile and credentials updated successfully!');
      setNewPassword('');
      setConfirmPassword('');
      await refreshUser();
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to update profile';
      setErrorMsg(msg);
    } finally {
      setIsSaving(false);
    }
  };

  const handleResetLayout = async () => {
    setIsResettingLayout(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      if (user?.id) {
        try {
          localStorage.removeItem(`godown_menu_order_${user.id}`);
        } catch {}
      }

      const res = await fetch('/api/users/menu-order', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ menuOrder: [] })
      });

      if (!res.ok) {
        throw new Error('Failed to reset layout');
      }

      await refreshUser();
      setSuccessMsg('Sidebar menu order reset to standard warehouse layout!');
      // Reload slightly to sync layout smoothly
      setTimeout(() => {
        window.location.reload();
      }, 500);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Failed to reset layout';
      setErrorMsg(msg);
    } finally {
      setIsResettingLayout(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-12 animate-in fade-in duration-200">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-bg-secondary/70 border border-glass-border backdrop-blur-md">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center shrink-0 shadow-xs">
            <Settings size={26} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-text-primary tracking-tight">Settings & Preferences</h1>
            <p className="text-xs sm:text-sm text-text-muted mt-0.5">
              Account security, profile details, theme appearance, and sidebar custom layout
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
            <CheckCircle2 size={14} />
            <span>Active Session</span>
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-glass-border gap-2 sm:gap-6 text-xs sm:text-sm font-semibold">
        <button
          type="button"
          onClick={() => { setActiveTab('profile'); setErrorMsg(null); setSuccessMsg(null); }}
          className={`pb-3.5 px-2 border-b-2 cursor-pointer transition-colors flex items-center gap-2 ${
            activeTab === 'profile'
              ? 'border-blue-500 text-blue-400'
              : 'border-transparent text-text-muted hover:text-text-primary'
          }`}
        >
          <User size={16} />
          <span>Account & Security</span>
        </button>
        <button
          type="button"
          onClick={() => { setActiveTab('layout'); setErrorMsg(null); setSuccessMsg(null); }}
          className={`pb-3.5 px-2 border-b-2 cursor-pointer transition-colors flex items-center gap-2 ${
            activeTab === 'layout'
              ? 'border-blue-500 text-blue-400'
              : 'border-transparent text-text-muted hover:text-text-primary'
          }`}
        >
          <LayoutGrid size={16} />
          <span>Sidebar Layout</span>
        </button>
        <button
          type="button"
          onClick={() => { setActiveTab('appearance'); setErrorMsg(null); setSuccessMsg(null); }}
          className={`pb-3.5 px-2 border-b-2 cursor-pointer transition-colors flex items-center gap-2 ${
            activeTab === 'appearance'
              ? 'border-blue-500 text-blue-400'
              : 'border-transparent text-text-muted hover:text-text-primary'
          }`}
        >
          <Sun size={16} />
          <span>Theme & Appearance</span>
        </button>
      </div>

      {/* Status Notifications */}
      {errorMsg && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm flex items-center gap-3 animate-in fade-in">
          <span>{errorMsg}</span>
        </div>
      )}
      {successMsg && (
        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm flex items-center gap-3 animate-in fade-in">
          <Check size={18} />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Tab 1: Profile & Security */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Edit Form */}
          <div className="lg:col-span-2 p-6 rounded-2xl bg-bg-secondary/70 border border-glass-border backdrop-blur-md space-y-6">
            <div className="border-b border-glass-border pb-4">
              <h2 className="text-base font-semibold text-text-primary">Profile Credentials</h2>
              <p className="text-xs text-text-muted mt-0.5">Edit your display name, login mobile number and warehouse branch</p>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                    <User size={14} className="text-blue-400" />
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-bg-primary border border-glass-border text-sm text-text-primary focus:outline-hidden focus:border-blue-500 transition-colors"
                    placeholder="e.g. Warehouse Admin"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                    <Phone size={14} className="text-emerald-400" />
                    Mobile Number (Login ID)
                  </label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl bg-bg-primary border border-glass-border text-sm text-text-primary focus:outline-hidden focus:border-blue-500 transition-colors font-mono"
                    placeholder="e.g. 9876543210"
                  />
                </div>
              </div>

              {/* Warehouse Branch Hub */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                    <Building2 size={14} className="text-amber-400" />
                    Warehouse Branch Hub
                  </label>
                  {isSuperAdmin ? (
                    <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-purple-500/15 text-purple-400 border border-purple-500/30 flex items-center gap-1">
                      <ShieldCheck size={11} /> Super Admin Privilege
                    </span>
                  ) : (
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-bg-primary text-text-muted border border-glass-border flex items-center gap-1">
                      <Lock size={11} className="text-amber-400" /> Super Admin Only
                    </span>
                  )}
                </div>

                {isSuperAdmin ? (
                  <>
                    <input
                      type="text"
                      required
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-bg-primary border border-glass-border text-sm text-text-primary focus:outline-hidden focus:border-blue-500 transition-colors"
                      placeholder="e.g. Ranchi, Ranchi Main Godown, Patna, Kolkata, Delhi"
                    />
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="text-[11px] text-text-muted">Quick select:</span>
                      {['Ranchi', 'Ranchi Main Godown', 'Patna', 'Kolkata', 'Delhi'].map((b) => (
                        <button
                          key={b}
                          type="button"
                          onClick={() => setBranch(b)}
                          className={`px-2.5 py-0.5 rounded-md text-[11px] font-medium border transition-colors cursor-pointer ${
                            branch.toLowerCase() === b.toLowerCase() 
                              ? 'bg-blue-500/20 text-blue-400 border-blue-500/40 font-semibold' 
                              : 'bg-bg-primary/50 text-text-muted border-glass-border hover:text-text-primary hover:border-glass-border-hover'
                          }`}
                        >
                          {b}
                        </button>
                      ))}
                    </div>
                  </>
                ) : (
                  <div className="space-y-1.5">
                    <input
                      type="text"
                      disabled
                      value={branch}
                      className="w-full px-4 py-2.5 rounded-xl bg-bg-primary/40 border border-glass-border text-sm text-text-muted cursor-not-allowed select-none opacity-80"
                    />
                    <div className="flex items-center gap-1.5 text-[11px] text-text-muted">
                      <Lock size={12} className="text-amber-400" />
                      <span>Only <strong>Super Admin</strong> has permission to change warehouse branch.</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Password Change Section */}
              <div className="pt-4 border-t border-glass-border space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-sm font-semibold text-text-primary flex items-center gap-1.5">
                      <Key size={15} className="text-amber-400" />
                      Change Password
                    </h3>
                    <p className="text-xs text-text-muted mt-0.5">Leave blank if you do not wish to change your password</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="text-xs text-text-muted hover:text-text-primary flex items-center gap-1.5 cursor-pointer px-2.5 py-1 rounded-lg hover:bg-white/5 transition-colors"
                  >
                    {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    <span>{showPassword ? 'Hide Password' : 'Show Password'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs text-text-secondary">New Password</label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-bg-primary border border-glass-border text-sm text-text-primary focus:outline-hidden focus:border-blue-500 transition-colors"
                      placeholder="Minimum 4 characters"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs text-text-secondary">Confirm New Password</label>
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-4 py-2.5 rounded-xl bg-bg-primary border border-glass-border text-sm text-text-primary focus:outline-hidden focus:border-blue-500 transition-colors"
                      placeholder="Re-enter password"
                    />
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-glass-border flex justify-end">
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs sm:text-sm flex items-center gap-2 cursor-pointer transition-all shadow-md active:scale-98 disabled:opacity-50"
                >
                  {isSaving ? <Loader2 size={16} className="animate-spin" /> : <Save size={16} />}
                  <span>Save Changes</span>
                </button>
              </div>
            </form>
          </div>

          {/* Account Overview Sidebar Card */}
          <div className="space-y-6">
            <div className="p-6 rounded-2xl bg-bg-secondary/70 border border-glass-border backdrop-blur-md space-y-5">
              <h3 className="text-sm font-semibold text-text-primary">Account Overview</h3>

              <div className="flex items-center gap-3.5 p-3 rounded-xl bg-bg-primary/50 border border-glass-border">
                <div className="w-12 h-12 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-500 flex items-center justify-center font-bold text-sm uppercase font-mono shrink-0 shadow-xs">
                  {user?.name ? user.name.slice(0, 2).toUpperCase() : 'WA'}
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-text-primary truncate">{user?.name || 'Administrator'}</div>
                  <div className="text-xs text-text-muted font-mono truncate">{user?.phone ? `+91 ${user.phone}` : ''}</div>
                </div>
              </div>

              <div className="space-y-2.5 text-xs text-text-muted">
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-bg-primary/30">
                  <span className="flex items-center gap-1.5"><Shield size={14} className="text-blue-400" /> Account Role</span>
                  <strong className="text-text-primary capitalize">{user?.role?.replace('_', ' ') || 'Admin'}</strong>
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-lg bg-bg-primary/30">
                  <span className="flex items-center gap-1.5"><Building2 size={14} className="text-emerald-400" /> Branch</span>
                  <strong className="text-text-primary">{user?.branch || 'Ranchi'}</strong>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Sidebar Layout */}
      {activeTab === 'layout' && (
        <div className="max-w-2xl p-6 rounded-2xl bg-bg-secondary/70 border border-glass-border backdrop-blur-md space-y-6">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-text-primary">Sidebar Menu Custom Ordering</h2>
            <p className="text-xs text-text-muted">
              You can reorder sidebar menu items by dragging and dropping them into your preferred sequence.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-bg-primary/50 border border-glass-border space-y-3">
            <h3 className="text-xs font-semibold text-text-primary">How it works:</h3>
            <ul className="text-xs text-text-muted space-y-2 list-disc list-inside">
              <li>Hover over any menu item in the sidebar and drag it up or down to reorder.</li>
              <li>Your custom sequence is automatically saved to your account in real time.</li>
              <li>Click the button below to restore the standard default navigation layout.</li>
            </ul>
          </div>

          <div className="p-5 rounded-xl bg-blue-500/5 border border-blue-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h4 className="text-sm font-semibold text-text-primary">Reset Sidebar Menu Order</h4>
              <p className="text-xs text-text-muted mt-0.5">
                Restore the standard default order (Billing → Stock Intake → Parties → Products).
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetLayout}
              disabled={isResettingLayout}
              className="px-4 py-2.5 rounded-xl bg-bg-secondary hover:bg-white/10 border border-glass-border text-xs sm:text-sm font-semibold text-text-primary flex items-center justify-center gap-2 cursor-pointer transition-colors disabled:opacity-50 shrink-0"
            >
              {isResettingLayout ? <Loader2 size={15} className="animate-spin" /> : <RotateCcw size={15} />}
              <span>Reset to Default Layout</span>
            </button>
          </div>
        </div>
      )}

      {/* Tab 3: Appearance & Info */}
      {activeTab === 'appearance' && (
        <div className="space-y-6">
          {/* 4 Color Themes Selection */}
          <div className="p-6 rounded-2xl bg-bg-secondary/70 border border-glass-border backdrop-blur-md space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-semibold text-text-primary flex items-center gap-2">
                  Color Theme Selection
                  <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium">
                    4 Themes Available
                  </span>
                </h2>
                <p className="text-xs text-text-muted mt-0.5">
                  Select your preferred color theme. The default theme &quot;Midnight Dark&quot; is optimized for warehouse operations.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {THEME_OPTIONS.map((opt) => {
                const isSelected = currentTheme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => toggleThemeTo(opt.id)}
                    className={`p-4 rounded-xl border text-left cursor-pointer transition-all relative overflow-hidden flex flex-col justify-between gap-3 group ${
                      isSelected
                        ? 'border-blue-500 bg-blue-500/10 text-text-primary ring-2 ring-blue-500/40 shadow-lg shadow-blue-500/5'
                        : 'border-glass-border bg-bg-primary/60 text-text-muted hover:text-text-primary hover:border-text-muted/30 hover:bg-bg-primary/90'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-text-primary">{opt.name}</span>
                          {opt.isDefault && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/20 text-blue-400 font-mono font-bold uppercase tracking-wider">
                              Default
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-text-muted font-medium block">
                          {opt.tag}
                        </span>
                      </div>

                      {/* Active Checkmark */}
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-colors ${
                        isSelected 
                          ? 'bg-blue-500 text-white shadow-xs' 
                          : 'border border-glass-border text-transparent group-hover:border-text-muted/50'
                      }`}>
                        <Check size={14} strokeWidth={3} className={isSelected ? 'opacity-100' : 'opacity-0'} />
                      </div>
                    </div>

                    {/* Color Preview Swatches */}
                    <div className="flex items-center gap-3 pt-1">
                      <div className="flex items-center gap-1.5 p-1.5 rounded-lg bg-bg-secondary/80 border border-glass-border shrink-0">
                        <span 
                          className="w-4 h-4 rounded-full border border-black/20 shadow-xs" 
                          style={{ backgroundColor: opt.colors.bg }} 
                          title="Background Color"
                        />
                        <span 
                          className="w-4 h-4 rounded-full border border-black/20 shadow-xs" 
                          style={{ backgroundColor: opt.colors.card }} 
                          title="Card Color"
                        />
                        <span 
                          className="w-4 h-4 rounded-full shadow-xs" 
                          style={{ backgroundColor: opt.colors.accent }} 
                          title="Accent Color"
                        />
                      </div>
                      <p className="text-xs text-text-muted line-clamp-2">
                        {opt.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-6 rounded-2xl bg-bg-secondary/70 border border-glass-border backdrop-blur-md space-y-4">
            <div>
              <h2 className="text-base font-semibold text-text-primary">System Information</h2>
              <p className="text-xs text-text-muted mt-0.5">Application version and infrastructure details</p>
            </div>

            <div className="p-4 rounded-xl bg-bg-primary/50 border border-glass-border space-y-3 text-xs">
              <div className="flex justify-between items-center text-text-muted">
                <span>Application Name:</span>
                <strong className="text-text-primary font-semibold">Godown Warehouse Management</strong>
              </div>
              <div className="flex justify-between items-center text-text-muted">
                <span>Release Version:</span>
                <span className="font-mono text-blue-400 font-semibold">v2.4.0</span>
              </div>
              <div className="flex justify-between items-center text-text-muted">
                <span>Database:</span>
                <span className="text-emerald-400 font-medium flex items-center gap-1.5">
                  <Database size={13} />
                  MongoDB Atlas (Connected)
                </span>
              </div>
              <div className="flex justify-between items-center text-text-muted">
                <span>Branch Location:</span>
                <span className="text-text-primary font-medium">{user?.branch || 'Ranchi Main Godown'}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
