import mongoose, { Schema, Document, Model } from 'mongoose';

export interface IChallanItem {
  productId?: string;
  code: string;
  size: string;
  batch?: string;
  rate?: number;
  grade: string;
  pc: number; // Pieces count
  amount?: number;
}

export interface IChallan extends Document {
  challanNo: string;
  date: string; // YYYY-MM-DD or DD.MM.YY
  partyName: string;
  dispatchPerson?: string; // D.P.
  salesPerson?: string; // S.P.
  mobileNo?: string;
  vehicleNo?: string;
  freight?: string; // e.g. "Paid by depo 420" or "Paid by Party"
  delivery?: string; // Delivery destination (e.g. "Hazaribagh")
  type: 'challan' | 'bill';
  items: IChallanItem[];
  totalPieces: number;
  subtotal: number;
  discount: number;
  totalAmount: number;
  notes?: string;
  status: 'issued' | 'delivered' | 'cancelled';
  branch: string;
  createdAt?: Date;
  updatedAt?: Date;
}

const ChallanItemSchema = new Schema(
  {
    productId: { type: String, default: '' },
    code: { type: String, required: true },
    size: { type: String, required: true },
    batch: { type: String, default: '' },
    rate: { type: Number, default: 0 },
    grade: { type: String, default: '' },
    pc: { type: Number, required: true, default: 1 },
    amount: { type: Number, default: 0 }
  },
  { _id: false }
);

const ChallanSchema: Schema = new Schema(
  {
    challanNo: { type: String, required: true, index: true },
    date: { type: String, required: true, index: true },
    partyName: { type: String, required: true, index: true },
    dispatchPerson: { type: String, default: '' },
    salesPerson: { type: String, default: '' },
    mobileNo: { type: String, default: '' },
    vehicleNo: { type: String, default: '' },
    freight: { type: String, default: '' },
    delivery: { type: String, default: '' },
    type: { type: String, enum: ['challan', 'bill'], default: 'challan' },
    items: { type: [ChallanItemSchema], required: true, default: [] },
    totalPieces: { type: Number, default: 0 },
    subtotal: { type: Number, default: 0 },
    discount: { type: Number, default: 0 },
    totalAmount: { type: Number, default: 0 },
    notes: { type: String, default: '' },
    status: { 
      type: String, 
      enum: ['issued', 'delivered', 'cancelled'], 
      default: 'issued' 
    },
    branch: { type: String, default: 'Ranchi' }
  },
  {
    timestamps: true
  }
);

export const ChallanModel: Model<IChallan> = 
  mongoose.models.Challan || mongoose.model<IChallan>('Challan', ChallanSchema);

