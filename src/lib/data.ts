export interface CategoryItem {
  id?: string;
  name: string;
  defaultUnit?: string;
  description?: string;
  color?: string;
  hasColors?: boolean;
  hasSizes?: boolean;
}

export interface Product {
  id: string;
  name: string;
  code: string;
  category: 'Boards' | 'Laminates' | 'Hardware' | 'Adhesives' | string;
  thickness: string;
  size: string;
  sizes?: string[];
  sizeStocks?: Record<string, number>;
  colorSizeStocks?: Record<string, Record<string, number>>;
  sizePrices?: Record<string, number>;
  colorSizePrices?: Record<string, Record<string, number>>;
  colors?: string[];
  stock: number;
  unit?: string;
  minStock: number;
  unitPrice: number;
  description: string;
  branch?: 'Ranchi' | 'Delhi' | 'Mumbai' | 'Bangalore';
}

export interface CartItem {
  product: Product;
  quantity: number;
  selectedThickness: string;
  selectedSize: string;
  totalPrice: number;
}

export interface SaleItem {
  productId: string;
  name: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
}

export interface Sale {
  id: string;
  invoiceNo: string;
  customerName: string;
  date: string;
  items: SaleItem[];
  subtotal: number;
  tax: number; // 18% GST typical for PVC/hardware
  discount: number;
  total: number;
  paymentMethod: 'UPI' | 'Cash' | 'Card' | 'NetBanking';
  buyerAddress?: string;
  buyerGstin?: string;
  buyerState?: string;
  branch: 'Ranchi' | 'Delhi' | 'Mumbai' | 'Bangalore';
}

export interface TrackingEvent {
  status: string;
  date: string;
  description: string;
}

export interface Shipment {
  id: string;
  type: 'incoming' | 'outgoing';
  itemName: string;
  partnerName: string; // Supplier name for incoming, Client/Site name for outgoing
  quantity: number;
  unit: string; // e.g. "sheets", "boxes", "buckets"
  status: 'Ordered' | 'Shipped' | 'In Transit' | 'Delivered';
  date: string;
  estimatedArrival: string;
  trackingHistory: TrackingEvent[];
}

export interface StockShipmentItem {
  productId: string;
  productName: string;
  productCode: string;
  quantity: number;
}

export interface StockShipment {
  id: string;
  shipmentNo: string;
  supplierName: string;
  date: string;
  status: 'Pending' | 'Added to Inventory';
  items: StockShipmentItem[];
  recordedAt: string;
  branch: 'Ranchi' | 'Delhi' | 'Mumbai' | 'Bangalore';
}

// Replicate products catalog across branches
export const INITIAL_PRODUCTS: Product[] = [];

// Seed sales for all three branches
export const INITIAL_SALES: Sale[] = [];

// Seed stock shipments
export const INITIAL_STOCK_SHIPMENTS: StockShipment[] = [];

// Seed purchase orders
export interface PurchaseOrderItem {
  productId: string;
  productName: string;
  productCode: string;
  size: string;
  quantity: number;
  receivedQuantity?: number;
  missingQuantity?: number;
}

export interface PurchaseOrder {
  id: string;
  poNo: string;
  supplierName: string;
  date: string;
  status: 'Draft' | 'Ordered' | 'Order Taken' | 'Out for Delivery' | 'Received' | 'Missing Items Reported';
  items: PurchaseOrderItem[];
  branch: 'Ranchi' | 'Delhi' | 'Mumbai' | 'Bangalore';
  discrepancyNote?: string;
}

export const INITIAL_PURCHASE_ORDERS: PurchaseOrder[] = [];

export interface DamagedItem {
  id: string;
  productId: string;
  productName: string;
  productCode: string;
  quantity: number;
  reason: string;
  date: string;
  photoUrl?: string;
  branch: 'Ranchi' | 'Delhi' | 'Mumbai' | 'Bangalore';
}

export const INITIAL_DAMAGED_ITEMS: DamagedItem[] = [];

// Calculation Helpers
export const getMonthlyProfit = (sales: Sale[]) => {
  const totalRevenue = sales.reduce((sum, s) => sum + s.subtotal, 0);
  return Math.round(totalRevenue * 0.22);
};

export const getYearlyProfit = (sales: Sale[]) => {
  return getMonthlyProfit(sales);
};

export const formatCurrency = (val: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(val);
};

// Employee & Attendance Interfaces
export interface Employee {
  id: string;
  name: string;
  employeeCode: string;
  role: 'Warehouse Manager' | 'Forklift Operator' | 'Inventory Supervisor' | 'Loading Staff' | 'Quality Inspector' | 'Security';
  phone: string;
  branch: 'Ranchi' | 'Delhi' | 'Mumbai' | 'Bangalore';
  shift: 'Morning (8AM - 4PM)' | 'Evening (2PM - 10PM)' | 'Night (10PM - 6AM)';
  joiningDate: string;
}

export type AttendanceStatus = 'Present' | 'Absent' | 'Half Day' | 'On Leave' | 'Unmarked';

export interface AttendanceRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeCode: string;
  role: string;
  branch: 'Ranchi' | 'Delhi' | 'Mumbai' | 'Bangalore';
  date: string;
  checkIn: string;
  checkOut: string;
  status: AttendanceStatus;
  workHours: number;
  notes?: string;
}

export const INITIAL_EMPLOYEES: Employee[] = [];

export const INITIAL_ATTENDANCE: AttendanceRecord[] = [];
