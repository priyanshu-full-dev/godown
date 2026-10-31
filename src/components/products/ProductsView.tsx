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
  Layers
} from 'lucide-react';
import { Product } from '../../lib/data';

interface ProductsViewProps {
  products: Product[];
  onAddProduct: (product: Omit<Product, 'id'>) => Promise<void>;
  onUpdateProduct: (product: Product) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
}

const CATEGORY_COLORS: Record<string, { badge: string; dot: string }> = {
  Boards: {
    badge: 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/20',
    dot: 'bg-blue-500'
  },
  Laminates: {
    badge: 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/20',
    dot: 'bg-purple-500'
  },
  Hardware: {
    badge: 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20',
    dot: 'bg-amber-500'
  },
  Adhesives: {
    badge: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
    dot: 'bg-emerald-500'
  }
};

export default function ProductsView({
  products,
  onAddProduct,
  onUpdateProduct,
  onDeleteProduct
}: ProductsViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | Product['category']>('All');
  const [stockFilter, setStockFilter] = useState<'All' | 'in_stock' | 'low_stock' | 'out_of_stock'>('All');

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  // Form Fields
  const [formName, setFormName] = useState('');
  const [formCode, setFormCode] = useState('');
  const [formCategory, setFormCategory] = useState<Product['category']>('Boards');
  const [formThickness, setFormThickness] = useState('');
  const [formSize, setFormSize] = useState('');
  const [formStock, setFormStock] = useState<number>(0);
  const [formMinStock, setFormMinStock] = useState<number>(10);
  const [formUnitPrice, setFormUnitPrice] = useState<number>(0);
  const [formDescription, setFormDescription] = useState('');
  const [formBranch, setFormBranch] = useState<'Delhi' | 'Mumbai' | 'Bangalore'>('Delhi');

  // Delete Confirmation State
  const [deletingProductId, setDeletingProductId] = useState<string | null>(null);

  // KPI Calculations
  const totalProducts = products.length;
  const lowStockProducts = useMemo(() => {
    return products.filter(p => p.stock > 0 && p.stock <= p.minStock);
  }, [products]);
  const outOfStockProducts = useMemo(() => {
    return products.filter(p => p.stock === 0);
  }, [products]);
  const inStockProducts = useMemo(() => {
    return products.filter(p => p.stock > p.minStock);
  }, [products]);
  const totalInventoryValue = useMemo(() => {
    return products.reduce((sum, p) => sum + (p.stock * p.unitPrice), 0);
  }, [products]);

  // Filtered Products
  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchesSearch = 
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.description && p.description.toLowerCase().includes(searchTerm.toLowerCase()));

      const matchesCategory = categoryFilter === 'All' || p.category === categoryFilter;

      let matchesStock = true;
      if (stockFilter === 'in_stock') matchesStock = p.stock > p.minStock;
      if (stockFilter === 'low_stock') matchesStock = p.stock > 0 && p.stock <= p.minStock;
      if (stockFilter === 'out_of_stock') matchesStock = p.stock === 0;

      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [products, searchTerm, categoryFilter, stockFilter]);

  // Open Modal for Add
  const handleOpenAdd = () => {
    setEditingProduct(null);
    setFormName('');
    setFormCode(`PRD-${Math.floor(100 + Math.random() * 900)}`);
    setFormCategory('Boards');
    setFormThickness('18mm');
    setFormSize('8ft x 4ft');
    setFormStock(50);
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
    setFormThickness(product.thickness || '');
    setFormSize(product.size || '');
    setFormStock(product.stock);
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

    if (editingProduct) {
      await onUpdateProduct({
        ...editingProduct,
        name: formName.trim(),
        code: formCode.trim().toUpperCase(),
        category: formCategory,
        thickness: formThickness.trim(),
        size: formSize.trim(),
        stock: Number(formStock),
        minStock: Number(formMinStock),
        unitPrice: Number(formUnitPrice),
        description: formDescription.trim(),
        branch: formBranch
      });
    } else {
      await onAddProduct({
        name: formName.trim(),
        code: formCode.trim().toUpperCase(),
        category: formCategory,
        thickness: formThickness.trim(),
        size: formSize.trim(),
        stock: Number(formStock),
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
    <div className="flex flex-col gap-3 sm:gap-4 animate-[fadeIn_0.25s_ease-out]">
      {/* Top Header Controls: Title & Add Product Button */}
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-text-primary tracking-tight">
            Warehouse Products
          </h2>
          <p className="text-xs text-text-muted hidden sm:block">
            Manage inventory stock, categories, SKUs, and pricing in real time.
          </p>
        </div>

        <button
          onClick={handleOpenAdd}
          className="glass-button primary text-xs py-1.5 px-3 flex items-center gap-1.5 rounded-xl font-semibold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-xs"
        >
          <Plus size={15} />
          <span>Add Product</span>
        </button>
      </div>

      {/* KPI Stats Bar (4 Compact Cards) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 sm:gap-3">
        {/* Total Products */}
        <div className="glass-panel p-3 rounded-xl flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-blue-500/15 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
            <Package size={17} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] font-medium text-text-muted truncate">Total Products</span>
            <span className="text-base sm:text-lg font-bold text-text-primary leading-tight">{totalProducts}</span>
          </div>
        </div>

        {/* In Stock */}
        <div className="glass-panel p-3 rounded-xl flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 size={17} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] font-medium text-emerald-600 dark:text-emerald-400 truncate">In Stock</span>
            <span className="text-base sm:text-lg font-bold text-emerald-600 dark:text-emerald-400 leading-tight">
              {inStockProducts.length}
            </span>
          </div>
        </div>

        {/* Low Stock Alerts */}
        <div className="glass-panel p-3 rounded-xl flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <AlertTriangle size={17} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] font-medium text-amber-600 dark:text-amber-400 truncate">Low Stock Alert</span>
            <span className="text-base sm:text-lg font-bold text-amber-600 dark:text-amber-400 leading-tight">
              {lowStockProducts.length}
            </span>
          </div>
        </div>

        {/* Total Inventory Value */}
        <div className="glass-panel p-3 rounded-xl flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-purple-500/15 text-purple-600 dark:text-purple-400 flex items-center justify-center shrink-0">
            <DollarSign size={17} />
          </div>
          <div className="flex flex-col min-w-0">
            <span className="text-[0.68rem] font-medium text-purple-600 dark:text-purple-400 truncate">Total Value</span>
            <span className="text-base sm:text-lg font-bold text-purple-600 dark:text-purple-400 leading-tight">
              ₹{totalInventoryValue.toLocaleString('en-IN')}
            </span>
          </div>
        </div>
      </div>

      {/* Control Filter Bar */}
      <div className="glass-panel p-2 sm:p-2.5 flex flex-col gap-2">
        {/* Row 1: Search & Stock Status Toggle */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
          {/* Search Input */}
          <div className="relative flex-1">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              type="text"
              placeholder="Search by product name, SKU code..."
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
          <div className="inline-flex rounded-lg bg-bg-tertiary border border-glass-border p-0.5 text-xs self-start sm:self-auto shrink-0">
            <button
              onClick={() => setStockFilter('All')}
              className={`px-2 py-1 rounded-md text-[0.68rem] font-medium transition-colors cursor-pointer ${
                stockFilter === 'All'
                  ? 'bg-glass-bg text-text-primary border border-glass-border shadow-xs font-semibold'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              All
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
              Low Stock ({lowStockProducts.length})
            </button>
            <button
              onClick={() => setStockFilter('out_of_stock')}
              className={`px-2 py-1 rounded-md text-[0.68rem] font-medium transition-colors cursor-pointer ${
                stockFilter === 'out_of_stock'
                  ? 'bg-glass-bg text-rose-600 dark:text-rose-400 border border-glass-border shadow-xs font-semibold'
                  : 'text-text-muted hover:text-text-primary'
              }`}
            >
              Out of Stock ({outOfStockProducts.length})
            </button>
          </div>
        </div>

        {/* Row 2: Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 border-t border-glass-border/40 pt-1.5 text-xs scrollbar-none">
          <span className="text-[0.68rem] text-text-muted font-medium shrink-0 flex items-center gap-1 mr-1">
            <Layers size={12} />
            Category:
          </span>
          {(['All', 'Boards', 'Laminates', 'Hardware', 'Adhesives'] as const).map((cat) => {
            const count = cat === 'All' ? products.length : products.filter(p => p.category === cat).length;
            const isActive = categoryFilter === cat;
            return (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-2.5 py-0.5 rounded-full text-[0.68rem] font-medium transition-all shrink-0 cursor-pointer ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-xs font-semibold'
                    : 'bg-bg-tertiary border border-glass-border text-text-muted hover:text-text-primary'
                }`}
              >
                {cat} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Products Table Roster */}
      <div className="glass-panel overflow-hidden rounded-xl border border-glass-border">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-bg-tertiary/60 border-b border-glass-border text-text-muted uppercase text-[0.65rem] font-semibold tracking-wider">
                <th className="py-2.5 px-3">Product Name</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Dimensions / Specs</th>
                <th className="py-2.5 px-3">Stock Level</th>
                <th className="py-2.5 px-3">Unit Price</th>
                <th className="py-2.5 px-3">Inventory Value</th>
                <th className="py-2.5 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-glass-border/40">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-text-muted text-xs">
                    No products found matching your search and filter criteria.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((p) => {
                  const isOut = p.stock === 0;
                  const isLow = p.stock > 0 && p.stock <= p.minStock;
                  const catStyle = CATEGORY_COLORS[p.category] || CATEGORY_COLORS.Boards;

                  const stockBadgeClass = isOut
                    ? 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/20'
                    : isLow
                      ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/20'
                      : 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/20';

                  const stockDotClass = isOut ? 'bg-rose-500' : isLow ? 'bg-amber-500' : 'bg-emerald-500';

                  const stockLabel = isOut ? 'Out of Stock (0)' : isLow ? `${p.stock} units (Low)` : `${p.stock} units`;

                  return (
                    <tr 
                      key={p.id}
                      className="hover:bg-bg-tertiary/40 transition-colors"
                    >
                      {/* Product Name & SKU */}
                      <td className="py-2.5 px-3">
                        <div className="flex flex-col">
                          <span className="font-semibold text-text-primary text-xs">{p.name}</span>
                          <span className="text-[0.65rem] font-mono text-text-muted">{p.code}</span>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-2.5 px-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.65rem] font-medium border ${catStyle.badge}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${catStyle.dot}`} />
                          <span>{p.category}</span>
                        </span>
                      </td>

                      {/* Dimensions / Specs */}
                      <td className="py-2.5 px-3 text-text-secondary text-[0.7rem] font-mono">
                        {p.size || p.thickness ? (
                          <span>{[p.thickness, p.size].filter(Boolean).join(' • ')}</span>
                        ) : (
                          <span className="text-text-muted">Standard</span>
                        )}
                      </td>

                      {/* Stock Level */}
                      <td className="py-2.5 px-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[0.68rem] font-semibold border ${stockBadgeClass}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${stockDotClass}`} />
                          <span>{stockLabel}</span>
                        </span>
                      </td>

                      {/* Unit Price */}
                      <td className="py-2.5 px-3 font-semibold text-text-primary">
                        ₹{p.unitPrice.toLocaleString('en-IN')}
                      </td>

                      {/* Inventory Value */}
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

      {/* Add / Edit Product Modal */}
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
                {editingProduct ? 'Update specifications, pricing and stock level.' : 'Enter new item details to add to inventory.'}
              </p>
            </div>

            <form onSubmit={handleSubmitForm} className="flex flex-col gap-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* Product Name */}
                <div className="flex flex-col gap-1 sm:col-span-2">
                  <label className="text-text-muted font-medium">Product Name *</label>
                  <input
                    type="text"
                    placeholder="e.g. Premium Marine Plywood"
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

                {/* Category */}
                <div className="flex flex-col gap-1">
                  <label className="text-text-muted font-medium">Category *</label>
                  <select
                    value={formCategory}
                    onChange={(e) => setFormCategory(e.target.value as Product['category'])}
                    className="glass-input cursor-pointer font-medium"
                  >
                    <option value="Boards">Boards</option>
                    <option value="Laminates">Laminates</option>
                    <option value="Hardware">Hardware</option>
                    <option value="Adhesives">Adhesives</option>
                  </select>
                </div>

                {/* Thickness */}
                <div className="flex flex-col gap-1">
                  <label className="text-text-muted font-medium">Thickness</label>
                  <input
                    type="text"
                    placeholder="e.g. 18mm, 1mm"
                    value={formThickness}
                    onChange={(e) => setFormThickness(e.target.value)}
                    className="glass-input"
                  />
                </div>

                {/* Size */}
                <div className="flex flex-col gap-1">
                  <label className="text-text-muted font-medium">Size / Dimensions</label>
                  <input
                    type="text"
                    placeholder="e.g. 8ft x 4ft, 50kg"
                    value={formSize}
                    onChange={(e) => setFormSize(e.target.value)}
                    className="glass-input"
                  />
                </div>

                {/* Stock Quantity */}
                <div className="flex flex-col gap-1">
                  <label className="text-text-muted font-medium">Current Stock Quantity *</label>
                  <input
                    type="number"
                    min="0"
                    value={formStock}
                    onChange={(e) => setFormStock(Number(e.target.value))}
                    className="glass-input font-mono font-bold"
                    required
                  />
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

                {/* Branch */}
                <div className="flex flex-col gap-1">
                  <label className="text-text-muted font-medium">Warehouse Branch</label>
                  <select
                    value={formBranch}
                    onChange={(e) => setFormBranch(e.target.value as 'Delhi' | 'Mumbai' | 'Bangalore')}
                    className="glass-input cursor-pointer font-medium"
                  >
                    <option value="Delhi">Delhi Warehouse</option>
                    <option value="Mumbai">Mumbai Warehouse</option>
                    <option value="Bangalore">Bangalore Warehouse</option>
                  </select>
                </div>

                {/* Description */}
                <div className="flex flex-col gap-1 sm:col-span-2">
                  <label className="text-text-muted font-medium">Notes / Specifications</label>
                  <textarea
                    rows={2}
                    placeholder="Optional details or specifications..."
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

      {/* Delete Confirmation Modal */}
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
