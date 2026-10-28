export interface Product {
  id: string;
  name: string;
  code: string;
  category: 'Boards' | 'Laminates' | 'Hardware' | 'Adhesives';
  thickness: string;
  size: string;
  stock: number;
  minStock: number;
  unitPrice: number;
  description: string;
  branch?: 'Delhi' | 'Mumbai' | 'Bangalore';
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
  branch: 'Delhi' | 'Mumbai' | 'Bangalore';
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
  branch: 'Delhi' | 'Mumbai' | 'Bangalore';
}

// Base products list, duplicated across branches dynamically
const BASE_PRODUCTS = [
  {
    id: 'prod-1',
    name: 'Premium PVC Foam Board',
    code: 'PVC-18MM-HD',
    category: 'Boards' as const,
    thickness: '18mm',
    size: '8ft x 4ft',
    stock: 124,
    minStock: 25,
    unitPrice: 1850,
    description: 'High-density lead-free PVC foam board, ideal for modular kitchens and wardrobes.'
  },
  {
    id: 'prod-2',
    name: 'Super-Light PVC Foam Board',
    code: 'PVC-12MM-SL',
    category: 'Boards' as const,
    thickness: '12mm',
    size: '8ft x 4ft',
    stock: 45,
    minStock: 20,
    unitPrice: 1250,
    description: 'Medium density PVC board, suitable for ceiling paneling and wall cladding.'
  },
  {
    id: 'prod-3',
    name: 'Standard PVC Board',
    code: 'PVC-08MM-ST',
    category: 'Boards' as const,
    thickness: '8mm',
    size: '8ft x 4ft',
    stock: 82,
    minStock: 15,
    unitPrice: 850,
    description: 'Lightweight PVC foam board for backing panels and signage applications.'
  },
  {
    id: 'prod-4',
    name: 'Heavy-Duty WPC Board',
    code: 'WPC-18MM-HD',
    category: 'Boards' as const,
    thickness: '18mm',
    size: '8ft x 4ft',
    stock: 67,
    minStock: 15,
    unitPrice: 2400,
    description: 'Wood-polymer composite board with extreme screw holding capacity and moisture resistance.'
  },
  {
    id: 'prod-5',
    name: 'Standard WPC Board',
    code: 'WPC-12MM-ST',
    category: 'Boards' as const,
    thickness: '12mm',
    size: '8ft x 4ft',
    stock: 38,
    minStock: 10,
    unitPrice: 1650,
    description: 'Wood-plastic composite board for partition panels, bathroom cabinets and outer cladding.'
  },
  {
    id: 'prod-6',
    name: 'High-Gloss Acrylic Sheet - Pure White',
    code: 'LAM-ACR-WH',
    category: 'Laminates' as const,
    thickness: '1.5mm',
    size: '8ft x 4ft',
    stock: 55,
    minStock: 15,
    unitPrice: 3200,
    description: 'Ultra-gloss anti-scratch acrylic sheet for modern kitchen shutters.'
  },
  {
    id: 'prod-7',
    name: 'High-Gloss Acrylic Sheet - Dark Grey',
    code: 'LAM-ACR-GR',
    category: 'Laminates' as const,
    thickness: '1.5mm',
    size: '8ft x 4ft',
    stock: 42,
    minStock: 12,
    unitPrice: 3200,
    description: 'Ultra-gloss anti-scratch acrylic sheet for modular premium cabinets.'
  },
  {
    id: 'prod-8',
    name: 'Textured Laminate - Charcoal Oak',
    code: 'LAM-TEX-CO',
    category: 'Laminates' as const,
    thickness: '1.0mm',
    size: '8ft x 4ft',
    stock: 110,
    minStock: 30,
    unitPrice: 1100,
    description: 'Wood-grain textured laminates for decorative furniture linings.'
  },
  {
    id: 'prod-9',
    name: 'Matte Finish Laminate - Soft Beige',
    code: 'LAM-MAT-SB',
    category: 'Laminates' as const,
    thickness: '0.8mm',
    size: '8ft x 4ft',
    stock: 140,
    minStock: 25,
    unitPrice: 950,
    description: 'Non-reflective matte laminates for bedroom wardrobes and internal cabinet lining.'
  },
  {
    id: 'prod-10',
    name: 'Soft-Close Hydraulic Hinge (Pair)',
    code: 'HDW-SCH-3D',
    category: 'Hardware' as const,
    thickness: 'N/A',
    size: 'Standard',
    stock: 350,
    minStock: 50,
    unitPrice: 280,
    description: '3D adjustable soft-close hydraulic cabinet hinge, stainless steel.'
  },
  {
    id: 'prod-11',
    name: 'Telescopic Drawer Slide - 18 inch (Pair)',
    code: 'HDW-TDS-18',
    category: 'Hardware' as const,
    thickness: 'N/A',
    size: '18 inches',
    stock: 180,
    minStock: 40,
    unitPrice: 420,
    description: 'Full extension ball-bearing telescopic runner slides with 45kg load rating.'
  },
  {
    id: 'prod-12',
    name: 'Premium PVC Adhesive (Fevicol) - 5kg',
    code: 'ADH-FEV-5KG',
    category: 'Adhesives' as const,
    thickness: 'N/A',
    size: '5 kg Bucket',
    stock: 24,
    minStock: 10,
    unitPrice: 1350,
    description: 'Waterproof synthetic resin adhesive designed specifically for PVC and WPC board pasting.'
  },
  {
    id: 'prod-13',
    name: 'Plain Thali Basket (SS)',
    code: 'HDW-PTB-15820',
    category: 'Hardware' as const,
    thickness: 'N/A',
    size: '15"x8"x20"',
    stock: 5,
    minStock: 10,
    unitPrice: 1250,
    description: 'Premium stainless steel plain thali basket for kitchen storage.'
  },
  {
    id: 'prod-14',
    name: 'Design Thali Basket (SS)',
    code: 'HDW-DTB-15820',
    category: 'Hardware' as const,
    thickness: 'N/A',
    size: '15"x8"x20"',
    stock: 4,
    minStock: 10,
    unitPrice: 1450,
    description: 'Designer stainless steel thali basket with elegant wire grid.'
  },
  {
    id: 'prod-15',
    name: 'Plain Plate Basket (SS)',
    code: 'HDW-PPB-15620',
    category: 'Hardware' as const,
    thickness: 'N/A',
    size: '15"x6"x20"',
    stock: 6,
    minStock: 10,
    unitPrice: 1150,
    description: 'Stainless steel plain plate holder basket.'
  },
  {
    id: 'prod-16',
    name: 'Design Plate Basket (SS)',
    code: 'HDW-DPB-15620',
    category: 'Hardware' as const,
    thickness: 'N/A',
    size: '15"x6"x20"',
    stock: 3,
    minStock: 10,
    unitPrice: 1350,
    description: 'Designer stainless steel plate organizer basket.'
  },
  {
    id: 'prod-17',
    name: 'Plain Cutlery Basket (SS)',
    code: 'HDW-PCB-15420',
    category: 'Hardware' as const,
    thickness: 'N/A',
    size: '15"x4"x20"',
    stock: 8,
    minStock: 10,
    unitPrice: 950,
    description: 'Stainless steel cutlery utensil organizer basket.'
  },
  {
    id: 'prod-18',
    name: 'Design Cutlery Basket (SS)',
    code: 'HDW-DCB-15420',
    category: 'Hardware' as const,
    thickness: 'N/A',
    size: '15"x4"x20"',
    stock: 5,
    minStock: 10,
    unitPrice: 1150,
    description: 'Designer stainless steel cutlery wire mesh basket.'
  }
];

