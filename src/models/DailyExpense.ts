import mongoose, { Schema, Document, Model } from 'mongoose';

export type ExpenseCategory = 
  | 'tea'
  | 'cartage'
  | 'loading'
  | 'packing'
  | 'stationery'
  | 'maintenance'
  | 'conveyance'
  | 'misc';

export type ExpensePaymentMode = 'cash' | 'online' | 'bank_transfer' | 'cheque';

export interface IDailyExpense extends Document {
  expenseNo: string; // e.g. "EXP-001"
  date: string; // YYYY-MM-DD
  title: string; // e.g. "Tea & snacks", "Tempo cartage to transport"
  category: ExpenseCategory | string;
  amount: number;
  paymentMode: ExpensePaymentMode;
  spentBy: string; // Staff/Admin who made or approved expense
  branch: string; // e.g. "Delhi"
  notes?: string;
  voucherNo?: string; // Optional physical bill/voucher number
  createdAt?: Date;
  updatedAt?: Date;
}

const DailyExpenseSchema = new Schema<IDailyExpense>(
  {
    expenseNo: { 
      type: String, 
      required: true, 
      trim: true,
      index: true 
    },
    date: { 
      type: String, 
      required: true, 
      trim: true,
      index: true 
    },
    title: { 
      type: String, 
      required: true, 
      trim: true 
    },
    category: { 
      type: String, 
      required: true, 
      default: 'misc',
      trim: true,
      index: true 
    },
    amount: { 
      type: Number, 
      required: true, 
      min: 0 
    },
    paymentMode: { 
      type: String, 
      enum: ['cash', 'online', 'bank_transfer', 'cheque'], 
      default: 'cash' 
    },
    spentBy: { 
      type: String, 
      default: 'Warehouse Staff', 
      trim: true 
    },
    branch: { 
      type: String, 
      default: 'Ranchi', 
      trim: true 
    },
    notes: { 
      type: String, 
      default: '', 
      trim: true 
    },
    voucherNo: { 
      type: String, 
      default: '', 
      trim: true 
    }
  },
  {
    timestamps: true
  }
);

// Composite index for fast date and category queries
DailyExpenseSchema.index({ date: -1, createdAt: -1 });
DailyExpenseSchema.index({ date: 1, category: 1 });

export const DailyExpenseModel: Model<IDailyExpense> =
  mongoose.models.DailyExpense || mongoose.model<IDailyExpense>('DailyExpense', DailyExpenseSchema);
