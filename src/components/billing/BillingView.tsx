'use client';

import React, { useState } from 'react';
import { 
  Search, 
  ShoppingCart, 
  Plus, 
  Minus, 
  Trash2, 
  Receipt,
  Printer,
  X,
  CreditCard,
  User,
  Tags,
  AlertTriangle
} from 'lucide-react';
import { 
  Product, 
  CartItem, 
  Sale,
  formatCurrency 
} from '../../lib/data';
import GSTInvoice from './GSTInvoice';

interface BillingViewProps {
  products: Product[];
  onRecordSale: (saleData: Omit<Sale, 'id' | 'invoiceNo' | 'date' | 'branch'>) => Sale;
  userRole?: 'superadmin' | 'branchadmin';
}

const CATEGORIES = ['All', 'Boards', 'Laminates', 'Hardware', 'Adhesives'];

export default function BillingView({ products, onRecordSale, userRole }: BillingViewProps) {
  if (userRole === 'superadmin') {
    return (
      <div className="p-8 text-center glass-panel flex flex-col items-center justify-center gap-4 min-h-[400px] animate-[fadeIn_0.4s_ease-out]">
        <div className="w-16 h-16 rounded-full bg-accent-amber/12 border border-accent-amber/20 flex items-center justify-center text-accent-amber animate-pulse">
          <AlertTriangle size={32} />
        </div>
        <h3 className="text-xl font-bold text-text-primary">Super Admin POS Lock</h3>
        <p className="text-sm text-text-secondary max-w-md leading-relaxed">
          Billing checkouts can only be processed by localized Branch Admins. Please select a **Branch Admin** from the header role dropdown to start checkout and invoice generation.
        </p>
      </div>
    );
  }
  // Search and Category filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Checkout inputs
  const [customerName, setCustomerName] = useState('');
  const [buyerAddress, setBuyerAddress] = useState('');
  const [buyerGstin, setBuyerGstin] = useState('');
  const [buyerState, setBuyerState] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'Cash' | 'Card' | 'NetBanking'>('UPI');
  const [discountInput, setDiscountInput] = useState<number>(0);

  // Cart state
  const [cart, setCart] = useState<CartItem[]>([]);

  // Invoice Modal state
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [currentInvoice, setCurrentInvoice] = useState<Sale | null>(null);

  // Filter products list
  const filteredProducts = products.filter(p => {
    const matchesSearch = 
      p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
      p.code.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'All' || p.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  // Cart Handlers
  const addToCart = (product: Product) => {
    // Check stock availability
    if (product.stock <= 0) {
      alert(`Product ${product.name} is out of stock!`);
      return;
    }

    const existingCartItem = cart.find(item => item.product.id === product.id);

    if (existingCartItem) {
      if (existingCartItem.quantity >= product.stock) {
        alert(`Cannot add more. Only ${product.stock} units available in stock.`);
        return;
      }
      setCart(cart.map(item => 
        item.product.id === product.id 
          ? { ...item, quantity: item.quantity + 1, totalPrice: (item.quantity + 1) * product.unitPrice }
          : item
      ));
    } else {
      setCart([...cart, {
        product,
        quantity: 1,
        selectedThickness: product.thickness,
        selectedSize: product.size,
        totalPrice: product.unitPrice
      }]);
    }
  };

  const updateQuantity = (productId: string, delta: number) => {
    const item = cart.find(i => i.product.id === productId);
    if (!item) return;

    const newQty = item.quantity + delta;

    if (newQty <= 0) {
      removeFromCart(productId);
      return;
    }

    if (newQty > item.product.stock) {
      alert(`Only ${item.product.stock} units available in stock.`);
      return;
    }

    setCart(cart.map(i => 
      i.product.id === productId 
        ? { ...i, quantity: newQty, totalPrice: newQty * i.product.unitPrice }
        : i
    ));
  };

  const removeFromCart = (productId: string) => {
    setCart(cart.filter(item => item.product.id !== productId));
  };

  // Calculations
  const subtotal = cart.reduce((sum, item) => sum + item.totalPrice, 0);
  const tax = Math.round((subtotal - discountInput) * 0.18); // 18% GST typical for raw materials
  const total = Math.max(0, subtotal - discountInput + tax);

  // Checkout Finalize
  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (cart.length === 0) {
      alert('Cart is empty. Please select products first.');
      return;
    }

    if (!customerName.trim()) {
      alert('Please enter a Customer / Client Name.');
      return;
    }

    // Prepare Sale Items format
    const saleItems = cart.map(item => ({
      productId: item.product.id,
      name: `${item.product.name} (${item.product.thickness !== 'N/A' ? item.product.thickness : item.product.size})`,
      quantity: item.quantity,
      unitPrice: item.product.unitPrice,
      totalPrice: item.totalPrice
    }));

    // Record the Sale globally (reduces stock and populates invoices ledger)
    const newSale = onRecordSale({
      customerName,
      items: saleItems,
      subtotal,
      tax,
      discount: discountInput,
      total,
      paymentMethod,
      buyerAddress: buyerAddress.trim() || undefined,
      buyerGstin: buyerGstin.trim() || undefined,
      buyerState: buyerState.trim() || undefined
    });

    // Save generated invoice details to show in modal
    setCurrentInvoice(newSale);
    setInvoiceModalOpen(true);
  };

  const resetBilling = () => {
    setCart([]);
    setCustomerName('');
    setBuyerAddress('');
    setBuyerGstin('');
    setBuyerState('');
    setDiscountInput(0);
    setPaymentMethod('UPI');
    setInvoiceModalOpen(false);
    setCurrentInvoice(null);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] gap-6 min-h-[calc(100vh-var(--header-height)-4rem)] animate-[fadeIn_0.4s_ease-out]">
      {/* Left: Product Selector panel */}
      <div className="p-6 flex flex-col gap-5 h-max glass-panel">
        <div className="text-lg font-semibold text-text-primary flex items-center gap-2">
          <ShoppingCart size={20} className="text-gradient-cyan-purple" />
          <span>Product Selector</span>
        </div>

        {/* Mini Product Search */}
        <div className="flex items-center bg-black/5 dark:bg-black/25 border border-glass-border rounded-lg px-4 py-2.5 gap-2">
          <Search size={16} className="text-text-muted" />
          <input 
            type="text" 
            placeholder="Search catalog by name or code..." 
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="border-none bg-transparent text-sm w-full text-text-primary outline-none"
          />
        </div>

        {/* Category Tabs */}
        <div className="flex gap-2 flex-wrap">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-full text-xs font-medium border border-glass-border bg-white/2 text-text-secondary transition-all hover:bg-white/8 hover:text-text-primary ${
                selectedCategory === cat ? 'bg-accent-cyan-glow! text-accent-cyan! border-accent-cyan!' : ''
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* Product Catalog Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 max-h-[480px] overflow-y-auto scrollbar-none pr-1">
          {filteredProducts.map(p => {
            const isOutOfStock = p.stock === 0;
            const isLowStock = p.stock > 0 && p.stock <= p.minStock;

            return (
              <div key={p.id} className="p-4 bg-black/5 dark:bg-black/20 border border-glass-border rounded-xl flex flex-col gap-2 transition-all duration-150 hover:border-white/15 hover:translate-y-[-2px] hover:bg-black/10 dark:hover:bg-white/2">
                <span className="text-[0.7rem] uppercase text-text-muted font-semibold">{p.category}</span>
                <span className="text-sm font-semibold text-text-primary leading-snug min-h-[2.6rem] line-clamp-2">{p.name}</span>
                
                <div className="text-xs text-text-muted flex justify-between">
                  <span>{p.thickness !== 'N/A' ? p.thickness : p.size}</span>
                  <span style={{ 
                    color: isOutOfStock ? 'var(--color-accent-rose)' : isLowStock ? 'var(--color-accent-amber)' : 'var(--color-text-muted)'
                  }}>
                    {isOutOfStock ? 'Out of stock' : `${p.stock} left`}
                  </span>
                </div>
                
                <span className="text-base font-bold text-accent-cyan">{formatCurrency(p.unitPrice)}</span>
                
                <button
                  onClick={() => addToCart(p)}
                  disabled={isOutOfStock}
                  className="w-full py-2 px-3 text-xs bg-glass-bg border border-glass-border rounded-lg flex items-center justify-center gap-1 text-text-primary transition-all duration-150 hover:not-disabled:bg-accent-cyan hover:not-disabled:border-accent-cyan hover:not-disabled:text-black hover:not-disabled:shadow-[0_0_10px_var(--color-accent-cyan-glow)] disabled:opacity-40 disabled:cursor-not-allowed mt-auto"
                >
                  <Plus size={14} />
                  Add to Bill
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: Cart & Checkout Form */}
      <div className="p-6 flex flex-col gap-5 h-max glass-panel">
        <div className="text-lg font-semibold text-text-primary flex items-center gap-2">
          <Receipt size={20} className="text-gradient-cyan-purple" />
          <span>Active Billing Sheet</span>
        </div>

        <form onSubmit={handleCheckout} className="flex flex-col gap-5">
          {/* Customer Input */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-text-secondary">
              <User size={14} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'text-bottom' }} />
              Client / Project Name
            </span>
            <input 
              type="text" 
              placeholder="e.g. Aura Interiors, Villa site #2"
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="glass-input"
              required
            />
          </div>

          {/* Optional GST Details */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1.5">
              <span className="text-[0.7rem] font-semibold text-text-secondary">GSTIN / UIN (Optional)</span>
              <input 
                type="text" 
                placeholder="e.g. 20BDNPS5835A1ZQ"
                value={buyerGstin}
                onChange={(e) => setBuyerGstin(e.target.value)}
                className="glass-input text-xs"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <span className="text-[0.7rem] font-semibold text-text-secondary">State & Code (Optional)</span>
              <input 
                type="text" 
                placeholder="e.g. Jharkhand, Code: 20"
                value={buyerState}
                onChange={(e) => setBuyerState(e.target.value)}
                className="glass-input text-xs"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <span className="text-[0.7rem] font-semibold text-text-secondary">Billing & Shipping Address (Optional)</span>
            <textarea 
              placeholder="Enter complete billing address..."
              value={buyerAddress}
              onChange={(e) => setBuyerAddress(e.target.value)}
              className="glass-input text-xs h-16 resize-none"
            />
          </div>

          {/* Cart list items */}
          <span className="text-xs font-semibold text-text-secondary">Items Added</span>
          <div className="flex flex-col gap-3 max-h-[280px] overflow-y-auto scrollbar-none pr-1 border-b border-glass-border pb-4">
            {cart.length === 0 ? (
              <div className="p-8 text-center text-text-muted text-xs">
                Cart is empty. Click "+ Add to Bill" on items to generate invoice.
              </div>
            ) : (
              cart.map((item) => (
                <div key={item.product.id} className="flex items-center justify-between bg-white/1.5 border border-glass-border p-3 rounded-lg gap-2">
                  <div className="flex flex-col gap-0.5 flex-1">
                    <span className="text-xs sm:text-sm font-semibold text-text-primary">{item.product.name}</span>
                    <span className="text-xs text-text-muted">{item.product.code} | {item.selectedThickness !== 'N/A' ? item.selectedThickness : item.selectedSize}</span>
                    <span className="text-xs text-text-secondary">
                      {item.quantity} x {formatCurrency(item.product.unitPrice)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button 
                      type="button"
                      className="w-6 h-6 rounded bg-white/5 border border-glass-border flex items-center justify-center text-text-secondary"
                      onClick={() => updateQuantity(item.product.id, -1)}
                    >
                      <Minus size={12} />
                    </button>
                    <span className="text-sm font-semibold min-w-[20px] text-center">{item.quantity}</span>
                    <button 
                      type="button"
                      className="w-6 h-6 rounded bg-white/5 border border-glass-border flex items-center justify-center text-text-secondary"
                      onClick={() => updateQuantity(item.product.id, 1)}
                    >
                      <Plus size={12} />
                    </button>
                  </div>

                  <button 
                    type="button" 
                    className="text-accent-rose p-1 hover:text-accent-rose-hover transition-colors"
                    onClick={() => removeFromCart(item.product.id)}
                    aria-label="Remove item"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Checkout Totals Summary */}
          <div className="flex flex-col gap-2.5 p-4 bg-black/3 dark:bg-black/15 rounded-lg border border-glass-border">
            <div className="flex justify-between text-xs sm:text-sm text-text-secondary">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            
            <div className="flex justify-between text-xs sm:text-sm text-text-secondary">
              <span className="flex items-center gap-1">
                <Tags size={14} /> Discount (₹)
              </span>
              <input 
                type="number"
                min="0"
                max={subtotal}
                value={discountInput || ''}
                onChange={(e) => setDiscountInput(Number(e.target.value))}
                placeholder="0"
                className="max-w-[100px] text-right border-b border-glass-border p-0.5 outline-none bg-transparent"
              />
            </div>

            <div className="flex justify-between text-xs sm:text-sm text-text-secondary">
              <span>Estimated GST (18%)</span>
              <span>{formatCurrency(tax)}</span>
            </div>

            <div className="flex justify-between text-lg font-bold text-text-primary border-t border-glass-border pt-2.5 mt-1">
              <span>Grand Total</span>
              <span className="text-gradient-cyan-purple">{formatCurrency(total)}</span>
            </div>
          </div>

          {/* Payment selector */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-text-secondary">
              <CreditCard size={14} style={{ display: 'inline', marginRight: '4px', verticalAlign: 'text-bottom' }} />
              Payment Mode
            </span>
            <div className="flex items-center bg-black/5 dark:bg-black/25 border border-glass-border rounded-lg px-4 py-2.5 gap-2 w-full">
              <select 
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as any)}
                className="border-none bg-transparent text-sm w-full text-text-primary outline-none cursor-pointer"
              >
                <option value="UPI" className="bg-bg-secondary text-text-primary">UPI / GPay / PhonePe</option>
                <option value="Cash" className="bg-bg-secondary text-text-primary">Cash in Hand</option>
                <option value="Card" className="bg-bg-secondary text-text-primary">POS Card Terminal</option>
                <option value="NetBanking" className="bg-bg-secondary text-text-primary">Bank IMPS / RTGS</option>
              </select>
            </div>
          </div>

          {/* Action trigger button */}
          <button 
            type="submit" 
            disabled={cart.length === 0}
            className="glass-button primary w-full justify-center mt-4 p-3"
          >
            <Receipt size={18} />
            Generate Bill & Checkout
          </button>
        </form>
      </div>

      {/* Invoice Modal Overlay */}
      {invoiceModalOpen && currentInvoice && (
        <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-[1000] flex items-center justify-center p-4 overflow-y-auto print:p-0 print:bg-white animate-[fadeIn_0.25s_ease-out]">
          <div className="w-full max-w-[840px] bg-white text-slate-800 rounded-xl shadow-2xl overflow-hidden print:shadow-none print:rounded-none animate-[scaleUp_0.3s_cubic-bezier(0.34,1.56,0.64,1)]">
            <div className="bg-[#0f172a] text-white p-4 flex justify-between items-center print:hidden">
              <div className="flex flex-col">
                <span className="text-sm font-extrabold tracking-wider text-accent-cyan">GST TAX INVOICE GENERATED</span>
                <span className="text-[0.65rem] text-slate-400">Invoice: {currentInvoice.invoiceNo}</span>
              </div>
              <button 
                onClick={resetBilling}
                className="text-slate-400 hover:text-white p-1"
                aria-label="Close modal"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scrollable invoice wrapper for modal view */}
            <div className="p-6 overflow-y-auto max-h-[70vh] flex justify-center bg-slate-100 print:p-0 print:bg-white print:max-h-none print:overflow-visible">
              <GSTInvoice sale={currentInvoice} products={products} />
            </div>

            <div className="flex justify-end gap-3 p-4 bg-slate-50 border-t border-slate-200 print:hidden">
              <button 
                onClick={handlePrint}
                className="border border-slate-300 text-slate-600 py-2 px-4 rounded-md font-semibold text-xs sm:text-sm transition-all hover:bg-slate-100 flex items-center gap-1.5 cursor-pointer"
              >
                <Printer size={16} />
                Print Invoice
              </button>
              <button 
                onClick={resetBilling}
                className="bg-[#0f172a] text-white py-2 px-4 rounded-md font-semibold text-xs sm:text-sm transition-all hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer"
              >
                <X size={16} />
                Close & New Bill
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