// Replicate products catalog across branches
export const INITIAL_PRODUCTS: Product[] = [
  ...BASE_PRODUCTS.map(p => ({ ...p, id: `${p.id}-delhi`, branch: 'Delhi' as const })),
  ...BASE_PRODUCTS.map(p => ({ ...p, id: `${p.id}-mumbai`, branch: 'Mumbai' as const, stock: Math.max(2, Math.round(p.stock * 0.6)) })),
  ...BASE_PRODUCTS.map(p => ({ ...p, id: `${p.id}-bangalore`, branch: 'Bangalore' as const, stock: Math.max(3, Math.round(p.stock * 0.75)) }))
];

// Seed sales for all three branches
export const INITIAL_SALES: Sale[] = [
  {
    id: 'sale-1',
    invoiceNo: 'INV-2026-001',
    customerName: 'Aura Interior Designs',
    date: '2026-06-03',
    items: [
      { productId: 'prod-1-delhi', name: 'Premium PVC Foam Board 18mm', quantity: 20, unitPrice: 1850, totalPrice: 37000 },
      { productId: 'prod-10-delhi', name: 'Soft-Close Hydraulic Hinge (Pair)', quantity: 30, unitPrice: 280, totalPrice: 8400 },
      { productId: 'prod-12-delhi', name: 'Premium PVC Adhesive (Fevicol) - 5kg', quantity: 4, unitPrice: 1350, totalPrice: 5400 }
    ],
    subtotal: 50800,
    tax: 9144,
    discount: 2500,
    total: 57444,
    paymentMethod: 'UPI',
    buyerAddress: 'Sector 44, Gurgaon, NCR',
    buyerGstin: '06BAMPS1688F1ZK',
    buyerState: 'Haryana, Code: 06',
    branch: 'Delhi'
  },
  {
    id: 'sale-2',
    invoiceNo: 'INV-2026-002',
    customerName: 'Karan Malhotra (Residential Site)',
    date: '2026-06-08',
    items: [
      { productId: 'prod-4-delhi', name: 'Heavy-Duty WPC Board 18mm', quantity: 15, unitPrice: 2400, totalPrice: 36000 },
      { productId: 'prod-6-delhi', name: 'High-Gloss Acrylic Sheet - Pure White', quantity: 8, unitPrice: 3200, totalPrice: 25600 }
    ],
    subtotal: 61600,
    tax: 11088,
    discount: 3000,
    total: 69688,
    paymentMethod: 'NetBanking',
    buyerAddress: 'Golf Course Road, Gurgaon',
    buyerGstin: '06BDNPS5835A1ZQ',
    buyerState: 'Haryana, Code: 06',
    branch: 'Delhi'
  },
  {
    id: 'sale-3',
    invoiceNo: 'INV-2026-003',
    customerName: 'Mumbai Deco Corp',
    date: '2026-06-12',
    items: [
      { productId: 'prod-1-mumbai', name: 'Premium PVC Foam Board 18mm', quantity: 30, unitPrice: 1850, totalPrice: 55500 },
      { productId: 'prod-6-mumbai', name: 'High-Gloss Acrylic Sheet - Pure White', quantity: 10, unitPrice: 3200, totalPrice: 32000 }
    ],
    subtotal: 87500,
    tax: 15750,
    discount: 4000,
    total: 99250,
    paymentMethod: 'NetBanking',
    buyerAddress: 'Andheri West, Mumbai, MH',
    buyerGstin: '27BAMPS1688F1ZK',
    buyerState: 'Maharashtra, Code: 27',
    branch: 'Mumbai'
  },
  {
    id: 'sale-4',
    invoiceNo: 'INV-2026-004',
    customerName: 'Bangalore Woods & Furnishings',
    date: '2026-06-16',
    items: [
      { productId: 'prod-1-bangalore', name: 'Premium PVC Foam Board 18mm', quantity: 25, unitPrice: 1850, totalPrice: 46250 },
      { productId: 'prod-10-bangalore', name: 'Soft-Close Hydraulic Hinge (Pair)', quantity: 50, unitPrice: 280, totalPrice: 14000 }
    ],
    subtotal: 60250,
    tax: 10845,
    discount: 2000,
    total: 69095,
    paymentMethod: 'Card',
    buyerAddress: 'Whitefield, Bangalore, KA',
    buyerGstin: '29BDNPS5835A1ZQ',
    buyerState: 'Karnataka, Code: 29',
    branch: 'Bangalore'
  },
  {
    id: 'sale-5',
    invoiceNo: 'INV-2026-005',
    customerName: 'Apex Woodcrafts India',
    date: '2026-06-21',
    items: [
      { productId: 'prod-8-delhi', name: 'Textured Laminate - Charcoal Oak', quantity: 40, unitPrice: 1100, totalPrice: 44000 },
      { productId: 'prod-11-delhi', name: 'Telescopic Drawer Slide - 18 inch', quantity: 20, unitPrice: 420, totalPrice: 8400 }
    ],
    subtotal: 52400,
    tax: 9432,
    discount: 1800,
    total: 60032,
    paymentMethod: 'UPI',
    buyerAddress: 'Okhla Industrial Area, New Delhi',
    buyerGstin: '07AAACA1234F1Z1',
    buyerState: 'Delhi, Code: 07',
    branch: 'Delhi'
  },
  {
    id: 'sale-6',
    invoiceNo: 'INV-2026-006',
    customerName: 'Skyline Modular Kitchens',
    date: '2026-06-25',
    items: [
      { productId: 'prod-2-mumbai', name: 'Super-Light PVC Foam Board 12mm', quantity: 25, unitPrice: 1250, totalPrice: 31250 },
      { productId: 'prod-7-mumbai', name: 'High-Gloss Acrylic Sheet - Dark Grey', quantity: 12, unitPrice: 3200, totalPrice: 38400 },
      { productId: 'prod-12-mumbai', name: 'Premium PVC Adhesive (Fevicol) - 5kg', quantity: 6, unitPrice: 1350, totalPrice: 8100 }
    ],
    subtotal: 77750,
    tax: 13995,
    discount: 2500,
    total: 89245,
    paymentMethod: 'NetBanking',
    buyerAddress: 'Powai Business Hub, Mumbai',
    buyerGstin: '27AABCS5678Q1Z4',
    buyerState: 'Maharashtra, Code: 27',
    branch: 'Mumbai'
  },
  {
    id: 'sale-7',
    invoiceNo: 'INV-2026-007',
    customerName: 'Royal Plywood & Laminates',
    date: '2026-06-29',
    items: [
      { productId: 'prod-3-bangalore', name: 'Standard PVC Board 8mm', quantity: 50, unitPrice: 850, totalPrice: 42500 },
      { productId: 'prod-9-bangalore', name: 'Matte Finish Laminate - Soft Beige', quantity: 30, unitPrice: 950, totalPrice: 28500 }
    ],
    subtotal: 71000,
    tax: 12780,
    discount: 3000,
    total: 80780,
    paymentMethod: 'UPI',
    buyerAddress: 'Koramangala 4th Block, Bangalore',
    buyerGstin: '29AAACR9988D1Z9',
    buyerState: 'Karnataka, Code: 29',
    branch: 'Bangalore'
  },
  {
    id: 'sale-8',
    invoiceNo: 'INV-2026-008',
    customerName: 'July Home Renovators',
    date: '2026-07-02',
    items: [
      { productId: 'prod-1-delhi', name: 'Premium PVC Foam Board 18mm', quantity: 15, unitPrice: 1850, totalPrice: 27750 },
      { productId: 'prod-12-delhi', name: 'Premium PVC Adhesive (Fevicol) - 5kg', quantity: 5, unitPrice: 1350, totalPrice: 6750 }
    ],
    subtotal: 34500,
    tax: 6210,
    discount: 1500,
    total: 39210,
    paymentMethod: 'UPI',
    buyerAddress: 'Sector 56, Gurgaon, NCR',
    buyerGstin: '06BAMPS1688F1ZK',
    buyerState: 'Haryana, Code: 06',
    branch: 'Delhi'
  },
  {
    id: 'sale-9',
    invoiceNo: 'INV-2026-009',
    customerName: 'Mumbai Architect Studio',
    date: '2026-07-05',
    items: [
      { productId: 'prod-6-mumbai', name: 'High-Gloss Acrylic Sheet - Pure White', quantity: 12, unitPrice: 3200, totalPrice: 38400 },
      { productId: 'prod-10-mumbai', name: 'Soft-Close Hydraulic Hinge (Pair)', quantity: 40, unitPrice: 280, totalPrice: 11200 }
    ],
    subtotal: 49600,
    tax: 8928,
    discount: 2000,
    total: 56528,
    paymentMethod: 'Card',
    buyerAddress: 'Bandra West, Mumbai',
    buyerGstin: '27BAMPS1688F1ZK',
    buyerState: 'Maharashtra, Code: 27',
    branch: 'Mumbai'
  },
  {
    id: 'sale-10',
    invoiceNo: 'INV-2026-010',
    customerName: 'Vanguard Hardware Retail',
    date: '2026-07-10',
    items: [
      { productId: 'prod-13-delhi', name: 'Plain Thali Basket (SS)', quantity: 10, unitPrice: 1250, totalPrice: 12500 },
      { productId: 'prod-14-delhi', name: 'Design Thali Basket (SS)', quantity: 10, unitPrice: 1450, totalPrice: 14500 },
      { productId: 'prod-10-delhi', name: 'Soft-Close Hydraulic Hinge (Pair)', quantity: 60, unitPrice: 280, totalPrice: 16800 }
    ],
    subtotal: 43800,
    tax: 7884,
    discount: 1800,
    total: 49884,
    paymentMethod: 'NetBanking',
    buyerAddress: 'Connaught Place, New Delhi',
    buyerGstin: '07AAACV4455R1Z3',
    buyerState: 'Delhi, Code: 07',
    branch: 'Delhi'
  },
  {
    id: 'sale-11',
    invoiceNo: 'INV-2026-011',
    customerName: 'Urban Habitat Furnishings',
    date: '2026-07-14',
    items: [
      { productId: 'prod-5-bangalore', name: 'Standard WPC Board 12mm', quantity: 20, unitPrice: 1650, totalPrice: 33000 },
      { productId: 'prod-8-bangalore', name: 'Textured Laminate - Charcoal Oak', quantity: 25, unitPrice: 1100, totalPrice: 27500 }
    ],
    subtotal: 60500,
    tax: 10890,
    discount: 2200,
    total: 69190,
    paymentMethod: 'UPI',
    buyerAddress: 'Indiranagar, Bangalore',
    buyerGstin: '29AAACU7711L1Z2',
    buyerState: 'Karnataka, Code: 29',
    branch: 'Bangalore'
  },
  {
    id: 'sale-12',
    invoiceNo: 'INV-2026-012',
    customerName: 'Metro Wood Designers',
    date: '2026-07-18',
    items: [
      { productId: 'prod-4-mumbai', name: 'Heavy-Duty WPC Board 18mm', quantity: 18, unitPrice: 2400, totalPrice: 43200 },
      { productId: 'prod-7-mumbai', name: 'High-Gloss Acrylic Sheet - Dark Grey', quantity: 6, unitPrice: 3200, totalPrice: 19200 }
    ],
    subtotal: 62400,
    tax: 11232,
    discount: 2400,
    total: 71232,
    paymentMethod: 'NetBanking',
    buyerAddress: 'Thane West, Mumbai',
    buyerGstin: '27AAACM8899K1Z5',
    buyerState: 'Maharashtra, Code: 27',
    branch: 'Mumbai'
  }
];

