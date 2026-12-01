'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { usePathname, useRouter } from 'next/navigation';
import { 
  Package, 
  Menu, 
  X, 
  Calendar,
  Sun,
  Moon,
  UserCheck,
  ArrowLeft,
  LogOut,
  FileText,
  Users,
  UserCog,
  UserCheck2,
  ArrowDownToLine,
  GripVertical,
  Settings,
  LayoutDashboard,
  Receipt
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import NotificationCenter from '@/components/notifications/NotificationCenter';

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
  { id: 'overview', label: 'Overview', icon: LayoutDashboard, href: '/overview' },
  { id: 'billing', label: 'Billing & Challan', icon: FileText, href: '/billing' },
  { id: 'stock-intake', label: 'Stock Intake', icon: ArrowDownToLine, href: '/stock-intake' },
  { id: 'daily-expense', label: 'Daily Expense', icon: Receipt, href: '/daily-expense' },
  { id: 'parties', label: 'Parties', icon: Users, href: '/parties' },
  { id: 'sales-persons', label: 'Sales Persons', icon: UserCheck2, href: '/sales-persons' },
  { id: 'products', label: 'Products', icon: Package, href: '/products' },
  { id: 'attendance', label: 'Employee Attendance', icon: UserCheck, href: '/attendance' },
  { id: 'users', label: 'Users', icon: UserCog, href: '/users' },
];

const emptySubscribe = () => () => {};

