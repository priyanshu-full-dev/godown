'use client';

import React, { useState, useMemo } from 'react';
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
  Maximize2
} from 'lucide-react';
import { Product } from '../../lib/data';

interface ProductsViewProps {
  products: Product[];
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

// Helper for color swatches based on color name
function getColorDot(colorName: string): string {
  const c = colorName.toLowerCase();
  if (c.includes('white')) return 'bg-white border border-slate-300';
  if (c.includes('black')) return 'bg-slate-900 border border-slate-700';
  if (c.includes('teak') || c.includes('wood') || c.includes('brown') || c.includes('walnut')) return 'bg-amber-800';
  if (c.includes('ivory') || c.includes('cream') || c.includes('beige')) return 'bg-amber-100 border border-amber-300';
  if (c.includes('grey') || c.includes('gray') || c.includes('silver') || c.includes('steel')) return 'bg-slate-400';
  if (c.includes('blue')) return 'bg-blue-500';
  if (c.includes('red') || c.includes('cherry')) return 'bg-rose-500';
  if (c.includes('yellow') || c.includes('gold')) return 'bg-yellow-400';
  if (c.includes('green')) return 'bg-emerald-500';
  return 'bg-blue-400';
}

export default function ProductsView({
  products,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct
}: ProductsViewProps) {
  // Navigation: null = Category Cards View, string = Inside selected category
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  const [searchTerm, setSearchTerm] = useState('');
  const [stockFilter, setStockFilter] = useState<'All' | 'in_stock' | 'low_stock' | 'out_of_stock'>('All');

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form Fields
  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formCategory, setFormCategory] = useState<string>('Boards');
  const [formColors, setFormColors] = useState('');
  const [formThickness, setFormThickness] = useState('');
  const [formSize, setFormSize] = useState('');
  const [formStock, setFormStock] = useState<number>(0);
  const [formUnit, setFormUnit] = useState<string>('Sheets');
  const [formMinStock, setFormMinStock] = useState<number>(10);
  const [formUnitPrice, setFormUnitPrice] = useState<number>(0);
  const [formDescription, setFormDescription] = useState('');
  const [formBranch, setFormBranch] = useState<'Delhi' | 'Mumbai' | 'Bangalore'>('Delhi');