// Seed stock shipments
export const INITIAL_STOCK_SHIPMENTS: StockShipment[] = [
  {
    id: 'ship-in-1',
    shipmentNo: 'SH-2026-001',
    supplierName: 'Supreme Poly-Plast Industries',
    date: '2026-06-10',
    status: 'Added to Inventory',
    recordedAt: '10:30 AM',
    items: [
      { productId: 'prod-1-delhi', productName: 'Premium PVC Foam Board', productCode: 'PVC-18MM-HD', quantity: 50 }
    ],
    branch: 'Delhi'
  },
  {
    id: 'ship-in-2',
    shipmentNo: 'SH-2026-002',
    supplierName: 'EuroFit Hardware Ltd.',
    date: '2026-06-15',
    status: 'Added to Inventory',
    recordedAt: '02:15 PM',
    items: [
      { productId: 'prod-10-delhi', productName: 'Soft-Close Hydraulic Hinge (Pair)', productCode: 'HDW-SCH-3D', quantity: 100 }
    ],
    branch: 'Delhi'
  }
];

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
  branch: 'Delhi' | 'Mumbai' | 'Bangalore';
  discrepancyNote?: string;
}

export const INITIAL_PURCHASE_ORDERS: PurchaseOrder[] = [
  {
    id: 'po-1',
    poNo: 'PO-2026-001',
    supplierName: 'EuroFit Hardware Ltd.',
    date: '2026-07-02',
    status: 'Ordered',
    items: [
      { productId: 'prod-10-delhi', productName: 'Soft-Close Hydraulic Hinge (Pair)', productCode: 'HDW-SCH-3D', size: 'Standard', quantity: 200 }
    ],
    branch: 'Delhi'
  },
  {
    id: 'po-2',
    poNo: 'PO-2026-002',
    supplierName: 'SS Basket Manufacturers Ltd.',
    date: '2026-07-06',
    status: 'Ordered',
    items: [
      { productId: 'prod-13-delhi', productName: 'Plain Thali Basket (SS)', productCode: 'HDW-PTB-15820', size: '15"x8"x20"', quantity: 15 },
      { productId: 'prod-14-delhi', productName: 'Design Thali Basket (SS)', productCode: 'HDW-DTB-15820', size: '15"x8"x20"', quantity: 15 },
      { productId: 'prod-15-delhi', productName: 'Plain Plate Basket (SS)', productCode: 'HDW-PPB-15620', size: '15"x6"x20"', quantity: 15 },
      { productId: 'prod-16-delhi', productName: 'Design Plate Basket (SS)', productCode: 'HDW-DPB-15620', size: '15"x6"x20"', quantity: 15 },
      { productId: 'prod-17-delhi', productName: 'Plain Cutlery Basket (SS)', productCode: 'HDW-PCB-15420', size: '15"x4"x20"', quantity: 15 },
      { productId: 'prod-18-delhi', productName: 'Design Cutlery Basket (SS)', productCode: 'HDW-DCB-15420', size: '15"x4"x20"', quantity: 15 }
    ],
    branch: 'Delhi'
  },
  {
    id: 'po-3',
    poNo: 'PO-2026-003',
    supplierName: 'EuroFit Hardware Ltd.',
    date: '2026-07-05',
    status: 'Received',
    items: [
      { productId: 'prod-10-mumbai', productName: 'Soft-Close Hydraulic Hinge (Pair)', productCode: 'HDW-SCH-3D', size: 'Standard', quantity: 100 }
    ],
    branch: 'Mumbai'
  },
  {
    id: 'po-4',
    poNo: 'PO-2026-004',
    supplierName: 'Supreme Poly-Plast Industries',
    date: '2026-06-18',
    status: 'Received',
    items: [
      { productId: 'prod-1-delhi', productName: 'Premium PVC Foam Board 18mm', productCode: 'PVC-18MM-HD', size: '18mm', quantity: 80 }
    ],
    branch: 'Delhi'
  }
];

