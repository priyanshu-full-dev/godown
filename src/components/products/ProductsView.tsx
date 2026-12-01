'use client';

import React, { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import {
  Package,
  Plus,
  Search,
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Trash2,
  X,
  DollarSign,
  Layers,
  ArrowLeft,
  ChevronRight,
  Boxes,
  Palette,
  Maximize2,
  FolderPlus,
  FileText,
  Minus,
  ArrowRight,
  Flame,
  TrendingDown,
  TrendingUp,
  AlertOctagon,
  ArrowUpDown,
  Ruler,
  Lock
} from 'lucide-react';
import { Product, CategoryItem } from '../../lib/data';
import { ChallanRecord } from '../billing/BillingView';
import { useAuth } from '@/context/AuthContext';

export interface StagedChallanItem {
  id: string;
  productId: string;
  name: string;
  code: string;
  size: string;
  grade: string;
  batch?: string;
  rate: number;
  pc: number;
}

interface ProductsViewProps {
  products: Product[];
  categories?: CategoryItem[];
  challans?: ChallanRecord[];
  initialCategory?: string | null;
  initialProductId?: string | null;
  onAddCategory?: (category: CategoryItem) => Promise<{ success: boolean; error?: string }>;
  onUpdateCategory?: (category: CategoryItem & { oldName?: string }) => Promise<{ success: boolean; error?: string }>;
  onDeleteCategory?: (name: string, id?: string) => Promise<{ success: boolean; error?: string }>;
  onAddProduct: (product: Omit<Product, 'id'>) => Promise<void>;
  onUpdateProduct: (product: Product) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
}

// Visual themes for standard warehouse categories
const CATEGORY_THEMES: Record<string, {
  badge: string;
  dot: string;
  iconBg: string;
  border: string;
  defaultUnit: string;
  description: string;
}> = {
  Boards: {
    badge: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/20',
    dot: 'bg-blue-500',
    iconBg: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
    border: 'hover:border-blue-500/50',
    defaultUnit: 'Sheets',
    description: 'PVC Foam Boards, WPC Solid Sheets & Particle Boards'
  },
  Laminates: {
    badge: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/20',
    dot: 'bg-purple-500',
    iconBg: 'bg-purple-500/15 text-purple-600 dark:text-purple-400',
    border: 'hover:border-purple-500/50',
    defaultUnit: 'Sheets',
    description: 'High-Gloss Acrylics, Decorative Woodgrain & Matte Sheets'
  },
  Hardware: {
    badge: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20',
    dot: 'bg-amber-500',
    iconBg: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    border: 'hover:border-amber-500/50',
    defaultUnit: 'Pcs',
    description: 'Soft-Close Hinges, Drawer Channels, Screws & Fittings'
  },
  Adhesives: {
    badge: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    dot: 'bg-emerald-500',
    iconBg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    border: 'hover:border-emerald-500/50',
    defaultUnit: 'Buckets',
    description: 'Marine Waterproof Glue, Contact Adhesives & Sealants'
  }
};

const COLOR_THEME_MAP: Record<string, { badge: string; dot: string; iconBg: string; border: string }> = {
  blue: {
    badge: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/20',
    dot: 'bg-blue-500',
    iconBg: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
    border: 'hover:border-blue-500/50'
  },
  purple: {
    badge: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/20',
    dot: 'bg-purple-500',
    iconBg: 'bg-purple-500/15 text-purple-600 dark:text-purple-400',
    border: 'hover:border-purple-500/50'
  },
  amber: {
    badge: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20',
    dot: 'bg-amber-500',
    iconBg: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
    border: 'hover:border-amber-500/50'
  },
  emerald: {
    badge: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    dot: 'bg-emerald-500',
    iconBg: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
    border: 'hover:border-emerald-500/50'
  },
  rose: {
    badge: 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20',
    dot: 'bg-rose-500',
    iconBg: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
    border: 'hover:border-rose-500/50'
  },
  cyan: {
    badge: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/20',
    dot: 'bg-cyan-500',
    iconBg: 'bg-cyan-500/15 text-cyan-600 dark:text-cyan-400',
    border: 'hover:border-cyan-500/50'
  },
  orange: {
    badge: 'bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/20',
    dot: 'bg-orange-500',
    iconBg: 'bg-orange-500/15 text-orange-600 dark:text-orange-400',
    border: 'hover:border-orange-500/50'
  },
  indigo: {
    badge: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 border-indigo-500/20',
    dot: 'bg-indigo-500',
    iconBg: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-400',
    border: 'hover:border-indigo-500/50'
  }
};

function getCategoryTheme(catName: string, colorHint?: string) {
  if (CATEGORY_THEMES[catName]) {
    return CATEGORY_THEMES[catName];
  }
  const colorKey = colorHint || 'purple';
  const theme = COLOR_THEME_MAP[colorKey] || COLOR_THEME_MAP.purple;
  return {
    ...theme,
    defaultUnit: 'Units',
    description: `${catName} products & inventory`
  };
}

// Rich color palette mappings for warehouse materials
const COLOR_PALETTES: Record<string, { bg: string; border?: string }> = {
  white: { bg: '#ffffff', border: 'border-slate-300 dark:border-slate-500' },
  'snow white': { bg: '#ffffff', border: 'border-slate-300 dark:border-slate-500' },
  'milky white': { bg: '#f8fafc', border: 'border-slate-300 dark:border-slate-500' },
  'pure white': { bg: '#ffffff', border: 'border-slate-300 dark:border-slate-500' },
  'glossy white': { bg: '#ffffff', border: 'border-slate-300 dark:border-slate-500' },
  black: { bg: '#18181b', border: 'border-slate-700 dark:border-slate-600' },
  'jet black': { bg: '#09090b', border: 'border-slate-700 dark:border-slate-600' },
  'matte black': { bg: '#27272a', border: 'border-slate-700 dark:border-slate-600' },
  'glossy black': { bg: '#09090b', border: 'border-slate-700 dark:border-slate-600' },
  'black silver': { bg: '#334155', border: 'border-slate-600' },
  silver: { bg: '#cbd5e1', border: 'border-slate-400' },
  'bright silver': { bg: '#e2e8f0', border: 'border-slate-400' },
  'grey silver': { bg: '#94a3b8', border: 'border-slate-400' },
  'rose silver': { bg: '#fbcfe8', border: 'border-pink-300' },
  'blue silver': { bg: '#bae6fd', border: 'border-sky-300' },
  'silver green': { bg: '#a7f3d0', border: 'border-emerald-300' },
  gold: { bg: '#eab308' },
  'champagne gold': { bg: '#fde047', border: 'border-yellow-400' },
  'karat gold': { bg: '#eab308' },
  'magic gold': { bg: '#facc15' },
  bronze: { bg: '#a16207' },
  'dark bronze': { bg: '#78350f' },
  'metallic bronze': { bg: '#92400e' },
  copper: { bg: '#b45309' },
  'fine copper': { bg: '#c2410c' },
  'pearl copper': { bg: '#ea580c' },
  brown: { bg: '#78350f' },
  'pearl brown': { bg: '#7c2d12' },
  'coffee brown': { bg: '#451a03' },
  teak: { bg: '#92400e' },
  'burmese teak': { bg: '#78350f' },
  wood: { bg: '#854d0e' },
  woodgrain: { bg: '#854d0e' },
  walnut: { bg: '#582900' },
  oak: { bg: '#a16207' },
  timber: { bg: '#b45309' },
  red: { bg: '#ef4444' },
  'bright red': { bg: '#ef4444' },
  'wine red': { bg: '#831843' },
  'matt red': { bg: '#dc2626' },
  burgundy: { bg: '#881337' },
  orange: { bg: '#f97316' },
  'sunset orange': { bg: '#f97316' },
  'glossy orange': { bg: '#ea580c' },
  yellow: { bg: '#facc15' },
  'traffic yellow': { bg: '#eab308' },
  'bright yellow': { bg: '#facc15' },
  green: { bg: '#10b981' },
  'refreshing green': { bg: '#22c55e' },
  'dark green': { bg: '#14532d' },
  'parrot green': { bg: '#84cc16' },
  blue: { bg: '#3b82f6' },
  'sea blue': { bg: '#0ea5e9' },
  'dark blue': { bg: '#1e3a8a' },
  'ocean blue': { bg: '#0284c7' },
  'trio blue': { bg: '#38bdf8' },
  pink: { bg: '#ec4899' },
  'glossy pink': { bg: '#f472b6' },
  ivory: { bg: '#fef3c7', border: 'border-amber-300 dark:border-amber-500' },
  cream: { bg: '#fef9c3', border: 'border-yellow-200' },
  beige: { bg: '#f5f5dc', border: 'border-amber-200' },
  begie: { bg: '#f5f5dc', border: 'border-amber-200' },
  grey: { bg: '#64748b' },
  gray: { bg: '#64748b' },
  'steel grey': { bg: '#64748b' },
  charcoal: { bg: '#334155' },
  steel: { bg: '#94a3b8' },
  chrome: { bg: '#e2e8f0', border: 'border-slate-400' },
  brass: { bg: '#ca8a04' },
  transparent: { bg: 'rgba(255,255,255,0.25)', border: 'border-dashed border-slate-400' },
  clear: { bg: 'rgba(255,255,255,0.25)', border: 'border-dashed border-slate-400' }
};

// Helper to parse Color Name and Shade Code (e.g. "Bright Silver (101)" -> name: "Bright Silver", code: "101")
export function parseColorAndCode(rawColor: string): { name: string; code: string; displayName: string } {
  if (!rawColor) return { name: '', code: '', displayName: '' };
  const str = rawColor.trim();

  // Pattern 1: Name (Code) -> e.g. "Bright Silver (101)" or "Snow White (SH-205)"
  const parenMatch = str.match(/^(.+?)\s*\(([^)]+)\)$/);
  if (parenMatch) {
    const name = parenMatch[1].trim();
    const code = parenMatch[2].replace(/^code:\s*/i, '').trim();
    return { name, code, displayName: `${name} (${code})` };
  }

  // Pattern 2: Name - Code or Name : Code -> e.g. "Bright Silver - 101" or "Snow White : SH-102"
  const sepMatch = str.match(/^(.+?)\s*[-–—:]\s*(code:\s*)?([A-Za-z0-9#_./-]+)$/i);
  if (sepMatch) {
    const name = sepMatch[1].trim();
    const code = sepMatch[3].trim();
    return { name, code, displayName: `${name} (${code})` };
  }

  // Pattern 3: No code, just name
  return { name: str, code: '', displayName: str };
}

function getColorStyle(colorName: string): { backgroundColor: string; className: string } {
  const { name } = parseColorAndCode(colorName);
  const normalized = (name || colorName).toLowerCase().trim();
  if (normalized.startsWith('#')) {
    return { backgroundColor: normalized, className: 'border border-black/20 dark:border-white/20' };
  }
  for (const [key, val] of Object.entries(COLOR_PALETTES)) {
    if (normalized.includes(key)) {
      return {
        backgroundColor: val.bg,
        className: val.border ? `border ${val.border}` : 'border border-black/10 dark:border-white/10'
      };
    }
  }
  const hexMatch = colorName.match(/#(?:[0-9a-fA-F]{3,8})/);
  if (hexMatch) {
    return { backgroundColor: hexMatch[0], className: 'border border-black/20 dark:border-white/20' };
  }
  return { backgroundColor: '#60a5fa', className: 'border border-black/10' };
}

// Preset quick chips for colors in modal
const COMMON_COLOR_PRESETS = ['Bright Silver', 'Champagne Gold', 'Snow White', 'Jet Black', 'Bright Red', 'Fine Copper', 'Burmese Teak', 'Sea Blue'];

// Helper to get piece counts for each size
export function getSizeBreakdown(product: Product): Record<string, number> {
  const sizes = (product.sizes && product.sizes.length > 0)
    ? product.sizes
    : (product.size ? product.size.split(',').map(s => s.trim()).filter(Boolean) : ['Standard']);

  if (product.sizeStocks && Object.keys(product.sizeStocks).length > 0) {
    const res: Record<string, number> = {};
    sizes.forEach(s => {
      res[s] = product.sizeStocks?.[s] ?? 0;
    });
    return res;
  }

  // Auto-distribute total stock deterministically across available sizes
  const total = product.stock;
  if (sizes.length === 0) return { Standard: total };
  if (sizes.length === 1) return { [sizes[0]]: total };

  // Common warehouse stock distribution ratios
  const ratios = sizes.length === 3 ? [0.45, 0.35, 0.2] : sizes.map(() => 1 / sizes.length);
  const result: Record<string, number> = {};
  let allocated = 0;

  sizes.forEach((s, idx) => {
    if (idx === sizes.length - 1) {
      result[s] = Math.max(0, total - allocated);
    } else {
      const share = Math.round(total * ratios[idx]);
      result[s] = share;
      allocated += share;
    }
  });

  return result;
}

// Helper to get piece counts for each color and each size (Matrix register)
export function getColorSizeBreakdown(product: Product): Record<string, Record<string, number>> {
  const sizes = (product.sizes && product.sizes.length > 0)
    ? product.sizes
    : (product.size ? product.size.split(',').map(s => s.trim()).filter(Boolean) : ['Standard']);

  const colors = (product.colors && product.colors.length > 0)
    ? product.colors
    : ['Standard'];

  if (product.colorSizeStocks && Object.keys(product.colorSizeStocks).length > 0) {
    const res: Record<string, Record<string, number>> = {};
    colors.forEach(col => {
      res[col] = {};
      sizes.forEach(sz => {
        res[col][sz] = product.colorSizeStocks?.[col]?.[sz] ?? 0;
      });
    });
    return res;
  }

  // Fallback: If not explicitly set, distribute size pieces among colors
  const sizeBreakdown = getSizeBreakdown(product);
  const res: Record<string, Record<string, number>> = {};

  colors.forEach((col, cIdx) => {
    res[col] = {};
    sizes.forEach(sz => {
      const szTotal = sizeBreakdown[sz] ?? 0;
      if (colors.length === 1) {
        res[col][sz] = szTotal;
      } else {
        const base = Math.floor(szTotal / colors.length);
        const remainder = szTotal % colors.length;
        res[col][sz] = base + (cIdx < remainder ? 1 : 0);
      }
    });
  });

  return res;
}

// Helper to match a challan item to a product in inventory
export function matchItemToProduct(
  it: { code?: string; grade?: string; productId?: string },
  p: Product
): boolean {
  if (it.productId && (it.productId === p.id || it.productId === p.code)) return true;

  const itCode = (it.code || '').trim().toLowerCase();
  const prodCode = (p.code || '').trim().toLowerCase();
  const prodName = (p.name || '').trim().toLowerCase();

  if (itCode && prodCode && itCode === prodCode) return true;
  if (itCode && prodName && (itCode === prodName || prodName.includes(itCode))) return true;

  // Check product colors (shade codes and color names)
  if (p.colors && p.colors.length > 0) {
    for (let i = 0; i < p.colors.length; i++) {
      const colStr = p.colors[i];
      const parsed = parseColorAndCode(colStr);
      const generatedShade = `sh-${String(i + 1).padStart(2, '0')}`;
      const colorShade = (parsed.code || generatedShade).toLowerCase();
      const colorName = parsed.name.toLowerCase();

      if (itCode && (itCode === colorShade || itCode === colStr.toLowerCase())) return true;
      if (itCode && colorName && itCode.includes(colorName)) return true;
      if (it.grade && colorName && it.grade.toLowerCase().includes(colorName)) return true;
      if (it.grade && colorShade && it.grade.toLowerCase().includes(colorShade)) return true;
    }
  }

  // Check category and name in grade
  if (it.grade && prodName && it.grade.toLowerCase().includes(prodName)) return true;

  return false;
}

export interface ProductSalesMetric {
  totalSold: number;
  totalRevenue: number;
  challanCount: number;
  lastSoldDate?: string;
  status: 'dead' | 'slow' | 'active';
  sizeSales: Record<string, number>;
  colorSales: Record<string, number>;
  colorSizeSales: Record<string, Record<string, number>>;
  getSizeSold: (size: string) => number;
  getColorSold: (color: string) => number;
  getColorSizeSold: (color: string, size: string) => number;
  getSizeStatus: (size: string) => 'dead' | 'slow' | 'active';
  getColorStatus: (color: string) => 'dead' | 'slow' | 'active';
}

export const defaultProductSalesMetric: ProductSalesMetric = {
  totalSold: 0,
  totalRevenue: 0,
  challanCount: 0,
  status: 'dead',
  sizeSales: {},
  colorSales: {},
  colorSizeSales: {},
  getSizeSold: () => 0,
  getColorSold: () => 0,
  getColorSizeSold: () => 0,
  getSizeStatus: () => 'dead',
  getColorStatus: () => 'dead',
};

export default function ProductsView({
  products,
  categories,
  challans,
  initialCategory,
  initialProductId,
  onAddCategory,
  onUpdateCategory,
  onDeleteCategory,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct
}: ProductsViewProps) {
  const router = useRouter();
  const { user } = useAuth();
  const isSuperAdmin = user?.role === 'super_admin';

  // Navigation: derived from route initialCategory / initialProductId, with internal fallback
  const [internalCategory, setInternalCategory] = useState<string | null>(null);
  const selectedCategory = initialCategory !== undefined ? (initialCategory || null) : internalCategory;
  const isProductDetailMode = Boolean(initialProductId);

  const selectedProduct = useMemo(() => {
    if (!initialProductId) return null;
    return products.find(p =>
      (p.id && p.id === initialProductId) ||
      (p.code && p.code.toLowerCase() === initialProductId.toLowerCase())
    ) || null;
  }, [initialProductId, products]);

  const handleSelectCategory = (catName: string) => {
    setInternalCategory(catName);
    router.push(`/products/${encodeURIComponent(catName)}`);
  };

  const handleBackToAllCategories = () => {
    setInternalCategory(null);
    router.push('/products');
  };

  const handleOpenProductDetail = (p: Product) => {
    const cat = p.category || selectedCategory || 'General';
    const identifier = p.id || p.code;
    router.push(`/products/${encodeURIComponent(cat)}/${encodeURIComponent(identifier)}`);
  };

  const handleBackToCategory = () => {
    const cat = selectedCategory || selectedProduct?.category;
    if (cat) {
      router.push(`/products/${encodeURIComponent(cat)}`);
    } else {
      router.push('/products');
    }
  };

  const [searchTerm, setSearchTerm] = useState('');
  const [stockFilter, setStockFilter] = useState<'All' | 'in_stock' | 'low_stock' | 'out_of_stock'>('All');

  // Dead Stock Analysis State
  const [isDeadFinderActive, setIsDeadFinderActive] = useState<boolean>(false);
  const [deadSubFilter, setDeadSubFilter] = useState<'all' | 'dead_only' | 'slow_only'>('all');

  // Map product sales metrics based on Challan dispatches with deep variant (size & color) breakdown
  const productSalesMap = useMemo(() => {
    // Normalizer helper: removes quotes, spaces, dashes and lowercases
    const norm = (s?: string) => (s || '').trim().toLowerCase().replace(/[\s"'\-–—_#]/g, '');

    const map = new Map<string, ProductSalesMetric>();

    const getVariantStatus = (sold: number): 'dead' | 'slow' | 'active' => {
      if (sold === 0) return 'dead';
      if (sold <= 10) return 'slow';
      return 'active';
    };

    // Default 0 sold for all products & their individual sizes and colors
    products.forEach(p => {
      const productSizes = (p.sizes && p.sizes.length > 0)
        ? p.sizes
        : (p.size ? p.size.split(',').map(s => s.trim()).filter(Boolean) : []);
      const productColors = p.colors || [];

      const sizeSales: Record<string, number> = {};
      const colorSales: Record<string, number> = {};
      const colorSizeSales: Record<string, Record<string, number>> = {};

      productSizes.forEach(sz => {
        sizeSales[sz] = 0;
      });
      productColors.forEach(c => {
        colorSales[c] = 0;
        colorSizeSales[c] = {};
        productSizes.forEach(sz => {
          colorSizeSales[c][sz] = 0;
        });
      });

      const getSizeSold = (sz: string) => {
        if (sizeSales[sz] !== undefined) return sizeSales[sz];
        const match = Object.keys(sizeSales).find(k => norm(k) === norm(sz));
        return match ? sizeSales[match] : 0;
      };

      const getColorSold = (c: string) => {
        if (colorSales[c] !== undefined) return colorSales[c];
        const info = parseColorAndCode(c);
        const match = Object.keys(colorSales).find(k => {
          const kInfo = parseColorAndCode(k);
          return norm(k) === norm(c) || (kInfo.code && norm(kInfo.code) === norm(info.code));
        });
        return match ? colorSales[match] : 0;
      };

      const getColorSizeSold = (c: string, sz: string) => {
        const cMatch = Object.keys(colorSizeSales).find(k => norm(k) === norm(c)) || c;
        const colObj = colorSizeSales[cMatch];
        if (!colObj) return 0;
        if (colObj[sz] !== undefined) return colObj[sz];
        const szMatch = Object.keys(colObj).find(k => norm(k) === norm(sz));
        return szMatch ? colObj[szMatch] : 0;
      };

      map.set(p.id, {
        totalSold: 0,
        totalRevenue: 0,
        challanCount: 0,
        status: 'dead',
        sizeSales,
        colorSales,
        colorSizeSales,
        getSizeSold,
        getColorSold,
        getColorSizeSold,
        getSizeStatus: (sz: string) => getVariantStatus(getSizeSold(sz)),
        getColorStatus: (c: string) => getVariantStatus(getColorSold(c))
      });
    });

    if (challans && challans.length > 0) {
      challans.forEach(ch => {
        if (!ch.items || !Array.isArray(ch.items)) return;
        ch.items.forEach(it => {
          const pc = Number(it.pc) || 0;
          const rate = Number(it.rate) || 0;
          const amt = Number(it.amount) || (pc * rate);

          const matchedProduct = products.find(p => matchItemToProduct(it, p));
          if (matchedProduct) {
            const current = map.get(matchedProduct.id);
            if (!current) return;

            current.totalSold += pc;
            current.totalRevenue += amt;
            current.challanCount += 1;
            if (!current.lastSoldDate || (ch.date && ch.date > current.lastSoldDate)) {
              current.lastSoldDate = ch.date;
            }

            const pSizes = (matchedProduct.sizes && matchedProduct.sizes.length > 0)
              ? matchedProduct.sizes
              : (matchedProduct.size ? matchedProduct.size.split(',').map(s => s.trim()).filter(Boolean) : []);
            const pColors = matchedProduct.colors || [];

            // 1. Identify matched size
            let matchedSize: string | null = null;
            if (it.size) {
              const itSizeNorm = norm(it.size);
              matchedSize = pSizes.find(sz => norm(sz) === itSizeNorm) || null;
            }
            if (!matchedSize && pSizes.length === 1) {
              matchedSize = pSizes[0];
            }
            if (matchedSize) {
              current.sizeSales[matchedSize] = (current.sizeSales[matchedSize] || 0) + pc;
            }

            // 2. Identify matched color
            let matchedColor: string | null = null;
            if (pColors.length > 0) {
              const itCodeNorm = norm(it.code);
              const itGradeNorm = norm(it.grade);

              for (let i = 0; i < pColors.length; i++) {
                const colStr = pColors[i];
                const info = parseColorAndCode(colStr);
                const fallbackCode = `sh-${String(i + 1).padStart(2, '0')}`;
                const fallbackShort = `sh-${i + 1}`;

                const codeNorm = norm(info.code);
                const nameNorm = norm(info.name);
                const fullNorm = norm(colStr);
                const fbNorm = norm(fallbackCode);
                const fbShortNorm = norm(fallbackShort);

                const matchesCode = itCodeNorm && (
                  itCodeNorm === codeNorm ||
                  itCodeNorm === fullNorm ||
                  itCodeNorm === fbNorm ||
                  itCodeNorm === fbShortNorm ||
                  (codeNorm && itCodeNorm.includes(codeNorm)) ||
                  (nameNorm && itCodeNorm.includes(nameNorm))
                );

                const matchesGrade = itGradeNorm && (
                  (nameNorm && itGradeNorm.includes(nameNorm)) ||
                  (codeNorm && itGradeNorm.includes(codeNorm)) ||
                  (fbNorm && itGradeNorm.includes(fbNorm))
                );

                if (matchesCode || matchesGrade) {
                  matchedColor = colStr;
                  break;
                }
              }

              if (!matchedColor && pColors.length === 1) {
                matchedColor = pColors[0];
              }
            }

            if (matchedColor) {
              current.colorSales[matchedColor] = (current.colorSales[matchedColor] || 0) + pc;
              if (matchedSize) {
                if (!current.colorSizeSales[matchedColor]) current.colorSizeSales[matchedColor] = {};
                current.colorSizeSales[matchedColor][matchedSize] = (current.colorSizeSales[matchedColor][matchedSize] || 0) + pc;
              }
            }
          }
        });
      });
    }

    map.forEach(stat => {
      if (stat.totalSold === 0) {
        stat.status = 'dead';
      } else if (stat.totalSold <= 10) {
        stat.status = 'slow';
      } else {
        stat.status = 'active';
      }
    });

    return map;
  }, [products, challans]);

  // Aggregate dead stock metrics for current scope
  const deadStockMetrics = useMemo(() => {
    const targetProducts = selectedCategory
      ? products.filter(p => p.category === selectedCategory)
      : products;

    let deadCount = 0;
    let slowCount = 0;
    let activeCount = 0;
    let deadLockedValue = 0;
    let slowLockedValue = 0;
    let totalDeadVariants = 0;
    let totalSlowVariants = 0;

    targetProducts.forEach(p => {
      const stat = productSalesMap.get(p.id);
      const val = (p.stock || 0) * (p.unitPrice || 0);
      if (!stat || stat.status === 'dead') {
        deadCount += 1;
        deadLockedValue += val;
      } else if (stat.status === 'slow') {
        slowCount += 1;
        slowLockedValue += val;
      } else {
        activeCount += 1;
      }

      // Track individual variant breakdown (sizes or colors)
      const pSizes = (p.sizes && p.sizes.length > 0)
        ? p.sizes
        : (p.size ? p.size.split(',').map(s => s.trim()).filter(Boolean) : []);
      if (p.colors && p.colors.length > 0) {
        p.colors.forEach(c => {
          if (stat?.getColorStatus(c) === 'dead') totalDeadVariants += 1;
          else if (stat?.getColorStatus(c) === 'slow') totalSlowVariants += 1;
        });
      } else if (pSizes.length > 0) {
        pSizes.forEach(sz => {
          if (stat?.getSizeStatus(sz) === 'dead') totalDeadVariants += 1;
          else if (stat?.getSizeStatus(sz) === 'slow') totalSlowVariants += 1;
        });
      }
    });

    return {
      deadCount,
      slowCount,
      activeCount,
      deadLockedValue,
      slowLockedValue,
      totalDeadVariants,
      totalSlowVariants,
      totalInScope: targetProducts.length
    };
  }, [products, selectedCategory, productSalesMap]);

  // Category Modal States
  const [isAddCategoryModalOpen, setIsAddCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<CategoryItem | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<{ name: string; count: number } | null>(null);
  const [isDeletingCat, setIsDeletingCat] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [newCatUnit, setNewCatUnit] = useState('Sheets');
  const [newCatDescription, setNewCatDescription] = useState('');
  const [newCatColor, setNewCatColor] = useState('purple');
  const [newCatHasColors, setNewCatHasColors] = useState<boolean>(true);
  const [newCatHasSizes, setNewCatHasSizes] = useState<boolean>(true);
  const [catError, setCatError] = useState('');
  const [isSubmittingCat, setIsSubmittingCat] = useState(false);

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [formError, setFormError] = useState('');

  // Form Fields
  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formCategory, setFormCategory] = useState<string>('Boards');
  const [formColors, setFormColors] = useState('');
  const [newColorName, setNewColorName] = useState('');
  const [newColorCode, setNewColorCode] = useState('');
  const [showManualColorEdit, setShowManualColorEdit] = useState(false);
  const [formSizes, setFormSizes] = useState('');
  const [formThickness, setFormThickness] = useState('');
  const [formStock, setFormStock] = useState<number>(0);
  const [formUnit, setFormUnit] = useState<string>('Sheets');
  const [formMinStock, setFormMinStock] = useState<number>(10);
  const [formUnitPrice, setFormUnitPrice] = useState<number>(0);
  const [formDescription, setFormDescription] = useState('');
  const [formBranch, setFormBranch] = useState<'Ranchi' | 'Delhi' | 'Mumbai' | 'Bangalore'>('Ranchi');

  // Delete Confirmation State
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);

  // Color filter within product detail breakdown
  const [colorFilterTerm, setColorFilterTerm] = useState('');

  // Detail Page: Size sorting & filtering + Quick Add Size & Quick Add Product/Variant modals
  const [selectedDetailSize, setSelectedDetailSize] = useState<string>('ALL');
  const [detailSortBy, setDetailSortBy] = useState<
    'default' | 'stock_desc' | 'stock_asc' | 'color_name_asc' | 'color_name_desc' | 'color_code_asc' | 'color_code_desc'
  >('default');

  const [isQuickAddSizeOpen, setIsQuickAddSizeOpen] = useState(false);
  const [quickNewSizeName, setQuickNewSizeName] = useState('');
  const [quickNewSizes, setQuickNewSizes] = useState<string[]>([]);
  const [quickSizeError, setQuickSizeError] = useState('');
  const [isSavingQuickSize, setIsSavingQuickSize] = useState(false);
  const [confirmRemoveSize, setConfirmRemoveSize] = useState<string | null>(null);
  const [removingSizeName, setRemovingSizeName] = useState<string | null>(null);

  const [isQuickAddColorOpen, setIsQuickAddColorOpen] = useState(false);
  const [quickNewColorCode, setQuickNewColorCode] = useState('');
  const [quickNewColorName, setQuickNewColorName] = useState('');
  const [quickNewColors, setQuickNewColors] = useState<Array<{ code: string; name: string; label: string }>>([]);
  const [quickColorError, setQuickColorError] = useState('');
  const [isSavingQuickColor, setIsSavingQuickColor] = useState(false);
  const [confirmRemoveColor, setConfirmRemoveColor] = useState<string | null>(null);
  const [removingColorLabel, setRemovingColorLabel] = useState<string | null>(null);

  const [isQuickAddThicknessOpen, setIsQuickAddThicknessOpen] = useState(false);
  const [quickNewThicknessInput, setQuickNewThicknessInput] = useState('');
  const [quickNewThicknesses, setQuickNewThicknesses] = useState<string[]>([]);
  const [quickThicknessError, setQuickThicknessError] = useState('');
  const [isSavingQuickThickness, setIsSavingQuickThickness] = useState(false);
  const [removingThicknessName, setRemovingThicknessName] = useState<string | null>(null);

  const [isQuickAddVariantOpen, setIsQuickAddVariantOpen] = useState(false);
  const [quickVariantCardSizes, setQuickVariantCardSizes] = useState<Record<string, string[]>>({});
  const [quickVariantMatrixStocks, setQuickVariantMatrixStocks] = useState<Record<string, Record<string, number>>>({});
  const [quickVariantError, setQuickVariantError] = useState('');
  const [isSavingQuickVariant, setIsSavingQuickVariant] = useState(false);

  // Staged Challan Items for Quick Add to Challan
  const [stagedChallanItems, setStagedChallanItems] = useState<StagedChallanItem[]>([]);

  // Sync staged items from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem('godown_staged_challan_items');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          // eslint-disable-next-line react-hooks/set-state-in-effect
          setStagedChallanItems(parsed);
        }
      }
    } catch (e) {
      console.error('Error reading staged challan items:', e);
    }
  }, []);

  const updateStagedItems = (items: StagedChallanItem[]) => {
    setStagedChallanItems(items);
    if (items.length > 0) {
      localStorage.setItem('godown_staged_challan_items', JSON.stringify(items));
    } else {
      localStorage.removeItem('godown_staged_challan_items');
    }
  };

  // Quick Variation Picker Modal for products with multiple colors/sizes
  const [quickPickerProduct, setQuickPickerProduct] = useState<Product | null>(null);
  const [quickPickerSelectedColor, setQuickPickerSelectedColor] = useState<string>('');
  const [quickPickerSelectedSize, setQuickPickerSelectedSize] = useState<string>('');
  const [quickPickerQty, setQuickPickerQty] = useState<number>(1);

  const handleAddToChallan = (
    p: Product,
    custom?: { code?: string; size?: string; grade?: string; rate?: number },
    quantity = 1
  ) => {
    const code = (custom?.code || p.code || p.name).trim();
    const productSizes = (p.sizes && p.sizes.length > 0)
      ? p.sizes
      : (p.size ? p.size.split(',').map(s => s.trim()).filter(Boolean) : ['8x4']);
    const size = (custom?.size || productSizes[0] || '8x4').trim();
    const grade = (custom?.grade || p.category || 'classic').trim();
    const rate = custom?.rate !== undefined ? custom.rate : (p.unitPrice || 0);

    const itemId = `${p.id || code}-${code}-${size}-${grade}`;

    const existingIdx = stagedChallanItems.findIndex(
      it => it.id === itemId || (it.code.toLowerCase() === code.toLowerCase() && it.size === size && it.grade === grade)
    );

    let updated: StagedChallanItem[];
    if (existingIdx >= 0) {
      updated = [...stagedChallanItems];
      updated[existingIdx] = {
        ...updated[existingIdx],
        pc: updated[existingIdx].pc + quantity
      };
    } else {
      const newItem: StagedChallanItem = {
        id: itemId,
        productId: p.id || '',
        name: p.name,
        code,
        size,
        grade,
        batch: '',
        rate,
        pc: quantity
      };
      updated = [...stagedChallanItems, newItem];
    }

    updateStagedItems(updated);
  };

  // Outer row +Challan click:
  // If product has variations (colors or multiple sizes), prompt with a 3-second picker.
  // If uniform (no colors or 1 size), add immediately.
  const handleOuterAddToChallan = (p: Product) => {
    const productSizes = (p.sizes && p.sizes.length > 0)
      ? p.sizes
      : (p.size ? p.size.split(',').map(s => s.trim()).filter(Boolean) : []);
    const productColors = p.colors || [];

    if (productColors.length > 0 || productSizes.length > 1) {
      setQuickPickerProduct(p);
      setQuickPickerSelectedColor(productColors[0] || '');
      setQuickPickerSelectedSize(productSizes[0] || '8x4');
      setQuickPickerQty(1);
    } else {
      handleAddToChallan(p);
    }
  };

  const handleConfirmQuickPicker = () => {
    if (!quickPickerProduct) return;
    const p = quickPickerProduct;
    const productColors = p.colors || [];
    let code = p.code || p.name;
    let grade = p.category || 'classic';

    if (quickPickerSelectedColor) {
      const colorInfo = parseColorAndCode(quickPickerSelectedColor);
      const origIdx = productColors.indexOf(quickPickerSelectedColor);
      const shadeCode = colorInfo.code || `SH-${String((origIdx >= 0 ? origIdx : 0) + 1).padStart(2, '0')}`;
      code = shadeCode;
      grade = `${colorInfo.name} (${p.category || 'classic'})`;
    }

    const size = quickPickerSelectedSize || '8x4';

    handleAddToChallan(p, {
      code,
      size,
      grade,
      rate: p.unitPrice || 0
    }, quickPickerQty);

    setQuickPickerProduct(null);
  };

  const handleUpdateStagedQuantity = (index: number, delta: number) => {
    const updated = [...stagedChallanItems];
    const newPc = updated[index].pc + delta;
    if (newPc <= 0) {
      updated.splice(index, 1);
    } else {
      updated[index] = { ...updated[index], pc: newPc };
    }
    updateStagedItems(updated);
  };

  const handleRemoveStagedItem = (index: number) => {
    const updated = stagedChallanItems.filter((_, idx) => idx !== index);
    updateStagedItems(updated);
  };

  const handleClearStagedItems = () => {
    updateStagedItems([]);
  };

  const handleProceedToChallan = () => {
    if (stagedChallanItems.length === 0) return;
    localStorage.setItem('godown_staged_challan_items', JSON.stringify(stagedChallanItems));
    router.push('/billing');
  };

  // Group products by category
  const categoryStats = useMemo(() => {
    const map = new Map<string, {
      name: string;
      color?: string;
      description?: string;
      hasColors: boolean;
      hasSizes: boolean;
      productsCount: number;
      totalUnits: number;
      lowStockCount: number;
      totalValue: number;
      availableColors: Set<string>;
      availableSizes: Set<string>;
      unitType: string;
    }>();

    // Standard base categories from props or defaults
    const baseList: CategoryItem[] = (categories && categories.length > 0)
      ? categories
      : [];

    baseList.forEach((cat) => {
      map.set(cat.name, {
        name: cat.name,
        color: cat.color || 'purple',
        description: cat.description || '',
        hasColors: cat.hasColors !== false,
        hasSizes: cat.hasSizes !== false,
        productsCount: 0,
        totalUnits: 0,
        lowStockCount: 0,
        totalValue: 0,
        availableColors: new Set<string>(),
        availableSizes: new Set<string>(),
        unitType: cat.defaultUnit || CATEGORY_THEMES[cat.name]?.defaultUnit || 'Units'
      });
    });

    products.forEach((p) => {
      const cat = p.category || 'Boards';
      let entry = map.get(cat);
      if (!entry) {
        entry = {
          name: cat,
          color: 'cyan',
          description: '',
          hasColors: Boolean(p.colors && p.colors.length > 0 && p.colors[0] !== 'Standard'),
          hasSizes: Boolean(p.sizes && p.sizes.length > 0 && p.sizes[0] !== 'Standard'),
          productsCount: 0,
          totalUnits: 0,
          lowStockCount: 0,
          totalValue: 0,
          availableColors: new Set<string>(),
          availableSizes: new Set<string>(),
          unitType: p.unit || 'Units'
        };
        map.set(cat, entry);
      }

      entry.productsCount += 1;
      entry.totalUnits += (p.stock || 0);
      if (p.stock > 0 && p.stock <= p.minStock) {
        entry.lowStockCount += 1;
      }
      entry.totalValue += ((p.stock || 0) * (p.unitPrice || 0));

      if (p.colors && p.colors.length > 0) {
        p.colors.forEach(c => entry!.availableColors.add(c));
      }

      const pSizes = (p.sizes && p.sizes.length > 0)
        ? p.sizes
        : (p.size ? p.size.split(',').map(s => s.trim()).filter(Boolean) : []);

      pSizes.forEach(s => entry!.availableSizes.add(s));

      if (p.unit) entry.unitType = p.unit;
    });

    return Array.from(map.values());
  }, [products, categories]);

  // Handle Category Creation & Update
  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    const trimmed = newCatName.trim();
    if (!editingCategory && categoryStats.some(c => c.name.toLowerCase() === trimmed.toLowerCase())) {
      setCatError(`Category "${trimmed}" already exists.`);
      return;
    }

    setIsSubmittingCat(true);
    setCatError('');

    try {
      const catData: CategoryItem = {
        name: trimmed,
        defaultUnit: newCatUnit.trim(),
        description: newCatDescription.trim(),
        color: newCatColor,
        hasColors: newCatHasColors,
        hasSizes: newCatHasSizes
      };

      if (editingCategory) {
        if (onUpdateCategory) {
          const res = await onUpdateCategory({ ...catData, oldName: editingCategory.name });
          if (!res.success) {
            setCatError(res.error || 'Failed to update category');
            setIsSubmittingCat(false);
            return;
          }
        }
      } else {
        if (onAddCategory) {
          const res = await onAddCategory(catData);
          if (!res.success) {
            setCatError(res.error || 'Failed to add category');
            setIsSubmittingCat(false);
            return;
          }
        }
      }

      setIsAddCategoryModalOpen(false);
      setEditingCategory(null);
      setNewCatName('');
      setNewCatDescription('');
      setNewCatUnit('Sheets');
      setNewCatColor('purple');
      setNewCatHasColors(true);
      setNewCatHasSizes(true);
    } catch (err) {
      console.error('Error saving category:', err);
      setCatError('An unexpected error occurred');
    } finally {
      setIsSubmittingCat(false);
    }
  };

  const handleOpenEditCategory = (cat: { name: string; unitType?: string; color?: string; description?: string; hasColors?: boolean; hasSizes?: boolean }) => {
    const existingCat = categories?.find(c => c.name.toLowerCase() === cat.name.toLowerCase());
    setEditingCategory(existingCat || {
      name: cat.name,
      defaultUnit: cat.unitType || 'Sheets',
      description: cat.description || '',
      color: cat.color || 'purple',
      hasColors: cat.hasColors !== false,
      hasSizes: cat.hasSizes !== false
    });
    setNewCatName(cat.name);
    setNewCatUnit(cat.unitType || 'Sheets');
    setNewCatDescription(cat.description || '');
    setNewCatColor(cat.color || 'purple');
    setNewCatHasColors(cat.hasColors !== false);
    setNewCatHasSizes(cat.hasSizes !== false);
    setCatError('');
    setIsAddCategoryModalOpen(true);
  };

  const handleOpenDeleteCategory = (cat: { name: string; productsCount: number }) => {
    setDeletingCategory({ name: cat.name, count: cat.productsCount });
  };

  const handleDeleteCategoryConfirm = async () => {
    if (!deletingCategory || !onDeleteCategory) return;
    setIsDeletingCat(true);
    try {
      const res = await onDeleteCategory(deletingCategory.name);
      if (!res.success) {
        alert(res.error || 'Failed to delete category');
      } else {
        setDeletingCategory(null);
      }
    } catch (err) {
      console.error('Error deleting category:', err);
    } finally {
      setIsDeletingCat(false);
    }
  };

  // Overall Global Stats
  const totalProducts = products.length;
  const totalGodownUnits = useMemo(() => {
    return products.reduce((sum, p) => sum + (p.stock || 0), 0);
  }, [products]);
  const lowStockCount = useMemo(() => {
    return products.filter(p => p.stock > 0 && p.stock <= p.minStock).length;
  }, [products]);
  const totalInventoryValue = useMemo(() => {
    return products.reduce((sum, p) => sum + ((p.stock || 0) * (p.unitPrice || 0)), 0);
  }, [products]);

  // Active Category Variations config
  const currentCategoryConfig = useMemo(() => {
    if (!selectedCategory) return null;
    return categoryStats.find(c => c.name.toLowerCase() === selectedCategory.toLowerCase()) || null;
  }, [selectedCategory, categoryStats]);

  const categoryHasColors = currentCategoryConfig ? currentCategoryConfig.hasColors : true;
  const categoryHasSizes = currentCategoryConfig ? currentCategoryConfig.hasSizes : true;

  // Active Form Category Variations config
  const currentFormCatConfig = useMemo(() => {
    return categoryStats.find(c => c.name.toLowerCase() === formCategory.toLowerCase()) || null;
  }, [categoryStats, formCategory]);

  const formHasColors = currentFormCatConfig ? currentFormCatConfig.hasColors : true;
  const formHasSizes = currentFormCatConfig ? currentFormCatConfig.hasSizes : true;
  const formHasThickness = useMemo(() => {
    if (formUnit === 'Kg' || formUnit === 'Liters') return false;
    if (editingProduct && formThickness) return true;
    if (formUnit === 'Sheets' || ['boards', 'laminates'].includes(formCategory.toLowerCase())) return true;
    return false;
  }, [formUnit, formCategory, editingProduct, formThickness]);

  const quickSizePresets = useMemo(() => {
    if (formUnit === 'Kg') {
      return ['1 inch', '1.5 inch', '2 inch', '2.5 inch', '3 inch', '4 inch', '1 kg', '5 kg', '25 kg'];
    }
    if (['boards', 'laminates'].includes(formCategory.toLowerCase()) || formUnit === 'Sheets') {
      return ['8x4', '10x4', '12x4', '8ft x 4ft', '10ft x 4ft', '12ft x 4ft'];
    }
    return ['8x4', '10x4', '12x4', '18 inch', '12 inch', '6 inch', '10 kg', '5 Litre'];
  }, [formUnit, formCategory]);

  // Filter products when inside a selected category
  const filteredProducts = useMemo(() => {
    const list = products.filter(p => {
      if (selectedCategory && p.category !== selectedCategory) {
        return false;
      }

      // Sub-filter for Dead Stock analysis if active
      if (isDeadFinderActive) {
        const stat = productSalesMap.get(p.id);
        const prodStatus = stat?.status || 'dead';
        if (deadSubFilter === 'dead_only' && prodStatus !== 'dead') return false;
        if (deadSubFilter === 'slow_only' && prodStatus !== 'slow') return false;
      }

      const pSizes = (p.sizes && p.sizes.length > 0)
        ? p.sizes
        : (p.size ? p.size.split(',').map(s => s.trim()).filter(Boolean) : []);

      const term = searchTerm.toLowerCase().trim();
      const cleanTerm = term.replace(/[^a-z0-9]/gi, '');

      const matchesSearch =
        !term ||
        p.name.toLowerCase().includes(term) ||
        p.code.toLowerCase().includes(term) ||
        p.code.toLowerCase().replace(/[^a-z0-9]/gi, '').includes(cleanTerm) ||
        Boolean(p.colors && p.colors.some((c, cIdx) => {
          const info = parseColorAndCode(c);
          const fallbackCode = `sh-${String(cIdx + 1).padStart(2, '0')}`;
          const fallbackShort = `sh-${cIdx + 1}`;
          const cleanFallback = fallbackCode.replace(/[^a-z0-9]/gi, '');
          const cleanShort = fallbackShort.replace(/[^a-z0-9]/gi, '');
          const cleanExplicit = (info.code || '').toLowerCase().replace(/[^a-z0-9]/gi, '');
          const rawMatches = c.toLowerCase().includes(term) || info.name.toLowerCase().includes(term);
          const codeMatches = (info.code && info.code.toLowerCase().includes(term)) ||
            fallbackCode.includes(term) ||
            fallbackShort.includes(term);
          const cleanMatches = cleanTerm.length > 0 && (
            (cleanExplicit && (cleanExplicit.includes(cleanTerm) || cleanTerm.includes(cleanExplicit))) ||
            cleanFallback.includes(cleanTerm) ||
            cleanTerm.includes(cleanFallback) ||
            cleanShort === cleanTerm
          );
          return rawMatches || codeMatches || cleanMatches;
        })) ||
        pSizes.some(s => s.toLowerCase().includes(term) || s.toLowerCase().replace(/[^a-z0-9]/gi, '').includes(cleanTerm)) ||
        (p.thickness && p.thickness.toLowerCase().includes(term)) ||
        (p.description && p.description.toLowerCase().includes(term)) ||
        (p.category && p.category.toLowerCase().includes(term));

      let matchesStock = true;
      if (stockFilter === 'in_stock') matchesStock = p.stock > p.minStock;
      if (stockFilter === 'low_stock') matchesStock = p.stock > 0 && p.stock <= p.minStock;
      if (stockFilter === 'out_of_stock') matchesStock = p.stock === 0;

      return matchesSearch && matchesStock;
    });

    // When Dead Stock Finder is active, sort dead stock (0 sold) and slow moving to top
    if (isDeadFinderActive) {
      return [...list].sort((a, b) => {
        const statA = productSalesMap.get(a.id)?.status || 'dead';
        const statB = productSalesMap.get(b.id)?.status || 'dead';
        const order = { dead: 0, slow: 1, active: 2 };
        return order[statA] - order[statB];
      });
    }

    return list;
  }, [products, selectedCategory, searchTerm, stockFilter, isDeadFinderActive, deadSubFilter, productSalesMap]);

  // Open Modal for Add
  const handleOpenAdd = (defaultCat?: string) => {
    if (categoryStats.length === 0) {
      setCatError('');
      setIsAddCategoryModalOpen(true);
      return;
    }
    const targetCat = defaultCat || selectedCategory || categoryStats[0]?.name || '';
    const targetCatConfig = categoryStats.find(c => c.name.toLowerCase() === targetCat.toLowerCase());
    const initialUnit = targetCatConfig?.unitType || CATEGORY_THEMES[targetCat]?.defaultUnit || 'Units';

    let nextSkuNum = 100 + products.length + 1;
    const existingCodesSet = new Set(products.map(p => (p.code || '').toUpperCase()));
    while (existingCodesSet.has(`PRD-${nextSkuNum}`)) {
      nextSkuNum += 1;
    }

    setEditingProduct(null);
    setFormName('');
    setFormCode(`PRD-${nextSkuNum}`);
    setFormCategory(targetCat);
    setFormColors('');
    setFormSizes('');
    setFormThickness('');
    setFormStock(0);
    setFormUnit(initialUnit);
    setFormMinStock(initialUnit === 'Kg' ? 50 : 20);
    setFormUnitPrice(0);
    setFormDescription('');
    setFormBranch('Ranchi');
    setNewColorName('');
    setNewColorCode('');
    setShowManualColorEdit(false);
    setFormError('');
    setIsModalOpen(true);
  };

  // Open Modal for Edit
  const handleOpenEdit = (product: Product) => {
    setFormError('');
    setEditingProduct(product);
    setFormName(product.name);
    setFormCode(product.code);
    setFormCategory(product.category);
    setFormColors((product.colors || []).join(', '));
    const pSizes = (product.sizes && product.sizes.length > 0)
      ? product.sizes
      : (product.size ? product.size.split(',').map(s => s.trim()).filter(Boolean) : []);
    setFormSizes(pSizes.join(', '));
    setFormThickness(product.thickness || '');
    setFormStock(product.stock);
    setFormUnit(product.unit || 'Units');
    setFormMinStock(product.minStock);
    setFormUnitPrice(product.unitPrice);
    setFormDescription(product.description || '');
    setFormBranch(product.branch || 'Ranchi');
    setNewColorName('');
    setNewColorCode('');
    setShowManualColorEdit(false);
    setIsModalOpen(true);
  };

  // Submit Form
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formCode.trim()) return;

    const parsedColors = formHasColors
      ? formColors.split(',').map(c => c.trim()).filter(Boolean)
      : ['Standard'];

    const parsedSizes = formHasSizes
      ? formSizes.split(',').map(s => s.trim()).filter(Boolean)
      : ['Standard'];

    const primarySize = parsedSizes.length > 0 ? parsedSizes[0] : 'Standard';
    const finalThickness = formHasThickness ? formThickness.trim() : '';

    setFormError('');
    try {
      if (editingProduct) {
        await onUpdateProduct({
          ...editingProduct,
          name: formName.trim(),
          code: formCode.trim().toUpperCase(),
          category: formCategory.trim(),
          thickness: finalThickness,
          size: primarySize,
          sizes: parsedSizes,
          colors: parsedColors,
          stock: Number(formStock),
          unit: formUnit.trim() || 'Units',
          minStock: Number(formMinStock),
          unitPrice: Number(formUnitPrice),
          description: formDescription.trim(),
          branch: formBranch
        });
      } else {
        const catCfg = categoryStats.find(c => c.name.toLowerCase() === formCategory.trim().toLowerCase());
        const fallbackUnit = catCfg?.unitType || CATEGORY_THEMES[formCategory.trim()]?.defaultUnit || 'Units';
        await onAddProduct({
          name: formName.trim(),
          code: formCode.trim().toUpperCase(),
          category: formCategory.trim(),
          thickness: '',
          size: '',
          sizes: [],
          colors: [],
          stock: 0,
          unit: formUnit.trim() || fallbackUnit,
          minStock: Math.max(0, Number(formMinStock) || 0),
          unitPrice: 0,
          description: '',
          branch: 'Ranchi'
        });
      }

      setIsModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save product.');
    }
  };

  // Helpers for adding/removing color with color code
  const parsedFormColorsList = useMemo(() => {
    return formColors
      ? formColors.split(',').map(c => c.trim()).filter(Boolean)
      : [];
  }, [formColors]);

  const handleAddColorWithCode = () => {
    const name = newColorName.trim();
    const code = newColorCode.trim();
    if (!name) return;

    const formattedEntry = code ? `${name} (${code})` : name;
    const current = formColors.split(',').map(c => c.trim()).filter(Boolean);

    if (!current.includes(formattedEntry)) {
      setFormColors([...current, formattedEntry].join(', '));
    }
    setNewColorName('');
    setNewColorCode('');
  };

  const handleRemoveColor = (colToRemove: string) => {
    const current = formColors.split(',').map(c => c.trim()).filter(Boolean);
    setFormColors(current.filter(c => c !== colToRemove).join(', '));
  };

  const addColorPreset = (preset: string) => {
    setNewColorName(preset);
  };

  const addSizePreset = (preset: string) => {
    const current = formSizes.split(',').map(s => s.trim()).filter(Boolean);
    if (!current.includes(preset)) {
      setFormSizes([...current, preset].join(', '));
    }
  };

  // Delete Action
  const handleDeleteConfirm = async (id: string) => {
    const wasViewingThisProduct = Boolean(isProductDetailMode && selectedProduct?.id === id);
    await onDeleteProduct(id);
    setDeletingProductId(null);
    if (wasViewingThisProduct) {
      handleBackToCategory();
    }
  };

  const handleOpenQuickAddSize = () => {
    setQuickNewSizeName('');
    setQuickNewSizes([]);
    setQuickSizeError('');
    setConfirmRemoveSize(null);
    setRemovingSizeName(null);
    setIsQuickAddSizeOpen(true);
  };

  const handleRemoveExistingSize = async (szToRemove: string) => {
    if (!selectedProduct) return;
    if (!isSuperAdmin) {
      setQuickSizeError('Only Super Admin can remove existing sizes.');
      return;
    }

    const existingSizes = getExistingSizesSet(selectedProduct).list;
    const updatedSizes = existingSizes.filter(s => s.toLowerCase() !== szToRemove.toLowerCase());

    const sizeTotals = getSizeBreakdown(selectedProduct);
    const removedQty = Number(sizeTotals[szToRemove]) || 0;

    const nextSizeStocks: Record<string, number> = { ...(selectedProduct.sizeStocks || {}) };
    delete nextSizeStocks[szToRemove];

    const nextColorSizeStocks: Record<string, Record<string, number>> = {};
    if (selectedProduct.colorSizeStocks) {
      Object.entries(selectedProduct.colorSizeStocks).forEach(([col, szMap]) => {
        const copy = { ...(szMap || {}) };
        delete copy[szToRemove];
        nextColorSizeStocks[col] = copy;
      });
    }

    const nextStock = Math.max(0, (Number(selectedProduct.stock) || 0) - removedQty);

    setRemovingSizeName(szToRemove);
    setQuickSizeError('');
    try {
      await onUpdateProduct({
        ...selectedProduct,
        size: updatedSizes[0] || '',
        sizes: updatedSizes,
        sizeStocks: nextSizeStocks,
        colorSizeStocks: nextColorSizeStocks,
        stock: nextStock
      });
      if (selectedDetailSize.toLowerCase() === szToRemove.toLowerCase()) {
        setSelectedDetailSize('ALL');
      }
      setConfirmRemoveSize(null);
    } catch (err) {
      setQuickSizeError(err instanceof Error ? err.message : 'Failed to remove size.');
    } finally {
      setRemovingSizeName(null);
    }
  };

  const getExistingSizesSet = (p: Product) => {
    const existing = (p.sizes && p.sizes.length > 0)
      ? p.sizes
      : (p.size ? p.size.split(',').map(s => s.trim()).filter(Boolean) : []);
    return {
      list: existing,
      lowerSet: new Set(existing.map(s => s.toLowerCase()))
    };
  };

  const handleQueueQuickSizes = (rawText: string) => {
    if (!selectedProduct) return;
    const parts = rawText.split(',').map(s => s.trim()).filter(Boolean);
    if (parts.length === 0) return;

    const { lowerSet: existingLower } = getExistingSizesSet(selectedProduct);
    const queuedLower = new Set(quickNewSizes.map(s => s.toLowerCase()));

    const duplicates: string[] = [];
    const added: string[] = [];

    for (const part of parts) {
      const lower = part.toLowerCase();
      if (existingLower.has(lower)) {
        duplicates.push(part);
        continue;
      }
      if (!queuedLower.has(lower)) {
        queuedLower.add(lower);
        added.push(part);
      }
    }

    if (added.length > 0) {
      setQuickNewSizes(prev => [...prev, ...added]);
      setQuickNewSizeName('');
    }

    if (duplicates.length > 0) {
      setQuickSizeError(`Already exists in ${selectedProduct.name}: ${duplicates.join(', ')}`);
    } else {
      setQuickSizeError('');
    }
  };

  const handleSubmitQuickAddSize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;

    const { list: existingSizes, lowerSet: existingLower } = getExistingSizesSet(selectedProduct);
    const mergedSizes: string[] = [...quickNewSizes];
    const seenLower = new Set(mergedSizes.map(s => s.toLowerCase()));
    const duplicates: string[] = [];

    // Also include any sizes currently typed in the text input (comma-separated)
    if (quickNewSizeName.trim()) {
      const inlineParts = quickNewSizeName.split(',').map(s => s.trim()).filter(Boolean);
      for (const part of inlineParts) {
        const lower = part.toLowerCase();
        if (existingLower.has(lower)) {
          duplicates.push(part);
        } else if (!seenLower.has(lower)) {
          seenLower.add(lower);
          mergedSizes.push(part);
        }
      }
    }

    if (mergedSizes.length === 0) {
      setQuickSizeError(
        duplicates.length > 0
          ? `Size already exists in ${selectedProduct.name}: ${duplicates.join(', ')}`
          : 'Please enter at least one size (e.g. 6X4, 7X4, 8X3).'
      );
      return;
    }

    const updatedSizes = [...existingSizes, ...mergedSizes];
    const nextSizeStocks: Record<string, number> = {
      ...getSizeBreakdown(selectedProduct),
      ...(selectedProduct.sizeStocks || {})
    };
    for (const sz of mergedSizes) {
      if (nextSizeStocks[sz] === undefined) {
        nextSizeStocks[sz] = 0;
      }
    }

    setIsSavingQuickSize(true);
    setQuickSizeError('');
    try {
      await onUpdateProduct({
        ...selectedProduct,
        size: updatedSizes[0] || mergedSizes[0],
        sizes: updatedSizes,
        sizeStocks: nextSizeStocks
      });
      setIsQuickAddSizeOpen(false);
    } catch (err) {
      setQuickSizeError(err instanceof Error ? err.message : 'Failed to save new sizes.');
    } finally {
      setIsSavingQuickSize(false);
    }
  };

  const formatColorWithCode = (name: string, code: string) => {
    const cleanName = name.trim();
    const cleanCode = code.trim().toUpperCase();
    return cleanCode ? `${cleanName} (${cleanCode})` : cleanName;
  };

  const isSameColorEntry = (existingRaw: string, targetName: string, targetCode: string) => {
    const parsed = parseColorAndCode(existingRaw);
    const exName = parsed.name.trim().toLowerCase();
    const exCode = (parsed.code || '').trim().toUpperCase();
    const tName = targetName.trim().toLowerCase();
    const tCode = targetCode.trim().toUpperCase();
    const formattedTarget = formatColorWithCode(targetName, targetCode).toLowerCase();
    return (
      existingRaw.trim().toLowerCase() === formattedTarget ||
      (tCode !== '' && exCode === tCode) ||
      (exName === tName && exCode === tCode)
    );
  };

  const handleOpenQuickAddColor = () => {
    setQuickNewColorCode('');
    setQuickNewColorName('');
    setQuickNewColors([]);
    setQuickColorError('');
    setConfirmRemoveColor(null);
    setRemovingColorLabel(null);
    setIsQuickAddColorOpen(true);
  };

  const handleQueueQuickColor = () => {
    if (!selectedProduct) return;
    const cleanCode = quickNewColorCode.trim().toUpperCase();
    const cleanName = quickNewColorName.trim();

    if (!cleanCode || !cleanName) {
      setQuickColorError('Please enter both Color Code and Color Name.');
      return;
    }

    const existingColors = selectedProduct.colors || [];
    if (existingColors.some(c => isSameColorEntry(c, cleanName, cleanCode))) {
      setQuickColorError(`Color "${cleanName} (${cleanCode})" or code "${cleanCode}" already exists in ${selectedProduct.name}.`);
      return;
    }

    if (quickNewColors.some(c => c.code.toUpperCase() === cleanCode || c.name.toLowerCase() === cleanName.toLowerCase())) {
      setQuickColorError(`"${cleanName} (${cleanCode})" is already in the list below.`);
      return;
    }

    setQuickNewColors(prev => [
      ...prev,
      { code: cleanCode, name: cleanName, label: formatColorWithCode(cleanName, cleanCode) }
    ]);
    setQuickNewColorCode('');
    setQuickNewColorName('');
    setQuickColorError('');
  };

  const handleRemoveExistingColor = async (colToRemove: string) => {
    if (!selectedProduct) return;
    if (!isSuperAdmin) {
      setQuickColorError('Only Super Admin can remove existing colors.');
      return;
    }

    const existingColors = selectedProduct.colors || [];
    const updatedColors = existingColors.filter(c => c !== colToRemove);

    const colorMatrix = getColorSizeBreakdown(selectedProduct);
    const removedMap = colorMatrix[colToRemove] || {};
    let totalRemoved = 0;

    const nextSizeStocks: Record<string, number> = {
      ...getSizeBreakdown(selectedProduct),
      ...(selectedProduct.sizeStocks || {})
    };
    Object.entries(removedMap).forEach(([sz, qty]) => {
      const q = Number(qty) || 0;
      totalRemoved += q;
      if (nextSizeStocks[sz] !== undefined) {
        nextSizeStocks[sz] = Math.max(0, (Number(nextSizeStocks[sz]) || 0) - q);
      }
    });

    const nextColorSizeStocks: Record<string, Record<string, number>> = {
      ...(selectedProduct.colorSizeStocks || {})
    };
    delete nextColorSizeStocks[colToRemove];

    const nextStock = Math.max(0, (Number(selectedProduct.stock) || 0) - totalRemoved);

    setRemovingColorLabel(colToRemove);
    setQuickColorError('');
    try {
      await onUpdateProduct({
        ...selectedProduct,
        colors: updatedColors,
        sizeStocks: nextSizeStocks,
        colorSizeStocks: nextColorSizeStocks,
        stock: nextStock
      });
      setQuickVariantCardSizes(prev => {
        const copy = { ...prev };
        delete copy[colToRemove];
        return copy;
      });
      setConfirmRemoveColor(null);
    } catch (err) {
      setQuickColorError(err instanceof Error ? err.message : 'Failed to remove color.');
    } finally {
      setRemovingColorLabel(null);
    }
  };

  const handleSubmitQuickAddColor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;

    const existingColors = selectedProduct.colors || [];
    const toAdd = [...quickNewColors];

    const pendingCode = quickNewColorCode.trim().toUpperCase();
    const pendingName = quickNewColorName.trim();

    if (pendingCode || pendingName) {
      if (!pendingCode || !pendingName) {
        setQuickColorError('Please enter both Color Code and Color Name.');
        return;
      }
      if (existingColors.some(c => isSameColorEntry(c, pendingName, pendingCode))) {
        setQuickColorError(`Color "${pendingName} (${pendingCode})" or code "${pendingCode}" already exists in ${selectedProduct.name}.`);
        return;
      }
      if (!toAdd.some(c => c.code.toUpperCase() === pendingCode || c.name.toLowerCase() === pendingName.toLowerCase())) {
        toAdd.push({ code: pendingCode, name: pendingName, label: formatColorWithCode(pendingName, pendingCode) });
      }
    }

    if (toAdd.length === 0) {
      setQuickColorError('Please enter Color Code and Color Name.');
      return;
    }

    const existingSizes = getExistingSizesSet(selectedProduct).list;
    const nextColorSizeStocks: Record<string, Record<string, number>> = {
      ...(selectedProduct.colorSizeStocks || {})
    };
    const nextColors = [...existingColors];

    toAdd.forEach((item) => {
      nextColors.push(item.label);
      const szMap: Record<string, number> = {};
      (existingSizes.length > 0 ? existingSizes : ['Standard']).forEach((sz) => {
        szMap[sz] = 0;
      });
      nextColorSizeStocks[item.label] = szMap;
    });

    setIsSavingQuickColor(true);
    setQuickColorError('');
    try {
      await onUpdateProduct({
        ...selectedProduct,
        colors: nextColors,
        colorSizeStocks: nextColorSizeStocks
      });
      setIsQuickAddColorOpen(false);
    } catch (err) {
      setQuickColorError(err instanceof Error ? err.message : 'Failed to save color.');
    } finally {
      setIsSavingQuickColor(false);
    }
  };

  const getExistingThicknessesList = (p: Product) => {
    return (p.thickness || '')
      .split(',')
      .map(t => t.trim())
      .filter(Boolean);
  };

  const handleOpenQuickAddThickness = () => {
    setQuickNewThicknessInput('');
    setQuickNewThicknesses([]);
    setQuickThicknessError('');
    setRemovingThicknessName(null);
    setIsQuickAddThicknessOpen(true);
  };

  const handleQueueQuickThickness = (rawText: string) => {
    if (!selectedProduct) return;
    const parts = rawText.split(',').map(t => t.trim()).filter(Boolean);
    if (parts.length === 0) return;

    const existingList = getExistingThicknessesList(selectedProduct);
    const existingLower = new Set(existingList.map(t => t.toLowerCase()));
    const queuedLower = new Set(quickNewThicknesses.map(t => t.toLowerCase()));

    const duplicates: string[] = [];
    const added: string[] = [];

    for (const part of parts) {
      const lower = part.toLowerCase();
      if (existingLower.has(lower)) {
        duplicates.push(part);
        continue;
      }
      if (!queuedLower.has(lower)) {
        queuedLower.add(lower);
        added.push(part);
      }
    }

    if (added.length > 0) {
      setQuickNewThicknesses(prev => [...prev, ...added]);
      setQuickNewThicknessInput('');
    }

    if (duplicates.length > 0) {
      setQuickThicknessError(`Already exists in ${selectedProduct.name}: ${duplicates.join(', ')}`);
    } else {
      setQuickThicknessError('');
    }
  };

  const handleRemoveExistingThickness = async (thToRemove: string) => {
    if (!selectedProduct) return;
    if (!isSuperAdmin) {
      setQuickThicknessError('Only Super Admin can remove existing thicknesses.');
      return;
    }

    const existingList = getExistingThicknessesList(selectedProduct);
    const updatedList = existingList.filter(t => t.toLowerCase() !== thToRemove.toLowerCase());

    setRemovingThicknessName(thToRemove);
    setQuickThicknessError('');
    try {
      await onUpdateProduct({
        ...selectedProduct,
        thickness: updatedList.join(', ')
      });
    } catch (err) {
      setQuickThicknessError(err instanceof Error ? err.message : 'Failed to remove thickness.');
    } finally {
      setRemovingThicknessName(null);
    }
  };

  const handleSubmitQuickAddThickness = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;

    const existingList = getExistingThicknessesList(selectedProduct);
    const existingLower = new Set(existingList.map(t => t.toLowerCase()));
    const mergedNew: string[] = [...quickNewThicknesses];
    const seenLower = new Set(mergedNew.map(t => t.toLowerCase()));
    const duplicates: string[] = [];

    if (quickNewThicknessInput.trim()) {
      const inlineParts = quickNewThicknessInput.split(',').map(t => t.trim()).filter(Boolean);
      for (const part of inlineParts) {
        const lower = part.toLowerCase();
        if (existingLower.has(lower)) {
          duplicates.push(part);
        } else if (!seenLower.has(lower)) {
          seenLower.add(lower);
          mergedNew.push(part);
        }
      }
    }

    if (mergedNew.length === 0) {
      setQuickThicknessError(
        duplicates.length > 0
          ? `Thickness already exists in ${selectedProduct.name}: ${duplicates.join(', ')}`
          : 'Please enter at least one thickness (e.g. 5mm, 6mm, 18mm).'
      );
      return;
    }

    const updatedThickness = [...existingList, ...mergedNew].join(', ');
    setIsSavingQuickThickness(true);
    setQuickThicknessError('');
    try {
      await onUpdateProduct({
        ...selectedProduct,
        thickness: updatedThickness
      });
      setIsQuickAddThicknessOpen(false);
    } catch (err) {
      setQuickThicknessError(err instanceof Error ? err.message : 'Failed to save thickness.');
    } finally {
      setIsSavingQuickThickness(false);
    }
  };

  const handleOpenQuickAddVariant = () => {
    if (!selectedProduct) {
      handleOpenAdd();
      return;
    }
    if (!categoryHasColors && (!selectedProduct.colors || selectedProduct.colors.length === 0)) {
      handleOpenAdd(selectedProduct.category || selectedCategory || undefined);
      return;
    }
    setQuickVariantCardSizes({});
    setQuickVariantMatrixStocks({});
    setQuickVariantError('');
    setIsQuickAddVariantOpen(true);
  };

  const handleToggleQuickVariantCardSize = (col: string, sz: string) => {
    setQuickVariantError('');
    setQuickVariantCardSizes(prev => {
      const current = prev[col] || [];
      const exists = current.includes(sz);
      if (exists) {
        setQuickVariantMatrixStocks(matrix => ({
          ...matrix,
          [col]: {
            ...(matrix[col] || {}),
            [sz]: 0
          }
        }));
        const nextList = current.filter(s => s !== sz);
        if (nextList.length === 0) {
          const copy = { ...prev };
          delete copy[col];
          return copy;
        }
        return { ...prev, [col]: nextList };
      }
      return { ...prev, [col]: [...current, sz] };
    });
  };

  const handleSubmitQuickAddVariant = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;

    const existingSizes = getExistingSizesSet(selectedProduct).list;
    const existingColors = selectedProduct.colors || [];

    const selectedEntries: Array<{ col: string; sz: string; qty: number }> = [];
    existingColors.forEach((col) => {
      const activeCardSizes = quickVariantCardSizes[col] || [];
      activeCardSizes.forEach((sz) => {
        selectedEntries.push({
          col,
          sz,
          qty: Math.max(0, Number(quickVariantMatrixStocks[col]?.[sz]) || 0)
        });
      });
    });

    if (selectedEntries.length === 0) {
      setQuickVariantError('Please select a size on at least one color card and enter quantity.');
      return;
    }

    const sizesSet = new Set(existingSizes);
    selectedEntries.forEach(({ sz }) => {
      if (sz !== 'Standard' || existingSizes.length === 0) sizesSet.add(sz);
    });
    const nextSizes = Array.from(sizesSet);

    const baseColorMatrix = getColorSizeBreakdown(selectedProduct);
    const nextColorSizeStocks: Record<string, Record<string, number>> = {};
    existingColors.forEach(col => {
      nextColorSizeStocks[col] = {
        ...(baseColorMatrix[col] || {}),
        ...(selectedProduct.colorSizeStocks?.[col] || {})
      };
    });

    const nextSizeStocks: Record<string, number> = {
      ...getSizeBreakdown(selectedProduct),
      ...(selectedProduct.sizeStocks || {})
    };

    let addedTotal = 0;
    selectedEntries.forEach(({ col, sz, qty }) => {
      nextColorSizeStocks[col] = { ...(nextColorSizeStocks[col] || {}) };
      nextColorSizeStocks[col][sz] = (Number(nextColorSizeStocks[col][sz]) || 0) + qty;
      nextSizeStocks[sz] = (Number(nextSizeStocks[sz]) || 0) + qty;
      addedTotal += qty;
    });

    const nextStock = (Number(selectedProduct.stock) || 0) + addedTotal;

    setIsSavingQuickVariant(true);
    setQuickVariantError('');
    try {
      await onUpdateProduct({
        ...selectedProduct,
        colors: existingColors,
        sizes: nextSizes,
        size: nextSizes[0] || selectedProduct.size,
        sizeStocks: nextSizeStocks,
        colorSizeStocks: nextColorSizeStocks,
        stock: nextStock
      });
      setIsQuickAddVariantOpen(false);
    } catch (err) {
      setQuickVariantError(err instanceof Error ? err.message : 'Failed to add product.');
    } finally {
      setIsSavingQuickVariant(false);
    }
  };

  // Helper to render size & pieces breakdown inside dedicated product detail page
  const renderBreakdownContent = (p: Product, isDedicatedPage = false) => {
    const productSizes = (p.sizes && p.sizes.length > 0)
      ? p.sizes
      : (p.size ? p.size.split(',').map(s => s.trim()).filter(Boolean) : []);
    const productColors = p.colors || [];
    const sizeTotalsMap = getSizeBreakdown(p);
    const colorMatrix = getColorSizeBreakdown(p);

    const activeSizes = (isDedicatedPage && selectedDetailSize !== 'ALL' && productSizes.includes(selectedDetailSize))
      ? [selectedDetailSize]
      : productSizes;

    const displayedColorsRaw = productColors.filter((c, idx) => {
      if (!colorFilterTerm) return true;
      const term = colorFilterTerm.toLowerCase().trim();
      if (!term) return true;
      const cleanTerm = term.replace(/[^a-z0-9]/gi, '');
      const info = parseColorAndCode(c);
      const origIdx = productColors.indexOf(c);
      const safeIdx = origIdx >= 0 ? origIdx : idx;
      const fallbackCode = `sh-${String(safeIdx + 1).padStart(2, '0')}`;
      const fallbackShort = `sh-${safeIdx + 1}`;
      const cleanFallback = fallbackCode.replace(/[^a-z0-9]/gi, '');
      const cleanShort = fallbackShort.replace(/[^a-z0-9]/gi, '');
      const cleanExplicit = (info.code || '').toLowerCase().replace(/[^a-z0-9]/gi, '');

      return (
        c.toLowerCase().includes(term) ||
        info.name.toLowerCase().includes(term) ||
        (info.code && info.code.toLowerCase().includes(term)) ||
        fallbackCode.includes(term) ||
        fallbackShort.includes(term) ||
        (cleanTerm.length > 0 && (
          (cleanExplicit && (cleanExplicit.includes(cleanTerm) || cleanTerm.includes(cleanExplicit))) ||
          cleanFallback.includes(cleanTerm) ||
          cleanTerm.includes(cleanFallback) ||
          cleanShort === cleanTerm
        ))
      );
    });

    const effectiveSort = isDedicatedPage && detailSortBy === 'default' && selectedDetailSize !== 'ALL'
      ? 'stock_desc'
      : detailSortBy;

    const displayedColors = isDedicatedPage
      ? [...displayedColorsRaw].sort((a, b) => {
        const parsedA = parseColorAndCode(a);
        const parsedB = parseColorAndCode(b);
        if (effectiveSort === 'color_name_asc') {
          return parsedA.name.localeCompare(parsedB.name, undefined, { numeric: true, sensitivity: 'base' });
        }
        if (effectiveSort === 'color_name_desc') {
          return parsedB.name.localeCompare(parsedA.name, undefined, { numeric: true, sensitivity: 'base' });
        }
        if (effectiveSort === 'color_code_asc' || effectiveSort === 'color_code_desc') {
          const codeA = parsedA.code || '';
          const codeB = parsedB.code || '';
          if (!codeA && codeB) return 1;
          if (codeA && !codeB) return -1;
          const cmp = codeA.localeCompare(codeB, undefined, { numeric: true, sensitivity: 'base' });
          return effectiveSort === 'color_code_asc' ? cmp : -cmp;
        }
        const aSum = activeSizes.reduce((sum, sz) => sum + (colorMatrix[a]?.[sz] ?? 0), 0);
        const bSum = activeSizes.reduce((sum, sz) => sum + (colorMatrix[b]?.[sz] ?? 0), 0);
        if (effectiveSort === 'stock_desc') return bSum - aSum;
        if (effectiveSort === 'stock_asc') return aSum - bSum;
        return 0;
      })
      : displayedColorsRaw;

    const displayedSizesList = isDedicatedPage
      ? [...activeSizes].sort((a, b) => {
        if (detailSortBy === 'color_name_asc') return a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });
        if (detailSortBy === 'color_name_desc') return b.localeCompare(a, undefined, { numeric: true, sensitivity: 'base' });
        const aQty = sizeTotalsMap[a] ?? 0;
        const bQty = sizeTotalsMap[b] ?? 0;
        if (detailSortBy === 'stock_desc') return bQty - aQty;
        if (detailSortBy === 'stock_asc') return aQty - bQty;
        return 0;
      })
      : activeSizes;

    const unitLabel = p.unit || 'Units';
    const salesInfo = productSalesMap.get(p.id);

    // Dead vs Slow vs Active counts for sizes
    const deadSizesCount = productSizes.filter(sz => (salesInfo?.getSizeStatus(sz) || 'dead') === 'dead').length;
    const slowSizesCount = productSizes.filter(sz => (salesInfo?.getSizeStatus(sz) || 'dead') === 'slow').length;
    const activeSizesCount = productSizes.filter(sz => (salesInfo?.getSizeStatus(sz) || 'dead') === 'active').length;

    // Dead vs Slow vs Active counts for colors
    const deadColorsCount = productColors.filter(c => (salesInfo?.getColorStatus(c) || 'dead') === 'dead').length;
    const slowColorsCount = productColors.filter(c => (salesInfo?.getColorStatus(c) || 'dead') === 'slow').length;
    const activeColorsCount = productColors.filter(c => (salesInfo?.getColorStatus(c) || 'dead') === 'active').length;

    const activeTotalPieces = (categoryHasColors && productColors.length > 0)
      ? displayedColors.reduce((sum, c) => sum + activeSizes.reduce((s, sz) => s + (colorMatrix[c]?.[sz] ?? 0), 0), 0)
      : activeSizes.reduce((sum, sz) => sum + (sizeTotalsMap[sz] ?? 0), 0);

    return (
      <div className="flex flex-col gap-3 animate-in fade-in duration-200">
        {/* TOP DEDICATED PAGE TOOLBAR: 1) Sizes for Sorting/Filtering, 2) Add Size, 3) Add Product */}
        {isDedicatedPage && (
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 p-2.5 sm:p-3 rounded-xl bg-bg-tertiary/70 border border-glass-border">
            {/* 1. Sizes Selector & Sort */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="text-[0.68rem] font-bold uppercase tracking-wider text-text-muted flex items-center gap-1 mr-1">
                <Ruler size={12} className="text-blue-400" />
                <span>Sizes:</span>
              </span>
              <button
                type="button"
                onClick={() => setSelectedDetailSize('ALL')}
                className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${selectedDetailSize === 'ALL'
                  ? 'bg-blue-600 text-white border-blue-500 shadow-xs'
                  : 'bg-bg-secondary text-text-secondary border-glass-border hover:border-blue-500/40'
                  }`}
              >
                All Sizes ({productSizes.length})
              </button>
              {productSizes.map((sz) => {
                const szCount = sizeTotalsMap[sz] ?? 0;
                const isSelected = selectedDetailSize === sz;
                return (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedDetailSize(isSelected ? 'ALL' : sz)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${isSelected
                      ? 'bg-blue-600 text-white border-blue-500 shadow-xs'
                      : 'bg-bg-secondary text-text-primary border-glass-border hover:border-blue-500/40'
                      }`}
                    title={`Filter & sort by size ${sz}`}
                  >
                    <span>{sz}</span>
                    <span className={`text-[0.62rem] px-1.5 py-0.2 rounded-full ${isSelected ? 'bg-white/20 text-white' : 'bg-bg-tertiary text-text-muted'
                      }`}>
                      {szCount}
                    </span>
                  </button>
                );
              })}

              {/* Sort Selector */}
              <div className="flex items-center gap-1 ml-1 pl-2 border-l border-glass-border/60">
                <ArrowUpDown size={12} className="text-text-muted shrink-0" />
                <select
                  value={detailSortBy}
                  onChange={(e) => setDetailSortBy(e.target.value as 'default' | 'stock_desc' | 'stock_asc' | 'color_name_asc' | 'color_name_desc' | 'color_code_asc' | 'color_code_desc')}
                  className="bg-bg-secondary border border-glass-border rounded-lg px-2 py-1 text-[0.7rem] font-semibold text-text-primary cursor-pointer focus:outline-none focus:border-blue-500"
                  title="Sort by color code, color name, or stock"
                >
                  <option value="default">Sort: Default</option>
                  <option value="color_code_asc">Color Code: A → Z</option>
                  <option value="color_code_desc">Color Code: Z → A</option>
                  <option value="color_name_asc">Color Name: A → Z</option>
                  <option value="color_name_desc">Color Name: Z → A</option>
                  <option value="stock_desc">Stock: High to Low</option>
                  <option value="stock_asc">Stock: Low to High</option>
                </select>
              </div>
            </div>

            {/* 2. Add Size, Add Color, Add Thickness & 3. Add Product Buttons */}
            <div className="flex items-center gap-2 flex-wrap shrink-0 self-start lg:self-auto">
              <button
                type="button"
                onClick={handleOpenQuickAddSize}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-bg-secondary border border-glass-border hover:border-purple-500/50 text-xs font-semibold text-text-primary hover:text-purple-400 transition-all cursor-pointer shadow-xs"
                title="Add or manage sizes"
              >
                <Maximize2 size={13} className="text-purple-400" />
                <span>+ Add Size</span>
              </button>
              <button
                type="button"
                onClick={handleOpenQuickAddColor}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-bg-secondary border border-glass-border hover:border-pink-500/50 text-xs font-semibold text-text-primary hover:text-pink-400 transition-all cursor-pointer shadow-xs"
                title="Add or manage colors with code & name"
              >
                <Palette size={13} className="text-pink-400" />
                <span>+ Add Color</span>
              </button>
              <button
                type="button"
                onClick={handleOpenQuickAddThickness}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-bg-secondary border border-glass-border hover:border-amber-500/50 text-xs font-semibold text-text-primary hover:text-amber-400 transition-all cursor-pointer shadow-xs"
                title="Add or manage thickness"
              >
                <Layers size={13} className="text-amber-400" />
                <span>+ Add Thickness</span>
              </button>
              <button
                type="button"
                onClick={handleOpenQuickAddVariant}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-all cursor-pointer shadow-xs"
                title={`Add product inside ${p.name}`}
              >
                <Plus size={14} />
                <span>Add Product</span>
              </button>
            </div>
          </div>
        )}
        {/* Compact Top Action Bar with Search & Variant Movement Badges */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
            {((categoryHasColors && isDedicatedPage) || (categoryHasColors && productColors.length > 3)) && (
              <div className="relative w-full sm:w-64">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
                <input
                  type="text"
                  placeholder="Search by color name or code..."
                  value={colorFilterTerm}
                  onChange={(e) => setColorFilterTerm(e.target.value)}
                  className="glass-input py-1.5 !pl-8 pr-7 text-xs w-full rounded-lg font-normal"
                  onClick={(e) => e.stopPropagation()}
                />
                {colorFilterTerm && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); setColorFilterTerm(''); }}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary text-[10px] cursor-pointer"
                  >
                    ✕
                  </button>
                )}
              </div>
            )}

            {!categoryHasColors && categoryHasSizes ? (
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-text-primary">
                  Size Breakdown ({productSizes.length} {productSizes.length === 1 ? 'Size' : 'Sizes'})
                </span>
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.62rem] font-bold border ${deadSizesCount > 0 ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30' : 'bg-bg-tertiary text-text-muted border-glass-border'
                  }`}>
                  🔴 {deadSizesCount} Dead (0 sold)
                </span>
                {slowSizesCount > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.62rem] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                    🟠 {slowSizesCount} Slow (1-10 sold)
                  </span>
                )}
                {activeSizesCount > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.62rem] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                    🟢 {activeSizesCount} Active
                  </span>
                )}
              </div>
            ) : categoryHasColors ? (
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.62rem] font-bold border ${deadColorsCount > 0 ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30' : 'bg-bg-tertiary text-text-muted border-glass-border'
                  }`}>
                  🔴 {deadColorsCount} Dead Shades (0 sold)
                </span>
                {slowColorsCount > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.62rem] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                    🟠 {slowColorsCount} Slow
                  </span>
                )}
                {activeColorsCount > 0 && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.62rem] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                    🟢 {activeColorsCount} Active
                  </span>
                )}
              </div>
            ) : (
              <div className="text-[0.68rem] font-semibold text-text-muted">
                Stock Level Adjuster
              </div>
            )}
          </div>

          {/* Action Shortcuts */}
          {!isDedicatedPage && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleOpenEdit(p);
                }}
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-bg-tertiary border border-glass-border text-xs font-medium text-text-secondary hover:text-blue-500 hover:border-blue-500/40 transition-colors cursor-pointer"
              >
                <Edit3 size={13} />
                <span className="hidden sm:inline">Edit Specs</span>
              </button>
            </div>
          )}
        </div>

        {/* CASE 1: Category Tracks Colors (Color × Size Matrix) */}
        {categoryHasColors ? (
          <div className="rounded-xl bg-bg-tertiary/70 border border-glass-border overflow-hidden p-2 sm:p-3">
            <div className="overflow-x-auto rounded-lg border border-glass-border/60">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-bg-secondary/90 border-b border-glass-border/60 text-[0.65rem] font-semibold text-text-muted uppercase">
                    <th className="py-2.5 px-3 min-w-[150px] sm:min-w-[180px]">Color / Shade & Code</th>
                    {activeSizes.map((sz) => {
                      const szSold = salesInfo?.getSizeSold(sz) ?? 0;
                      return (
                        <th key={sz} className="py-2.5 px-2 text-center min-w-[90px]">
                          <div className="flex flex-col items-center">
                            <span className="font-mono font-bold text-blue-400">{sz}</span>
                            <span className={`text-[0.58rem] font-mono font-semibold px-1 py-0.2 rounded mt-0.5 ${szSold === 0
                              ? 'text-rose-500 bg-rose-500/10'
                              : szSold <= 10
                                ? 'text-amber-500 bg-amber-500/10'
                                : 'text-emerald-500 bg-emerald-500/10'
                              }`}>
                              {szSold} sold
                            </span>
                          </div>
                        </th>
                      );
                    })}
                    <th className="py-2.5 px-3 text-right min-w-[80px]">Available ({unitLabel})</th>
                    <th className="py-2.5 px-3 text-center min-w-[90px]">Dispatched / Sold</th>
                    <th className="py-2.5 px-3 min-w-[110px]">Movement Status</th>
                    <th className="py-2.5 px-3 text-right min-w-[80px]">Value (₹)</th>
                    <th className="py-2.5 px-3 text-right min-w-[90px]">Challan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-glass-border/30">
                  {displayedColors.length === 0 ? (
                    <tr>
                      <td colSpan={activeSizes.length + 6} className="py-6 text-center text-text-muted text-xs">
                        {colorFilterTerm ? (
                          <span>No product matching &quot;{colorFilterTerm}&quot; found</span>
                        ) : (
                          <div className="flex flex-col items-center justify-center gap-2">
                            <span>No products / shades added inside {p.name} yet.</span>
                            {isDedicatedPage && (
                              <button
                                type="button"
                                onClick={handleOpenQuickAddVariant}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold cursor-pointer shadow-xs"
                              >
                                <Plus size={13} />
                                <span>Add Product to {p.name}</span>
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  ) : (
                    displayedColors.map((colName) => {
                      const cStyle = getColorStyle(colName);
                      const colorInfo = parseColorAndCode(colName);
                      const origIdx = productColors.indexOf(colName);
                      const colorCode = colorInfo.code || `SH-${String((origIdx >= 0 ? origIdx : 0) + 1).padStart(2, '0')}`;
                      const colStocks = colorMatrix[colName] || {};
                      const totalPiecesForColor = activeSizes.reduce(
                        (sum, sz) => sum + (colStocks[sz] ?? 0),
                        0
                      );
                      const colorValuation = totalPiecesForColor * p.unitPrice;
                      const colSold = salesInfo?.getColorSold(colName) ?? 0;
                      const colStatus = salesInfo?.getColorStatus(colName) ?? 'dead';

                      return (
                        <tr
                          key={colName}
                          onClick={(e) => e.stopPropagation()}
                          className={`transition-colors ${colStatus === 'dead'
                            ? 'bg-rose-500/5 hover:bg-rose-500/10 border-l-4 border-l-rose-500'
                            : colStatus === 'slow'
                              ? 'bg-amber-500/5 hover:bg-amber-500/10 border-l-4 border-l-amber-500'
                              : 'hover:bg-bg-secondary/50 border-l-4 border-l-emerald-500/30'
                            }`}
                        >
                          <td className="py-2.5 px-3">
                            <div className="flex items-center gap-2.5">
                              <span
                                style={{ backgroundColor: cStyle.backgroundColor }}
                                className={`w-4 h-4 rounded-full shadow-2xs shrink-0 ${cStyle.className}`}
                              />
                              <div className="flex flex-col min-w-0">
                                <span className="font-semibold text-text-primary text-xs leading-tight">
                                  {colorInfo.name}
                                </span>
                                <span className="text-[0.68rem] font-mono font-bold text-blue-500 dark:text-blue-400 mt-0.5">
                                  Code: {colorCode}
                                </span>
                              </div>
                            </div>
                          </td>

                          {activeSizes.map((sz) => {
                            const qty = colStocks[sz] ?? 0;
                            const szCellSold = salesInfo?.getColorSizeSold(colName, sz) ?? 0;
                            return (
                              <td
                                key={sz}
                                className="py-2.5 px-2 text-center"
                              >
                                <div className="flex flex-col items-center">
                                  <span className={`font-mono font-bold text-xs ${qty === 0
                                    ? 'text-text-muted/40 font-normal'
                                    : 'text-text-primary'
                                    }`}>
                                    {qty}
                                  </span>
                                  {szCellSold > 0 && (
                                    <span className="text-[0.55rem] font-mono text-emerald-500 font-semibold">
                                      ({szCellSold} sold)
                                    </span>
                                  )}
                                </div>
                              </td>
                            );
                          })}

                          <td className="py-2 px-3 text-right">
                            <span className={`inline-flex items-center px-1.5 sm:px-2 py-0.5 rounded-full text-xs font-bold font-mono border ${totalPiecesForColor > 0
                              ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/20'
                              : 'bg-rose-500/15 text-rose-400 border-rose-500/20'
                              }`}>
                              {totalPiecesForColor}
                            </span>
                          </td>

                          <td className="py-2 px-3 text-center">
                            <span className={`font-mono font-bold text-xs ${colSold === 0
                              ? 'text-rose-500'
                              : colSold <= 10
                                ? 'text-amber-500'
                                : 'text-emerald-500'
                              }`}>
                              {colSold} Sold
                            </span>
                          </td>

                          <td className="py-2 px-3">
                            {colStatus === 'dead' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.62rem] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 whitespace-nowrap shadow-2xs">
                                🔴 Dead Shade (0 Sold)
                              </span>
                            ) : colStatus === 'slow' ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.62rem] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 whitespace-nowrap shadow-2xs">
                                🟠 Slow ({colSold} Sold)
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.62rem] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 whitespace-nowrap shadow-2xs">
                                🟢 Active ({colSold} Sold)
                              </span>
                            )}
                          </td>

                          <td className="py-2 px-3 text-right font-mono font-semibold text-text-secondary text-xs">
                            ₹{colorValuation.toLocaleString('en-IN')}
                          </td>

                          <td className="py-2 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleAddToChallan(p, {
                                  code: colorCode,
                                  grade: `${colorInfo.name} (${p.category || 'classic'})`,
                                  size: activeSizes[0] || productSizes[0] || '8x4'
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-500/15 hover:bg-blue-600 text-blue-500 dark:text-blue-400 hover:text-white border border-blue-500/25 text-[0.68rem] font-bold cursor-pointer transition-all shadow-2xs"
                              title={`Add ${colorInfo.name} (${colorCode}) to Challan`}
                            >
                              <Plus size={11} />
                              <span>Challan</span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>

                <tfoot className="bg-bg-secondary/95 border-t-2 border-glass-border font-bold">
                  <tr>
                    <td className="py-2.5 px-3 font-semibold text-text-primary text-xs">
                      Total:
                    </td>
                    {activeSizes.map((sz) => {
                      const matrixSum = displayedColors.reduce(
                        (sum, c) => sum + (colorMatrix[c]?.[sz] ?? 0),
                        0
                      );
                      const szTotal = colorFilterTerm
                        ? matrixSum
                        : Math.max(matrixSum, sizeTotalsMap[sz] ?? 0);
                      const szSold = salesInfo?.getSizeSold(sz) ?? 0;
                      return (
                        <td key={sz} className="py-2.5 px-2 text-center font-mono text-xs">
                          <span className="text-blue-400 block">{szTotal} {unitLabel}</span>
                          <span className="text-[0.6rem] text-text-muted font-normal">({szSold} sold)</span>
                        </td>
                      );
                    })}
                    <td className="py-2.5 px-3 text-right font-mono text-emerald-400 text-xs">
                      {(isDedicatedPage && (selectedDetailSize !== 'ALL' || colorFilterTerm))
                        ? `${activeTotalPieces} ${unitLabel}`
                        : `${p.stock} ${unitLabel}`}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono text-blue-400 text-xs">
                      {salesInfo?.totalSold ?? 0} Sold
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="text-[0.62rem] text-text-muted font-medium">
                        {deadColorsCount > 0 ? `${deadColorsCount} Dead Shades` : 'All Active'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-emerald-400 text-xs">
                      ₹{(((isDedicatedPage && (selectedDetailSize !== 'ALL' || colorFilterTerm)) ? activeTotalPieces : p.stock) * p.unitPrice).toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3"></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        ) : categoryHasSizes ? (
          /* CASE 2: Category Tracks Sizes but NO Colors */
          <div className="rounded-xl bg-bg-tertiary/70 border border-glass-border overflow-hidden p-2 sm:p-3">
            <div className="overflow-x-auto rounded-lg border border-glass-border/60">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-bg-secondary/90 border-b border-glass-border/60 text-[0.65rem] font-semibold text-text-muted uppercase">
                    <th className="py-2.5 px-3 min-w-[130px]">Size / Dimension</th>
                    <th className="py-2.5 px-3 text-center min-w-[110px]">Available Stock ({unitLabel})</th>
                    <th className="py-2.5 px-3 text-center min-w-[110px]">Dispatched / Sold</th>
                    <th className="py-2.5 px-3 min-w-[140px]">Movement Status</th>
                    <th className="py-2.5 px-3 text-right min-w-[90px]">Value (₹)</th>
                    <th className="py-2.5 px-3 text-right min-w-[90px]">Challan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-glass-border/30">
                  {displayedSizesList.map((sz) => {
                    const szStock = (p.sizeStocks && p.sizeStocks[sz] !== undefined)
                      ? p.sizeStocks[sz]
                      : Math.round(p.stock / Math.max(1, productSizes.length));
                    const szValue = szStock * p.unitPrice;
                    const szSold = salesInfo?.getSizeSold(sz) ?? 0;
                    const szStatus = salesInfo?.getSizeStatus(sz) ?? 'dead';

                    return (
                      <tr
                        key={sz}
                        className={`transition-colors ${szStatus === 'dead'
                          ? 'bg-rose-500/5 hover:bg-rose-500/10 border-l-4 border-l-rose-500'
                          : szStatus === 'slow'
                            ? 'bg-amber-500/5 hover:bg-amber-500/10 border-l-4 border-l-amber-500'
                            : 'hover:bg-bg-tertiary/40 border-l-4 border-l-emerald-500/30'
                          }`}
                      >
                        <td className="py-2.5 px-3 font-mono font-bold text-text-primary text-xs">
                          <div className="flex items-center gap-1.5">
                            <span>{sz}</span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className={`font-mono font-bold text-xs ${szStock === 0 ? 'text-text-muted/40 font-normal' : 'text-text-primary'}`}>
                            {szStock} {unitLabel}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className={`font-mono font-bold text-xs ${szSold === 0
                            ? 'text-rose-500'
                            : szSold <= 10
                              ? 'text-amber-500'
                              : 'text-emerald-500'
                            }`}>
                            {szSold} {unitLabel} Sold
                          </span>
                        </td>
                        <td className="py-2.5 px-3">
                          {szStatus === 'dead' ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[0.68rem] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30 whitespace-nowrap shadow-2xs">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                              <span>Dead Size (0 Sold)</span>
                            </span>
                          ) : szStatus === 'slow' ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[0.68rem] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 whitespace-nowrap shadow-2xs">
                              <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                              <span>Slow Moving ({szSold} Sold)</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[0.68rem] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 whitespace-nowrap shadow-2xs">
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                              <span>Active Movement ({szSold} Sold)</span>
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono font-semibold text-text-secondary text-xs">
                          ₹{szValue.toLocaleString('en-IN')}
                        </td>
                        <td className="py-2.5 px-3 text-right" onClick={(e) => e.stopPropagation()}>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleAddToChallan(p, { size: sz });
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-500/15 hover:bg-blue-600 text-blue-500 dark:text-blue-400 hover:text-white border border-blue-500/25 text-[0.68rem] font-bold cursor-pointer transition-all shadow-2xs"
                            title={`Add ${sz} to Challan`}
                          >
                            <Plus size={11} />
                            <span>Challan</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot>
                  <tr className="bg-bg-secondary/95 border-t border-glass-border font-bold">
                    <td className="py-2.5 px-3 text-text-primary text-xs">Total Stock Across Sizes:</td>
                    <td className="py-2.5 px-3 text-center font-mono text-emerald-400 text-xs">
                      {p.stock} {unitLabel}
                    </td>
                    <td className="py-2.5 px-3 text-center font-mono text-blue-400 text-xs">
                      {salesInfo?.totalSold ?? 0} {unitLabel} Sold
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="text-[0.65rem] text-text-muted font-normal">
                        {deadSizesCount > 0 ? `${deadSizesCount} Dead Sizes` : 'All Active'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-emerald-400 text-xs">
                      ₹{(p.stock * p.unitPrice).toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3"></td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        ) : (
          /* CASE 3: Category Tracks Neither Colors nor Sizes */
          <div className="p-3 sm:p-4 rounded-xl bg-bg-tertiary/70 border border-glass-border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-text-primary">
                Total Available Units ({p.name})
              </span>
              <span className="text-[0.68rem] text-text-muted">
                Standard item without color or size variations
              </span>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs font-mono font-semibold text-text-secondary">
                  Dispatched: {salesInfo?.totalSold ?? 0} {unitLabel} Sold
                </span>
                {salesInfo?.status === 'dead' ? (
                  <span className="px-2 py-0.5 rounded-full text-[0.62rem] font-bold bg-rose-500/15 text-rose-600 dark:text-rose-400 border border-rose-500/30">
                    🔴 Dead Stock (0 Sold)
                  </span>
                ) : salesInfo?.status === 'slow' ? (
                  <span className="px-2 py-0.5 rounded-full text-[0.62rem] font-bold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30">
                    🟠 Slow Moving ({salesInfo.totalSold} Sold)
                  </span>
                ) : (
                  <span className="px-2 py-0.5 rounded-full text-[0.62rem] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30">
                    🟢 Active Movement ({salesInfo?.totalSold ?? 0} Sold)
                  </span>
                )}
              </div>
            </div>
            <div className="flex items-center justify-between sm:justify-end w-full sm:w-auto gap-4">
              <div className="flex items-center gap-2 bg-bg-secondary border border-glass-border px-3 py-1.5 rounded-xl">
                <span className="font-mono font-bold text-sm min-w-[45px] text-center text-text-primary">
                  {p.stock} {unitLabel}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[0.62rem] text-text-muted block">Valuation</span>
                <span className="text-sm font-bold font-mono text-emerald-400">
                  ₹{(p.stock * p.unitPrice).toLocaleString('en-IN')}
                </span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleAddToChallan(p);
                }}
                className="btn-primary py-1.5 px-3 rounded-lg text-xs font-bold flex items-center gap-1 cursor-pointer shadow-2xs"
              >
                <Plus size={12} />
                <span>Challan</span>
              </button>
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-3.5 sm:gap-4 animate-[fadeIn_0.25s_ease-out]">
      {/* ============================================================== */}
      {/* TOP HEADER: Overall Title, Breadcrumbs & Quick Add Button      */}
      {/* ============================================================== */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2 min-w-0">
          {isProductDetailMode ? (
            <button
              onClick={handleBackToCategory}
              className="glass-button p-1.5 sm:py-1.5 sm:px-2.5 rounded-xl flex items-center gap-1.5 text-xs font-semibold text-text-primary hover:bg-bg-tertiary cursor-pointer shrink-0"
              title={`Back to ${selectedCategory || 'Category'}`}
            >
              <ArrowLeft size={15} />
              <span className="hidden sm:inline">{selectedCategory || 'Back'}</span>
              <span className="sm:hidden">Back</span>
            </button>
          ) : selectedCategory ? (
            <button
              onClick={handleBackToAllCategories}
              className="glass-button p-1.5 sm:py-1.5 sm:px-2.5 rounded-xl flex items-center gap-1.5 text-xs font-semibold text-text-primary hover:bg-bg-tertiary cursor-pointer shrink-0"
              title="Back to All Categories"
            >
              <ArrowLeft size={15} />
              <span className="hidden sm:inline">All Categories</span>
              <span className="sm:hidden">All</span>
            </button>
          ) : (
            <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Boxes size={18} />
            </div>
          )}

          <div className="flex flex-col min-w-0">
            {isProductDetailMode ? (
              <>
                <div className="flex items-center gap-1.5 text-[0.68rem] text-text-muted truncate">
                  <button
                    onClick={handleBackToAllCategories}
                    className="hover:text-text-primary hover:underline cursor-pointer"
                  >
                    Categories
                  </button>
                  <span>/</span>
                  <button
                    onClick={handleBackToCategory}
                    className="hover:text-text-primary hover:underline cursor-pointer"
                  >
                    {selectedCategory || selectedProduct?.category}
                  </button>
                </div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="text-lg sm:text-xl font-extrabold text-text-primary tracking-tight truncate">
                    {selectedProduct ? selectedProduct.name : 'Product Details'}
                  </h2>
                  {selectedProduct && (
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[0.68rem] font-mono font-semibold px-2 py-0.5 rounded-md bg-bg-tertiary text-text-secondary border border-glass-border">
                        {selectedProduct.code}
                      </span>
                      {selectedProduct.thickness && getExistingThicknessesList(selectedProduct).map((th) => (
                        <button
                          key={th}
                          type="button"
                          onClick={handleOpenQuickAddThickness}
                          className="text-[0.68rem] font-medium px-2 py-0.5 rounded-md bg-blue-500/10 text-blue-500 border border-blue-500/20 hover:bg-blue-500/20 transition-colors cursor-pointer"
                          title="Manage thickness"
                        >
                          {th}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <h2 className="text-base sm:text-lg font-bold text-text-primary tracking-tight truncate flex items-center gap-2">
                  {selectedCategory ? (
                    <>
                      <button
                        onClick={handleBackToAllCategories}
                        className="text-text-muted font-normal hover:text-text-primary hover:underline transition-colors cursor-pointer"
                        title="Go back to All Categories"
                      >
                        Categories /
                      </button>
                      <span>{selectedCategory}</span>
                    </>
                  ) : (
                    'Godown Products by Category'
                  )}
                </h2>
                <p className="text-[0.68rem] text-text-muted hidden sm:block truncate">
                  {selectedCategory
                    ? `Click any product to open its dedicated page with colors, sizes, and stock details.`
                    : 'Click any category card to view its products, available sizes, colors and stock units.'}
                </p>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 self-end sm:self-auto shrink-0 flex-wrap">
          {/* Dead Stock Analysis Toggle Button */}
          <button
            type="button"
            onClick={() => setIsDeadFinderActive(prev => !prev)}
            className={`glass-button text-xs py-1.5 px-3 flex items-center gap-1.5 rounded-xl font-bold cursor-pointer transition-all shadow-xs border ${isDeadFinderActive
              ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-700 shadow-rose-500/30 ring-2 ring-rose-500/30'
              : 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-500/30 hover:border-rose-500/50'
              }`}
            title="Toggle Dead & Slow Moving Stock Analysis"
          >
            <Flame size={15} className={isDeadFinderActive ? 'animate-bounce text-amber-300' : 'text-rose-500'} />
            <span>{isDeadFinderActive ? 'Dead Stock Mode: ON' : 'Find Dead Stock'}</span>
          </button>

          {isProductDetailMode && selectedProduct ? (
            <>
              <button
                type="button"
                onClick={() => handleOuterAddToChallan(selectedProduct)}
                className="glass-button primary text-xs py-1.5 px-3 flex items-center gap-1.5 rounded-xl font-semibold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-xs"
              >
                <Plus size={15} />
                <span>Challan</span>
              </button>
              <button
                type="button"
                onClick={() => handleOpenEdit(selectedProduct)}
                className="glass-button text-xs py-1.5 px-3 flex items-center gap-1.5 rounded-xl font-semibold border border-glass-border hover:bg-white/10 text-text-primary cursor-pointer shadow-xs transition-colors"
              >
                <Edit3 size={14} />
                <span>Edit</span>
              </button>
              <button
                type="button"
                onClick={() => setDeletingProductId(selectedProduct.id)}
                className="glass-button text-xs py-1.5 px-2.5 flex items-center gap-1 rounded-xl font-semibold border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 cursor-pointer shadow-xs transition-colors"
                title="Delete Product"
              >
                <Trash2 size={14} />
              </button>
            </>
          ) : (
            <>
              {!selectedCategory && (
                <button
                  type="button"
                  onClick={() => {
                    setCatError('');
                    setIsAddCategoryModalOpen(true);
                  }}
                  className="glass-button text-xs py-1.5 px-3 flex items-center gap-1.5 rounded-xl font-semibold border border-glass-border hover:bg-white/10 text-text-primary cursor-pointer shadow-xs transition-colors"
                >
                  <FolderPlus size={15} className="text-purple-400" />
                  <span>Add Category</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => handleOpenAdd()}
                className="glass-button primary text-xs py-1.5 px-3 flex items-center gap-1.5 rounded-xl font-semibold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-xs"
              >
                <Plus size={15} />
                <span>Add Product</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* ============================================================== */}
      {/* TOP SUMMARY STATS BAR (4 Compact KPI Cards)                     */}
      {/* ============================================================== */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
        {/* Card 1: Categories / Products / Variants */}
        <div className="glass-panel p-3 rounded-xl flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Layers size={17} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] font-medium text-text-muted truncate">
              {isProductDetailMode
                ? (categoryHasColors ? 'Colors / Sizes' : 'Available Sizes')
                : selectedCategory ? 'Products in Cat' : 'Categories'}
            </span>
            <span className="text-base sm:text-lg font-bold text-text-primary leading-tight">
              {isProductDetailMode && selectedProduct
                ? (() => {
                  const szLen = (selectedProduct.sizes && selectedProduct.sizes.length > 0)
                    ? selectedProduct.sizes.length
                    : (selectedProduct.size ? selectedProduct.size.split(',').map(s => s.trim()).filter(Boolean).length : 0);
                  const colLen = (selectedProduct.colors || []).length;
                  return categoryHasColors ? `${colLen}C • ${szLen}S` : `${szLen} Sizes`;
                })()
                : selectedCategory ? filteredProducts.length : categoryStats.length}
            </span>
          </div>
        </div>

        {/* Card 2: Total Stock Units */}
        <div className="glass-panel p-3 rounded-xl flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Boxes size={17} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] font-medium text-emerald-600 dark:text-emerald-400 truncate">
              Total Stock Units
            </span>
            <span className="text-base sm:text-lg font-bold text-emerald-600 dark:text-emerald-400 leading-tight">
              {isProductDetailMode && selectedProduct
                ? `${(selectedProduct.stock || 0).toLocaleString('en-IN')} ${selectedProduct.unit || 'Units'}`
                : selectedCategory
                  ? filteredProducts.reduce((sum, p) => sum + (p.stock || 0), 0).toLocaleString('en-IN')
                  : totalGodownUnits.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Card 3: Low Stock Alerts / Unit Price */}
        <div className="glass-panel p-3 rounded-xl flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            {isProductDetailMode ? <Package size={17} /> : <AlertTriangle size={17} />}
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] font-medium text-amber-600 dark:text-amber-400 truncate">
              {isProductDetailMode ? 'Unit Price' : 'Low Stock Alerts'}
            </span>
            <span className="text-base sm:text-lg font-bold text-amber-600 dark:text-amber-400 leading-tight">
              {isProductDetailMode && selectedProduct
                ? `₹${(selectedProduct.unitPrice || 0).toLocaleString('en-IN')}`
                : selectedCategory
                  ? filteredProducts.filter(p => p.stock > 0 && p.stock <= p.minStock).length
                  : lowStockCount}
            </span>
          </div>
        </div>

        {/* Card 4: Total Inventory Value */}
        <div className="glass-panel p-3 rounded-xl flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <DollarSign size={17} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] font-medium text-purple-600 dark:text-purple-400 truncate">
              Total Stock Value
            </span>
            <span className="text-base sm:text-lg font-bold text-purple-600 dark:text-purple-400 leading-tight">
              ₹{(isProductDetailMode && selectedProduct
                ? (selectedProduct.stock || 0) * (selectedProduct.unitPrice || 0)
                : selectedCategory
                  ? filteredProducts.reduce((sum, p) => sum + ((p.stock || 0) * (p.unitPrice || 0)), 0)
                  : totalInventoryValue).toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* VIEW 1: CATEGORY CARDS GRID (When no category is selected)      */}
      {/* ============================================================== */}
      {!selectedCategory && !isProductDetailMode && (
        <div className="flex flex-col gap-3">
          {/* Dead Stock Analysis Banner for All Categories */}
          {isDeadFinderActive && (
            <div className="p-3 sm:p-4 rounded-xl bg-gradient-to-r from-rose-500/15 via-amber-500/10 to-rose-500/15 border-2 border-rose-500/40 shadow-md flex flex-col gap-2.5 animate-in fade-in slide-in-from-top-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-rose-500 text-white flex items-center justify-center shadow-xs shrink-0">
                    <Flame size={20} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-xs sm:text-sm text-text-primary">
                        Dead Stock Finder Active Across All Categories
                      </h4>
                      <span className="px-2 py-0.5 rounded-full text-[0.62rem] font-bold bg-rose-500 text-white uppercase tracking-wider">
                        Active Mode
                      </span>
                    </div>
                    <p className="text-[0.68rem] text-text-muted mt-0.5">
                      🔴 Red: Dead stock (0 sales) • 🟠 Orange: Slow moving • Click any category below to inspect colored table rows.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setIsDeadFinderActive(false)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-bg-tertiary hover:bg-bg-secondary text-text-secondary border border-glass-border transition-colors cursor-pointer"
                  >
                    <X size={13} />
                    <span>Exit Dead Stock Mode</span>
                  </button>
                </div>
              </div>

              {/* Summary Stats */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1 border-t border-glass-border/40">
                <div className="p-2 rounded-lg bg-rose-500/15 border border-rose-500/30 flex items-center justify-between">
                  <span className="text-[0.68rem] font-bold text-rose-600 dark:text-rose-400">
                    🔴 Total Dead Products: {deadStockMetrics.deadCount}
                  </span>
                  <span className="text-[0.65rem] font-mono font-bold text-rose-600 dark:text-rose-400">
                    ₹{deadStockMetrics.deadLockedValue.toLocaleString('en-IN')} stuck
                  </span>
                </div>
                <div className="p-2 rounded-lg bg-amber-500/15 border border-amber-500/30 flex items-center justify-between">
                  <span className="text-[0.68rem] font-bold text-amber-600 dark:text-amber-400">
                    🟠 Slow Moving Products: {deadStockMetrics.slowCount}
                  </span>
                  <span className="text-[0.65rem] font-mono font-bold text-amber-600 dark:text-amber-400">
                    ₹{deadStockMetrics.slowLockedValue.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
              <Layers size={14} className="text-blue-500" />
              Select Category
            </h3>
            <span className="text-[0.7rem] text-text-muted">
              {categoryStats.length} Categories • {totalProducts} Products
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3.5">
            {categoryStats.map((cat) => {
              const theme = getCategoryTheme(cat.name, cat.color);

              const colorsList = Array.from(cat.availableColors);
              const sizesList = Array.from(cat.availableSizes).slice(0, 4);

              const catProducts = products.filter(p => p.category.toLowerCase() === cat.name.toLowerCase());
              const catDeadCount = catProducts.filter(p => {
                const stat = productSalesMap.get(p.id);
                return !stat || stat.status === 'dead';
              }).length;

              return (
                <div
                  key={cat.name}
                  onClick={() => handleSelectCategory(cat.name)}
                  className={`glass-panel p-2.5 sm:p-4 rounded-xl border border-glass-border flex flex-col justify-between gap-2 sm:gap-3.5 cursor-pointer transition-all hover:scale-[1.01] hover:shadow-lg ${theme.border} group`}
                >
                  {/* Card Top: Icon & Category Badge */}
                  <div className="flex items-start justify-between gap-1.5 sm:gap-2">
                    <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
                      <div className={`w-7 h-7 sm:w-10 sm:h-10 rounded-lg sm:rounded-xl ${theme.iconBg} flex items-center justify-center font-bold shadow-xs shrink-0`}>
                        <Package size={15} className="sm:hidden" />
                        <Package size={20} className="hidden sm:block" />
                      </div>
                      <div className="flex flex-col min-w-0">
                        <h4 className="font-bold text-xs sm:text-sm text-text-primary group-hover:text-blue-500 transition-colors truncate">
                          {cat.name}
                        </h4>
                        <span className="text-[0.62rem] sm:text-[0.68rem] text-text-muted truncate">
                          {cat.productsCount} {cat.productsCount === 1 ? 'Product' : 'Products'}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenEditCategory(cat);
                        }}
                        className="p-1 sm:p-1.5 rounded-lg text-text-muted hover:text-blue-400 hover:bg-white/10 transition-colors cursor-pointer"
                        title={`Edit ${cat.name}`}
                      >
                        <Edit3 size={13} />
                      </button>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenDeleteCategory(cat);
                        }}
                        className="p-1 sm:p-1.5 rounded-lg text-text-muted hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                        title={`Delete ${cat.name}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>

                  {/* Stock Quantity Highlight */}
                  <div className="p-1.5 sm:p-2.5 rounded-lg sm:rounded-xl bg-bg-tertiary/70 border border-glass-border flex items-center justify-between gap-1">
                    <div className="flex flex-col min-w-0">
                      <span className="text-[0.55rem] sm:text-[0.62rem] text-text-muted uppercase font-semibold tracking-wider truncate">
                        Available Stock
                      </span>
                      <span className="text-xs sm:text-lg font-bold text-text-primary leading-tight truncate">
                        {cat.totalUnits.toLocaleString('en-IN')}
                        <span className="text-[0.62rem] sm:text-xs font-normal text-text-muted ml-0.5 sm:ml-1">
                          {cat.unitType}
                        </span>
                      </span>
                    </div>

                    {isDeadFinderActive && catDeadCount > 0 ? (
                      <span className="inline-flex items-center gap-0.5 sm:gap-1 text-[0.58rem] sm:text-[0.65rem] font-bold text-rose-600 dark:text-rose-400 bg-rose-500/15 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-md sm:rounded-lg border border-rose-500/30 shrink-0">
                        <Flame size={10} className="sm:size-[12px] text-rose-500" />
                        <span>{catDeadCount} Dead</span>
                      </span>
                    ) : cat.lowStockCount > 0 ? (
                      <span className="inline-flex items-center gap-0.5 sm:gap-1 text-[0.58rem] sm:text-[0.65rem] font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-md sm:rounded-lg border border-amber-500/20 shrink-0">
                        <AlertTriangle size={10} className="sm:size-[12px]" />
                        <span>{cat.lowStockCount} Low</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-0.5 sm:gap-1 text-[0.58rem] sm:text-[0.65rem] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-1.5 sm:px-2 py-0.5 sm:py-1 rounded-md sm:rounded-lg border border-emerald-500/20 shrink-0">
                        <CheckCircle2 size={10} className="sm:size-[12px]" />
                        <span>Healthy</span>
                      </span>
                    )}
                  </div>

                  {/* Available Colors as prominent circles (if category has colors) */}
                  {cat.hasColors !== false ? (
                    <div className="flex flex-col gap-1 text-[0.62rem] sm:text-[0.68rem]">
                      <div className="flex items-center justify-between">
                        <span className="text-text-muted font-medium flex items-center gap-1 text-[0.58rem] sm:text-[0.68rem]">
                          <Palette size={11} />
                          <span>Colors:</span>
                        </span>
                        <span className="text-[0.58rem] sm:text-[0.65rem] font-semibold text-text-secondary">
                          {colorsList.length} <span className="hidden sm:inline">shades</span>
                        </span>
                      </div>

                      {colorsList.length > 0 ? (
                        <div className="flex items-center gap-1 sm:gap-1.5 flex-wrap">
                          {colorsList.slice(0, 4).map((col) => {
                            const colStyle = getColorStyle(col);
                            return (
                              <div key={col} className="group/c relative flex items-center">
                                <span
                                  style={{ backgroundColor: colStyle.backgroundColor }}
                                  className={`w-3 h-3 sm:w-4 sm:h-4 rounded-full shadow-2xs cursor-pointer transition-transform group-hover/c:scale-125 ${colStyle.className}`}
                                  title={col}
                                />
                              </div>
                            );
                          })}
                          {colorsList.length > 4 && (
                            <span className="text-[0.55rem] sm:text-[0.62rem] font-bold text-text-muted ml-0.5">
                              +{colorsList.length - 4}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-text-muted text-[0.58rem] sm:text-[0.65rem]">Standard shade</span>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-[0.58rem] sm:text-[0.65rem] text-text-muted border-t border-glass-border/30 pt-1 sm:pt-1.5">
                      <span className="flex items-center gap-1 text-text-muted">
                        <Palette size={10} className="opacity-50" />
                        <span>Colors:</span>
                      </span>
                      <span className="font-medium text-text-secondary text-[0.55rem] sm:text-[0.65rem]">Single tone</span>
                    </div>
                  )}

                  {/* Available Sizes Preview (if category has sizes) */}
                  {cat.hasSizes !== false ? (
                    <div className="flex flex-col gap-0.5 sm:gap-1 text-[0.62rem] sm:text-[0.68rem] border-t border-glass-border/40 pt-1 sm:pt-2">
                      <span className="text-text-muted font-medium flex items-center gap-1 text-[0.58rem] sm:text-[0.68rem]">
                        <Maximize2 size={11} />
                        <span>Sizes:</span>
                      </span>
                      {sizesList.length > 0 ? (
                        <div className="flex items-center gap-1 flex-wrap">
                          {sizesList.slice(0, 3).map((sz) => (
                            <span key={sz} className="px-1 sm:px-1.5 py-0.5 rounded bg-bg-tertiary border border-glass-border text-[0.55rem] sm:text-[0.62rem] font-mono font-medium text-text-secondary truncate max-w-[65px]">
                              {sz}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-text-muted text-[0.58rem] sm:text-[0.65rem]">Standard</span>
                      )}
                    </div>
                  ) : (
                    <div className="flex items-center justify-between text-[0.58rem] sm:text-[0.65rem] text-text-muted border-t border-glass-border/30 pt-1 sm:pt-1.5">
                      <span className="flex items-center gap-1 text-text-muted">
                        <Maximize2 size={10} className="opacity-50" />
                        <span>Sizes:</span>
                      </span>
                      <span className="font-medium text-text-secondary text-[0.55rem] sm:text-[0.65rem]">Uniform</span>
                    </div>
                  )}

                  {/* Card Bottom: View Products Button */}
                  <div className="pt-1.5 sm:pt-2 border-t border-glass-border/40 flex items-center justify-between text-[0.68rem] sm:text-xs text-blue-500 font-semibold group-hover:text-blue-600 dark:group-hover:text-blue-400">
                    <span className="truncate">View <span className="hidden sm:inline">Products</span> ({cat.productsCount})</span>
                    <ChevronRight size={13} className="group-hover:translate-x-1 transition-transform sm:size-[15px] shrink-0" />
                  </div>
                </div>
              );
            })}

            {/* Quick Add Category Card */}
            <div
              onClick={() => {
                setCatError('');
                setIsAddCategoryModalOpen(true);
              }}
              className="glass-panel p-2.5 sm:p-4 rounded-xl border border-dashed border-glass-border hover:border-purple-500/50 flex flex-col items-center justify-center gap-2 sm:gap-3 cursor-pointer transition-all hover:scale-[1.01] hover:bg-purple-500/5 min-h-[140px] sm:min-h-[220px] group text-center"
            >
              <div className="w-8 h-8 sm:w-11 sm:h-11 rounded-xl sm:rounded-2xl bg-purple-500/10 text-purple-400 group-hover:scale-110 flex items-center justify-center transition-transform shadow-xs">
                <FolderPlus size={18} className="sm:size-[22px]" />
              </div>
              <div className="flex flex-col items-center">
                <h4 className="font-bold text-xs sm:text-sm text-text-primary group-hover:text-purple-400 transition-colors">
                  + Add Category
                </h4>
                <p className="text-[0.6rem] sm:text-[0.68rem] text-text-muted mt-0.5 sm:mt-1 max-w-[150px] leading-tight sm:leading-relaxed">
                  Add a new warehouse category
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* VIEW 2: PRODUCTS TABLE (Inside Selected Category)              */}
      {/* ============================================================== */}
      {selectedCategory && !isProductDetailMode && (
        <div className="flex flex-col gap-3">
          {/* Controls: Search + Stock Status Filters */}
          <div className="glass-panel p-2 sm:p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
              <input
                type="text"
                placeholder={`Search in ${selectedCategory} (name, color, size, SKU)...`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="glass-input !pl-9 pr-8 py-1.5 text-xs w-full rounded-lg"
              />
              {searchTerm && (
                <button
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-text-muted hover:text-text-primary"
                >
                  <X size={12} />
                </button>
              )}
            </div>

            {/* Filter Controls & Dead Stock Finder */}
            <div className="flex items-center gap-1.5 shrink-0 self-start sm:self-auto flex-wrap">
              {/* Stock Filter Pills */}
              <div className="inline-flex rounded-lg bg-bg-tertiary border border-glass-border p-0.5 text-xs">
                <button
                  onClick={() => setStockFilter('All')}
                  className={`px-2 py-1 rounded-md text-[0.68rem] font-medium transition-colors cursor-pointer ${stockFilter === 'All'
                    ? 'bg-glass-bg text-text-primary border border-glass-border shadow-xs font-semibold'
                    : 'text-text-muted hover:text-text-primary'
                    }`}
                >
                  All ({filteredProducts.length})
                </button>
                <button
                  onClick={() => setStockFilter('in_stock')}
                  className={`px-2 py-1 rounded-md text-[0.68rem] font-medium transition-colors cursor-pointer ${stockFilter === 'in_stock'
                    ? 'bg-glass-bg text-emerald-600 dark:text-emerald-400 border border-glass-border shadow-xs font-semibold'
                    : 'text-text-muted hover:text-text-primary'
                    }`}
                >
                  In Stock
                </button>
                <button
                  onClick={() => setStockFilter('low_stock')}
                  className={`px-2 py-1 rounded-md text-[0.68rem] font-medium transition-colors cursor-pointer ${stockFilter === 'low_stock'
                    ? 'bg-glass-bg text-amber-600 dark:text-amber-400 border border-glass-border shadow-xs font-semibold'
                    : 'text-text-muted hover:text-text-primary'
                    }`}
                >
                  Low Stock
                </button>
                <button
                  onClick={() => setStockFilter('out_of_stock')}
                  className={`px-2 py-1 rounded-md text-[0.68rem] font-medium transition-colors cursor-pointer ${stockFilter === 'out_of_stock'
                    ? 'bg-glass-bg text-rose-600 dark:text-rose-400 border border-glass-border shadow-xs font-semibold'
                    : 'text-text-muted hover:text-text-primary'
                    }`}
                >
                  Out of Stock
                </button>
              </div>

              {/* Dead Stock Finder Toggle Pill */}
              <button
                type="button"
                onClick={() => setIsDeadFinderActive(prev => !prev)}
                className={`px-2.5 py-1 rounded-lg text-[0.68rem] font-bold transition-all cursor-pointer flex items-center gap-1 border shadow-xs ${isDeadFinderActive
                  ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-700 shadow-rose-500/30 ring-2 ring-rose-500/30'
                  : 'bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border-rose-500/30'
                  }`}
                title="Highlight dead & slow moving products based on dispatches"
              >
                <Flame size={12} className={isDeadFinderActive ? 'animate-bounce text-amber-300' : 'text-rose-500'} />
                <span>Dead Finder</span>
                {isDeadFinderActive && <span className="w-1.5 h-1.5 rounded-full bg-white ml-0.5" />}
              </button>
            </div>
          </div>

          {/* Dead Stock Analysis Banner */}
          {isDeadFinderActive && (
            <div className="p-3 sm:p-4 rounded-xl bg-gradient-to-r from-rose-500/15 via-amber-500/10 to-rose-500/15 border-2 border-rose-500/40 shadow-md flex flex-col gap-2.5 animate-in fade-in slide-in-from-top-2">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-rose-500 text-white flex items-center justify-center shadow-xs shrink-0">
                    <Flame size={20} />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="font-bold text-xs sm:text-sm text-text-primary">
                        Dead Stock & Sales Velocity Finder
                      </h4>
                      <span className="px-2 py-0.5 rounded-full text-[0.62rem] font-bold bg-rose-500 text-white uppercase tracking-wider">
                        Active Mode
                      </span>
                    </div>
                    <p className="text-[0.68rem] text-text-muted mt-0.5">
                      Visual analysis based on all warehouse challans & dispatches.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <button
                    type="button"
                    onClick={() => {
                      setIsDeadFinderActive(false);
                      setDeadSubFilter('all');
                    }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-bg-tertiary hover:bg-bg-secondary text-text-secondary border border-glass-border transition-colors cursor-pointer"
                  >
                    <X size={13} />
                    <span>Exit Dead Stock Mode</span>
                  </button>
                </div>
              </div>

              {/* Color Legend and Filter Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 border-t border-glass-border/40">
                {/* Red: Dead Stock */}
                <div
                  onClick={() => setDeadSubFilter(deadSubFilter === 'dead_only' ? 'all' : 'dead_only')}
                  className={`p-2 rounded-lg border transition-all cursor-pointer flex items-center justify-between gap-2 ${deadSubFilter === 'dead_only'
                    ? 'bg-rose-500/25 border-rose-500 ring-2 ring-rose-500/40 shadow-xs'
                    : 'bg-rose-500/15 border-rose-500/30 hover:bg-rose-500/20'
                    }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-3.5 h-3.5 rounded-full bg-rose-500 shrink-0 shadow-xs" />
                    <div className="flex flex-col min-w-0">
                      <span className="text-[0.68rem] font-bold text-rose-600 dark:text-rose-400 truncate">
                        🔴 Dead Stock (0 Sold)
                      </span>
                      <span className="text-[0.62rem] text-text-muted truncate">
                        {deadStockMetrics.deadCount} {deadStockMetrics.deadCount === 1 ? 'Product' : 'Products'} • ₹{deadStockMetrics.deadLockedValue.toLocaleString('en-IN')} stuck
                      </span>
                    </div>
                  </div>
                  <span className="text-[0.65rem] font-mono font-bold text-rose-600 dark:text-rose-400 bg-rose-500/20 px-1.5 py-0.5 rounded shrink-0">
                    {deadSubFilter === 'dead_only' ? 'Filtered' : 'Filter'}
                  </span>
                </div>

                {/* Orange: Slow Moving */}
                <div
                  onClick={() => setDeadSubFilter(deadSubFilter === 'slow_only' ? 'all' : 'slow_only')}
                  className={`p-2 rounded-lg border transition-all cursor-pointer flex items-center justify-between gap-2 ${deadSubFilter === 'slow_only'
                    ? 'bg-amber-500/25 border-amber-500 ring-2 ring-amber-500/40 shadow-xs'
                    : 'bg-amber-500/15 border-amber-500/30 hover:bg-amber-500/20'
                    }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-3.5 h-3.5 rounded-full bg-amber-500 shrink-0 shadow-xs" />
                    <div className="flex flex-col min-w-0">
                      <span className="text-[0.68rem] font-bold text-amber-600 dark:text-amber-400 truncate">
                        🟠 Slow Moving (1-10 Sold)
                      </span>
                      <span className="text-[0.62rem] text-text-muted truncate">
                        {deadStockMetrics.slowCount} {deadStockMetrics.slowCount === 1 ? 'Product' : 'Products'} • ₹{deadStockMetrics.slowLockedValue.toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                  <span className="text-[0.65rem] font-mono font-bold text-amber-600 dark:text-amber-400 bg-amber-500/20 px-1.5 py-0.5 rounded shrink-0">
                    {deadSubFilter === 'slow_only' ? 'Filtered' : 'Filter'}
                  </span>
                </div>

                {/* Reset / All */}
                <div
                  onClick={() => setDeadSubFilter('all')}
                  className={`p-2 rounded-lg border transition-all cursor-pointer flex items-center justify-between gap-2 ${deadSubFilter === 'all'
                    ? 'bg-blue-500/20 border-blue-500 ring-2 ring-blue-500/40 shadow-xs'
                    : 'bg-bg-tertiary/70 border-glass-border hover:bg-bg-tertiary'
                    }`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-3.5 h-3.5 rounded-full bg-emerald-500 shrink-0 shadow-xs" />
                    <div className="flex flex-col min-w-0">
                      <span className="text-[0.68rem] font-bold text-text-primary truncate">
                        Show All Products
                      </span>
                      <span className="text-[0.62rem] text-text-muted truncate">
                        {deadStockMetrics.activeCount} Active / Healthy Products
                      </span>
                    </div>
                  </div>
                  <span className="text-[0.65rem] font-mono font-medium text-text-muted bg-bg-secondary px-1.5 py-0.5 rounded shrink-0">
                    {deadSubFilter === 'all' ? 'All Shown' : 'Reset'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Products Table with Color Circles & Multiple Sizes */}
          <div className="glass-panel overflow-hidden rounded-xl border border-glass-border">
            {/* Desktop Table View */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-bg-tertiary/60 border-b border-glass-border text-text-muted uppercase text-[0.65rem] font-semibold tracking-wider">
                    <th className="py-2.5 px-3 min-w-[180px]">Product Name & SKU</th>
                    {categoryHasColors && <th className="py-2.5 px-3 min-w-[180px]">Available Colors</th>}
                    {categoryHasSizes && <th className="py-2.5 px-3 min-w-[190px]">Available Sizes</th>}
                    <th className="py-2.5 px-3 min-w-[130px]">Stock Units</th>
                    <th className="py-2.5 px-3">Unit Price</th>
                    <th className="py-2.5 px-3">Total Value</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-glass-border/40">
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={5 + (categoryHasColors ? 1 : 0) + (categoryHasSizes ? 1 : 0)} className="py-8 text-center text-text-muted text-xs">
                        No products found in {selectedCategory} matching your search.
                      </td>
                    </tr>
                  ) : (
                    filteredProducts.map((p) => {
                      const isOut = p.stock === 0;
                      const isLow = p.stock > 0 && p.stock <= p.minStock;

                      const stockBadgeClass = isOut
                        ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20'
                        : isLow
                          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20'
                          : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';

                      const stockDotClass = isOut ? 'bg-rose-500' : isLow ? 'bg-amber-500' : 'bg-emerald-500';
                      const unitLabel = p.unit || 'Units';

                      // Extract sizes list
                      const productSizes = (p.sizes && p.sizes.length > 0)
                        ? p.sizes
                        : (p.size ? p.size.split(',').map(s => s.trim()).filter(Boolean) : []);

                      const productColors = p.colors || [];

                      const salesInfo = productSalesMap.get(p.id) || defaultProductSalesMetric;

                      const deadRowClass = isDeadFinderActive
                        ? salesInfo.status === 'dead'
                          ? 'bg-rose-500/15 dark:bg-rose-950/40 hover:bg-rose-500/25 border-l-4 border-l-rose-500 text-rose-950 dark:text-rose-100'
                          : salesInfo.status === 'slow'
                            ? 'bg-amber-500/15 dark:bg-amber-950/40 hover:bg-amber-500/25 border-l-4 border-l-amber-500 text-amber-950 dark:text-amber-100'
                            : 'bg-emerald-500/5 dark:bg-emerald-950/20 hover:bg-emerald-500/10 border-l-4 border-l-emerald-500'
                        : 'hover:bg-bg-tertiary/60';

                      return (
                        <tr
                          key={p.id || p.code}
                          onClick={() => handleOpenProductDetail(p)}
                          className={`cursor-pointer transition-colors border-b border-glass-border/40 select-none group ${deadRowClass}`}
                          title={`Open ${p.name} details`}
                        >
                          {/* Name & SKU */}
                          <td className="py-3 px-3">
                            <div className="flex items-center gap-2.5">
                              <div className="p-1.5 rounded-lg bg-blue-500/10 text-blue-500 group-hover:bg-blue-500 group-hover:text-white transition-colors shrink-0">
                                <ChevronRight size={14} />
                              </div>
                              <div className="flex flex-col">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-semibold text-text-primary text-xs group-hover:text-blue-500 transition-colors">
                                    {p.name}
                                  </span>
                                  {isDeadFinderActive && (
                                    salesInfo.status === 'dead' ? (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.62rem] font-bold bg-rose-500 text-white shadow-xs">
                                        <AlertOctagon size={10} />
                                        <span>Dead Stock (0 Sold)</span>
                                      </span>
                                    ) : salesInfo.status === 'slow' ? (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.62rem] font-bold bg-amber-500 text-amber-950 shadow-xs">
                                        <TrendingDown size={10} />
                                        <span>Slow Moving ({salesInfo.totalSold} Sold)</span>
                                      </span>
                                    ) : (
                                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.62rem] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                        <TrendingUp size={10} />
                                        <span>Active ({salesInfo.totalSold} Sold)</span>
                                      </span>
                                    )
                                  )}
                                </div>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <span className="text-[0.65rem] font-mono text-text-muted">{p.code}</span>
                                  <span className="text-[0.6rem] px-1.5 py-0.2 rounded bg-bg-secondary text-text-muted font-medium border border-glass-border/50">
                                    {productSizes.length} {productSizes.length === 1 ? 'Size' : 'Sizes'}
                                  </span>
                                  {isDeadFinderActive && salesInfo.challanCount > 0 && (
                                    <span className="text-[0.6rem] text-text-muted font-medium">
                                      • {salesInfo.challanCount} {salesInfo.challanCount === 1 ? 'Challan' : 'Challans'}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>

                          {/* Available Colors as CIRCLES ONLY */}
                          {categoryHasColors && (
                            <td className="py-3 px-3">
                              {productColors.length > 0 ? (
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {productColors.map((colorName, cIdx) => {
                                    const colStyle = getColorStyle(colorName);
                                    const colInfo = parseColorAndCode(colorName);
                                    const shadeCode = colInfo.code || `SH-${String(cIdx + 1).padStart(2, '0')}`;
                                    const colSold = salesInfo.getColorSold ? salesInfo.getColorSold(colorName) : 0;
                                    const colStatus = salesInfo.getColorStatus ? salesInfo.getColorStatus(colorName) : 'dead';
                                    return (
                                      <div
                                        key={colorName}
                                        className="group/tip relative flex items-center"
                                      >
                                        {/* Circle Swatch */}
                                        <span
                                          style={{ backgroundColor: colStyle.backgroundColor }}
                                          className={`w-5 h-5 rounded-full shadow-xs cursor-pointer transition-transform hover:scale-125 ${colStyle.className} ${isDeadFinderActive
                                            ? colStatus === 'dead'
                                              ? 'ring-2 ring-rose-500 ring-offset-1'
                                              : colStatus === 'slow'
                                                ? 'ring-2 ring-amber-500 ring-offset-1'
                                                : 'ring-2 ring-emerald-500 ring-offset-1'
                                            : ''
                                            }`}
                                        />
                                        {/* Tooltip on Hover */}
                                        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover/tip:block px-2 py-0.5 text-[0.62rem] font-semibold text-white bg-slate-900 dark:bg-slate-800 rounded shadow-md whitespace-nowrap z-30 pointer-events-none border border-slate-700">
                                          {colInfo.name} ({shadeCode})
                                          {isDeadFinderActive && (
                                            <span className="block text-[0.55rem] font-mono font-normal">
                                              {colSold} sold • {colStatus.toUpperCase()}
                                            </span>
                                          )}
                                        </span>
                                      </div>
                                    );
                                  })}
                                  <span className="text-[0.65rem] text-text-muted font-medium ml-1">
                                    ({productColors.length})
                                  </span>
                                </div>
                              ) : (
                                <div className="flex items-center gap-1.5 text-text-muted">
                                  <span className="w-4 h-4 rounded-full bg-slate-300 dark:bg-slate-700 border border-glass-border inline-block" />
                                  <span className="text-[0.65rem]">Standard</span>
                                </div>
                              )}
                            </td>
                          )}

                          {/* Available Sizes (Multiple sizes chip tags) (if category tracks sizes) */}
                          {categoryHasSizes && (
                            <td className="py-3 px-3">
                              <div className="flex flex-col gap-1">
                                {productSizes.length > 0 ? (
                                  <div className="flex items-center gap-1 flex-wrap">
                                    {productSizes.map((sizeStr) => {
                                      const szSold = salesInfo.getSizeSold ? salesInfo.getSizeSold(sizeStr) : 0;
                                      const szStatus = salesInfo.getSizeStatus ? salesInfo.getSizeStatus(sizeStr) : 'dead';
                                      return (
                                        <span
                                          key={sizeStr}
                                          className={`px-2 py-0.5 rounded-md font-mono text-[0.68rem] font-bold shadow-2xs inline-flex items-center gap-1 border transition-all ${isDeadFinderActive
                                            ? szStatus === 'dead'
                                              ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-500/40 ring-1 ring-rose-500/30'
                                              : szStatus === 'slow'
                                                ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/40'
                                                : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                                            : 'bg-bg-tertiary border-glass-border text-text-primary'
                                            }`}
                                          title={isDeadFinderActive ? `${sizeStr}: ${szSold} Sold (${szStatus.toUpperCase()})` : sizeStr}
                                        >
                                          <span>{sizeStr}</span>
                                          {isDeadFinderActive && (
                                            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${szStatus === 'dead' ? 'bg-rose-500 animate-pulse' : szStatus === 'slow' ? 'bg-amber-500' : 'bg-emerald-500'
                                              }`} />
                                          )}
                                        </span>
                                      );
                                    })}
                                  </div>
                                ) : (
                                  <span className="text-[0.68rem] text-text-muted font-mono">Standard</span>
                                )}

                                {p.thickness && (
                                  <span className="text-[0.62rem] text-text-muted font-mono">
                                    Thickness: {p.thickness}
                                  </span>
                                )}
                              </div>
                            </td>
                          )}

                          {/* Available Stock Units */}
                          <td className="py-3 px-3">
                            <div className="flex flex-col gap-0.5">
                              <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[0.7rem] font-bold border ${stockBadgeClass}`}>
                                <span className={`w-1.5 h-1.5 rounded-full ${stockDotClass}`} />
                                <span>{p.stock.toLocaleString('en-IN')} {unitLabel}</span>
                              </span>
                              {isDeadFinderActive && (
                                salesInfo.status === 'dead' ? (
                                  <span className="text-[0.6rem] font-semibold text-rose-600 dark:text-rose-400 pl-1">
                                    Zero Dispatches
                                  </span>
                                ) : salesInfo.status === 'slow' ? (
                                  <span className="text-[0.6rem] font-medium text-amber-600 dark:text-amber-400 pl-1">
                                    {salesInfo.totalSold} PC Dispatched
                                  </span>
                                ) : (
                                  <span className="text-[0.6rem] font-medium text-emerald-600 dark:text-emerald-400 pl-1">
                                    {salesInfo.totalSold} PC Dispatched
                                  </span>
                                )
                              )}
                            </div>
                          </td>

                          {/* Unit Price */}
                          <td className="py-3 px-3 font-semibold text-text-primary">
                            ₹{p.unitPrice.toLocaleString('en-IN')}
                          </td>

                          {/* Total Value */}
                          <td className="py-3 px-3 font-mono font-medium text-text-secondary">
                            {isDeadFinderActive && salesInfo.status === 'dead' ? (
                              <div className="flex flex-col">
                                <span className="font-mono font-bold text-rose-600 dark:text-rose-400 text-xs">
                                  ₹{(p.stock * p.unitPrice).toLocaleString('en-IN')}
                                </span>
                                <span className="text-[0.58rem] font-bold text-rose-500 uppercase tracking-wider font-sans">
                                  Locked Capital
                                </span>
                              </div>
                            ) : isDeadFinderActive && salesInfo.status === 'slow' ? (
                              <div className="flex flex-col">
                                <span className="font-mono font-bold text-amber-600 dark:text-amber-400 text-xs">
                                  ₹{(p.stock * p.unitPrice).toLocaleString('en-IN')}
                                </span>
                                <span className="text-[0.58rem] font-semibold text-amber-500 uppercase tracking-wider font-sans">
                                  Slow Moving
                                </span>
                              </div>
                            ) : (
                              <span>₹{(p.stock * p.unitPrice).toLocaleString('en-IN')}</span>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="py-3 px-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOuterAddToChallan(p);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600/10 hover:bg-blue-600 text-blue-500 hover:text-white border border-blue-500/20 text-xs font-bold transition-all cursor-pointer shadow-2xs mr-1"
                                title={`Add ${p.name} to Challan`}
                              >
                                <Plus size={13} />
                                <span>Challan</span>
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleOpenEdit(p);
                                }}
                                className="p-1.5 rounded-lg text-text-muted hover:text-blue-500 hover:bg-blue-500/10 cursor-pointer transition-colors"
                                title="Edit Product"
                              >
                                <Edit3 size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setDeletingProductId(p.id);
                                }}
                                className="p-1.5 rounded-lg text-text-muted hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer transition-colors"
                                title="Delete Product"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Mobile Products Cards View */}
            <div className="block md:hidden divide-y divide-glass-border/40">
              {filteredProducts.length === 0 ? (
                <div className="py-8 px-4 text-center text-text-muted text-xs">
                  No products found in {selectedCategory} matching your search.
                </div>
              ) : (
                filteredProducts.map((p) => {
                  const isOut = p.stock === 0;
                  const isLow = p.stock > 0 && p.stock <= p.minStock;
                  const stockBadgeClass = isOut
                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20'
                    : isLow
                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20'
                      : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';
                  const stockDotClass = isOut ? 'bg-rose-500' : isLow ? 'bg-amber-500' : 'bg-emerald-500';

                  const productSizes = (p.sizes && p.sizes.length > 0)
                    ? p.sizes
                    : (p.size ? p.size.split(',').map(s => s.trim()).filter(Boolean) : []);
                  const productColors = p.colors || [];
                  const unitLabel = p.unit || 'Units';
                  const totalValuation = p.stock * p.unitPrice;

                  const salesInfo = productSalesMap.get(p.id) || defaultProductSalesMetric;

                  const mobileDeadCardClass = isDeadFinderActive
                    ? salesInfo.status === 'dead'
                      ? 'bg-rose-500/10 dark:bg-rose-950/30 border-l-4 border-l-rose-500'
                      : salesInfo.status === 'slow'
                        ? 'bg-amber-500/10 dark:bg-amber-950/30 border-l-4 border-l-amber-500'
                        : 'bg-emerald-500/5 dark:bg-emerald-950/20 border-l-4 border-l-emerald-500'
                    : 'bg-glass-bg';

                  return (
                    <div key={p.id || p.code} className={`flex flex-col transition-colors ${mobileDeadCardClass}`}>
                      {/* Mobile Card */}
                      <div
                        onClick={() => handleOpenProductDetail(p)}
                        className="p-3 sm:p-3.5 flex flex-col gap-2 cursor-pointer hover:bg-bg-tertiary/20 select-none"
                      >
                        {/* Top: Name, Code & Actions */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-start gap-2 min-w-0">
                            <div className="mt-0.5 p-1 rounded-md bg-blue-500/10 text-blue-500 shrink-0">
                              <ChevronRight size={14} />
                            </div>
                            <div className="flex flex-col min-w-0">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-semibold text-text-primary text-xs leading-tight">
                                  {p.name}
                                </span>
                                {isDeadFinderActive && (
                                  salesInfo.status === 'dead' ? (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[0.58rem] font-bold bg-rose-500 text-white shadow-xs">
                                      <AlertOctagon size={9} />
                                      <span>Dead (0 Sold)</span>
                                    </span>
                                  ) : salesInfo.status === 'slow' ? (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[0.58rem] font-bold bg-amber-500 text-amber-950 shadow-xs">
                                      <TrendingDown size={9} />
                                      <span>Slow ({salesInfo.totalSold} Sold)</span>
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[0.58rem] font-semibold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                                      <TrendingUp size={9} />
                                      <span>Active</span>
                                    </span>
                                  )
                                )}
                                {p.thickness && (
                                  <span className="px-1.5 py-0.2 rounded text-[0.62rem] font-medium bg-bg-tertiary text-text-muted border border-glass-border">
                                    {p.thickness}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-1.5 text-[0.65rem] text-text-muted font-mono mt-0.5">
                                <span>{p.code}</span>
                                {productSizes.length > 0 && (
                                  <span className="px-1.5 py-0.2 rounded bg-bg-secondary text-text-muted font-medium border border-glass-border/50">
                                    {productSizes.length} {productSizes.length === 1 ? 'Size' : 'Sizes'}
                                  </span>
                                )}
                                {isDeadFinderActive && (
                                  <span className={`font-semibold ${salesInfo.status === 'dead' ? 'text-rose-600 dark:text-rose-400' : 'text-amber-600 dark:text-amber-400'}`}>
                                    • {salesInfo.totalSold} sold
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          {/* Quick Edit & Delete Actions */}
                          <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => handleOuterAddToChallan(p)}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-600/10 hover:bg-blue-600 text-blue-500 hover:text-white border border-blue-500/25 text-[0.68rem] font-bold cursor-pointer transition-all mr-0.5"
                              title={`Add ${p.name} to Challan`}
                            >
                              <Plus size={11} />
                              <span>Challan</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOpenEdit(p)}
                              className="p-1.5 rounded-lg text-text-muted hover:text-blue-500 hover:bg-blue-500/10 cursor-pointer transition-colors"
                              title="Edit Product"
                            >
                              <Edit3 size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingProductId(p.id)}
                              className="p-1.5 rounded-lg text-text-muted hover:text-rose-500 hover:bg-rose-500/10 cursor-pointer transition-colors"
                              title="Delete Product"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        {/* Colors Preview (if category has colors) */}
                        {categoryHasColors && productColors.length > 0 && (
                          <div className="flex items-center gap-1.5 flex-wrap pl-7">
                            {productColors.slice(0, 12).map((colorName, cIdx) => {
                              const colStyle = getColorStyle(colorName);
                              const colInfo = parseColorAndCode(colorName);
                              const shadeCode = colInfo.code || `SH-${String(cIdx + 1).padStart(2, '0')}`;
                              return (
                                <span
                                  key={colorName}
                                  style={{ backgroundColor: colStyle.backgroundColor }}
                                  className={`w-3.5 h-3.5 rounded-full shadow-xs inline-block shrink-0 ${colStyle.className}`}
                                  title={`${colInfo.name} (${shadeCode})`}
                                />
                              );
                            })}
                            {productColors.length > 12 && (
                              <span className="text-[0.65rem] text-text-muted font-mono">
                                +{productColors.length - 12}
                              </span>
                            )}
                          </div>
                        )}

                        {/* Sizes Preview (if category has sizes) */}
                        {categoryHasSizes && productSizes.length > 0 && (
                          <div className="flex items-center gap-1 flex-wrap pl-7">
                            {productSizes.map((sizeStr) => {
                              const szSold = salesInfo.getSizeSold ? salesInfo.getSizeSold(sizeStr) : 0;
                              const szStatus = salesInfo.getSizeStatus ? salesInfo.getSizeStatus(sizeStr) : 'dead';
                              return (
                                <span
                                  key={sizeStr}
                                  className={`px-1.5 py-0.5 rounded-md font-mono text-[0.65rem] font-bold shadow-2xs inline-flex items-center gap-1 border transition-all ${isDeadFinderActive
                                    ? szStatus === 'dead'
                                      ? 'bg-rose-500/20 text-rose-700 dark:text-rose-300 border-rose-500/40'
                                      : szStatus === 'slow'
                                        ? 'bg-amber-500/20 text-amber-700 dark:text-amber-300 border-amber-500/40'
                                        : 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30'
                                    : 'bg-bg-tertiary border-glass-border text-text-primary'
                                    }`}
                                  title={isDeadFinderActive ? `${sizeStr}: ${szSold} Sold (${szStatus.toUpperCase()})` : sizeStr}
                                >
                                  <span>{sizeStr}</span>
                                  {isDeadFinderActive && (
                                    <span className={`w-1 h-1 rounded-full shrink-0 ${szStatus === 'dead' ? 'bg-rose-500' : szStatus === 'slow' ? 'bg-amber-500' : 'bg-emerald-500'
                                      }`} />
                                  )}
                                </span>
                              );
                            })}
                          </div>
                        )}

                        {/* Bottom Row: Stock Badge, Unit Price & Total Value */}
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-glass-border/40 pl-7">
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[0.68rem] font-bold border ${stockBadgeClass}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${stockDotClass}`} />
                            <span>{p.stock.toLocaleString('en-IN')} {unitLabel}</span>
                          </span>

                          <div className="flex items-center gap-3 text-right">
                            <div>
                              <span className="text-[0.6rem] text-text-muted block">Rate</span>
                              <span className="text-xs font-semibold text-text-primary">
                                ₹{p.unitPrice.toLocaleString('en-IN')}
                              </span>
                            </div>
                            <div>
                              <span className="text-[0.6rem] text-text-muted block">
                                {isDeadFinderActive && salesInfo.status === 'dead' ? 'Locked Value' : 'Valuation'}
                              </span>
                              <span className={`text-xs font-mono font-bold ${isDeadFinderActive && salesInfo.status === 'dead'
                                ? 'text-rose-600 dark:text-rose-400'
                                : isDeadFinderActive && salesInfo.status === 'slow'
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-emerald-500 dark:text-emerald-400'
                                }`}>
                                ₹{totalValuation.toLocaleString('en-IN')}
                              </span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* VIEW 3: DEDICATED PRODUCT DETAIL PAGE                          */}
      {/* ============================================================== */}
      {isProductDetailMode && (
        <div className="flex flex-col gap-3">
          {selectedProduct ? (
            <div className="glass-panel p-3 sm:p-4 rounded-xl border border-glass-border">
              {selectedProduct.description && (
                <p className="text-xs text-text-muted mb-3 pb-2.5 border-b border-glass-border/50">
                  {selectedProduct.description}
                </p>
              )}
              {renderBreakdownContent(selectedProduct, true)}
            </div>
          ) : (
            <div className="glass-panel p-8 rounded-xl border border-glass-border flex flex-col items-center justify-center text-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-bg-tertiary text-text-muted flex items-center justify-center">
                <Package size={24} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-text-primary">Product not found</h3>
                <p className="text-xs text-text-muted mt-1">
                  This product may have been removed or moved to another category.
                </p>
              </div>
              <button
                type="button"
                onClick={handleBackToCategory}
                className="btn-primary py-1.5 px-4 rounded-xl text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft size={14} />
                <span>Back to {selectedCategory || 'Products'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* ============================================================== */}
      {/* ADD / EDIT PRODUCT MODAL (With Multiple Sizes & Colors)        */}
      {/* ============================================================== */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/70 backdrop-blur-xs p-2.5 sm:p-4 pt-2.5 sm:pt-4 animate-in fade-in duration-200"
          onClick={() => setIsModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel w-full sm:max-w-lg max-h-[calc(100dvh-1.25rem)] sm:max-h-[90vh] flex flex-col rounded-2xl border border-glass-border shadow-2xl relative overflow-hidden bg-bg-secondary"
          >
            {/* Header (Sticky at top) */}
            <div className="p-3 sm:p-4.5 border-b border-glass-border/40 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-500 flex items-center justify-center shrink-0">
                  <Package size={17} />
                </div>
                <div>
                  <h3 className="font-bold text-sm sm:text-base text-text-primary leading-tight">
                    {editingProduct ? 'Edit Product' : 'Add New Warehouse Product'}
                  </h3>
                  <p className="text-[0.65rem] sm:text-xs text-text-muted mt-0.5">
                    {editingProduct ? 'Update product details & stock' : 'Enter category, name, SKU, unit & low stock alert'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-white/5 transition-colors cursor-pointer shrink-0"
              >
                <X size={17} />
              </button>
            </div>

            {/* Form with Scrollable Body and Sticky Footer */}
            <form onSubmit={handleSubmitForm} className="flex-1 flex flex-col min-h-0">
              <div className="p-3 sm:p-5 overflow-y-auto flex-1 flex flex-col gap-2.5 sm:gap-3 text-xs">
                {formError && (
                  <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-500 font-medium text-xs">
                    {formError}
                  </div>
                )}
                {/* Category Selection */}
                <div className="flex flex-col gap-1">
                  <label className="text-text-muted font-medium text-[0.7rem]">Category *</label>
                  <select
                    value={formCategory}
                    onChange={(e) => {
                      const selected = e.target.value;
                      setFormCategory(selected);
                      if (!editingProduct) {
                        const catCfg = categoryStats.find((c) => c.name.toLowerCase() === selected.toLowerCase());
                        const newUnit = catCfg?.unitType || CATEGORY_THEMES[selected]?.defaultUnit || 'Units';
                        setFormUnit(newUnit);
                      }
                    }}
                    className="glass-input cursor-pointer font-medium py-2 rounded-xl"
                    required
                  >
                    {categoryStats.map((cat) => (
                      <option key={cat.name} value={cat.name}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Product Name */}
                <div className="flex flex-col gap-1">
                  <label className="text-text-muted font-medium text-[0.7rem]">Product Name *</label>
                  <input
                    type="text"
                    autoFocus={!editingProduct}
                    placeholder="e.g. Heavy-Duty WPC Solid Board"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="glass-input font-medium py-2 rounded-xl"
                    required
                  />
                </div>

                {/* SKU Code & Optional Thickness (Only shown during Edit) */}
                <div className={`grid ${editingProduct && formHasThickness ? 'grid-cols-2' : 'grid-cols-1'} gap-2.5`}>
                  <div className="flex flex-col gap-1">
                    <label className="text-text-muted font-medium text-[0.7rem]">Product Code / SKU *</label>
                    <input
                      type="text"
                      placeholder="e.g. PRD-109"
                      value={formCode}
                      onChange={(e) => setFormCode(e.target.value)}
                      className="glass-input font-mono uppercase py-2 rounded-xl"
                      required
                    />
                  </div>

                  {editingProduct && formHasThickness && (
                    <div className="flex flex-col gap-1">
                      <label className="text-text-muted font-medium text-[0.7rem]">Thickness</label>
                      <input
                        type="text"
                        placeholder="e.g. 18mm, 1mm"
                        value={formThickness}
                        onChange={(e) => setFormThickness(e.target.value)}
                        className="glass-input py-2 rounded-xl"
                      />
                    </div>
                  )}
                </div>

                {/* Unit Type & Low Stock Alert for Add Product */}
                {!editingProduct && (
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="flex flex-col gap-1">
                      <label className="text-text-muted font-medium text-[0.7rem]">Unit Type *</label>
                      <select
                        value={formUnit}
                        onChange={(e) => setFormUnit(e.target.value)}
                        className="glass-input cursor-pointer font-medium py-2 rounded-xl"
                        required
                      >
                        <option value="Kg">Kg</option>
                        <option value="Sheets">Sheets</option>
                        <option value="Pcs">Pcs</option>
                        <option value="Boxes">Boxes</option>
                        <option value="Rolls">Rolls</option>
                        <option value="Buckets">Buckets</option>
                        <option value="Tins">Tins</option>
                        <option value="Meters">Meters</option>
                        <option value="Bundles">Bundles</option>
                        <option value="Units">Units</option>
                      </select>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-text-muted font-medium text-[0.7rem] truncate">
                        Low Stock Alert
                      </label>
                      <input
                        type="number"
                        min="0"
                        placeholder={formUnit === 'Kg' ? 'e.g. 50' : 'e.g. 20'}
                        value={formMinStock}
                        onChange={(e) => setFormMinStock(Number(e.target.value))}
                        className="glass-input font-mono py-2 rounded-xl"
                      />
                    </div>
                  </div>
                )}

                {/* Full Variation, Stock & Pricing fields shown ONLY when editing an existing product */}
                {editingProduct && (
                  <>

                    {/* Available Sizes (Multiple sizes supported - only if category has sizes) */}
                    {formHasSizes && (
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between">
                          <label className="text-text-muted font-medium text-[0.7rem]">
                            Available Sizes (Multiple sizes comma-separated) *
                          </label>
                          <span className="text-[0.62rem] text-text-muted">Tap preset to add</span>
                        </div>
                        <input
                          type="text"
                          placeholder={formUnit === 'Kg' ? "e.g. 1 inch, 2 inch, 2.5 inch or 1kg, 5kg" : "e.g. 8ft x 4ft, 7ft x 4ft, 8ft x 3ft"}
                          value={formSizes}
                          onChange={(e) => setFormSizes(e.target.value)}
                          className="glass-input font-mono py-2 rounded-xl"
                          required={formHasSizes}
                        />
                        {/* Quick Preset Size Chips - Horizontally scrollable */}
                        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
                          {quickSizePresets.map((preset) => (
                            <button
                              key={preset}
                              type="button"
                              onClick={() => addSizePreset(preset)}
                              className="px-2 py-0.5 rounded-lg bg-bg-tertiary border border-glass-border hover:border-blue-500 text-[0.65rem] text-text-secondary cursor-pointer shrink-0 transition-colors whitespace-nowrap"
                            >
                              + {preset}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Colors & Shade Codes Section */}
                    {formHasColors && (
                      <div className="flex flex-col gap-2 p-3 rounded-2xl bg-bg-tertiary/40 border border-glass-border/60">
                        <div className="flex items-center justify-between">
                          <label className="text-text-muted font-medium text-[0.72rem] flex items-center gap-1.5">
                            <Palette size={13} className="text-blue-400" />
                            <span>Available Colors & Shade Codes</span>
                          </label>
                          <button
                            type="button"
                            onClick={() => setShowManualColorEdit(!showManualColorEdit)}
                            className="text-[0.62rem] text-blue-400 hover:text-blue-300 transition-colors underline cursor-pointer"
                          >
                            {showManualColorEdit ? 'Switch to Builder' : 'Manual Text Edit'}
                          </button>
                        </div>

                        {!showManualColorEdit ? (
                          <>
                            {/* Dual Input Row: Color Name + Color Code + Add Button */}
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                placeholder="Color Name (e.g. Bright Silver)"
                                value={newColorName}
                                onChange={(e) => setNewColorName(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleAddColorWithCode();
                                  }
                                }}
                                className="glass-input py-2 px-3 text-xs rounded-xl flex-1 font-medium"
                              />
                              <input
                                type="text"
                                placeholder="Code (e.g. 101)"
                                value={newColorCode}
                                onChange={(e) => setNewColorCode(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter') {
                                    e.preventDefault();
                                    handleAddColorWithCode();
                                  }
                                }}
                                className="glass-input font-mono font-bold py-2 px-3 text-xs rounded-xl w-28 sm:w-32"
                              />
                              <button
                                type="button"
                                onClick={handleAddColorWithCode}
                                disabled={!newColorName.trim()}
                                className="glass-button primary py-2 px-3.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs flex items-center gap-1 cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed shadow-xs"
                              >
                                <Plus size={14} />
                                <span>Add</span>
                              </button>
                            </div>

                            {/* Quick Color Presets */}
                            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-0.5">
                              <span className="text-[0.62rem] text-text-muted shrink-0">Presets:</span>
                              {COMMON_COLOR_PRESETS.map((preset) => {
                                const cStyle = getColorStyle(preset);
                                return (
                                  <button
                                    key={preset}
                                    type="button"
                                    onClick={() => addColorPreset(preset)}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-bg-secondary border border-glass-border hover:border-blue-500 text-[0.65rem] text-text-secondary cursor-pointer shrink-0 transition-colors whitespace-nowrap"
                                    title="Click to fill color name"
                                  >
                                    <span style={{ backgroundColor: cStyle.backgroundColor }} className={`w-2 h-2 rounded-full ${cStyle.className}`} />
                                    <span>{preset}</span>
                                  </button>
                                );
                              })}
                            </div>

                            {/* Added Colors Tags / Chips */}
                            {parsedFormColorsList.length > 0 ? (
                              <div className="flex items-center gap-1.5 flex-wrap pt-1.5 border-t border-glass-border/30">
                                {parsedFormColorsList.map((colStr, idx) => {
                                  const info = parseColorAndCode(colStr);
                                  const cStyle = getColorStyle(info.name);
                                  return (
                                    <div
                                      key={idx}
                                      className="inline-flex items-center gap-1.5 py-1 px-2.5 rounded-xl bg-bg-secondary border border-glass-border text-xs shadow-xs"
                                    >
                                      <span
                                        style={{ backgroundColor: cStyle.backgroundColor }}
                                        className={`w-3.5 h-3.5 rounded-full shadow-2xs shrink-0 ${cStyle.className}`}
                                      />
                                      <span className="font-semibold text-text-primary text-[0.72rem]">
                                        {info.name}
                                      </span>
                                      {info.code && (
                                        <span className="font-mono text-[0.62rem] px-1.5 py-0.2 rounded bg-blue-500/15 text-blue-400 border border-blue-500/25 font-bold">
                                          {info.code}
                                        </span>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => handleRemoveColor(colStr)}
                                        className="text-text-muted hover:text-rose-400 p-0.5 rounded cursor-pointer transition-colors ml-0.5"
                                        title="Remove this color"
                                      >
                                        <X size={12} />
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                            ) : (
                              <div className="text-[0.65rem] text-text-muted italic py-0.5">
                                No color shades added yet. Enter color name and shade code above, then click Add.
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="flex flex-col gap-1">
                            <textarea
                              rows={2}
                              value={formColors}
                              onChange={(e) => setFormColors(e.target.value)}
                              placeholder="e.g. Bright Silver (101), Snow White (102), Jet Black (103)"
                              className="glass-input font-mono text-xs py-2 rounded-xl"
                            />
                            <span className="text-[0.6rem] text-text-muted">
                              Format: ColorName (Code), ColorName (Code)...
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Stock Quantity & Unit Type (Side by Side) */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="flex flex-col gap-1">
                        <label className="text-text-muted font-medium text-[0.7rem] truncate">
                          {formUnit === 'Kg' ? 'Total Weight (Kg) *' : `Stock (${formUnit}) *`}
                        </label>
                        <input
                          type="number"
                          min="0"
                          placeholder={formUnit === 'Kg' ? 'e.g. 500' : 'e.g. 100'}
                          value={formStock}
                          onChange={(e) => setFormStock(Number(e.target.value))}
                          className="glass-input font-mono font-bold py-2 rounded-xl"
                          required
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-text-muted font-medium text-[0.7rem]">Unit Type *</label>
                        <select
                          value={formUnit}
                          onChange={(e) => {
                            const u = e.target.value;
                            setFormUnit(u);
                            if (u === 'Kg') setFormThickness('');
                          }}
                          className="glass-input cursor-pointer font-medium py-2 rounded-xl"
                        >
                          <option value="Kg">Kg</option>
                          <option value="Sheets">Sheets</option>
                          <option value="Pcs">Pcs</option>
                          <option value="Boxes">Boxes</option>
                          <option value="Rolls">Rolls</option>
                          <option value="Buckets">Buckets</option>
                          <option value="Tins">Tins</option>
                          <option value="Meters">Meters</option>
                          <option value="Bundles">Bundles</option>
                          <option value="Units">Units</option>
                        </select>
                      </div>
                    </div>

                    {/* Unit Price & Min Stock Alert (Side by Side) */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="flex flex-col gap-1">
                        <label className="text-text-muted font-medium text-[0.7rem] truncate">
                          Price per {formUnit} (₹) *
                        </label>
                        <input
                          type="number"
                          min="0"
                          placeholder={formUnit === 'Kg' ? 'e.g. 95' : 'e.g. 1850'}
                          value={formUnitPrice}
                          onChange={(e) => setFormUnitPrice(Number(e.target.value))}
                          className="glass-input font-mono font-bold py-2 rounded-xl"
                          required
                        />
                      </div>

                      <div className="flex flex-col gap-1">
                        <label className="text-text-muted font-medium text-[0.7rem] truncate">
                          Low Stock Alert
                        </label>
                        <input
                          type="number"
                          min="0"
                          placeholder={formUnit === 'Kg' ? 'e.g. 50' : 'e.g. 20'}
                          value={formMinStock}
                          onChange={(e) => setFormMinStock(Number(e.target.value))}
                          className="glass-input font-mono py-2 rounded-xl"
                        />
                      </div>
                    </div>

                    {/* Description / Notes */}
                    <div className="flex flex-col gap-1">
                      <label className="text-text-muted font-medium text-[0.7rem]">Specifications / Notes</label>
                      <textarea
                        rows={2}
                        placeholder="Optional item details..."
                        value={formDescription}
                        onChange={(e) => setFormDescription(e.target.value)}
                        className="glass-input resize-none py-2 rounded-xl"
                      />
                    </div>
                  </>
                )}
              </div>

              {/* Sticky Footer Action Buttons */}
              <div className="p-3 sm:p-4 bg-bg-primary/95 sm:bg-bg-secondary/90 backdrop-blur-md border-t border-glass-border flex items-center justify-end gap-2.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="glass-button py-2.5 px-4 rounded-xl text-text-muted hover:text-text-primary cursor-pointer font-medium text-xs sm:text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="glass-button primary py-2.5 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer shadow-md text-xs sm:text-sm flex items-center gap-1.5"
                >
                  <Package size={15} />
                  <span>{editingProduct ? 'Save Changes' : 'Create Product'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* DELETE CONFIRMATION MODAL                                      */}
      {/* ============================================================== */}
      {deletingProductId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-[fadeIn_0.15s_ease-out]">
          <div className="glass-panel w-full max-w-sm p-5 flex flex-col gap-3 border border-glass-border shadow-xl">
            <h4 className="font-bold text-sm text-text-primary flex items-center gap-2">
              <AlertTriangle size={16} className="text-rose-500" />
              Delete Product?
            </h4>
            <p className="text-xs text-text-muted">
              Are you sure you want to remove this product from your warehouse inventory? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDeletingProductId(null)}
                className="glass-button py-1.5 px-3 rounded-lg text-text-muted hover:text-text-primary text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDeleteConfirm(deletingProductId)}
                className="glass-button py-1.5 px-3 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs cursor-pointer shadow-xs"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* ADD CATEGORY MODAL                                             */}
      {/* ============================================================== */}
      {isAddCategoryModalOpen && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3 z-50 animate-in fade-in duration-200"
          onClick={() => !isSubmittingCat && setIsAddCategoryModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel w-full max-w-md p-5 rounded-2xl flex flex-col gap-4 shadow-2xl border border-glass-border bg-bg-secondary"
          >
            <div className="flex items-center justify-between pb-3 border-b border-glass-border">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center">
                  <FolderPlus size={18} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-text-primary">
                    {editingCategory ? `Edit Category (${editingCategory.name})` : 'Add New Category'}
                  </h3>
                  <p className="text-[0.68rem] text-text-muted">
                    {editingCategory ? 'Update category properties and product settings' : 'Add a new product category to your warehouse'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddCategoryModalOpen(false)}
                disabled={isSubmittingCat}
                className="text-text-muted hover:text-text-primary p-1.5 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {catError && (
              <div className="p-2.5 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-xs flex items-center gap-2">
                <AlertTriangle size={14} className="shrink-0" />
                <span>{catError}</span>
              </div>
            )}

            <form onSubmit={handleCreateCategory} className="flex flex-col gap-3 text-xs">
              <div className="flex flex-col gap-1">
                <label className="text-text-muted font-medium">Category Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Plywood, Edge Banding, Glass, Tools, Timber..."
                  value={newCatName}
                  onChange={(e) => {
                    setNewCatName(e.target.value);
                    if (catError) setCatError('');
                  }}
                  className="glass-input font-medium"
                  required
                  autoFocus
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1">
                  <label className="text-text-muted font-medium">Default Unit *</label>
                  <select
                    value={newCatUnit}
                    onChange={(e) => setNewCatUnit(e.target.value)}
                    className="glass-input cursor-pointer font-medium"
                  >
                    <option value="Sheets">Sheets</option>
                    <option value="Pcs">Pcs (Pieces)</option>
                    <option value="Boxes">Boxes</option>
                    <option value="Rolls">Rolls</option>
                    <option value="Buckets">Buckets</option>
                    <option value="Kg">Kg</option>
                    <option value="Meters">Meters</option>
                    <option value="Bundles">Bundles</option>
                    <option value="Tins">Tins</option>
                    <option value="Units">Units</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-text-muted font-medium">Card Color Theme</label>
                  <select
                    value={newCatColor}
                    onChange={(e) => setNewCatColor(e.target.value)}
                    className="glass-input cursor-pointer font-medium"
                  >
                    <option value="purple">Purple Theme</option>
                    <option value="blue">Blue Theme</option>
                    <option value="amber">Amber / Orange Theme</option>
                    <option value="emerald">Emerald / Green Theme</option>
                    <option value="rose">Rose / Red Theme</option>
                    <option value="cyan">Cyan / Sky Theme</option>
                    <option value="indigo">Indigo Theme</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <label className="text-text-muted font-medium">Description (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Commercial, Marine & BWP Plywood sheets"
                  value={newCatDescription}
                  onChange={(e) => setNewCatDescription(e.target.value)}
                  className="glass-input font-medium"
                />
              </div>

              {/* Product Variations Toggles (Colors & Sizes) */}
              <div className="flex flex-col gap-2 pt-2 border-t border-glass-border">
                <div className="flex items-center justify-between">
                  <span className="text-text-muted font-semibold text-[0.7rem] uppercase tracking-wider">
                    Variations Required? (Color & Size)
                  </span>
                  <span className="text-[0.62rem] text-text-muted">Uncheck if not needed</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {/* Has Colors Option Card */}
                  <div
                    onClick={() => setNewCatHasColors(!newCatHasColors)}
                    className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all select-none ${newCatHasColors
                      ? 'bg-purple-500/10 border-purple-500/40 text-text-primary'
                      : 'bg-bg-tertiary/40 border-glass-border text-text-muted hover:border-glass-border-hover'
                      }`}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${newCatHasColors ? 'bg-purple-500/20 text-purple-400' : 'bg-bg-secondary text-text-muted'
                        }`}>
                        <Palette size={14} />
                      </div>
                      <div className="flex flex-col">
                        <span className="font-semibold text-xs text-text-primary">Colors / Shades</span>
                        <span className="text-[0.62rem] text-text-muted">
                          {newCatHasColors ? 'Multiple colors tracked' : 'No colors (Single tone)'}
                        </span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={newCatHasColors}
                      onChange={(e) => setNewCatHasColors(e.target.checked)}
                      onClick={(e) => e.stopPropagation()}
                      className="w-4 h-4 accent-purple-600 rounded cursor-pointer"
                    />
                  </div>

                  {/* Has Sizes Option Card */}
                  <div
                    onClick={() => setNewCatHasSizes(!newCatHasSizes)}
                    className={`p-2.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all select-none ${newCatHasSizes
                      ? 'bg-blue-500/10 border-blue-500/40 text-text-primary'
                      : 'bg-bg-tertiary/40 border-glass-border text-text-muted hover:border-glass-border-hover'
                      }`}
                  >
                    <div className="flex items-center gap-2">
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${newCatHasSizes ? 'bg-blue-500/20 text-blue-400' : 'bg-bg-secondary text-text-muted'
                        }`}>
                        <Maximize2 size={14} />
                      </div>
                      <div className="flex flex-col">
                        <span className="font-semibold text-xs text-text-primary">Multiple Sizes</span>
                        <span className="text-[0.62rem] text-text-muted">
                          {newCatHasSizes ? 'Multiple sizes tracked' : 'Standard / No sizes'}
                        </span>
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={newCatHasSizes}
                      onChange={(e) => setNewCatHasSizes(e.target.checked)}
                      onClick={(e) => e.stopPropagation()}
                      className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-glass-border">
                <button
                  type="button"
                  onClick={() => setIsAddCategoryModalOpen(false)}
                  disabled={isSubmittingCat}
                  className="glass-button text-xs py-1.5 px-3 rounded-lg text-text-secondary hover:text-text-primary cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingCat || !newCatName.trim()}
                  className="glass-button primary text-xs py-1.5 px-4 rounded-lg font-semibold bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  {isSubmittingCat ? (
                    <>
                      <div className="w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      <FolderPlus size={14} />
                      <span>{editingCategory ? 'Update Category' : 'Create Category'}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CATEGORY CONFIRMATION MODAL */}
      {deletingCategory && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => !isDeletingCat && setDeletingCategory(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-sm rounded-2xl bg-bg-secondary border border-glass-border p-5 shadow-2xl space-y-4"
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 text-rose-500 flex items-center justify-center shrink-0">
                <Trash2 size={20} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-text-primary">Delete Category?</h3>
                <p className="text-xs text-text-muted">Category: <strong className="text-text-primary">{deletingCategory.name}</strong></p>
              </div>
            </div>

            <p className="text-xs text-text-muted leading-relaxed">
              Are you sure you want to delete category <strong className="text-rose-400">&quot;{deletingCategory.name}&quot;</strong>?
              {deletingCategory.count > 0 && (
                <span className="block mt-1.5 p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[11px]">
                  ⚠️ This category currently contains <strong>{deletingCategory.count} {deletingCategory.count === 1 ? 'product' : 'products'}</strong>.
                </span>
              )}
            </p>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-glass-border">
              <button
                type="button"
                onClick={() => setDeletingCategory(null)}
                disabled={isDeletingCat}
                className="px-3.5 py-1.5 rounded-lg text-xs font-semibold text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteCategoryConfirm}
                disabled={isDeletingCat}
                className="px-4 py-1.5 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-500 text-white cursor-pointer shadow-xs disabled:opacity-50 flex items-center gap-1.5"
              >
                {isDeletingCat ? 'Deleting...' : 'Yes, Delete Category'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* QUICK VARIATION PICKER MODAL (When clicking + Challan on an item with colors/sizes) */}
      {quickPickerProduct && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-150"
          onClick={() => setQuickPickerProduct(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md bg-bg-secondary border border-glass-border rounded-2xl p-5 shadow-2xl flex flex-col gap-4 text-left"
          >
            {/* Modal Header */}
            <div className="flex items-start justify-between pb-3 border-b border-glass-border">
              <div>
                <span className="text-[0.65rem] font-bold text-blue-500 uppercase tracking-wider">
                  Add to Challan
                </span>
                <h3 className="font-bold text-sm sm:text-base text-text-primary mt-0.5">
                  {quickPickerProduct.name}
                </h3>
                <p className="text-[0.68rem] text-text-muted font-mono mt-0.5">
                  SKU: {quickPickerProduct.code} • Rate: ₹{quickPickerProduct.unitPrice.toLocaleString('en-IN')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setQuickPickerProduct(null)}
                className="p-1 rounded-lg text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {/* Variation Selection Form */}
            <div className="flex flex-col gap-3.5">
              {/* Color / Shade Selection (if product has colors) */}
              {quickPickerProduct.colors && quickPickerProduct.colors.length > 0 && (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                      <Palette size={13} className="text-blue-500" />
                      <span>Select Color / Shade *</span>
                    </label>
                    <span className="text-[0.65rem] text-text-muted">
                      {quickPickerProduct.colors.length} Available
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                    {quickPickerProduct.colors.map((colorName, cIdx) => {
                      const colStyle = getColorStyle(colorName);
                      const colInfo = parseColorAndCode(colorName);
                      const shadeCode = colInfo.code || `SH-${String(cIdx + 1).padStart(2, '0')}`;
                      const isSelected = quickPickerSelectedColor === colorName;

                      return (
                        <button
                          key={colorName}
                          type="button"
                          onClick={() => setQuickPickerSelectedColor(colorName)}
                          className={`flex items-center gap-2 p-2 rounded-xl border text-left cursor-pointer transition-all ${isSelected
                            ? 'bg-blue-600/15 border-blue-500 text-text-primary shadow-xs'
                            : 'bg-bg-tertiary/60 border-glass-border text-text-muted hover:text-text-primary hover:border-glass-border-hover'
                            }`}
                        >
                          <span
                            style={{ backgroundColor: colStyle.backgroundColor }}
                            className={`w-4 h-4 rounded-full shadow-xs shrink-0 ${colStyle.className}`}
                          />
                          <div className="flex flex-col min-w-0">
                            <span className="text-xs font-semibold truncate leading-tight">
                              {colInfo.name}
                            </span>
                            <span className="text-[0.62rem] font-mono font-bold text-blue-500 dark:text-blue-400 mt-0.5">
                              {shadeCode}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Size Selection */}
              {(() => {
                const availableSizes = (quickPickerProduct.sizes && quickPickerProduct.sizes.length > 0)
                  ? quickPickerProduct.sizes
                  : (quickPickerProduct.size ? quickPickerProduct.size.split(',').map(s => s.trim()).filter(Boolean) : ['8x4']);

                return (
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold text-text-secondary flex items-center gap-1.5">
                      <Maximize2 size={13} className="text-blue-500" />
                      <span>Select Size *</span>
                    </label>
                    <div className="flex items-center gap-2 flex-wrap">
                      {availableSizes.map((sz) => (
                        <button
                          key={sz}
                          type="button"
                          onClick={() => setQuickPickerSelectedSize(sz)}
                          className={`py-1.5 px-3 rounded-xl font-mono text-xs font-bold border cursor-pointer transition-all ${quickPickerSelectedSize === sz
                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                            : 'bg-bg-tertiary border-glass-border text-text-muted hover:text-text-primary'
                            }`}
                        >
                          {sz}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })()}

              {/* Quantity (PC) Stepper */}
              <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-bg-tertiary border border-glass-border">
                <span className="text-xs font-semibold text-text-primary">
                  Quantity (Pieces):
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setQuickPickerQty(prev => Math.max(1, prev - 1))}
                    className="w-8 h-8 rounded-lg bg-bg-secondary hover:bg-white/10 text-text-primary flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Minus size={13} />
                  </button>
                  <span className="font-mono font-extrabold text-sm text-emerald-500 w-8 text-center">
                    {quickPickerQty}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuickPickerQty(prev => prev + 1)}
                    className="w-8 h-8 rounded-lg bg-bg-secondary hover:bg-white/10 text-text-primary flex items-center justify-center cursor-pointer transition-colors"
                  >
                    <Plus size={13} />
                  </button>
                </div>
              </div>
            </div>

            {/* Submit Actions */}
            <div className="flex items-center justify-end gap-2 pt-2 border-t border-glass-border">
              <button
                type="button"
                onClick={() => setQuickPickerProduct(null)}
                className="px-3 py-2 rounded-xl text-xs font-semibold text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmQuickPicker}
                className="btn-primary py-2 px-5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md bg-blue-600 hover:bg-blue-500 text-white"
              >
                <Plus size={14} />
                <span>Add to Challan ({quickPickerQty} PC)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* QUICK ADD SIZE MODAL (Manual Size Entry on Product Page)       */}
      {/* ============================================================== */}
      {isQuickAddSizeOpen && selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200"
          onClick={() => setIsQuickAddSizeOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel w-full max-w-md rounded-2xl border border-glass-border shadow-2xl overflow-hidden bg-bg-secondary"
          >
            <div className="p-4 border-b border-glass-border/40 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-purple-500/15 text-purple-400 flex items-center justify-center shrink-0">
                  <Maximize2 size={16} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-text-primary leading-tight">
                    Manage Sizes — {selectedProduct.name}
                  </h3>
                  <p className="text-[0.68rem] text-text-muted mt-0.5">
                    Add multiple sizes at once{isSuperAdmin ? ' or remove existing sizes' : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsQuickAddSizeOpen(false)}
                className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmitQuickAddSize} className="p-4 flex flex-col gap-3 text-xs">
              {quickSizeError && (
                <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-500 font-medium text-xs">
                  {quickSizeError}
                </div>
              )}

              {/* Existing Sizes on Product (Super Admin only can remove) */}
              {(() => {
                const existingSizes = getExistingSizesSet(selectedProduct).list;
                const sizeTotals = getSizeBreakdown(selectedProduct);
                if (existingSizes.length === 0) return null;

                return (
                  <div className="flex flex-col gap-2 p-2.5 rounded-xl bg-bg-tertiary/50 border border-glass-border">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[0.68rem] font-semibold text-text-secondary">
                        Current Sizes ({existingSizes.length})
                      </span>
                      {!isSuperAdmin && (
                        <span className="inline-flex items-center gap-1 text-[0.62rem] text-text-muted">
                          <Lock size={10} />
                          <span>Only Super Admin can remove</span>
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {existingSizes.map((sz) => {
                        const szStock = Number(sizeTotals[sz]) || 0;
                        const isRemoving = removingSizeName === sz;
                        return (
                          <span
                            key={sz}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-bg-secondary border font-mono font-bold text-xs ${confirmRemoveSize === sz
                              ? 'border-rose-500 text-rose-500 bg-rose-500/10'
                              : 'border-glass-border text-text-primary'
                              }`}
                          >
                            <span>{sz}</span>
                            {szStock > 0 && (
                              <span className="text-[0.6rem] font-normal text-text-muted">
                                ({szStock})
                              </span>
                            )}
                            {isSuperAdmin && (
                              <button
                                type="button"
                                disabled={Boolean(removingSizeName)}
                                onClick={() => {
                                  if (szStock > 0 && confirmRemoveSize !== sz) {
                                    setConfirmRemoveSize(sz);
                                  } else {
                                    handleRemoveExistingSize(sz);
                                  }
                                }}
                                className="text-text-muted hover:text-rose-500 cursor-pointer disabled:opacity-40 ml-0.5"
                                title={`Remove size ${sz}`}
                              >
                                {isRemoving ? (
                                  <span className="text-[10px]">...</span>
                                ) : (
                                  <X size={12} />
                                )}
                              </button>
                            )}
                          </span>
                        );
                      })}
                    </div>

                    {isSuperAdmin && confirmRemoveSize && (
                      <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[0.68rem]">
                        <span className="text-rose-600 dark:text-rose-400 font-medium">
                          Size <strong className="font-mono">{confirmRemoveSize}</strong> has{' '}
                          <strong>{Number(sizeTotals[confirmRemoveSize]) || 0}</strong> stock. Remove it?
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveSize(null)}
                            className="px-2 py-0.5 rounded bg-bg-secondary border border-glass-border text-text-muted hover:text-text-primary cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(removingSizeName)}
                            onClick={() => handleRemoveExistingSize(confirmRemoveSize)}
                            className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer disabled:opacity-50"
                          >
                            {removingSizeName === confirmRemoveSize ? 'Removing...' : 'Remove'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              <div className="flex flex-col gap-1.5">
                <label className="text-text-muted font-medium text-[0.7rem]">
                  Size Name(s) / Dimensions * <span className="text-text-muted/70 font-normal">(use comma for multiple)</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    autoFocus
                    placeholder="e.g. 6X4, 7X4, 8X3"
                    value={quickNewSizeName}
                    onChange={(e) => {
                      setQuickNewSizeName(e.target.value);
                      if (quickSizeError) setQuickSizeError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && quickNewSizeName.trim()) {
                        e.preventDefault();
                        handleQueueQuickSizes(quickNewSizeName);
                      }
                    }}
                    className="glass-input font-mono font-bold py-2 px-3 rounded-xl uppercase flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => handleQueueQuickSizes(quickNewSizeName)}
                    disabled={!quickNewSizeName.trim()}
                    className="px-3 py-2 rounded-xl bg-purple-600/15 hover:bg-purple-600 text-purple-400 hover:text-white border border-purple-500/30 font-semibold text-xs flex items-center gap-1 cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    title="Add size(s) to list below"
                  >
                    <Plus size={14} />
                    <span>Add</span>
                  </button>
                </div>

                {/* Preset Size Chips (Click to toggle in batch list) */}
                <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                  {['6X4', '7X4', '8X3', '8X4', '10X4', '12X4'].map((preset) => {
                    const alreadyOnProduct = getExistingSizesSet(selectedProduct).lowerSet.has(preset.toLowerCase());
                    const isQueued = quickNewSizes.some(s => s.toLowerCase() === preset.toLowerCase());
                    return (
                      <button
                        key={preset}
                        type="button"
                        disabled={alreadyOnProduct}
                        onClick={() => {
                          if (isQueued) {
                            setQuickNewSizes(prev => prev.filter(s => s.toLowerCase() !== preset.toLowerCase()));
                          } else {
                            handleQueueQuickSizes(preset);
                          }
                        }}
                        className={`px-2 py-0.5 rounded-lg border text-[0.65rem] font-mono transition-colors ${alreadyOnProduct
                          ? 'bg-bg-tertiary/40 border-glass-border/40 text-text-muted/40 cursor-not-allowed line-through'
                          : isQueued
                            ? 'bg-purple-600 text-white border-purple-500 cursor-pointer font-bold'
                            : 'bg-bg-tertiary border-glass-border hover:border-purple-500/60 text-text-secondary cursor-pointer'
                          }`}
                        title={alreadyOnProduct ? 'Already added on product' : isQueued ? 'Click to remove' : `Add ${preset}`}
                      >
                        {isQueued ? `✓ ${preset}` : `+ ${preset}`}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Queued Batch Sizes Chips (No Opening Stock here) */}
              {quickNewSizes.length > 0 && (
                <div className="flex flex-col gap-1.5 p-2.5 rounded-xl bg-bg-tertiary/60 border border-glass-border">
                  <span className="text-[0.68rem] text-text-muted font-semibold px-0.5">
                    Sizes to Add ({quickNewSizes.length})
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {quickNewSizes.map((sz, idx) => (
                      <span
                        key={`${sz}-${idx}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-bg-secondary border border-purple-500/40 font-mono font-bold text-xs text-purple-400"
                      >
                        <span>{sz}</span>
                        <button
                          type="button"
                          onClick={() => setQuickNewSizes(prev => prev.filter((_, i) => i !== idx))}
                          className="text-text-muted hover:text-rose-500 cursor-pointer"
                          title="Remove size"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {(() => {
                const inlineCount = quickNewSizeName.split(',').map(s => s.trim()).filter(Boolean).length;
                const totalToSave = quickNewSizes.length + inlineCount;
                return (
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-glass-border/40">
                    <button
                      type="button"
                      onClick={() => setIsQuickAddSizeOpen(false)}
                      className="px-3 py-2 rounded-xl text-xs font-semibold text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingQuickSize || totalToSave === 0}
                      className="btn-primary py-2 px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
                    >
                      <Plus size={14} />
                      <span>
                        {isSavingQuickSize
                          ? 'Saving...'
                          : totalToSave > 1
                            ? `Save ${totalToSave} Sizes`
                            : 'Save Size'}
                      </span>
                    </button>
                  </div>
                );
              })()}
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* QUICK ADD THICKNESS MODAL (On Product Page)                    */}
      {/* ============================================================== */}
      {isQuickAddThicknessOpen && selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200"
          onClick={() => setIsQuickAddThicknessOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel w-full max-w-md rounded-2xl border border-glass-border shadow-2xl overflow-hidden bg-bg-secondary"
          >
            <div className="p-4 border-b border-glass-border/40 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center shrink-0">
                  <Layers size={16} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-text-primary leading-tight">
                    Manage Thickness — {selectedProduct.name}
                  </h3>
                  <p className="text-[0.68rem] text-text-muted mt-0.5">
                    Add thickness values (e.g. 5mm, 6mm, 18mm){isSuperAdmin ? ' or remove existing' : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsQuickAddThicknessOpen(false)}
                className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmitQuickAddThickness} className="p-4 flex flex-col gap-3 text-xs">
              {quickThicknessError && (
                <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-500 font-medium text-xs">
                  {quickThicknessError}
                </div>
              )}

              {/* Existing Thicknesses (Super Admin only can remove) */}
              {(() => {
                const existingList = getExistingThicknessesList(selectedProduct);
                if (existingList.length === 0) return null;

                return (
                  <div className="flex flex-col gap-2 p-2.5 rounded-xl bg-bg-tertiary/50 border border-glass-border">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[0.68rem] font-semibold text-text-secondary">
                        Current Thickness ({existingList.length})
                      </span>
                      {!isSuperAdmin && (
                        <span className="inline-flex items-center gap-1 text-[0.62rem] text-text-muted">
                          <Lock size={10} />
                          <span>Only Super Admin can remove</span>
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {existingList.map((th) => {
                        const isRemoving = removingThicknessName === th;
                        return (
                          <span
                            key={th}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-bg-secondary border border-glass-border font-mono font-bold text-xs text-text-primary"
                          >
                            <span>{th}</span>
                            {isSuperAdmin && (
                              <button
                                type="button"
                                disabled={Boolean(removingThicknessName)}
                                onClick={() => handleRemoveExistingThickness(th)}
                                className="text-text-muted hover:text-rose-500 cursor-pointer disabled:opacity-40 ml-0.5"
                                title={`Remove thickness ${th}`}
                              >
                                {isRemoving ? <span className="text-[10px]">...</span> : <X size={12} />}
                              </button>
                            )}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}

              <div className="flex flex-col gap-1.5">
                <label className="text-text-muted font-medium text-[0.7rem]">
                  Thickness * <span className="text-text-muted/70 font-normal">(use comma for multiple)</span>
                </label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    autoFocus
                    placeholder="e.g. 5mm, 6mm, 18mm"
                    value={quickNewThicknessInput}
                    onChange={(e) => {
                      setQuickNewThicknessInput(e.target.value);
                      if (quickThicknessError) setQuickThicknessError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && quickNewThicknessInput.trim()) {
                        e.preventDefault();
                        handleQueueQuickThickness(quickNewThicknessInput);
                      }
                    }}
                    className="glass-input font-mono font-bold py-2 px-3 rounded-xl flex-1"
                  />
                  <button
                    type="button"
                    onClick={() => handleQueueQuickThickness(quickNewThicknessInput)}
                    disabled={!quickNewThicknessInput.trim()}
                    className="px-3 py-2 rounded-xl bg-amber-600/15 hover:bg-amber-600 text-amber-400 hover:text-white border border-amber-500/30 font-semibold text-xs flex items-center gap-1 cursor-pointer shrink-0 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    title="Add thickness to list below"
                  >
                    <Plus size={14} />
                    <span>Add</span>
                  </button>
                </div>

                {/* Preset Thickness Chips */}
                <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                  {['0.8mm', '1mm', '3mm', '5mm', '6mm', '8mm', '12mm', '18mm'].map((preset) => {
                    const alreadyOnProduct = getExistingThicknessesList(selectedProduct).some(
                      t => t.toLowerCase() === preset.toLowerCase()
                    );
                    const isQueued = quickNewThicknesses.some(t => t.toLowerCase() === preset.toLowerCase());
                    return (
                      <button
                        key={preset}
                        type="button"
                        disabled={alreadyOnProduct}
                        onClick={() => {
                          if (isQueued) {
                            setQuickNewThicknesses(prev => prev.filter(t => t.toLowerCase() !== preset.toLowerCase()));
                          } else {
                            handleQueueQuickThickness(preset);
                          }
                        }}
                        className={`px-2 py-0.5 rounded-lg border text-[0.65rem] font-mono transition-colors ${
                          alreadyOnProduct
                            ? 'bg-bg-tertiary/40 border-glass-border/40 text-text-muted/40 cursor-not-allowed line-through'
                            : isQueued
                              ? 'bg-amber-600 text-white border-amber-500 cursor-pointer font-bold'
                              : 'bg-bg-tertiary border-glass-border hover:border-amber-500/60 text-text-secondary cursor-pointer'
                        }`}
                        title={alreadyOnProduct ? 'Already added on product' : isQueued ? 'Click to remove' : `Add ${preset}`}
                      >
                        {isQueued ? `✓ ${preset}` : `+ ${preset}`}
                      </button>
                    );
                  })}
                </div>
              </div>

              {quickNewThicknesses.length > 0 && (
                <div className="flex flex-col gap-1.5 p-2.5 rounded-xl bg-bg-tertiary/60 border border-glass-border">
                  <span className="text-[0.68rem] text-text-muted font-semibold px-0.5">
                    Thicknesses to Save ({quickNewThicknesses.length})
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {quickNewThicknesses.map((th, idx) => (
                      <span
                        key={`${th}-${idx}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-bg-secondary border border-amber-500/40 font-mono font-bold text-xs text-amber-400"
                      >
                        <span>{th}</span>
                        <button
                          type="button"
                          onClick={() => setQuickNewThicknesses(prev => prev.filter((_, i) => i !== idx))}
                          className="text-text-muted hover:text-rose-500 cursor-pointer"
                          title="Remove from list"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {(() => {
                const inlineCount = quickNewThicknessInput.split(',').map(t => t.trim()).filter(Boolean).length;
                const totalToSave = quickNewThicknesses.length + inlineCount;
                return (
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-glass-border/40">
                    <button
                      type="button"
                      onClick={() => setIsQuickAddThicknessOpen(false)}
                      className="px-3 py-2 rounded-xl text-xs font-semibold text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingQuickThickness || totalToSave === 0}
                      className="btn-primary py-2 px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
                    >
                      <Plus size={14} />
                      <span>
                        {isSavingQuickThickness
                          ? 'Saving...'
                          : totalToSave > 1
                            ? `Save ${totalToSave} Thicknesses`
                            : 'Save Thickness'}
                      </span>
                    </button>
                  </div>
                );
              })()}
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* QUICK ADD COLOR MODAL (Code + Name on Product Page)            */}
      {/* ============================================================== */}
      {isQuickAddColorOpen && selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-3 sm:p-4 animate-in fade-in duration-200"
          onClick={() => setIsQuickAddColorOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel w-full max-w-md max-h-[90vh] flex flex-col rounded-2xl border border-glass-border shadow-2xl overflow-hidden bg-bg-secondary"
          >
            <div className="p-4 border-b border-glass-border/40 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-pink-500/15 text-pink-400 flex items-center justify-center shrink-0">
                  <Palette size={16} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-text-primary leading-tight">
                    Manage Colors — {selectedProduct.name}
                  </h3>
                  <p className="text-[0.68rem] text-text-muted mt-0.5">
                    Add colors using Color Code and Color Name{isSuperAdmin ? ' or remove existing' : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsQuickAddColorOpen(false)}
                className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmitQuickAddColor} className="p-4 overflow-y-auto flex-1 flex flex-col gap-3 text-xs">
              {quickColorError && (
                <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-500 font-medium text-xs">
                  {quickColorError}
                </div>
              )}

              {/* Existing Colors on Product */}
              {(() => {
                const existingColors = selectedProduct.colors || [];
                const colorMatrix = getColorSizeBreakdown(selectedProduct);
                if (existingColors.length === 0) return null;

                return (
                  <div className="flex flex-col gap-2 p-2.5 rounded-xl bg-bg-tertiary/50 border border-glass-border">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[0.68rem] font-semibold text-text-secondary">
                        Current Colors ({existingColors.length})
                      </span>
                      {!isSuperAdmin && (
                        <span className="inline-flex items-center gap-1 text-[0.62rem] text-text-muted">
                          <Lock size={10} />
                          <span>Only Super Admin can remove</span>
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {existingColors.map((col) => {
                        const info = parseColorAndCode(col);
                        const cStyle = getColorStyle(col);
                        const colStock = Object.values(colorMatrix[col] || {}).reduce((s, q) => s + (Number(q) || 0), 0);
                        const isRemoving = removingColorLabel === col;
                        return (
                          <span
                            key={col}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-bg-secondary border font-semibold text-xs ${confirmRemoveColor === col
                              ? 'border-rose-500 text-rose-500 bg-rose-500/10'
                              : 'border-glass-border text-text-primary'
                              }`}
                          >
                            <span
                              className={`w-2.5 h-2.5 rounded-full shrink-0 ${cStyle.className}`}
                              style={{ backgroundColor: cStyle.backgroundColor }}
                            />
                            <span>{info.name}</span>
                            {info.code && (
                              <span className="text-[0.62rem] font-mono px-1 py-0.2 rounded bg-bg-tertiary text-text-muted">
                                {info.code}
                              </span>
                            )}
                            {colStock > 0 && (
                              <span className="text-[0.6rem] font-normal text-emerald-500">
                                ({colStock})
                              </span>
                            )}
                            {isSuperAdmin && (
                              <button
                                type="button"
                                disabled={Boolean(removingColorLabel)}
                                onClick={() => {
                                  if (colStock > 0 && confirmRemoveColor !== col) {
                                    setConfirmRemoveColor(col);
                                  } else {
                                    handleRemoveExistingColor(col);
                                  }
                                }}
                                className="text-text-muted hover:text-rose-500 cursor-pointer disabled:opacity-40 ml-0.5"
                                title={`Remove color ${info.name}`}
                              >
                                {isRemoving ? (
                                  <span className="text-[10px]">...</span>
                                ) : (
                                  <X size={12} />
                                )}
                              </button>
                            )}
                          </span>
                        );
                      })}
                    </div>

                    {isSuperAdmin && confirmRemoveColor && (
                      <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-rose-500/10 border border-rose-500/30 text-[0.68rem]">
                        <span className="text-rose-600 dark:text-rose-400 font-medium">
                          Color <strong>{confirmRemoveColor}</strong> has stock. Remove it?
                        </span>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => setConfirmRemoveColor(null)}
                            className="px-2 py-0.5 rounded bg-bg-secondary border border-glass-border text-text-muted hover:text-text-primary cursor-pointer"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={Boolean(removingColorLabel)}
                            onClick={() => handleRemoveExistingColor(confirmRemoveColor)}
                            className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-700 text-white font-semibold cursor-pointer disabled:opacity-50"
                          >
                            {removingColorLabel === confirmRemoveColor ? 'Removing...' : 'Remove'}
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Inputs: Color Code & Color Name (Both required) */}
              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end">
                <div className="sm:col-span-4 flex flex-col gap-1">
                  <label className="text-text-muted font-medium text-[0.7rem]">Color Code *</label>
                  <input
                    type="text"
                    autoFocus
                    placeholder="e.g. 101, SH-05"
                    value={quickNewColorCode}
                    onChange={(e) => {
                      setQuickNewColorCode(e.target.value);
                      if (quickColorError) setQuickColorError('');
                    }}
                    className="glass-input font-mono font-bold uppercase py-2 px-3 rounded-xl"
                  />
                </div>
                <div className="sm:col-span-5 flex flex-col gap-1">
                  <label className="text-text-muted font-medium text-[0.7rem]">Color Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Snow White"
                    value={quickNewColorName}
                    onChange={(e) => {
                      setQuickNewColorName(e.target.value);
                      if (quickColorError) setQuickColorError('');
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && quickNewColorCode.trim() && quickNewColorName.trim()) {
                        e.preventDefault();
                        handleQueueQuickColor();
                      }
                    }}
                    className="glass-input font-medium py-2 px-3 rounded-xl"
                  />
                </div>
                <div className="sm:col-span-3">
                  <button
                    type="button"
                    onClick={handleQueueQuickColor}
                    disabled={!quickNewColorCode.trim() || !quickNewColorName.trim()}
                    className="w-full px-3 py-2 rounded-xl bg-pink-600/15 hover:bg-pink-600 text-pink-400 hover:text-white border border-pink-500/30 font-semibold text-xs flex items-center justify-center gap-1 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    title="Add color to batch list"
                  >
                    <Plus size={14} />
                    <span>Add</span>
                  </button>
                </div>
              </div>

              {/* Queued Batch Colors List */}
              {quickNewColors.length > 0 && (
                <div className="flex flex-col gap-1.5 p-2.5 rounded-xl bg-bg-tertiary/60 border border-glass-border">
                  <span className="text-[0.68rem] text-text-muted font-semibold px-0.5">
                    Colors to Save ({quickNewColors.length})
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {quickNewColors.map((item, idx) => {
                      const cStyle = getColorStyle(item.label);
                      return (
                        <span
                          key={`${item.code}-${idx}`}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-bg-secondary border border-pink-500/40 font-semibold text-xs text-text-primary"
                        >
                          <span
                            className={`w-2.5 h-2.5 rounded-full shrink-0 ${cStyle.className}`}
                            style={{ backgroundColor: cStyle.backgroundColor }}
                          />
                          <span>{item.name}</span>
                          <span className="text-[0.62rem] font-mono px-1 rounded bg-pink-500/15 text-pink-400">
                            {item.code}
                          </span>
                          <button
                            type="button"
                            onClick={() => setQuickNewColors(prev => prev.filter((_, i) => i !== idx))}
                            className="text-text-muted hover:text-rose-500 cursor-pointer"
                            title="Remove from list"
                          >
                            <X size={12} />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                </div>
              )}

              {(() => {
                const hasInlinePending = Boolean(quickNewColorCode.trim() && quickNewColorName.trim());
                const totalToSave = quickNewColors.length + (hasInlinePending ? 1 : 0);
                return (
                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-glass-border/40">
                    <button
                      type="button"
                      onClick={() => setIsQuickAddColorOpen(false)}
                      className="px-3 py-2 rounded-xl text-xs font-semibold text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isSavingQuickColor || totalToSave === 0}
                      className="btn-primary py-2 px-4 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
                    >
                      <Plus size={14} />
                      <span>
                        {isSavingQuickColor
                          ? 'Saving...'
                          : totalToSave > 1
                            ? `Save ${totalToSave} Colors`
                            : 'Save Color'}
                      </span>
                    </button>
                  </div>
                );
              })()}
            </form>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* QUICK ADD PRODUCT / SHADE VARIANT MODAL (Inside Product Page)  */}
      {/* ============================================================== */}
      {isQuickAddVariantOpen && selectedProduct && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-xs p-2 sm:p-4 animate-in fade-in duration-200"
          onClick={() => setIsQuickAddVariantOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="glass-panel w-full max-w-5xl max-h-[90vh] flex flex-col rounded-2xl border border-glass-border shadow-2xl overflow-hidden bg-bg-secondary"
          >
            <div className="px-4 py-3.5 sm:px-5 border-b border-glass-border/40 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-500 flex items-center justify-center shrink-0">
                  <Package size={17} />
                </div>
                <div>
                  <h3 className="font-bold text-sm text-text-primary leading-tight">
                    Add Product inside {selectedProduct.name}
                  </h3>
                  <p className="text-[0.68rem] text-text-muted mt-0.5">
                    Select size beside any color card, then enter pieces next to it
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsQuickAddVariantOpen(false)}
                className="p-1.5 rounded-lg text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSubmitQuickAddVariant} className="flex-1 flex flex-col min-h-0">
              {(() => {
                const availableSizes = getExistingSizesSet(selectedProduct).list;
                const effectiveSizes = availableSizes.length > 0 ? availableSizes : ['Standard'];
                const availableColors = selectedProduct.colors || [];
                const colorMatrix = getColorSizeBreakdown(selectedProduct);
                const unitText = selectedProduct.unit || 'Pieces';

                let grandTotalAdding = 0;
                let selectedCount = 0;
                availableColors.forEach((col) => {
                  const chosen = quickVariantCardSizes[col] || [];
                  selectedCount += chosen.length;
                  chosen.forEach((sz) => {
                    grandTotalAdding += Math.max(0, Number(quickVariantMatrixStocks[col]?.[sz]) || 0);
                  });
                });

                return (
                  <>
                    <div className="p-4 sm:p-5 overflow-y-auto flex-1 flex flex-col gap-2.5 text-xs">
                      {quickVariantError && (
                        <div className="p-2.5 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-500 font-medium text-xs shrink-0">
                          {quickVariantError}
                        </div>
                      )}

                      {availableColors.length === 0 ? (
                        <div className="py-10 px-4 text-center text-xs text-text-muted bg-bg-tertiary/40 rounded-xl border border-dashed border-glass-border">
                          No colors added to {selectedProduct.name} yet. Use <strong>+ Add Color</strong> first.
                        </div>
                      ) : (
                        availableColors.map((col) => {
                          const info = parseColorAndCode(col);
                          const cStyle = getColorStyle(col);
                          const activeSizesForColor = quickVariantCardSizes[col] || [];
                          const totalCur = effectiveSizes.reduce((s, sz) => s + (Number(colorMatrix[col]?.[sz]) || 0), 0);
                          const totalAddForColor = activeSizesForColor.reduce(
                            (s, sz) => s + Math.max(0, Number(quickVariantMatrixStocks[col]?.[sz]) || 0),
                            0
                          );

                          return (
                            <div
                              key={col}
                              className={`flex flex-col lg:flex-row lg:items-center justify-between gap-3 p-3 rounded-xl border transition-colors ${activeSizesForColor.length > 0
                                ? 'bg-blue-500/5 border-blue-500/40'
                                : 'bg-bg-tertiary/50 border-glass-border'
                                }`}
                            >
                              {/* Left: Color Card Identity */}
                              <div className="flex items-center justify-between lg:justify-start gap-2.5 lg:w-52 shrink-0">
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className={`w-3 h-3 rounded-full shrink-0 ${cStyle.className}`}
                                    style={{ backgroundColor: cStyle.backgroundColor }}
                                  />
                                  <span className="font-bold text-xs sm:text-sm text-text-primary truncate">
                                    {info.name}
                                  </span>
                                  {info.code && (
                                    <span className="text-[0.65rem] font-mono px-1.5 py-0.5 rounded bg-bg-secondary text-text-muted border border-glass-border/60 shrink-0">
                                      {info.code}
                                    </span>
                                  )}
                                </div>
                                <div className="flex items-center gap-1 font-mono text-xs lg:hidden">
                                  <span className="text-text-muted">{totalCur}</span>
                                  {totalAddForColor > 0 && (
                                    <span className="font-bold text-emerald-500">+{totalAddForColor}</span>
                                  )}
                                </div>
                              </div>

                              {/* Middle (Beside Color): Select Size(s) */}
                              <div className="flex items-center gap-1.5 flex-wrap flex-1">
                                <span className="text-[0.65rem] text-text-muted font-medium mr-0.5">
                                  Sizes:
                                </span>
                                {effectiveSizes.map((sz) => {
                                  const isSelected = activeSizesForColor.includes(sz);
                                  const curQty = Number(colorMatrix[col]?.[sz]) || 0;
                                  return (
                                    <button
                                      key={`${col}-pick-${sz}`}
                                      type="button"
                                      onClick={() => handleToggleQuickVariantCardSize(col, sz)}
                                      className={`px-2.5 py-1 rounded-lg font-mono text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1 ${isSelected
                                        ? 'bg-blue-600 text-white border-blue-500 shadow-xs'
                                        : 'bg-bg-secondary text-text-secondary border-glass-border hover:border-blue-500/50'
                                        }`}
                                      title={isSelected ? `Deselect ${sz}` : `Select ${sz} to add quantity`}
                                    >
                                      <span>{isSelected ? `✓ ${sz}` : `${sz}: ${curQty}`}</span>
                                    </button>
                                  );
                                })}
                              </div>

                              {/* Right (Beside Selected Size): Quantity inputs appear as soon as size(s) are selected */}
                              <div className="flex items-center gap-2 flex-wrap lg:justify-end">
                                {activeSizesForColor.map((sz) => {
                                  const val = quickVariantMatrixStocks[col]?.[sz] ?? 0;
                                  return (
                                    <div
                                      key={`${col}-qty-${sz}`}
                                      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-bg-secondary border border-blue-500/40"
                                    >
                                      <span className="text-[0.68rem] font-mono font-bold text-blue-400">
                                        {sz}
                                      </span>
                                      <input
                                        type="number"
                                        min={0}
                                        placeholder="0"
                                        value={val === 0 ? '' : val}
                                        onChange={(e) => {
                                          const raw = e.target.value;
                                          const num = raw === '' ? 0 : Math.max(0, Number(raw) || 0);
                                          setQuickVariantMatrixStocks(prev => ({
                                            ...prev,
                                            [col]: {
                                              ...(prev[col] || {}),
                                              [sz]: num
                                            }
                                          }));
                                        }}
                                        className="glass-input font-mono py-0.5 px-1.5 text-xs rounded w-16 text-right"
                                      />
                                    </div>
                                  );
                                })}

                                {/* Desktop Total on far right */}
                                <div className="hidden lg:flex items-center justify-end gap-1 font-mono text-xs min-w-[60px] shrink-0">
                                  <span className={totalCur > 0 ? 'font-bold text-text-primary' : 'text-text-muted'}>
                                    {totalCur}
                                  </span>
                                  {totalAddForColor > 0 && (
                                    <span className="font-bold text-emerald-500">+{totalAddForColor}</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    <div className="px-4 py-3 sm:px-5 border-t border-glass-border/40 flex items-center justify-between gap-2 shrink-0 bg-bg-secondary">
                      <span className="text-[0.7rem] text-text-muted">
                        Adding:{' '}
                        <strong className="font-mono text-emerald-500">
                          +{grandTotalAdding} {unitText}
                        </strong>
                      </span>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setIsQuickAddVariantOpen(false)}
                          className="px-3 py-2 rounded-xl text-xs font-semibold text-text-muted hover:text-text-primary hover:bg-white/5 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={isSavingQuickVariant || selectedCount === 0}
                          className="btn-primary py-2 px-5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50"
                        >
                          <Plus size={14} />
                          <span>{isSavingQuickVariant ? 'Adding...' : 'Add Product'}</span>
                        </button>
                      </div>
                    </div>
                  </>
                );
              })()}
            </form>
          </div>
        </div>
      )}

      {/* STICKY BOTTOM BAR FOR CHALLAN DISPATCH */}
      {stagedChallanItems.length > 0 && (
        <div className="fixed bottom-2 sm:bottom-4 left-2 right-2 sm:left-4 sm:right-4 lg:left-[276px] lg:right-6 z-40 animate-in slide-in-from-bottom duration-300">
          <div className="bg-slate-900/95 dark:bg-slate-900/95 text-white border border-blue-500/40 rounded-xl sm:rounded-2xl p-2.5 sm:p-4 shadow-2xl backdrop-blur-md flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5 sm:gap-3">
            {/* Left: Summary and Item Chips */}
            <div className="flex items-center gap-2.5 sm:gap-3 overflow-hidden">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center shrink-0">
                <FileText size={18} />
              </div>
              <div className="flex flex-col min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-xs sm:text-sm text-white truncate">
                    {stagedChallanItems.length} {stagedChallanItems.length === 1 ? 'Product' : 'Products'} for Challan
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-mono font-bold text-[0.68rem] sm:text-xs border border-emerald-500/30 shrink-0">
                    {stagedChallanItems.reduce((sum, it) => sum + it.pc, 0)} PC
                  </span>
                </div>
                <div className="flex items-center gap-1.5 mt-1 overflow-x-auto py-0.5 scrollbar-none">
                  {stagedChallanItems.slice(0, 4).map((it, idx) => (
                    <span
                      key={it.id || idx}
                      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-white/10 text-[0.65rem] font-mono text-slate-200 border border-white/10 whitespace-nowrap"
                    >
                      <span className="font-bold">{it.code}</span>
                      <span className="text-slate-400 text-[0.6rem]">({it.size})</span>
                      <div className="flex items-center gap-0.5 bg-black/40 rounded px-1">
                        <button
                          type="button"
                          onClick={() => handleUpdateStagedQuantity(idx, -1)}
                          className="hover:text-blue-400 text-slate-400 cursor-pointer"
                          title="Decrease"
                        >
                          <Minus size={9} />
                        </button>
                        <span className="text-emerald-400 font-bold px-0.5">{it.pc}</span>
                        <button
                          type="button"
                          onClick={() => handleUpdateStagedQuantity(idx, 1)}
                          className="hover:text-blue-400 text-slate-400 cursor-pointer"
                          title="Increase"
                        >
                          <Plus size={9} />
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleRemoveStagedItem(idx)}
                        className="hover:text-rose-400 text-slate-400 cursor-pointer ml-0.5"
                        title="Remove item"
                      >
                        <X size={10} />
                      </button>
                    </span>
                  ))}
                  {stagedChallanItems.length > 4 && (
                    <span className="text-[0.65rem] text-slate-400 font-medium whitespace-nowrap">
                      +{stagedChallanItems.length - 4} more
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Right: Actions */}
            <div className="flex items-center justify-between sm:justify-end gap-2 w-full md:w-auto pt-2 md:pt-0 border-t md:border-t-0 border-white/10 shrink-0">
              <button
                type="button"
                onClick={handleClearStagedItems}
                className="px-3 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                Clear
              </button>
              <button
                type="button"
                onClick={handleProceedToChallan}
                className="btn-primary py-2 sm:py-2.5 px-4 sm:px-5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-lg bg-blue-600 hover:bg-blue-500 text-white flex-1 md:flex-initial"
              >
                <span>Create Challan</span>
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
