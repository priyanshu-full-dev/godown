'use client';

import React, { useState, useEffect } from 'react';
import { 
  LayoutDashboard, 
  Package, 
  Receipt, 
  DollarSign, 
  Menu, 
  X, 
  Calendar,
  Search,
  PlusCircle,
  FileText,
  Percent,
  AlertTriangle,
  Sun,
  Moon,
  Users,
  GitBranch,
  BarChart3
} from 'lucide-react';

interface NavigationItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string; size?: number }>;
}

interface AppLayoutProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  children: React.ReactNode;
  userRole: 'superadmin' | 'branchadmin';
  setUserRole: (role: 'superadmin' | 'branchadmin') => void;
  selectedBranch: 'All' | 'Delhi' | 'Mumbai' | 'Bangalore';
  setSelectedBranch: (branch: 'All' | 'Delhi' | 'Mumbai' | 'Bangalore') => void;
  currentBranchAdminLocation: 'Delhi' | 'Mumbai' | 'Bangalore';
  setCurrentBranchAdminLocation: (branch: 'Delhi' | 'Mumbai' | 'Bangalore') => void;
}

const NAV_ITEMS: NavigationItem[] = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'inventory', label: 'All Products', icon: Package },
  { id: 'billing', label: 'Billing & POS', icon: Receipt },
  { id: 'sales', label: 'Sales History', icon: DollarSign },
  { id: 'stock-intake', label: 'Stock Intake', icon: PlusCircle },
  { id: 'orders', label: 'Purchase Orders', icon: FileText },
  { id: 'gst', label: 'GST Reports', icon: Percent },
  { id: 'damage', label: 'Damaged Stock', icon: AlertTriangle },
  { id: 'reports', label: 'Monthly Report', icon: BarChart3 },
];