  // Delete Confirmation State
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);

  // Group products by category
  const categoryStats = useMemo(() => {
    const map = new Map<string, {
      name: string;
      productsCount: number;
      totalUnits: number;
      lowStockCount: number;
      totalValue: number;
      availableColors: Set<string>;
      availableSizes: Set<string>;
      unitType: string;
    }>();

    // Initialize with standard categories
    ['Boards', 'Laminates', 'Hardware', 'Adhesives'].forEach((cat) => {
      map.set(cat, {
        name: cat,
        productsCount: 0,
        totalUnits: 0,
        lowStockCount: 0,
        totalValue: 0,
        availableColors: new Set<string>(),
        availableSizes: new Set<string>(),
        unitType: CATEGORY_THEMES[cat]?.defaultUnit || 'Units'
      });
    });

    products.forEach((p) => {
      const cat = p.category || 'Boards';
      let entry = map.get(cat);
      if (!entry) {
        entry = {
          name: cat,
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
      if (p.size) entry.availableSizes.add(p.size);
      if (p.thickness) entry.availableSizes.add(p.thickness);
      if (p.unit) entry.unitType = p.unit;
    });

    return Array.from(map.values());
  }, [products]);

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

  // Filter products when inside a selected category
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      if (selectedCategory && p.category !== selectedCategory) {
        return false;
      }

      const matchesSearch = 
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.colors && p.colors.some(c => c.toLowerCase().includes(searchTerm.toLowerCase()))) ||
        (p.size && p.size.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (p.description && p.description.toLowerCase().includes(searchTerm.toLowerCase()));

      let matchesStock = true;
      if (stockFilter === 'in_stock') matchesStock = p.stock > p.minStock;
      if (stockFilter === 'low_stock') matchesStock = p.stock > 0 && p.stock <= p.minStock;
      if (stockFilter === 'out_of_stock') matchesStock = p.stock === 0;

      return matchesSearch && matchesStock;
    });
  }, [products, selectedCategory, searchTerm, stockFilter]);

  // Open Modal for Add
  const handleOpenAdd = (defaultCat?: string) => {
    const targetCat = defaultCat || selectedCategory || 'Boards';
    setEditingProduct(null);
    setFormName('');
    setFormCode(`PRD-${Math.floor(100 + Math.random() * 900)}`);
    setFormCategory(targetCat);
    setFormColors(targetCat === 'Boards' ? 'White, Natural' : targetCat === 'Laminates' ? 'Glossy Teak, Matte Walnut' : 'Standard Silver');
    setFormThickness(targetCat === 'Boards' ? '18mm' : targetCat === 'Laminates' ? '1mm' : '');
    setFormSize(targetCat === 'Boards' || targetCat === 'Laminates' ? '8ft x 4ft' : '');
    setFormStock(50);
    setFormUnit(CATEGORY_THEMES[targetCat]?.defaultUnit || 'Units');
    setFormMinStock(15);
    setFormUnitPrice(1200);
    setFormDescription('');
    setFormBranch('Delhi');
    setIsModalOpen(true);
  };

  // Open Modal for Edit
  const handleOpenEdit = (product: Product) => {
    setEditingProduct(product);
    setFormName(product.name);
    setFormCode(product.code);
    setFormCategory(product.category);
    setFormColors((product.colors || []).join(', '));
    setFormThickness(product.thickness || '');
    setFormSize(product.size || '');
    setFormStock(product.stock);
    setFormUnit(product.unit || 'Units');
    setFormMinStock(product.minStock);
    setFormUnitPrice(product.unitPrice);
    setFormDescription(product.description || '');
    setFormBranch(product.branch || 'Delhi');
    setIsModalOpen(true);
  };

  // Submit Form
  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim() || !formCode.trim()) return;

    const parsedColors = formColors
      .split(',')
      .map(c => c.trim())
      .filter(Boolean);

    if (editingProduct) {
      await onUpdateProduct({
        ...editingProduct,
        name: formName.trim(),
        code: formCode.trim().toUpperCase(),
        category: formCategory.trim(),
        thickness: formThickness.trim(),
        size: formSize.trim(),
        colors: parsedColors,
        stock: Number(formStock),
        unit: formUnit.trim() || 'Units',
        minStock: Number(formMinStock),
        unitPrice: Number(formUnitPrice),
        description: formDescription.trim(),
        branch: formBranch
      });
    } else {
      await onAddProduct({
        name: formName.trim(),
        code: formCode.trim().toUpperCase(),
        category: formCategory.trim(),
        thickness: formThickness.trim(),
        size: formSize.trim(),
        colors: parsedColors,
        stock: Number(formStock),
        unit: formUnit.trim() || 'Units',
        minStock: Number(formMinStock),
        unitPrice: Number(formUnitPrice),
        description: formDescription.trim(),
        branch: formBranch
      });
    }

    setIsModalOpen(false);
  };

  // Delete Action
  const handleDeleteConfirm = async (id: string) => {
    await onDeleteProduct(id);
    setDeletingProductId(null);
  };

  return (
    <div className="flex flex-col gap-3.5 sm:gap-4 animate-[fadeIn_0.25s_ease-out]">
      {/* ============================================================== */}
      {/* TOP HEADER: Overall Title, Breadcrumbs & Quick Add Button      */}
      {/* ============================================================== */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          {selectedCategory ? (
            <button
              onClick={() => setSelectedCategory(null)}
              className="glass-button p-1.5 sm:py-1.5 sm:px-2.5 rounded-xl flex items-center gap-1.5 text-xs font-semibold text-text-primary hover:bg-bg-tertiary cursor-pointer shrink-0"
              title="Back to All Categories"
            >
              <ArrowLeft size={15} />
              <span className="hidden sm:inline">All Categories</span>
            </button>
          ) : (
            <div className="w-8 h-8 rounded-xl bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
              <Boxes size={18} />
            </div>
          )}

          <div className="flex flex-col min-w-0">
            <h2 className="text-base sm:text-lg font-bold text-text-primary tracking-tight truncate flex items-center gap-2">
              {selectedCategory ? (
                <>
                  <span className="text-text-muted font-normal">Categories /</span>
                  <span>{selectedCategory}</span>
                </>
              ) : (
                'Godown Products by Category'
              )}
            </h2>
            <p className="text-[0.68rem] text-text-muted hidden sm:block truncate">
              {selectedCategory 
                ? `Viewing items in ${selectedCategory} with available colors, sizes & warehouse stock.`
                : 'Click any category card to view its products, available sizes, colors and stock units.'}
            </p>
          </div>
        </div>

        <button
          onClick={() => handleOpenAdd()}
          className="glass-button primary text-xs py-1.5 px-3 flex items-center gap-1.5 rounded-xl font-semibold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-xs shrink-0"
        >
          <Plus size={15} />
          <span>Add Product</span>
        </button>
      </div>

      {/* ============================================================== */}
      {/* TOP SUMMARY STATS BAR (4 Compact KPI Cards)                     */}
      {/* ============================================================== */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
        {/* Total Categories / Products */}
        <div className="glass-panel p-3 rounded-xl flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Layers size={17} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] font-medium text-text-muted truncate">
              {selectedCategory ? 'Products in Cat' : 'Categories'}
            </span>
            <span className="text-base sm:text-lg font-bold text-text-primary leading-tight">
              {selectedCategory ? filteredProducts.length : categoryStats.length}
            </span>
          </div>
        </div>

        {/* Total Godown Units */}
        <div className="glass-panel p-3 rounded-xl flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Boxes size={17} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] font-medium text-emerald-600 dark:text-emerald-400 truncate">
              Total Stock Units
            </span>
            <span className="text-base sm:text-lg font-bold text-emerald-600 dark:text-emerald-400 leading-tight">
              {selectedCategory 
                ? filteredProducts.reduce((sum, p) => sum + (p.stock || 0), 0).toLocaleString('en-IN')
                : totalGodownUnits.toLocaleString('en-IN')}
            </span>
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="glass-panel p-3 rounded-xl flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <AlertTriangle size={17} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] font-medium text-amber-600 dark:text-amber-400 truncate">
              Low Stock Alerts
            </span>
            <span className="text-base sm:text-lg font-bold text-amber-600 dark:text-amber-400 leading-tight">
              {selectedCategory 
                ? filteredProducts.filter(p => p.stock > 0 && p.stock <= p.minStock).length
                : lowStockCount}
            </span>
          </div>
        </div>

        {/* Total Inventory Value */}
        <div className="glass-panel p-3 rounded-xl flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <DollarSign size={17} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] font-medium text-purple-600 dark:text-purple-400 truncate">
              Total Stock Value
            </span>
            <span className="text-base sm:text-lg font-bold text-purple-600 dark:text-purple-400 leading-tight">
              ₹{(selectedCategory 
                ? filteredProducts.reduce((sum, p) => sum + ((p.stock || 0) * (p.unitPrice || 0)), 0)
                : totalInventoryValue).toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* VIEW 1: CATEGORY CARDS GRID (When no category is selected)      */}
      {/* ============================================================== */}
      {!selectedCategory && (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-text-muted flex items-center gap-1.5">
              <Layers size={14} className="text-blue-500" />
              Select Category
            </h3>
            <span className="text-[0.7rem] text-text-muted">
              {categoryStats.length} Categories • {totalProducts} Products
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {categoryStats.map((cat) => {
              const theme = CATEGORY_THEMES[cat.name] || {
                badge: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/20',
                dot: 'bg-blue-500',
                iconBg: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
                border: 'hover:border-blue-500/50',
                defaultUnit: cat.unitType || 'Units',
                description: 'Warehouse products & accessories'
              };

              const colorsList = Array.from(cat.availableColors).slice(0, 4);
              const sizesList = Array.from(cat.availableSizes).slice(0, 3);

              return (
                <div
                  key={cat.name}
                  onClick={() => setSelectedCategory(cat.name)}
                  className={`glass-panel p-4 rounded-xl border border-glass-border flex flex-col justify-between gap-3.5 cursor-pointer transition-all hover:scale-[1.01] hover:shadow-lg ${theme.border} group`}
                >
                  {/* Card Top: Icon & Category Badge */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-10 h-10 rounded-xl ${theme.iconBg} flex items-center justify-center font-bold shadow-xs shrink-0`}>
                        <Package size={20} />
                      </div>
                      <div className="flex flex-col">
                        <h4 className="font-bold text-sm text-text-primary group-hover:text-blue-500 transition-colors">
                          {cat.name}
                        </h4>
                        <span className="text-[0.68rem] text-text-muted">
                          {cat.productsCount} {cat.productsCount === 1 ? 'Product' : 'Products'}
                        </span>
                      </div>
                    </div>

                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.65rem] font-semibold border ${theme.badge}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${theme.dot}`} />
                      <span>{cat.name}</span>
                    </span>
                  </div>

                  {/* Stock Quantity Highlight (How many units in godown) */}
                  <div className="p-2.5 rounded-xl bg-bg-tertiary/70 border border-glass-border flex items-center justify-between">
                    <div className="flex flex-col">
                      <span className="text-[0.62rem] text-text-muted uppercase font-semibold tracking-wider">
                        Available Stock
                      </span>
                      <span className="text-lg font-bold text-text-primary leading-tight">
                        {cat.totalUnits.toLocaleString('en-IN')}
                        <span className="text-xs font-normal text-text-muted ml-1">
                          {cat.unitType}
                        </span>
                      </span>
                    </div>

                    {cat.lowStockCount > 0 ? (
                      <span className="inline-flex items-center gap-1 text-[0.65rem] font-semibold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-1 rounded-lg border border-amber-500/20">
                        <AlertTriangle size={12} />
                        <span>{cat.lowStockCount} Low</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[0.65rem] font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded-lg border border-emerald-500/20">
                        <CheckCircle2 size={12} />
                        <span>Healthy</span>
                      </span>
                    )}
                  </div>

                  {/* Colors & Sizes Preview */}
                  <div className="flex flex-col gap-1.5 text-[0.68rem]">
                    {/* Available Colors */}
                    <div className="flex items-center gap-1.5">
                      <Palette size={12} className="text-text-muted shrink-0" />
                      <span className="text-text-muted font-medium shrink-0">Colors:</span>
                      {colorsList.length > 0 ? (
                        <div className="flex items-center gap-1 flex-wrap">
                          {colorsList.map((col) => (
                            <span 
                              key={col} 
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-bg-tertiary border border-glass-border text-[0.62rem] font-medium text-text-secondary"
                            >
                              <span className={`w-1.5 h-1.5 rounded-full ${getColorDot(col)}`} />
                              <span className="truncate max-w-[65px]">{col}</span>
                            </span>
                          ))}
                          {cat.availableColors.size > 4 && (
                            <span className="text-[0.6rem] text-text-muted font-semibold">
                              +{cat.availableColors.size - 4} more
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className="text-text-muted">Standard</span>
                      )}
                    </div>

                    {/* Available Sizes */}
                    <div className="flex items-center gap-1.5">
                      <Maximize2 size={12} className="text-text-muted shrink-0" />
                      <span className="text-text-muted font-medium shrink-0">Sizes:</span>
                      {sizesList.length > 0 ? (
                        <span className="text-text-secondary font-mono text-[0.65rem] truncate">
                          {sizesList.join(', ')}
                        </span>
                      ) : (
                        <span className="text-text-muted">Standard</span>
                      )}
                    </div>
                  </div>

                  {/* Card Bottom: View Products Button */}
                  <div className="pt-2 border-t border-glass-border/40 flex items-center justify-between text-xs text-blue-500 font-semibold group-hover:text-blue-600 dark:group-hover:text-blue-400">
                    <span>View Products ({cat.productsCount})</span>
                    <ChevronRight size={15} className="group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* VIEW 2: PRODUCTS TABLE (Inside Selected Category)              */}
      {/* ============================================================== */}
      {selectedCategory && (
        <div className="flex flex-col gap-3">
          {/* Controls: Search + Stock Status Filters */}
          <div className="glass-panel p-2 sm:p-2.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted" />
              <input
                type="text"
                placeholder={`Search in ${selectedCategory} (name, color, size, SKU)...`}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="glass-input pl-8 pr-3 py-1.5 text-xs w-full rounded-lg"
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

            {/* Stock Filter Pills */}
            <div className="inline-flex rounded-lg bg-bg-tertiary border border-glass-border p-0.5 text-xs shrink-0 self-start sm:self-auto">
              <button
                onClick={() => setStockFilter('All')}
                className={`px-2 py-1 rounded-md text-[0.68rem] font-medium transition-colors cursor-pointer ${
                  stockFilter === 'All'
                    ? 'bg-glass-bg text-text-primary border border-glass-border shadow-xs font-semibold'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                All ({filteredProducts.length})
              </button>
              <button
                onClick={() => setStockFilter('in_stock')}
                className={`px-2 py-1 rounded-md text-[0.68rem] font-medium transition-colors cursor-pointer ${
                  stockFilter === 'in_stock'
                    ? 'bg-glass-bg text-emerald-600 dark:text-emerald-400 border border-glass-border shadow-xs font-semibold'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                In Stock
              </button>
              <button
                onClick={() => setStockFilter('low_stock')}
                className={`px-2 py-1 rounded-md text-[0.68rem] font-medium transition-colors cursor-pointer ${
                  stockFilter === 'low_stock'
                    ? 'bg-glass-bg text-amber-600 dark:text-amber-400 border border-glass-border shadow-xs font-semibold'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                Low Stock
              </button>
              <button
                onClick={() => setStockFilter('out_of_stock')}
                className={`px-2 py-1 rounded-md text-[0.68rem] font-medium transition-colors cursor-pointer ${
                  stockFilter === 'out_of_stock'
                    ? 'bg-glass-bg text-rose-600 dark:text-rose-400 border border-glass-border shadow-xs font-semibold'
                    : 'text-text-muted hover:text-text-primary'
                }`}
              >
                Out of Stock
              </button>
            </div>
          </div>

          {/* Products Table */}
          <div className="glass-panel overflow-hidden rounded-xl border border-glass-border">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-bg-tertiary/60 border-b border-glass-border text-text-muted uppercase text-[0.65rem] font-semibold tracking-wider">
                    <th className="py-2.5 px-3">Product Name & SKU</th>
                    <th className="py-2.5 px-3">Colors / Finishes</th>
                    <th className="py-2.5 px-3">Size & Thickness</th>
                    <th className="py-2.5 px-3">Stock Units</th>
                    <th className="py-2.5 px-3">Unit Price</th>
                    <th className="py-2.5 px-3">Total Value</th>
                    <th className="py-2.5 px-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-glass-border/40">
                  {filteredProducts.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="py-8 text-center text-text-muted text-xs">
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

                      return (
                        <tr 
                          key={p.id}
                          className="hover:bg-bg-tertiary/40 transition-colors"
                        >
                          {/* Name & SKU */}
                          <td className="py-2.5 px-3">
                            <div className="flex flex-col">
                              <span className="font-semibold text-text-primary text-xs">{p.name}</span>
                              <span className="text-[0.65rem] font-mono text-text-muted">{p.code}</span>
                            </div>
                          </td>

                          {/* Colors / Finishes */}
                          <td className="py-2.5 px-3">
                            {p.colors && p.colors.length > 0 ? (
                              <div className="flex items-center gap-1.5 flex-wrap max-w-[200px]">
                                {p.colors.map((colorName) => (
                                  <span
                                    key={colorName}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-bg-tertiary border border-glass-border text-[0.65rem] font-medium text-text-secondary"
                                  >
                                    <span className={`w-1.5 h-1.5 rounded-full ${getColorDot(colorName)}`} />
                                    <span>{colorName}</span>
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <span className="text-[0.68rem] text-text-muted font-mono">Standard</span>
                            )}
                          </td>

                          {/* Size & Thickness */}
                          <td className="py-2.5 px-3">
                            <div className="flex flex-col">
                              <span className="text-[0.7rem] font-semibold text-text-primary font-mono">
                                {p.size || 'Standard Size'}
                              </span>
                              {p.thickness && (
                                <span className="text-[0.65rem] text-text-muted font-mono">
                                  {p.thickness}
                                </span>
                              )}
                            </div>
                          </td>

                          {/* Available Units in Godown */}
                          <td className="py-2.5 px-3">
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[0.7rem] font-bold border ${stockBadgeClass}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${stockDotClass}`} />
                              <span>{p.stock.toLocaleString('en-IN')} {unitLabel}</span>
                            </span>
                          </td>

                          {/* Unit Price */}
                          <td className="py-2.5 px-3 font-semibold text-text-primary">
                            ₹{p.unitPrice.toLocaleString('en-IN')}
                          </td>

                          {/* Total Value */}
                          <td className="py-2.5 px-3 font-mono font-medium text-text-secondary">
                            ₹{(p.stock * p.unitPrice).toLocaleString('en-IN')}
                          </td>

                          {/* Actions */}
                          <td className="py-2.5 px-3 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleOpenEdit(p)}
                                className="p-1.5 rounded-lg text-text-muted hover:text-blue-500 hover:bg-blue-500/10 cursor-pointer transition-colors"
                                title="Edit Product"
                              >
                                <Edit3 size={14} />
                              </button>
                              <button
                                onClick={() => setDeletingProductId(p.id)}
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
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* ADD / EDIT PRODUCT MODAL (With Category, Colors, Size, Units) */}
      {/* ============================================================== */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-3 sm:p-4 animate-[fadeIn_0.15s_ease-out]">
          <div className="glass-panel w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 sm:p-6 flex flex-col gap-4 border border-glass-border shadow-xl relative">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 text-text-muted hover:text-text-primary p-1 rounded cursor-pointer"
            >
              <X size={16} />
            </button>

            <div>
              <h3 className="font-bold text-base text-text-primary flex items-center gap-2">
                <Package size={18} className="text-blue-500" />
                {editingProduct ? 'Edit Product' : 'Add New Warehouse Product'}
              </h3>
              <p className="text-xs text-text-muted mt-0.5">
                Configure category, colors, dimensions, stock units and pricing.
              </p>
            </div>

            <form onSubmit={handleSubmitForm} className="flex flex-col gap-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Category Selection */}
                <div className="flex flex-col gap-1 sm:col-span-2">
                  <label className="text-text-muted font-medium">Category *</label>
                  <select
                    value={formCategory}
                    onChange={(e) => {
                      setFormCategory(e.target.value);
                      if (!editingProduct) {
                        setFormUnit(CATEGORY_THEMES[e.target.value]?.defaultUnit || 'Units');
                      }
                    }}
                    className="glass-input cursor-pointer font-medium"
                    required
                  >
                    <option value="Boards">Boards & Sheets</option>
                    <option value="Laminates">Laminates & Acrylic</option>
                    <option value="Hardware">Hardware & Fittings</option>
                    <option value="Adhesives">Adhesives & Chemicals</option>
                  </select>
                </div>

                {/* Product Name */}
                <div className="flex flex-col gap-1 sm:col-span-2">
                  <label className="text-text-muted font-medium">Product Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Premium Marine Grade Plywood"
                    value={formName}
                    onChange={(e) => setFormName(e.target.value)}
                    className="glass-input font-medium"
                    required
                  />
                </div>

                {/* SKU Code */}
                <div className="flex flex-col gap-1">
                  <label className="text-text-muted font-medium">Product Code / SKU *</label>
                  <input
                    type="text"
                    placeholder="e.g. PLY-18MM-MR"
                    value={formCode}
                    onChange={(e) => setFormCode(e.target.value)}
                    className="glass-input font-mono uppercase"
                    required
                  />
                </div>

                {/* Colors / Finishes */}
                <div className="flex flex-col gap-1">
                  <label className="text-text-muted font-medium">Colors / Finishes (comma-separated)</label>
                  <input
                    type="text"
                    placeholder="e.g. White, Matte Black, Teak"
                    value={formColors}
                    onChange={(e) => setFormColors(e.target.value)}
                    className="glass-input"
                  />
                </div>

                {/* Size / Dimensions */}
                <div className="flex flex-col gap-1">
                  <label className="text-text-muted font-medium">Size / Dimensions *</label>
                  <input
                    type="text"
                    placeholder="e.g. 8ft x 4ft, 18 inch, 50kg"
                    value={formSize}
                    onChange={(e) => setFormSize(e.target.value)}
                    className="glass-input"
                    required
                  />
                </div>

                {/* Thickness */}
                <div className="flex flex-col gap-1">
                  <label className="text-text-muted font-medium">Thickness</label>
                  <input
                    type="text"
                    placeholder="e.g. 18mm, 1mm, Standard"
                    value={formThickness}
                    onChange={(e) => setFormThickness(e.target.value)}
                    className="glass-input"
                  />
                </div>

                {/* Stock Quantity */}
                <div className="flex flex-col gap-1">
                  <label className="text-text-muted font-medium">Total Units in Godown *</label>
                  <input
                    type="number"
                    min="0"
                    value={formStock}
                    onChange={(e) => setFormStock(Number(e.target.value))}
                    className="glass-input font-mono font-bold"
                    required
                  />
                </div>

                {/* Unit Type */}
                <div className="flex flex-col gap-1">
                  <label className="text-text-muted font-medium">Unit Measurement *</label>
                  <select
                    value={formUnit}
                    onChange={(e) => setFormUnit(e.target.value)}
                    className="glass-input cursor-pointer font-medium"
                  >
                    <option value="Sheets">Sheets</option>
                    <option value="Pcs">Pcs / Units</option>
                    <option value="Boxes">Boxes</option>
                    <option value="Buckets">Buckets</option>
                    <option value="Tins">Tins</option>
                    <option value="Rolls">Rolls</option>
                  </select>
                </div>

                {/* Min Stock Alert */}
                <div className="flex flex-col gap-1">
                  <label className="text-text-muted font-medium">Min Stock Alert Level</label>
                  <input
                    type="number"
                    min="0"
                    value={formMinStock}
                    onChange={(e) => setFormMinStock(Number(e.target.value))}
                    className="glass-input font-mono"
                  />
                </div>

                {/* Unit Price */}
                <div className="flex flex-col gap-1">
                  <label className="text-text-muted font-medium">Unit Price (₹) *</label>
                  <input
                    type="number"
                    min="0"
                    value={formUnitPrice}
                    onChange={(e) => setFormUnitPrice(Number(e.target.value))}
                    className="glass-input font-mono font-bold"
                    required
                  />
                </div>

                {/* Description */}
                <div className="flex flex-col gap-1 sm:col-span-2">
                  <label className="text-text-muted font-medium">Specifications / Notes</label>
                  <textarea
                    rows={2}
                    placeholder="Optional item details..."
                    value={formDescription}
                    onChange={(e) => setFormDescription(e.target.value)}
                    className="glass-input resize-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-glass-border/40 mt-1">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="glass-button py-2 px-3 rounded-lg text-text-muted hover:text-text-primary cursor-pointer font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="glass-button primary py-2 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold cursor-pointer shadow-xs"
                >
                  {editingProduct ? 'Save Changes' : 'Create Product'}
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
    </div>
  );
}