function useMounted() {
  return React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

const ITEM_HEIGHT = 46;

export default function AppLayout({ 
  activeTab, 
  setActiveTab, 
  children
}: AppLayoutProps) {
  const mounted = useMounted();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light' | 'emerald' | 'violet'>('dark');
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout, refreshUser } = useAuth();

  const isAuthPage = pathname === '/login';
  const inAppHistoryRef = useRef<string[]>([]);

  useEffect(() => {
    if (!pathname || pathname === '/login') return;
    const historyList = inAppHistoryRef.current;
    if (historyList[historyList.length - 1] !== pathname) {
      historyList.push(pathname);
      if (historyList.length > 50) historyList.shift();
    }
  }, [pathname]);

  const isProductsSubRoute = Boolean(pathname && pathname.startsWith('/products/') && pathname !== '/products');
  const isAttendanceSubRoute = Boolean(pathname && pathname.startsWith('/attendance/') && pathname !== '/attendance');
  const isUsersSubRoute = Boolean(pathname && pathname.startsWith('/users/') && pathname !== '/users');

  const productPathSegments = isProductsSubRoute
    ? (pathname || '').replace('/products/', '').split('/').filter(Boolean).map((seg) => {
        try {
          return decodeURIComponent(seg);
        } catch {
          return seg;
        }
      })
    : [];
  const currentCategory = productPathSegments[0] || null;
  const isProductDetailSubRoute = productPathSegments.length >= 2;
  const currentWorkerId = isAttendanceSubRoute ? decodeURIComponent((pathname || '').replace('/attendance/', '')) : null;
  const currentUserId = isUsersSubRoute ? decodeURIComponent((pathname || '').replace('/users/', '')) : null;

  // Sync user permissions on navigation
  useEffect(() => {
    refreshUser();
  }, [pathname, refreshUser]);

  // Determine active item from current route or props fallback
  const getActiveItemId = () => {
    if (pathname) {
      if (pathname.startsWith('/overview')) return 'overview';
      if (pathname.startsWith('/billing')) return 'billing';
      if (pathname.startsWith('/stock-intake')) return 'stock-intake';
      if (pathname.startsWith('/daily-expense')) return 'daily-expense';
      if (pathname.startsWith('/parties')) return 'parties';
      if (pathname.startsWith('/sales-persons')) return 'sales-persons';
      if (pathname.startsWith('/products')) return 'products';
      if (pathname.startsWith('/attendance')) return 'attendance';
      if (pathname.startsWith('/users')) return 'users';
      if (pathname.startsWith('/settings')) return 'settings';
      const matched = NAV_ITEMS.find(item => item.href === pathname || (item.href !== '/' && pathname.startsWith(item.href)));
      if (matched) return matched.id;
    }
    return activeTab || 'overview';
  };

  const currentTab = getActiveItemId();

  // Filter navigation items based on user role and assigned permissions
  // Ensures SSR and initial client hydration pass match 100%
  const visibleNavItems = useMemo(() => {
    if (!mounted || !user) {
      // Safe base items while auth is initializing and during SSR/hydration
      return NAV_ITEMS.filter((item) => ['billing', 'parties', 'products'].includes(item.id));
    }
    if (user.role === 'admin' || user.role === 'super_admin') return NAV_ITEMS;

    let baseItems = NAV_ITEMS;
    if (Array.isArray(user.allowedMenus) && user.allowedMenus.length > 0) {
      baseItems = NAV_ITEMS.filter((item) => user.allowedMenus!.includes(item.id));
    } else if (user.role === 'manager') {
      baseItems = NAV_ITEMS.filter((item) => ['overview', 'billing', 'stock-intake', 'daily-expense', 'parties', 'sales-persons', 'products', 'attendance'].includes(item.id));
    } else {
      // Strict default fallback: staff only see basic modules
      baseItems = NAV_ITEMS.filter((item) => ['billing', 'parties', 'products'].includes(item.id));
    }

    // Strict rule: Overview is strictly only visible to admin, manager, and super_admin
    if (user.role === 'staff') {
      return baseItems.filter((item) => item.id !== 'overview');
    }

    return baseItems;
  }, [mounted, user]);

  // Drag and drop state for menu reordering with fluid slot animation
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [sourceIndex, setSourceIndex] = useState<number | null>(null);
  const [hoverIndex, setHoverIndex] = useState<number | null>(null);
  const [reorderedList, setReorderedList] = useState<string[] | null>(null);
  const isDraggingRef = useRef(false);
  const sourceIndexRef = useRef<number | null>(null);
  const hoverIndexRef = useRef<number | null>(null);
  const draggedIdRef = useRef<string | null>(null);

  // Derive active order from local reorder, user profile menuOrder, or local cache
  const activeOrder = useMemo(() => {
    if (reorderedList && reorderedList.length > 0) return reorderedList;
    if (user?.menuOrder && user.menuOrder.length > 0) return user.menuOrder;
    if (mounted && typeof window !== 'undefined' && user?.id) {
      try {
        const cached = localStorage.getItem(`godown_menu_order_${user.id}`);
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
      } catch {}
    }
    return [];
  }, [reorderedList, user, mounted]);

  // Sort visible items by active order
  const orderedNavItems = useMemo(() => {
    if (!mounted || activeOrder.length === 0) {
      return visibleNavItems;
    }
    return [...visibleNavItems].sort((a, b) => {
      const indexA = activeOrder.indexOf(a.id);
      const indexB = activeOrder.indexOf(b.id);
      if (indexA === -1 && indexB === -1) return 0;
      if (indexA === -1) return 1;
      if (indexB === -1) return -1;
      return indexA - indexB;
    });
  }, [visibleNavItems, activeOrder, mounted]);

  // Compute transform offset to physically animate gap between menus
  const getTransformStyle = (index: number): React.CSSProperties | undefined => {
    if (sourceIndex === null || hoverIndex === null || sourceIndex === hoverIndex) {
      return undefined;
    }

    // Dragging downwards: items between source and hover shift UP
    if (sourceIndex < hoverIndex) {
      if (index > sourceIndex && index <= hoverIndex) {
        return { transform: `translateY(-${ITEM_HEIGHT}px)` };
      }
    }

    // Dragging upwards: items between hover and source shift DOWN
    if (sourceIndex > hoverIndex) {
      if (index >= hoverIndex && index < sourceIndex) {
        return { transform: `translateY(${ITEM_HEIGHT}px)` };
      }
    }

    return undefined;
  };

  const handleDragStart = (e: React.DragEvent<HTMLDivElement>, id: string, index: number) => {
    isDraggingRef.current = true;
    draggedIdRef.current = id;
    sourceIndexRef.current = index;
    hoverIndexRef.current = index;
    setDraggedId(id);
    setSourceIndex(index);
    setHoverIndex(index);
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('text/plain', id);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    hoverIndexRef.current = index;
    if (hoverIndex !== index) {
      setHoverIndex(index);
    }
  };

  const handleNavDragOver = (e: React.DragEvent<HTMLElement>) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (sourceIndexRef.current === null) return;

    const navRect = e.currentTarget.getBoundingClientRect();
    const offsetY = e.clientY - navRect.top;
    const calcIndex = Math.max(0, Math.min(orderedNavItems.length - 1, Math.floor(offsetY / ITEM_HEIGHT)));

    hoverIndexRef.current = calcIndex;
    if (hoverIndex !== calcIndex) {
      setHoverIndex(calcIndex);
    }
  };

  const handleDragEnd = () => {
    setTimeout(() => {
      sourceIndexRef.current = null;
      hoverIndexRef.current = null;
      draggedIdRef.current = null;
      setDraggedId(null);
      setSourceIndex(null);
      setHoverIndex(null);
      isDraggingRef.current = false;
    }, 50);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();

    const fromIdx = sourceIndexRef.current;
    const toIdx = hoverIndexRef.current;

    // Clear drag visual states
    setDraggedId(null);
    setSourceIndex(null);
    setHoverIndex(null);
    sourceIndexRef.current = null;
    hoverIndexRef.current = null;
    draggedIdRef.current = null;

    setTimeout(() => {
      isDraggingRef.current = false;
    }, 150);

    if (fromIdx === null || toIdx === null || fromIdx === toIdx) return;

    const currentIds = orderedNavItems.map((item) => item.id);
    if (fromIdx < 0 || fromIdx >= currentIds.length || toIdx < 0 || toIdx >= currentIds.length) return;

    const newIds = [...currentIds];
    const [removed] = newIds.splice(fromIdx, 1);
    newIds.splice(toIdx, 0, removed);

    // 1. Immediately update state so UI renders new order without any delay
    setReorderedList(newIds);

    // 2. Save to localStorage immediately
    if (user?.id) {
      try {
        localStorage.setItem(`godown_menu_order_${user.id}`, JSON.stringify(newIds));
      } catch (err) {
        console.error('LocalStorage error:', err);
      }
    }

    // 3. Persist to backend MongoDB
    try {
      const res = await fetch('/api/users/menu-order', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ menuOrder: newIds }),
      });
      if (res.ok) {
        refreshUser();
      }
    } catch (err) {
      console.error('Failed to save menu order to backend:', err);
    }
  };

  // Redirect if visiting an unauthorized menu directly
  useEffect(() => {
    if (!user || !pathname) return;

    // Staff is strictly prohibited from accessing Overview
    if (user.role === 'staff' && (pathname === '/overview' || pathname.startsWith('/overview'))) {
      router.replace('/billing');
      return;
    }

    if (user.role === 'admin' || user.role === 'super_admin') return;

    if (
      pathname === '/settings' ||
      pathname.startsWith('/settings')
    ) {
      return;
    }

    const defaultStaffAllowed = ['billing', 'parties', 'products'];
    const defaultManagerAllowed = ['overview', 'billing', 'stock-intake', 'daily-expense', 'parties', 'sales-persons', 'products', 'attendance'];

    const userAllowed = Array.isArray(user.allowedMenus) && user.allowedMenus.length > 0
      ? user.allowedMenus
      : (user.role === 'manager' ? defaultManagerAllowed : defaultStaffAllowed);

    const allowed = ['settings', ...(user.role === 'staff' ? userAllowed.filter(m => m !== 'overview') : userAllowed)];

    const currentNav = NAV_ITEMS.find(
      (item) => item.href === pathname || (item.href !== '/' && pathname.startsWith(item.href))
    );

    if (currentNav && !allowed.includes(currentNav.id)) {
      router.replace(user.role === 'staff' ? '/billing' : '/overview');
    }
  }, [pathname, user, router]);

  useEffect(() => {
    const savedTheme = (localStorage.getItem('theme') as 'dark' | 'light' | 'emerald' | 'violet') || 'dark';
    const validThemes = ['dark', 'light', 'emerald', 'violet'];
    const activeTheme = validThemes.includes(savedTheme) ? savedTheme : 'dark';
    document.documentElement.setAttribute('data-theme', activeTheme);
    if (activeTheme === 'dark' || activeTheme === 'violet') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTheme(activeTheme);
  }, []);

  const toggleTheme = () => {
    const nextTheme: 'dark' | 'light' = (theme === 'dark' || theme === 'violet') ? 'light' : 'dark';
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
    if (pathname?.startsWith('/settings')) return 'Settings & Preferences';
    const activeItem = NAV_ITEMS.find(item => item.id === currentTab);
    return activeItem ? activeItem.label : 'Warehouse Management';
  };

  const formattedDate = new Date().toLocaleDateString('en-IN', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });

  const userInitials = (mounted && user?.name ? user.name : 'AD')
    .split(' ')
    .map((n) => n[0])
    .filter(Boolean)
    .join('')
    .substring(0, 2)
    .toUpperCase();

  if (isAuthPage) {
    return (
      <main className="min-h-screen bg-bg-primary text-text-primary">
        {children}
      </main>
    );
  }

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-[260px_1fr] bg-bg-primary text-text-primary font-sans antialiased print:block print:w-full print:bg-white print:text-black">
      {/* Sidebar - Desktop */}
      <aside className="hidden lg:flex flex-col gap-8 w-[260px] h-screen bg-bg-secondary/70 backdrop-blur-xl border-r border-glass-border p-6 z-10 sticky top-0 print:hidden">
        <Link 
          href={user?.role === 'staff' ? '/billing' : '/overview'} 
          className="flex items-center justify-center p-2 rounded-2xl group transition-all"
          title="Godown Overview"
        >
          <div className="relative w-full max-w-[210px] h-20 flex items-center justify-center group-hover:scale-105 transition-transform">
            <Image
              src="/logo.png"
              alt="Godown Logo"
              fill
              sizes="210px"
              className="object-contain filter drop-shadow-md"
              priority
            />
          </div>
        </Link>

        <nav 
          className="flex flex-col gap-1.5 relative" 
          suppressHydrationWarning
          onDragOver={handleNavDragOver}
          onDrop={handleDrop}
        >
          {/* Animated Gap / Insertion Slot Indicator */}
          {sourceIndex !== null && hoverIndex !== null && sourceIndex !== hoverIndex && (
            <div
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
                e.dataTransfer.dropEffect = 'move';
              }}
              onDrop={handleDrop}
              className="absolute left-0 right-0 h-[40px] rounded-lg border-2 border-dashed border-blue-500/80 bg-blue-500/10 flex items-center justify-between px-3 text-blue-400 text-xs font-semibold transition-all duration-200 ease-out z-20 shadow-inner cursor-pointer"
              style={{
                top: `${hoverIndex * ITEM_HEIGHT}px`
              }}
            >
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping inline-block" />
                <span>Move here</span>
              </div>
              <span className="text-[10px] text-blue-300/80 uppercase font-mono tracking-wider">Release to drop</span>
            </div>
          )}

          {orderedNavItems.map((item, index) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            const isBeingDragged = draggedId === item.id;
            const transformStyle = getTransformStyle(index);

            return (
              <div
                key={item.id}
                draggable
                onDragStart={(e) => handleDragStart(e, item.id, index)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDrop={handleDrop}
                onDragEnd={handleDragEnd}
                style={transformStyle}
                title="Hold & drag up or down to reorder"
                className={`group relative flex items-center transition-transform duration-200 ease-out will-change-transform z-10 select-none ${
                  isBeingDragged ? 'opacity-25 scale-[0.97]' : ''
                }`}
              >
                <Link
                  href={item.href}
                  onClick={(e) => {
                    if (isDraggingRef.current) {
                      e.preventDefault();
                      return;
                    }
                    if (setActiveTab) setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg font-medium text-sm transition-colors text-left cursor-grab active:cursor-grabbing ${
                    isActive 
                      ? 'bg-blue-600/10 text-blue-400 font-semibold border-l-2 border-blue-500 rounded-l-none' 
                      : 'text-text-secondary hover:bg-white/5 hover:text-text-primary'
                  }`}
                >
                  <Icon size={18} className={isActive ? 'text-blue-400 shrink-0' : 'shrink-0'} />
                  <span className="flex-1 truncate">{item.label}</span>
                  <GripVertical
                    size={14}
                    className="text-text-muted/30 group-hover:text-text-muted/80 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                  />
                </Link>
              </div>
            );
          })}
        </nav>

        {/* User Info Section */}
        <div className="mt-auto py-4 border-t border-glass-border flex items-center justify-between gap-2">
          <Link 
            href="/settings"
            className="flex items-center gap-2.5 min-w-0 cursor-pointer group/user flex-1"
            title="Open Settings & Preferences"
          >
            <div className={`w-9 h-9 rounded-xl border flex items-center justify-center font-bold text-xs uppercase font-mono shrink-0 shadow-xs transition-colors ${
              currentTab === 'settings'
                ? 'bg-blue-500/20 border-blue-500 text-blue-400'
                : 'bg-blue-500/10 border-blue-500/20 text-blue-500 group-hover/user:border-blue-500/50'
            }`}>
              <span>{userInitials}</span>
            </div>
            <div className="flex flex-col min-w-0" suppressHydrationWarning>
              <span className={`text-xs font-semibold truncate transition-colors ${
                currentTab === 'settings' ? 'text-blue-400 font-bold' : 'text-text-primary group-hover/user:text-blue-400'
              }`}>
                {mounted && user?.name ? user.name : 'Warehouse Admin'}
              </span>
              <span className="text-[0.65rem] text-text-muted font-mono truncate">
                {mounted && user?.phone ? `+91 ${user.phone}` : 'Administrator'}
              </span>
            </div>
          </Link>
          <div className="flex items-center gap-1 shrink-0">
            <Link
              href="/settings"
              className={`p-2 rounded-lg cursor-pointer transition-colors ${
                currentTab === 'settings'
                  ? 'bg-blue-600/15 text-blue-400 ring-1 ring-blue-500/30'
                  : 'text-text-muted hover:text-blue-400 hover:bg-blue-500/10'
              }`}
              title="Settings & Preferences"
            >
              <Settings size={16} />
            </Link>
            <button
              type="button"
              onClick={logout}
              className="p-2 rounded-lg text-text-muted hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer transition-colors shrink-0"
              title="Sign Out / Logout"
            >
              <LogOut size={16} />
            </button>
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
                  onClick={() => {
                    if (isProductDetailSubRoute && currentCategory) {
                      router.push(`/products/${encodeURIComponent(currentCategory)}`);
                    } else {
                      router.push('/products');
                    }
                  }}
                  className="glass-button py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold text-text-primary hover:bg-bg-tertiary cursor-pointer shrink-0"
                  title={isProductDetailSubRoute ? `Back to ${currentCategory}` : 'Back to All Categories'}
                >
                  <ArrowLeft size={14} />
                  <span className="hidden sm:inline">Back</span>
                </button>
                <div className="flex items-center gap-1.5 text-sm sm:text-base font-semibold text-text-primary truncate">
                  <Link href="/products" className="text-text-muted hover:text-text-primary transition-colors">
                    Products
                  </Link>
                  <span className="text-text-muted text-xs font-normal">/</span>
                  {isProductDetailSubRoute && currentCategory ? (
                    <>
                      <Link
                        href={`/products/${encodeURIComponent(currentCategory)}`}
                        className="text-text-muted hover:text-text-primary transition-colors truncate"
                      >
                        {currentCategory}
                      </Link>
                      <span className="text-text-muted text-xs font-normal">/</span>
                      <span className="truncate">Details</span>
                    </>
                  ) : (
                    <span className="truncate">{currentCategory}</span>
                  )}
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
            ) : isUsersSubRoute ? (
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => router.push('/users')}
                  className="glass-button py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold text-text-primary hover:bg-bg-tertiary cursor-pointer shrink-0"
                  title="Back to All Users"
                >
                  <ArrowLeft size={14} />
                  <span className="hidden sm:inline">Back</span>
                </button>
                <div className="flex items-center gap-1.5 text-sm sm:text-base font-semibold text-text-primary truncate">
                  <Link href="/users" className="text-text-muted hover:text-text-primary transition-colors">
                    Users
                  </Link>
                  <span className="text-text-muted text-xs font-normal">/</span>
                  <span className="truncate">User Details ({currentUserId})</span>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2.5 min-w-0">
                {pathname !== '/overview' && pathname !== '/' && !(user?.role === 'staff' && pathname === '/billing') && (
                  <button
                    type="button"
                    onClick={() => {
                      const historyList = inAppHistoryRef.current;
                      if (historyList.length > 1) {
                        historyList.pop();
                        const prevPath = historyList[historyList.length - 1];
                        if (prevPath && prevPath !== '/login') {
                          router.push(prevPath);
                          return;
                        }
                      }
                      router.push(user?.role === 'staff' ? '/billing' : '/overview');
                    }}
                    className="glass-button py-1 px-2 sm:py-1.5 sm:px-2.5 rounded-lg flex items-center gap-1.5 text-xs font-semibold text-text-primary hover:bg-bg-tertiary cursor-pointer shrink-0 transition-colors"
                    title="Back to Previous Page"
                  >
                    <ArrowLeft size={14} />
                    <span className="hidden sm:inline">Back</span>
                  </button>
                )}
                <h1 className="text-base sm:text-lg lg:text-xl font-semibold text-text-primary truncate">
                  {getPageTitle()}
                </h1>
              </div>
            )}
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden sm:flex text-xs text-text-secondary bg-glass-bg border border-glass-border px-3 py-1.5 rounded-lg items-center gap-2">
              <Calendar className="text-accent-purple" size={16} />
              <span>{formattedDate}</span>
            </div>

            {/* Super Admin, Admin & Manager Audit Notification Center with Realtime & Undo */}
            {mounted && (user?.role === 'super_admin' || user?.role === 'admin' || user?.role === 'manager') && (
              <NotificationCenter userRole={user.role} />
            )}

            <button
              onClick={toggleTheme}
              className="glass-button p-2 text-text-secondary hover:text-text-primary rounded-lg flex items-center justify-center cursor-pointer active:scale-95 transition-colors"
              aria-label="Toggle light and dark themes"
            >
              {theme === 'dark' || theme === 'violet' ? (
                <Sun size={18} className="text-accent-amber" />
              ) : (
                <Moon size={18} className="text-accent-purple" />
              )}
            </button>

            {mounted && user && (
              <div className="hidden sm:flex items-center gap-2 pl-2 border-l border-glass-border">
                <span className="text-xs font-semibold text-text-secondary truncate max-w-[120px]" title={user.name}>
                  {user.name}
                </span>
                <button
                  type="button"
                  onClick={logout}
                  className="glass-button p-2 text-text-muted hover:text-rose-500 rounded-lg flex items-center justify-center cursor-pointer active:scale-95 transition-colors"
                  title="Sign Out"
                >
                  <LogOut size={16} />
                </button>
              </div>
            )}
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
            <Link 
              href={user?.role === 'staff' ? '/billing' : '/overview'} 
              onClick={() => setMobileMenuOpen(false)} 
              className="flex items-center"
              title="Godown Overview"
            >
              <div className="relative h-14 w-36 flex items-center justify-center">
                <Image
                  src="/logo.png"
                  alt="Godown Logo"
                  fill
                  sizes="144px"
                  className="object-contain filter drop-shadow-md"
                  priority
                />
              </div>
            </Link>
            <button 
              className="text-text-muted hover:text-text-primary p-1.5 rounded-lg hover:bg-white/5 cursor-pointer" 
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close navigation menu"
            >
              <X size={20} />
            </button>
          </div>

          <nav 
            className="flex flex-col gap-1.5 mt-2 relative" 
            suppressHydrationWarning
            onDragOver={handleNavDragOver}
            onDrop={handleDrop}
          >
            {/* Animated Gap / Insertion Slot Indicator */}
            {sourceIndex !== null && hoverIndex !== null && sourceIndex !== hoverIndex && (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  e.dataTransfer.dropEffect = 'move';
                }}
                onDrop={handleDrop}
                className="absolute left-0 right-0 h-[40px] rounded-lg border-2 border-dashed border-blue-500/80 bg-blue-500/10 flex items-center justify-between px-3 text-blue-400 text-xs font-semibold transition-all duration-200 ease-out z-20 shadow-inner cursor-pointer"
                style={{
                  top: `${hoverIndex * ITEM_HEIGHT}px`
                }}
              >
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-400 animate-ping inline-block" />
                  <span>Move here</span>
                </div>
                <span className="text-[10px] text-blue-300/80 uppercase font-mono tracking-wider">Release to drop</span>
              </div>
            )}

            {orderedNavItems.map((item, index) => {
              const Icon = item.icon;
              const isActive = currentTab === item.id;
              const isBeingDragged = draggedId === item.id;
              const transformStyle = getTransformStyle(index);

              return (
                <div
                  key={item.id}
                  draggable
                  onDragStart={(e) => handleDragStart(e, item.id, index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDrop={handleDrop}
                  onDragEnd={handleDragEnd}
                  style={transformStyle}
                  className={`group relative flex items-center transition-transform duration-200 ease-out will-change-transform z-10 select-none ${
                    isBeingDragged ? 'opacity-25 scale-[0.97]' : ''
                  }`}
                >
                  <Link
                    href={item.href}
                    onClick={(e) => {
                      if (isDraggingRef.current) {
                        e.preventDefault();
                        return;
                      }
                      if (setActiveTab) setActiveTab(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg font-medium text-sm transition-colors text-left cursor-grab active:cursor-grabbing ${
                      isActive 
                        ? 'bg-blue-600/10 text-blue-400 font-semibold border-l-2 border-blue-500 rounded-l-none' 
                        : 'text-text-secondary hover:bg-white/5 hover:text-text-primary'
                    }`}
                  >
                    <Icon size={18} className={isActive ? 'text-blue-400 shrink-0' : 'shrink-0'} />
                    <span className="flex-1 truncate">{item.label}</span>
                    <GripVertical
                      size={14}
                      className="text-text-muted/30 group-hover:text-text-muted/80 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                    />
                  </Link>
                </div>
              );
            })}
          </nav>

          <div className="mt-auto py-4 border-t border-glass-border flex items-center justify-between gap-2">
            <Link 
              href="/settings"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2.5 min-w-0 cursor-pointer group/user flex-1"
              title="Open Settings & Preferences"
            >
              <div className={`w-9 h-9 rounded-xl border flex items-center justify-center font-bold text-xs uppercase font-mono shrink-0 shadow-xs transition-colors ${
                currentTab === 'settings'
                  ? 'bg-blue-500/20 border-blue-500 text-blue-400'
                  : 'bg-blue-500/10 border-blue-500/20 text-blue-500 group-hover/user:border-blue-500/50'
              }`}>
                <span>{userInitials}</span>
              </div>
              <div className="flex flex-col min-w-0" suppressHydrationWarning>
                <span className={`text-xs font-semibold truncate transition-colors ${
                  currentTab === 'settings' ? 'text-blue-400 font-bold' : 'text-text-primary group-hover/user:text-blue-400'
                }`}>{mounted && user?.name ? user.name : 'Warehouse Admin'}</span>
                <span className="text-[0.65rem] text-text-muted font-mono truncate">{mounted && user?.phone ? `+91 ${user.phone}` : 'Administrator'}</span>
              </div>
            </Link>
            <div className="flex items-center gap-1 shrink-0">
              <Link
                href="/settings"
                onClick={() => setMobileMenuOpen(false)}
                className={`p-2 rounded-lg cursor-pointer transition-colors ${
                  currentTab === 'settings'
                    ? 'bg-blue-600/15 text-blue-400 ring-1 ring-blue-500/30'
                    : 'text-text-muted hover:text-blue-400 hover:bg-blue-500/10'
                }`}
                title="Settings & Preferences"
              >
                <Settings size={16} />
              </Link>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="p-2 rounded-lg text-text-muted hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer transition-colors shrink-0"
                title="Sign Out"
              >
                <LogOut size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
