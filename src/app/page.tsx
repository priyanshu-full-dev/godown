'use client';

import React, { useState } from 'react';
import AppLayout from '../components/layout/AppLayout';
import DashboardView from '../components/dashboard/DashboardView';
import InventoryView from '../components/inventory/InventoryView';
import BillingView from '../components/billing/BillingView';
import SalesView from '../components/sales/SalesView';
import StockIntakeView from '../components/stock/StockIntakeView';

import { 
  Product, 
  Sale, 
  StockShipment,
  PurchaseOrder,
  DamagedItem,
  INITIAL_PRODUCTS, 
  INITIAL_SALES, 
  INITIAL_STOCK_SHIPMENTS,
  INITIAL_PURCHASE_ORDERS,
  INITIAL_DAMAGED_ITEMS
} from '../lib/data';
import SupplierOrdersView from '../components/orders/SupplierOrdersView';
import GSTReportView from '../components/gst/GSTReportView';
import DamagedProductsView from '../components/inventory/DamagedProductsView';
import MonthlyReportView from '../components/reports/MonthlyReportView';

export default function Home() {
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [products, setProducts] = useState<Product[]>(INITIAL_PRODUCTS);
  const [sales, setSales] = useState<Sale[]>(INITIAL_SALES);
  const [stockShipments, setStockShipments] = useState<StockShipment[]>(INITIAL_STOCK_SHIPMENTS);
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>(INITIAL_PURCHASE_ORDERS);
  const [damagedItems, setDamagedItems] = useState<DamagedItem[]>(INITIAL_DAMAGED_ITEMS);

  // RBAC Roles & Branch states
  const [userRole, setUserRole] = useState<'superadmin' | 'branchadmin'>('superadmin');
  const [selectedBranch, setSelectedBranch] = useState<'All' | 'Delhi' | 'Mumbai' | 'Bangalore'>('All');
  const [currentBranchAdminLocation, setCurrentBranchAdminLocation] = useState<'Delhi' | 'Mumbai' | 'Bangalore'>('Delhi');

  // 1. Live stock updates (manual increment/decrement)
  const handleUpdateStock = (productId: string, newStock: number) => {
    setProducts(prevProducts => 
      prevProducts.map(p => p.id === productId ? { ...p, stock: newStock } : p)
    );
  };

  // 1.5. Dynamic product catalog registration
  const handleAddNewProduct = (newProduct: Omit<Product, 'id'>) => {
    const nextId = `prod-${products.length + 1}-${Date.now()}`;
    const targetBranch = newProduct.branch || (userRole === 'branchadmin' ? currentBranchAdminLocation : (selectedBranch === 'All' ? 'Delhi' : selectedBranch));
    const product: Product = {
      ...newProduct,
      id: nextId,
      branch: targetBranch
    };
    setProducts(prevProducts => [...prevProducts, product]);
  };

  // 1.7. Inline product price modification
  const handleUpdatePrice = (productId: string, newPrice: number) => {
    setProducts(prevProducts =>
      prevProducts.map(p => p.id === productId ? { ...p, unitPrice: newPrice } : p)
    );
  };

  // 2. Billing checkout integration
  const handleRecordSale = (saleData: Omit<Sale, 'id' | 'invoiceNo' | 'date' | 'branch'>) => {
    // Generate Invoice Number
    const nextInvNo = `INV-2026-${String(sales.length + 1).padStart(3, '0')}`;
    const todayStr = new Date().toISOString().split('T')[0];
    const targetBranch = userRole === 'branchadmin' ? currentBranchAdminLocation : 'Delhi';

    const newSale: Sale = {
      ...saleData,
      id: `sale-${sales.length + 1}-${Date.now()}`,
      invoiceNo: nextInvNo,
      date: todayStr,
      branch: targetBranch
    };

    // Deduct stock levels for items sold
    setProducts(prevProducts => {
      return prevProducts.map(p => {
        // Find if this product was part of the sale
        const soldItem = saleData.items.find(item => item.productId === p.id);
        if (soldItem) {
          return {
            ...p,
            stock: Math.max(0, p.stock - soldItem.quantity)
          };
        }
        return p;
      });
    });

    // Save sale records
    setSales(prevSales => [newSale, ...prevSales]);

    return newSale;
  };

  // 4. Record manual/supplier stock inflows
  const handleRecordStockShipment = (
    supplierName: string, 
    date: string, 
    items: { productId: string; quantity: number }[]
  ) => {
    const timeStr = new Date().toLocaleTimeString('en-IN', { 
      hour: '2-digit', 
      minute: '2-digit' 
    });

    const shipmentNo = `SH-2026-${String(stockShipments.length + 1).padStart(3, '0')}`;
    const targetBranch = userRole === 'branchadmin' ? currentBranchAdminLocation : 'Delhi';

    // Map draft items to formal StockShipmentItem layout
    const shipmentItems = items.map(item => {
      const prod = products.find(p => p.id === item.productId);
      return {
        productId: item.productId,
        productName: prod ? prod.name : 'Unknown Product',
        productCode: prod ? prod.code : 'UNKNOWN',
        quantity: item.quantity
      };
    });

    const newShipment: StockShipment = {
      id: `ship-in-${stockShipments.length + 1}-${Date.now()}`,
      shipmentNo,
      supplierName,
      date,
      status: 'Pending',
      items: shipmentItems,
      recordedAt: timeStr,
      branch: targetBranch
    };

    setStockShipments(prevShipments => [newShipment, ...prevShipments]);
  };

  const handleCommitShipmentToInventory = (shipmentId: string) => {
    const shipment = stockShipments.find(s => s.id === shipmentId);
    if (!shipment || shipment.status === 'Added to Inventory') return;

    // Update product stock counts for all items in the shipment
    setProducts(prevProducts => {
      return prevProducts.map(p => {
        const shipmentItem = shipment.items.find(item => item.productId === p.id);
        if (shipmentItem) {
          return {
            ...p,
            stock: p.stock + shipmentItem.quantity
          };
        }
        return p;
      });
    });

    // Mark shipment status as received
    setStockShipments(prevShipments => 
      prevShipments.map(s => s.id === shipmentId ? { ...s, status: 'Added to Inventory' } : s)
    );
  };

  // 5. Purchase Order system
  const handleCreatePurchaseOrder = (
    supplierName: string,
    date: string,
    items: { productId: string; quantity: number }[]
  ) => {
    const nextPoNo = `PO-2026-${String(purchaseOrders.length + 1).padStart(3, '0')}`;
    const targetBranch = userRole === 'branchadmin' ? currentBranchAdminLocation : 'Delhi';
    
    const poItems = items.map(item => {
      const prod = products.find(p => p.id === item.productId);
      return {
        productId: item.productId,
        productName: prod ? prod.name : 'Unknown Product',
        productCode: prod ? prod.code : 'UNKNOWN',
        size: prod ? prod.size : 'Standard',
        quantity: item.quantity
      };
    });

    const newPO: PurchaseOrder = {
      id: `po-${purchaseOrders.length + 1}-${Date.now()}`,
      poNo: nextPoNo,
      supplierName,
      date,
      status: 'Ordered',
      items: poItems,
      branch: targetBranch
    };

    setPurchaseOrders(prevPOs => [newPO, ...prevPOs]);
    return newPO;
  };

  const handleReceivePurchaseOrder = (poId: string) => {
    const po = purchaseOrders.find(p => p.id === poId);
    if (!po || po.status === 'Received') return;

    const nextShipmentNo = `SH-PO-${String(stockShipments.length + 1).padStart(3, '0')}`;
    
    const shipmentItems = po.items.map(item => ({
      productId: item.productId,
      productName: item.productName,
      productCode: item.productCode,
      quantity: item.quantity
    }));

    const newShipment: StockShipment = {
      id: `ship-po-${po.id}-${Date.now()}`,
      shipmentNo: nextShipmentNo,
      supplierName: po.supplierName,
      date: new Date().toISOString().split('T')[0],
      status: 'Pending',
      items: shipmentItems,
      recordedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      branch: po.branch
    };

    setStockShipments(prevShipments => [newShipment, ...prevShipments]);
    setPurchaseOrders(prevPOs => 
      prevPOs.map(p => p.id === poId ? { ...p, status: 'Received' } : p)
    );
  };

  const handleMarkOrderTaken = (poId: string) => {
    setPurchaseOrders(prevPOs => 
      prevPOs.map(p => p.id === poId ? { ...p, status: 'Order Taken' } : p)
    );
  };

  const handleMarkOutForDelivery = (poId: string) => {
    setPurchaseOrders(prevPOs => 
      prevPOs.map(p => p.id === poId ? { ...p, status: 'Out for Delivery' } : p)
    );
  };

  const handleReceivePurchaseOrderWithMissing = (
    poId: string, 
    receivedItems: { productId: string; receivedQty: number; missingQty: number }[],
    discrepancyNote?: string
  ) => {
    const po = purchaseOrders.find(p => p.id === poId);
    if (!po) return;

    const hasMissing = receivedItems.some(i => i.missingQty > 0);
    const nextShipmentNo = `SH-PO-${String(stockShipments.length + 1).padStart(3, '0')}`;
    
    // Only credit receivedQty into stock shipment
    const shipmentItems = po.items.map(item => {
      const rec = receivedItems.find(r => r.productId === item.productId);
      const actualQty = rec ? rec.receivedQty : item.quantity;
      return {
        productId: item.productId,
        productName: item.productName,
        productCode: item.productCode,
        quantity: actualQty
      };
    }).filter(i => i.quantity > 0);

    if (shipmentItems.length > 0) {
      const newShipment: StockShipment = {
        id: `ship-po-${po.id}-${Date.now()}`,
        shipmentNo: nextShipmentNo,
        supplierName: po.supplierName,
        date: new Date().toISOString().split('T')[0],
        status: 'Pending',
        items: shipmentItems,
        recordedAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        branch: po.branch
      };
      setStockShipments(prevShipments => [newShipment, ...prevShipments]);
    }

    // Automatically log missing items into Damaged/Missing Stock Registry
    if (hasMissing) {
      receivedItems.forEach(item => {
        if (item.missingQty > 0) {
          const prod = products.find(p => p.id === item.productId);
          const newDmg: DamagedItem = {
            id: `dmg-po-${poId}-${Date.now()}`,
            productId: item.productId,
            productName: prod ? prod.name : 'PO Item',
            productCode: prod ? prod.code : 'PO-MISSING',
            quantity: item.missingQty,
            reason: `Cargo Transport Missing/Discrepancy (${po.poNo}): ${discrepancyNote || 'Missing from transport truck delivery'}`,
            date: new Date().toISOString().split('T')[0],
            branch: po.branch
          };
          setDamagedItems(prevDmg => [newDmg, ...prevDmg]);
        }
      });
    }

    // Update PO status & item breakdown
    setPurchaseOrders(prevPOs => 
      prevPOs.map(p => p.id === poId ? { 
        ...p, 
        status: hasMissing ? 'Missing Items Reported' : 'Received',
        discrepancyNote: discrepancyNote || (hasMissing ? 'Shortage reported on receipt' : undefined),
        items: p.items.map(item => {
          const rec = receivedItems.find(r => r.productId === item.productId);
          return {
            ...item,
            receivedQuantity: rec ? rec.receivedQty : item.quantity,
            missingQuantity: rec ? rec.missingQty : 0
          };
        })
      } : p)
    );
  };

  // 6. Damaged Stock system
  const handleLogDamage = (
    productId: string,
    quantity: number,
    reason: string,
    date: string,
    photoUrl?: string
  ) => {
    const prod = products.find(p => p.id === productId);
    const targetBranch = userRole === 'branchadmin' ? currentBranchAdminLocation : 'Delhi';
    const newDmg: DamagedItem = {
      id: `dmg-${damagedItems.length + 1}-${Date.now()}`,
      productId,
      productName: prod ? prod.name : 'Unknown Product',
      productCode: prod ? prod.code : 'UNKNOWN',
      quantity,
      reason,
      date,
      photoUrl,
      branch: targetBranch
    };

    // Decrement stock in catalog
    setProducts(prevProducts => {
      return prevProducts.map(p => {
        if (p.id === productId) {
          return {
            ...p,
            stock: Math.max(0, p.stock - quantity)
          };
        }
        return p;
      });
    });

    setDamagedItems(prevDmg => [newDmg, ...prevDmg]);
    return newDmg;
  };

  // Switch Active View
  const activeBranch = userRole === 'branchadmin' ? currentBranchAdminLocation : selectedBranch;

  const filteredProducts = activeBranch === 'All' 
    ? products 
    : products.filter(p => p.branch === activeBranch);

  const filteredSales = activeBranch === 'All' 
    ? sales 
    : sales.filter(s => s.branch === activeBranch);

  const filteredStockShipments = activeBranch === 'All' 
    ? stockShipments 
    : stockShipments.filter(s => s.branch === activeBranch);

  const filteredPurchaseOrders = activeBranch === 'All' 
    ? purchaseOrders 
    : purchaseOrders.filter(po => po.branch === activeBranch);

  const filteredDamagedItems = activeBranch === 'All' 
    ? damagedItems 
    : damagedItems.filter(d => d.branch === activeBranch);

  const renderTabContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return (
          <DashboardView 
            products={filteredProducts} 
            sales={filteredSales} 
            setActiveTab={setActiveTab}
            userRole={userRole}
            selectedBranch={selectedBranch}
            allProducts={products}
            allSales={sales}
          />
        );
      case 'inventory':
        return (
          <InventoryView 
            products={filteredProducts} 
            onUpdateStock={handleUpdateStock} 
            onAddNewProduct={handleAddNewProduct}
            onUpdatePrice={handleUpdatePrice}
          />
        );
      case 'billing':
        return (
          <BillingView 
            products={filteredProducts} 
            onRecordSale={handleRecordSale} 
            userRole={userRole}
          />
        );
      case 'sales':
        return (
          <SalesView 
            sales={filteredSales} 
            products={products}
          />
        );

      case 'stock-intake':
        return (
          <StockIntakeView 
            products={filteredProducts} 
            stockShipments={filteredStockShipments} 
            onRecordStockShipment={handleRecordStockShipment} 
            onCommitShipmentToInventory={handleCommitShipmentToInventory}
            userRole={userRole}
          />
        );
      case 'orders':
        return (
          <SupplierOrdersView 
            products={filteredProducts}
            purchaseOrders={filteredPurchaseOrders}
            onCreatePurchaseOrder={handleCreatePurchaseOrder}
            onReceivePurchaseOrder={handleReceivePurchaseOrder}
            onMarkOrderTaken={handleMarkOrderTaken}
            onMarkOutForDelivery={handleMarkOutForDelivery}
            onReceivePurchaseOrderWithMissing={handleReceivePurchaseOrderWithMissing}
            userRole={userRole}
          />
        );
      case 'gst':
        return (
          <GSTReportView 
            products={products}
            sales={filteredSales}
            purchaseOrders={filteredPurchaseOrders}
          />
        );
      case 'damage':
        return (
          <DamagedProductsView 
            products={filteredProducts}
            damagedItems={filteredDamagedItems}
            onLogDamage={handleLogDamage}
            userRole={userRole}
          />
        );
      case 'reports':
        return (
          <MonthlyReportView 
            products={products}
            sales={filteredSales}
            purchaseOrders={filteredPurchaseOrders}
            damagedItems={filteredDamagedItems}
            userRole={userRole}
            selectedBranch={selectedBranch}
          />
        );
      default:
        return <div>View not found.</div>;
    }
  };

  return (
    <AppLayout 
      activeTab={activeTab} 
      setActiveTab={setActiveTab}
      userRole={userRole}
      setUserRole={setUserRole}
      selectedBranch={selectedBranch}
      setSelectedBranch={setSelectedBranch}
      currentBranchAdminLocation={currentBranchAdminLocation}
      setCurrentBranchAdminLocation={setCurrentBranchAdminLocation}
    >
      {renderTabContent()}
    </AppLayout>
  );
}
