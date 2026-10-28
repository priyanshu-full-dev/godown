'use client';

import React, { useState } from 'react';
import { 
  Search, 
  Plus, 
  AlertTriangle,
  FolderOpen,
  ArrowUpDown,
  Layers,
  PlusCircle,
  X,
  Check,
  Edit2
} from 'lucide-react';
import { Product, formatCurrency } from '../../lib/data';

interface InventoryViewProps {
  products: Product[];
  onUpdateStock: (productId: string, newStock: number) => void;
  onAddNewProduct?: (productData: Omit<Product, 'id'>) => void;
  onUpdatePrice?: (productId: string, newPrice: number) => void;
}

export default function InventoryView({ 
  products, 
  onUpdateStock,
  onAddNewProduct,
  onUpdatePrice
}: InventoryViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [stockFilter, setStockFilter] = useState('All');
  const [sortField, setSortField] = useState<'name' | 'stock' | 'price'>('name');
  const [sortAscending, setSortAscending] = useState(true);

  // Add Product Form State
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newProdName, setNewProdName] = useState('');
  const [newProdCode, setNewProdCode] = useState('');
  const [newProdCategory, setNewProdCategory] = useState<'Boards' | 'Laminates' | 'Hardware' | 'Adhesives'>('Boards');
  const [newProdThickness, setNewProdThickness] = useState('');
  const [newProdSize, setNewProdSize] = useState('');
  const [newProdPrice, setNewProdPrice] = useState<number | ''>('');
  const [newProdStock, setNewProdStock] = useState<number | ''>('');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [successMsg, setSuccessMsg] = useState(false);

  // Inline Price Edit State
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [editingPriceValue, setEditingPriceValue] = useState<number | ''>('');

  const startEditingPrice = (productId: string, currentPrice: number) => {
    setEditingProductId(productId);
    setEditingPriceValue(currentPrice);
  };

  const saveEditedPrice = (productId: string) => {
    if (editingPriceValue === '' || Number(editingPriceValue) <= 0) {
      alert('Please enter a valid price greater than 0.');
      return;
    }
    if (onUpdatePrice) {
      onUpdatePrice(productId, Number(editingPriceValue));
    }
    setEditingProductId(null);
    setEditingPriceValue('');
  };

  const cancelEditingPrice = () => {
    setEditingProductId(null);
    setEditingPriceValue('');
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newProdName.trim() || !newProdCode.trim() || newProdPrice === '' || newProdStock === '') {
      alert('Please fill in all required fields.');
      return;
    }

    if (onAddNewProduct) {
      onAddNewProduct({
        name: newProdName,
        code: newProdCode,
        category: newProdCategory,
        thickness: newProdThickness || 'N/A',
        size: newProdSize || 'N/A',
        unitPrice: Number(newProdPrice),
        stock: Number(newProdStock),
        minStock: 10, // Default to a standard minimum alert level of 10 units
        description: newProdDesc || `${newProdName} material specification`
      });
    }

    // Reset Form
    setNewProdName('');
    setNewProdCode('');
    setNewProdCategory('Boards');
    setNewProdThickness('');
    setNewProdSize('');
    setNewProdPrice('');
    setNewProdStock('');
    setNewProdDesc('');
    
    setSuccessMsg(true);
    setTimeout(() => {
      setSuccessMsg(false);
      setIsCreateModalOpen(false);
    }, 1200);
  };

  // Filters logic
  const filteredProducts = products.filter(p => {
    const matchesSearch = 
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      p.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.description.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = categoryFilter === 'All' || p.category === categoryFilter;

    let matchesStock = true;
    if (stockFilter === 'In Stock') {
      matchesStock = p.stock > p.minStock;
    } else if (stockFilter === 'Low Stock') {
      matchesStock = p.stock > 0 && p.stock <= p.minStock;
    } else if (stockFilter === 'Out of Stock') {
      matchesStock = p.stock === 0;
    }

    return matchesSearch && matchesCategory && matchesStock;
  });

  // Sorting logic
  const sortedProducts = [...filteredProducts].sort((a, b) => {
    let compA: string | number = '';
    let compB: string | number = '';

    if (sortField === 'name') {
      compA = a.name;
      compB = b.name;
    } else if (sortField === 'stock') {
      compA = a.stock;
      compB = b.stock;
    } else if (sortField === 'price') {
      compA = a.unitPrice;
      compB = b.unitPrice;
    }

    if (typeof compA === 'string' && typeof compB === 'string') {
      return sortAscending ? compA.localeCompare(compB) : compB.localeCompare(compA);
    } else if (typeof compA === 'number' && typeof compB === 'number') {
      return sortAscending ? compA - compB : compB - compA;
    }
    return 0;
  });

  const handleSort = (field: 'name' | 'stock' | 'price') => {
    if (sortField === field) {
      setSortAscending(!sortAscending);
    } else {
      setSortField(field);
      setSortAscending(true);
    }
  };

  const getStockBadge = (stock: number, minStock: number) => {
    if (stock === 0) {
      return <span className="px-2.5 py-1 rounded text-xs font-semibold inline-block bg-accent-rose/12 text-accent-rose border border-accent-rose/20">Out of Stock</span>;
    } else if (stock <= minStock) {
      return <span className="px-2.5 py-1 rounded text-xs font-semibold inline-block bg-accent-amber/12 text-accent-amber border border-accent-amber/20">Low Stock ({stock})</span>;
    } else {
      return <span className="px-2.5 py-1 rounded text-xs font-semibold inline-block bg-accent-emerald/12 text-accent-emerald border border-accent-emerald/20">In Stock</span>;
    }
  };

  return (
    <div className="flex flex-col gap-6 animate-[fadeIn_0.4s_ease-out]">
      {/* Search & Filter Header Panel */}
      <div className="flex gap-4 flex-wrap items-center justify-between p-5 mb-4 glass-panel">
        <div className="flex gap-4 flex-wrap flex-1">
          {/* Search Box */}
          <div className="flex items-center bg-black/25 border border-glass-border rounded-lg px-4 py-2.5 gap-2 min-w-[250px] flex-1 max-w-[400px]">
            <Search size={18} className="text-text-muted" />
            <input 
              type="text" 
              placeholder="Search PVC, WPC, code, brand..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="border-none bg-transparent text-sm w-full text-text-primary outline-none"
            />
          </div>

          {/* Category Dropdown */}
          <div className="flex items-center bg-black/25 border border-glass-border rounded-lg px-4 py-2.5 gap-2 min-w-[160px]">
            <Layers size={16} className="text-text-muted" />
            <select 
              value={categoryFilter} 
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="border-none bg-transparent text-sm w-full text-text-primary outline-none cursor-pointer"
            >
              <option value="All" className="bg-bg-secondary text-text-primary">All Categories</option>
              <option value="Boards" className="bg-bg-secondary text-text-primary">Boards (PVC, WPC)</option>
              <option value="Laminates" className="bg-bg-secondary text-text-primary">Laminates & Acrylic</option>
              <option value="Hardware" className="bg-bg-secondary text-text-primary">Hardware Fittings</option>
              <option value="Adhesives" className="bg-bg-secondary text-text-primary">Adhesives</option>
            </select>
          </div>

          {/* Stock Level Dropdown */}
          <div className="flex items-center bg-black/25 border border-glass-border rounded-lg px-4 py-2.5 gap-2 min-w-[160px]">
            <AlertTriangle size={16} className="text-text-muted" />
            <select 
              value={stockFilter} 
              onChange={(e) => setStockFilter(e.target.value)}
              className="border-none bg-transparent text-sm w-full text-text-primary outline-none cursor-pointer"
            >
              <option value="All" className="bg-bg-secondary text-text-primary">All Stock Levels</option>
              <option value="In Stock" className="bg-bg-secondary text-text-primary">In Stock</option>
              <option value="Low Stock" className="bg-bg-secondary text-text-primary">Low Stock</option>
              <option value="Out of Stock" className="bg-bg-secondary text-text-primary">Out of Stock</option>
            </select>
          </div>
        </div>

        {/* Add Product Button */}
        <button
          onClick={() => setIsCreateModalOpen(true)}
          className="glass-button primary py-2.5 px-5 flex items-center gap-2"
        >
          <Plus size={18} />
          <span>Add Product</span>
        </button>
      </div>

      {/* Products Table */}
      <div className="glass-panel p-2">
        <div className="overflow-x-auto w-full">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr>
                <th style={{ cursor: 'pointer' }} onClick={() => handleSort('name')} className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">
                  Product Details <ArrowUpDown size={12} className="ml-1 inline-block" />
                </th>
                <th className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Category</th>
                <th className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Specs (Size/Thick)</th>
                <th style={{ cursor: 'pointer' }} onClick={() => handleSort('price')} className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">
                  Unit Price <ArrowUpDown size={12} className="ml-1 inline-block" />
                </th>
                <th style={{ cursor: 'pointer' }} onClick={() => handleSort('stock')} className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">
                  Stock Level <ArrowUpDown size={12} className="ml-1 inline-block" />
                </th>
                <th className="p-4 text-xs font-semibold uppercase tracking-wider text-text-muted border-b border-glass-border bg-[#0c0c16]/30">Stock Status</th>
              </tr>
            </thead>
            <tbody>
              {sortedProducts.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="p-12 text-center text-text-muted flex flex-col items-center gap-4">
                      <FolderOpen size={48} className="text-text-muted" />
                      <span>No matching products found. Try relaxing your filters.</span>
                    </div>
                  </td>
                </tr>
              ) : (
                sortedProducts.map((p) => (
                  <tr key={p.id} className="hover:bg-white/1.5">
                    <td className="p-4 text-sm border-b border-white/3 text-text-secondary align-middle">
                      <div className="flex flex-col gap-0.5">
                        <span className="font-semibold text-text-primary">{p.name}</span>
                        <span className="text-xs text-text-muted font-mono">{p.code}</span>
                      </div>
                    </td>
                    <td className="p-4 text-sm border-b border-white/3 text-text-secondary align-middle">
                      <span className="bg-white/5 border border-glass-border px-2.5 py-1 rounded-full text-xs font-medium text-text-secondary">{p.category}</span>
                    </td>
                    <td className="p-4 text-sm border-b border-white/3 text-text-secondary align-middle">
                      <div className="text-xs">
                        <div>Size: {p.size}</div>
                        {p.thickness !== 'N/A' && <div className="text-text-muted">Thick: {p.thickness}</div>}
                      </div>
                    </td>
                    <td className="p-4 text-sm border-b border-white/3 text-text-secondary align-middle">
                      {editingProductId === p.id ? (
                        <div className="flex items-center gap-1.5">
                          <input
                            type="number"
                            min="1"
                            value={editingPriceValue}
                            onChange={(e) => setEditingPriceValue(e.target.value ? Number(e.target.value) : '')}
                            className="bg-black/40 border border-glass-border rounded px-1.5 py-1 text-xs w-20 text-text-primary outline-none font-semibold"
                          />
                          <button
                            onClick={() => saveEditedPrice(p.id)}
                            className="p-1 text-accent-emerald hover:bg-white/5 rounded transition-all"
                            title="Save"
                          >
                            <Check size={14} />
                          </button>
                          <button
                            onClick={cancelEditingPrice}
                            className="p-1 text-accent-rose hover:bg-white/5 rounded transition-all"
                            title="Cancel"
                          >
                            <X size={14} />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2 group">
                          <span className="font-semibold text-text-primary">{formatCurrency(p.unitPrice)}</span>
                          <button
                            onClick={() => startEditingPrice(p.id, p.unitPrice)}
                            className="p-1 text-text-muted hover:text-text-primary rounded opacity-0 group-hover:opacity-100 focus:opacity-100 transition-all"
                            title="Edit Price"
                          >
                            <Edit2 size={12} />
                          </button>
                        </div>
                      )}
                    </td>
                    <td className="p-4 text-sm border-b border-white/3 text-text-secondary align-middle">
                      <span className="font-semibold text-text-primary pl-4">{p.stock}</span>
                    </td>
                    <td className="p-4 text-sm border-b border-white/3 text-text-secondary align-middle">
                      {getStockBadge(p.stock, p.minStock)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dynamic Product Registration Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[1000] flex items-center justify-center p-4">
          <div className="w-full max-w-[580px] bg-bg-secondary text-text-primary rounded-xl border border-glass-border shadow-2xl overflow-hidden animate-[scaleUp_0.25s_ease-out]">
            <div className="bg-bg-tertiary px-6 py-4 border-b border-glass-border flex justify-between items-center">
              <div className="flex items-center gap-2">
                <PlusCircle size={20} className="text-accent-cyan" />
                <span className="text-base font-bold text-text-primary">Add New Product to Catalog</span>
              </div>
              <button onClick={() => setIsCreateModalOpen(false)} className="text-text-muted hover:text-text-primary p-1">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 flex flex-col gap-4">
              {successMsg && (
                <div className="flex items-center gap-2 bg-accent-emerald/15 border border-accent-emerald/20 text-accent-emerald px-4 py-3 rounded-lg text-sm">
                  <Check size={16} />
                  <span>Product registered successfully in database!</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Product Name */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-text-secondary">Product Name *</span>
                  <input
                    type="text"
                    placeholder="e.g. Royal Blue Laminate"
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                    className="glass-input w-full font-medium"
                    required
                  />
                </div>

                {/* Product Code */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-text-secondary">Item Code *</span>
                  <input
                    type="text"
                    placeholder="e.g. LAM-RB-1MM"
                    value={newProdCode}
                    onChange={(e) => setNewProdCode(e.target.value)}
                    className="glass-input w-full font-mono"
                    required
                  />
                </div>

                {/* Category Selection */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-text-secondary">Category *</span>
                  <div className="flex items-center bg-black/25 border border-glass-border rounded-lg px-3 py-2 gap-2">
                    <select
                      value={newProdCategory}
                      onChange={(e) => setNewProdCategory(e.target.value as any)}
                      className="w-full bg-transparent text-sm text-text-primary outline-none cursor-pointer"
                    >
                      <option value="Boards" className="bg-bg-secondary text-text-primary">Boards</option>
                      <option value="Laminates" className="bg-bg-secondary text-text-primary">Laminates</option>
                      <option value="Hardware" className="bg-bg-secondary text-text-primary">Hardware</option>
                      <option value="Adhesives" className="bg-bg-secondary text-text-primary">Adhesives</option>
                    </select>
                  </div>
                </div>

                {/* Price */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-text-secondary">Unit Price (INR) *</span>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 1500"
                    value={newProdPrice}
                    onChange={(e) => setNewProdPrice(e.target.value ? Number(e.target.value) : '')}
                    className="glass-input w-full font-semibold"
                    required
                  />
                </div>

                {/* Thickness */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-text-secondary">Thickness specs (optional)</span>
                  <input
                    type="text"
                    placeholder="e.g. 18mm, 1mm or N/A"
                    value={newProdThickness}
                    onChange={(e) => setNewProdThickness(e.target.value)}
                    className="glass-input w-full"
                  />
                </div>

                {/* Size */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-text-secondary">Dimensions specs (optional)</span>
                  <input
                    type="text"
                    placeholder="e.g. 8ft x 4ft or N/A"
                    value={newProdSize}
                    onChange={(e) => setNewProdSize(e.target.value)}
                    className="glass-input w-full"
                  />
                </div>

                {/* Initial Stock */}
                <div className="flex flex-col gap-1.5">
                  <span className="text-xs font-semibold text-text-secondary">Initial Stock *</span>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 50"
                    value={newProdStock}
                    onChange={(e) => setNewProdStock(e.target.value ? Number(e.target.value) : '')}
                    className="glass-input w-full"
                    required
                  />
                </div>
              </div>

              {/* Description */}
              <div className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-text-secondary">Short Description</span>
                <textarea
                  placeholder="Additional material notes..."
                  value={newProdDesc}
                  onChange={(e) => setNewProdDesc(e.target.value)}
                  className="glass-input w-full min-h-[60px] max-h-[100px] resize-y"
                />
              </div>

              {/* Actions */}
              <div className="flex gap-3 justify-end mt-4 pt-4 border-t border-glass-border">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="glass-button text-xs py-2 px-4"
                >
                  Cancel
                </button>
                <button type="submit" className="glass-button primary text-xs py-2 px-4">
                  Save Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