export default function AppLayout({ 
  activeTab, 
  setActiveTab, 
  children,
  userRole,
  setUserRole,
  selectedBranch,
  setSelectedBranch,
  currentBranchAdminLocation,
  setCurrentBranchAdminLocation
}: AppLayoutProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  useEffect(() => {
    const savedTheme = (localStorage.getItem('theme') as 'dark' | 'light') || 'dark';
    setTheme(savedTheme);
    document.documentElement.setAttribute('data-theme', savedTheme);
    if (savedTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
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
    const activeItem = NAV_ITEMS.find(item => item.id === activeTab);
    return activeItem ? activeItem.label : 'Warehouse Management';
  };

  const handleNavClick = (tabId: string) => {
    setActiveTab(tabId);
    setMobileMenuOpen(false);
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
        <div className="flex items-center gap-3 p-2">
          <Package className="text-accent-cyan drop-shadow-[0_0_8px_var(--color-accent-cyan-glow)]" size={28} />
          <span className="text-xl font-bold tracking-wider text-gradient-cyan-purple">GODOWN</span>
        </div>

        <nav className="flex flex-col gap-2">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleNavClick(item.id)}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg text-text-secondary font-medium text-[0.95rem] transition-all duration-150 text-left hover:bg-white/5 hover:text-text-primary hover:translate-x-[3px] ${
                  isActive ? 'bg-accent-cyan/12 text-accent-cyan border-l-3 border-accent-cyan rounded-l-none' : ''
                }`}
              >
                <Icon size={20} className={isActive ? 'text-accent-cyan' : ''} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* User Info Section with branch location badge */}
        <div className="mt-auto py-4 border-t border-glass-border flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gradient-to-br from-accent-purple to-accent-cyan flex items-center justify-center font-semibold text-white border-2 border-glass-border uppercase font-mono">
            <span>{userRole === 'superadmin' ? 'SA' : currentBranchAdminLocation.substring(0,2)}</span>
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-semibold text-text-primary">
              {userRole === 'superadmin' ? 'Super Admin' : `Branch Admin`}
            </span>
            <span className="text-xs text-text-muted">
              {userRole === 'superadmin' ? 'All Warehouses' : `${currentBranchAdminLocation} Branch`}
            </span>
          </div>
        </div>
      </aside>

      {/* Header & Content Area */}
      <div className="flex flex-col min-h-screen min-w-0">
        {/* Header */}
        <header className="flex items-center justify-between h-[70px] bg-bg-secondary/35 backdrop-blur-md border-b border-glass-border px-6 lg:px-8 sticky top-0 z-9 gap-4 flex-wrap print:hidden">
          <div className="flex items-center gap-4">
            <button 
              className="lg:hidden flex items-center justify-center text-text-primary bg-glass-bg border border-glass-border p-2 rounded-lg" 
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} />
            </button>
            <h1 className="text-lg lg:text-xl font-semibold text-text-primary">{getPageTitle()}</h1>
          </div>

          <div className="flex items-center gap-4 flex-wrap">
            {/* ROLE SWITCHER */}
            <div className="flex items-center bg-black/15 border border-glass-border rounded-lg p-1 gap-1">
              <Users size={14} className="text-accent-purple ml-2 hidden sm:inline" />
              <select
                value={userRole}
                onChange={(e) => {
                  const role = e.target.value as 'superadmin' | 'branchadmin';
                  setUserRole(role);
                  if (role === 'branchadmin') {
                    setSelectedBranch(currentBranchAdminLocation);
                  } else {
                    setSelectedBranch('All');
                  }
                }}
                className="bg-transparent border-none text-xs text-text-primary font-semibold outline-none py-1 px-2 cursor-pointer"
                aria-label="Select User Role"
              >
                <option value="superadmin" className="bg-bg-secondary text-text-primary">Super Admin</option>
                <option value="branchadmin" className="bg-bg-secondary text-text-primary">Branch Admin</option>
              </select>
            </div>

            {/* BRANCH SWITCHER (Super Admin) or BRANCH SELECTOR (Branch Admin Simulation) */}
            <div className="flex items-center bg-black/15 border border-glass-border rounded-lg p-1 gap-1">
              <GitBranch size={14} className="text-accent-cyan ml-2 hidden sm:inline" />
              {userRole === 'superadmin' ? (
                <select
                  value={selectedBranch}
                  onChange={(e) => setSelectedBranch(e.target.value as any)}
                  className="bg-transparent border-none text-xs text-text-primary font-semibold outline-none py-1 px-2 cursor-pointer font-mono"
                  aria-label="Select Active Warehouse Branch"
                >
                  <option value="All" className="bg-bg-secondary text-text-primary">All Branches</option>
                  <option value="Delhi" className="bg-bg-secondary text-text-primary">Delhi (NCR)</option>
                  <option value="Mumbai" className="bg-bg-secondary text-text-primary">Mumbai (West)</option>
                  <option value="Bangalore" className="bg-bg-secondary text-text-primary">Bangalore (South)</option>
                </select>
              ) : (
                <select
                  value={currentBranchAdminLocation}
                  onChange={(e) => {
                    const loc = e.target.value as any;
                    setCurrentBranchAdminLocation(loc);
                    setSelectedBranch(loc);
                  }}
                  className="bg-transparent border-none text-xs text-text-primary font-semibold outline-none py-1 px-2 cursor-pointer font-mono"
                  aria-label="Select Assigned Branch Location"
                >
                  <option value="Delhi" className="bg-bg-secondary text-text-primary">Delhi Admin</option>
                  <option value="Mumbai" className="bg-bg-secondary text-text-primary">Mumbai Admin</option>
                  <option value="Bangalore" className="bg-bg-secondary text-text-primary">Bangalore Admin</option>
                </select>
              )}
            </div>

            <div className="hidden xl:flex text-xs text-text-secondary bg-glass-bg border border-glass-border px-3 py-1.5 rounded-lg items-center gap-2">
              <Calendar className="text-accent-purple" size={16} />
              <span>{formattedDate}</span>
            </div>

            <button
              onClick={toggleTheme}
              className="glass-button p-2 text-text-secondary hover:text-text-primary rounded-lg flex items-center justify-center cursor-pointer active:scale-95 transition-all"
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
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto min-w-0 max-w-full print:p-0 print:overflow-visible print:block">
          {children}
        </main>
      </div>

      {/* Mobile Drawer (Menu Overlay) */}
      <div className={`fixed inset-0 bg-black/60 backdrop-blur-xs z-50 transition-all duration-300 ${
        mobileMenuOpen ? 'opacity-100 visible' : 'opacity-0 invisible'
      }`}>
        <div className={`absolute top-0 bottom-0 left-[-280px] w-[260px] bg-bg-secondary border-r border-glass-border p-6 flex flex-col gap-8 transition-all duration-300 shadow-[10px_0_30px_rgba(0,0,0,0.5)] ${
          mobileMenuOpen ? 'left-0!' : ''
        }`}>
          <button 
            className="absolute top-4 right-4 text-text-muted hover:text-text-primary" 
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={20} />
          </button>
          
          <div className="flex items-center gap-3 p-2 mt-4">
            <Package className="text-accent-cyan drop-shadow-[0_0_8px_var(--color-accent-cyan-glow)]" size={28} />
            <span className="text-xl font-bold tracking-wider text-gradient-cyan-purple">GODOWN</span>
          </div>

          <nav className="flex flex-col gap-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item.id)}
                  className={`flex items-center gap-3 px-4 py-3 rounded-lg text-text-secondary font-medium text-[0.95rem] transition-all duration-150 text-left hover:bg-white/5 hover:text-text-primary ${
                    isActive ? 'bg-accent-cyan/12 text-accent-cyan border-l-3 border-accent-cyan rounded-l-none' : ''
                  }`}
                >
                  <Icon size={20} className={isActive ? 'text-accent-cyan' : ''} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </div>
  );
}