export interface DamagedItem {
  id: string;
  productId: string;
  productName: string;
  productCode: string;
  quantity: number;
  reason: string;
  date: string;
  photoUrl?: string;
  branch: 'Delhi' | 'Mumbai' | 'Bangalore';
}

export const INITIAL_DAMAGED_ITEMS: DamagedItem[] = [
  {
    id: 'dmg-1',
    productId: 'prod-1-delhi',
    productName: 'Premium PVC Foam Board',
    productCode: 'PVC-18MM-HD',
    quantity: 2,
    reason: 'Corner broken during transport unloading',
    date: '2026-07-04',
    photoUrl: '',
    branch: 'Delhi'
  },
  {
    id: 'dmg-2',
    productId: 'prod-10-mumbai',
    productName: 'Soft-Close Hydraulic Hinge (Pair)',
    productCode: 'HDW-SCH-3D',
    quantity: 5,
    reason: 'Manufacturing alignment defect',
    date: '2026-07-05',
    photoUrl: '',
    branch: 'Mumbai'
  },
  {
    id: 'dmg-3',
    productId: 'prod-12-delhi',
    productName: 'Premium PVC Adhesive (Fevicol) - 5kg',
    productCode: 'ADH-PVG-5KG',
    quantity: 1,
    reason: 'Canister puncture leakage in storage area',
    date: '2026-06-22',
    photoUrl: '',
    branch: 'Delhi'
  }
];

// Calculation Helpers
export const getMonthlyProfit = (sales: Sale[]) => {
  const totalRevenue = sales.reduce((sum, s) => sum + s.subtotal, 0);
  return Math.round(totalRevenue * 0.22);
};

export const getYearlyProfit = (sales: Sale[]) => {
  const currentSalesProfit = getMonthlyProfit(sales);
  const pastMonthsProfit = 324000;
  return pastMonthsProfit + currentSalesProfit;
};

export const formatCurrency = (val: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(val);
};
