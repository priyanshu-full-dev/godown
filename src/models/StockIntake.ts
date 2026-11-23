import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IStockIntakeItem {
  productId: string;
  productName: string;
  productCode: string;
  category: string;
  color?: string;
  size?: string;
  quantity: number; // Pieces added to inventory
  unit?: string;
  rate?: number;
  amount?: number;
}

export interface IStockIntake extends Document {
  intakeNo: string; // e.g. "IN-01" or "STK-IN-001"
  date: string; // DD.MM.YY or YYYY-MM-DD
  supplierName: string; // Supplier / Vendor / Factory
  supplierPhone?: string;
  vehicleNo?: string;
  billOrInvoiceNo?: string; // Supplier's DC or Invoice No
  receivedBy?: string; // Staff member who received shipment
  branch: string; // e.g. "Delhi"
  items: IStockIntakeItem[];
  totalPieces: number;
  totalAmount: number;
  notes?: string;
  status: 'received' | 'cancelled';
  createdAt?: Date;
  updatedAt?: Date;
}

const StockIntakeItemSchema = new Schema(
  {
    productId: { type: String, required: true },
    productName: { type: String, required: true },
    productCode: { type: String, required: true },
    category: { type: String, default: 'General' },
    color: { type: String, default: '' },
    size: { type: String, default: '' },
    quantity: { type: Number, required: true, min: 1 },
    unit: { type: String, default: 'Units' },
    rate: { type: Number, default: 0 },
    amount: { type: Number, default: 0 }
  },
  { _id: false }
);

const StockIntakeSchema = new Schema<IStockIntake>(
  {
    intakeNo: { type: String, required: true, trim: true },
    date: { type: String, required: true, trim: true },
    supplierName: { type: String, required: true, trim: true },
    supplierPhone: { type: String, default: '', trim: true },
    vehicleNo: { type: String, default: '', trim: true },
    billOrInvoiceNo: { type: String, default: '', trim: true },
    receivedBy: { type: String, default: 'Warehouse Staff', trim: true },
    branch: { type: String, default: 'Ranchi' },
    items: { type: [StockIntakeItemSchema], required: true },
    totalPieces: { type: Number, required: true, default: 0 },
    totalAmount: { type: Number, required: true, default: 0 },
    notes: { type: String, default: '', trim: true },
    status: { 
      type: String, 
      enum: ['received', 'cancelled'], 
      default: 'received' 
    }
  },
  {
    timestamps: true
  }
);

if (mongoose.models && mongoose.models.StockIntake) {
  delete (mongoose.models as Record<string, unknown>).StockIntake;
}

export const StockIntakeModel: Model<IStockIntake> =
  mongoose.models.StockIntake || mongoose.model<IStockIntake>('StockIntake', StockIntakeSchema);

