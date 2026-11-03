'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { 
  Package, 
  Menu, 
  X, 
  Calendar,
  Sun,
  Moon,
  UserCheck,
  ArrowLeft
} from 'lucide-react';

export interface NavigationItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
  href: string;
}

interface AppLayoutProps {
  activeTab?: string;
  setActiveTab?: (tab: string) => void;
  children: React.ReactNode;
}

export const NAV_ITEMS: NavigationItem[] = [
  { id: 'attendance', label: 'Employee Attendance', icon: UserCheck, href: '/attendance' },
  { id: 'products', label: 'Products', icon: Package, href: '/products' },
];

export default function AppLayout({ 
  activeTab, 
  setActiveTab, 
  children
}: AppLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const pathname = usePathname();
  const router = useRouter();

  const isProductsSubRoute = Boolean(pathname && pathname.startsWith('/products/') && pathname !== '/products');
  const isAttendanceSubRoute = Boolean(pathname && pathname.startsWith('/attendance/') && pathname !== '/attendance');

  const currentCategory = isProductsSubRoute ? decodeURIComponent((pathname || '').replace('/products/', '')) : null;
  const currentWorkerId = isAttendanceSubRoute ? decodeURIComponent((pathname || '').replace('/attendance/', '')) : null;

  // Determine active item from current route or props fallback
  const getActiveItemId = () => {
    if (pathname) {
      if (pathname.startsWith('/products')) return 'products';
      if (pathname.startsWith('/attendance')) return 'attendance';
      const matched = NAV_ITEMS.find(item => item.href === pathname || (item.href !== '/' && pathname.startsWith(item.href)));
      if (matched) return matched.id;
    }
    return activeTab || 'products';
  };

  const currentTab = getActiveItemId();

  useEffect(() => {
    const savedTheme = (localStorage.getItem('theme') as 'dark' | 'light') || 'dark';
    document.documentElement.setAttribute('data-theme', savedTheme);
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(savedTheme);
  }, []);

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

  const getPageTitle = () => {
    const activeItem = NAV_ITEMS.find(item => item.id === currentTab);
    return activeItem ? activeItem.label : 'Warehouse Management';
  };

  const formattedDate = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-[260px_1fr] bg-bg-primary text-text-primary font-sans antialiased print:block print:w-full print:bg-white print:text-black">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex flex-col gap-8 w-[260px] h-screen bg-bg-secondary/70 backdrop-blur-xl border-r border-glass-border p-6 z-10 sticky top-0 print:hidden">
        <Link href="/products" className="flex items-center gap-3 p-2 group">
          <Package className="text-blue-500 group-hover:scale-105 transition-transform" size={24} />
          <span className="text-lg font-bold tracking-wider text-text-primary">GODOWN</span>
        </Link>

        <nav className="flex flex-col gap-1.5">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={() => {
                  if (setActiveTab) setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg font-medium text-sm transition-colors text-left ${
                  isActive 
                    ? 'bg-blue-600/10 text-blue-400 font-semibold border-l-2 border-blue-500 rounded-l-none' 
                    : 'text-text-secondary hover:bg-white/5 hover:text-text-primary'
                }`}
              >
                <Icon size={18} className={isActive ? 'text-blue-400' : ''} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* User Info Section */}
        <div className="mt-auto py-4 border-t border-glass-border flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-bg-tertiary border border-glass-border flex items-center justify-center font-semibold text-text-primary text-xs uppercase font-mono">
            <span>AD</span>
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-text-primary">
              Warehouse Admin
            </span>
            <span className="text-xs text-text-muted">
              Inventory & Logistics
            </span>
          </div>
        </div>
      </aside>

      {/* Header & Content Area */}
      <div className="flex flex-col min-h-screen min-w-0">
        {/* Header */}
        <header className="flex items-center justify-between h-[60px] sm:h-[70px] bg-bg-secondary/70 backdrop-blur-md border-b border-glass-border px-4 sm:px-6 lg:px-8 sticky top-0 z-30 gap-4 print:hidden">
          <div className="flex items-center gap-3 sm:gap-4">
            <button 
              className="lg:hidden flex items-center justify-center text-text-primary bg-glass-bg border border-glass-border p-2 rounded-lg cursor-pointer active:scale-95" 
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            {isProductsSubRoute ? (
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => router.push('/products')}
                  className="glass-button py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold text-text-primary hover:bg-bg-tertiary cursor-pointer shrink-0"
                  title="Back to All Categories"
                >
                  <ArrowLeft size={14} />
                  <span className="hidden sm:inline">Back</span>
                </button>
                <div className="flex items-center gap-1.5 text-sm sm:text-base font-semibold text-text-primary truncate">
                  <Link href="/products" className="text-text-muted hover:text-text-primary transition-colors">
                    Products
                  </Link>
                  <span className="text-text-muted text-xs font-normal">/</span>
                  <span className="truncate">{currentCategory}</span>
                </div>
              </div>
            ) : isAttendanceSubRoute ? (
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => router.push('/attendance')}
                  className="glass-button py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold text-text-primary hover:bg-bg-tertiary cursor-pointer shrink-0"
                  title="Back to Attendance Roster"
                >
                  <ArrowLeft size={14} />
                  <span className="hidden sm:inline">Back</span>
                </button>
                <div className="flex items-center gap-1.5 text-sm sm:text-base font-semibold text-text-primary truncate">
                  <Link href="/attendance" className="text-text-muted hover:text-text-primary transition-colors">
                    Attendance
                  </Link>
                  <span className="text-text-muted text-xs font-normal">/</span>
                  <span className="truncate">Worker Profile ({currentWorkerId})</span>
                </div>
              </div>
            ) : (
              <h1 className="text-base sm:text-lg lg:text-xl font-semibold text-text-primary">{getPageTitle()}</h1>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex text-xs text-text-secondary bg-glass-bg border border-glass-border px-3 py-1.5 rounded-lg items-center gap-2">
              <Calendar className="text-accent-purple" size={16} />
              <span>{formattedDate}</span>
            </div>

            <button
              onClick={toggleTheme}
              className="glass-button p-2 text-text-secondary hover:text-text-primary rounded-lg flex items-center justify-center cursor-pointer active:scale-95 transition-colors"
              aria-label="Toggle light and dark themes"
            >
              {theme === 'dark' ? (
                <Sun size={18} className="text-accent-amber" />
              ) : (
                <Moon size={18} className="text-accent-purple" />
              )}
            </button>
          </div>
        </header>

        {/* Content Pane */}
        <main className="flex-1 p-3.5 sm:p-6 lg:p-8 overflow-y-auto min-w-0 max-w-full print:p-0 print:overflow-visible print:block">
          {children}
        </main>
      </div>

      {/* Mobile Drawer (Menu Overlay) */}
      <div 
        className={`fixed inset-0 bg-black/70 backdrop-blur-xs z-50 transition-opacity duration-300 ${
          mobileMenuOpen ? 'opacity-100 visible pointer-events-auto' : 'opacity-0 invisible pointer-events-none'
        }`}
        onClick={() => setMobileMenuOpen(false)}
      >
        <div 
          onClick={(e) => e.stopPropagation()}
          className={`absolute top-0 bottom-0 left-0 w-[260px] bg-bg-secondary border-r border-glass-border p-6 flex flex-col gap-6 transition-transform duration-300 ease-out shadow-2xl ${
            mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between">
            <Link href="/products" onClick={() => setMobileMenuOpen(false)} className="flex items-center gap-2.5">
              <Package className="text-blue-500" size={24} />
              <span className="text-lg font-bold tracking-wider text-text-primary">GODOWN</span>
            </Link>
            <button 
              className="text-text-muted hover:text-text-primary p-1.5 rounded-lg hover:bg-white/5 cursor-pointer" 
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
            >
              <X size={20} />
            </button>
          </div>

          <nav className="flex flex-col gap-1.5 mt-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => {
                    if (setActiveTab) setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`flex items-center gap-3 px-3.5 py-2.5 rounded-lg font-medium text-sm transition-colors text-left ${
                    isActive 
                      ? 'bg-blue-600/10 text-blue-400 font-semibold border-l-2 border-blue-500 rounded-l-none' 
                      : 'text-text-secondary hover:bg-white/5 hover:text-text-primary'
                  }`}
                >
                  <Icon size={18} className={isActive ? 'text-blue-400' : ''} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto py-4 border-t border-glass-border flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-bg-tertiary border border-glass-border flex items-center justify-center font-semibold text-text-primary text-xs uppercase font-mono">
              <span>AD</span>
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold text-text-primary">Warehouse Admin</span>
              <span className="text-xs text-text-muted">Inventory & Logistics</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
